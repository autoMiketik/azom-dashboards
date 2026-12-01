#!/usr/bin/env node

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const util = require("node:util");

const root = path.join(__dirname, "..");
const editablePath = path.join(root, "dashboards/editable/02-settings.mzdash");
const exportPath = path.join(root, "dashboards/exports/02-settings.mzdash");
const libraryPath = path.join(root, "dashboards/JavascriptExtensions/MozaDash.js");
const checkOnly = process.argv.includes("--check");

function settingLabels() {
    const context = vm.createContext({});
    vm.runInContext(fs.readFileSync(libraryPath, "utf8"), context, { filename: libraryPath });
    return { ...context.MozaDash.settingLabels() };
}

function methodChain(expression) {
    return {
        methods: [`Telemetry.get("v1/gameData/CarModel").value`, expression],
        type: "METHOD_CHAINING"
    };
}

function decoder(labels) {
    const codes = Object.keys(labels).join("");
    return `(function(f){if(typeof f!=="string"||!/^MS1(?:[0-9A-Z][0-9A-Z](?:[A-Z0-9][\\x20-\\x7E]{8}[A-Za-z0-9_-]{4}){1,6})?$/.test(f))return null;if(f==="MS1")return {page:0,lastPage:0,records:[]};var page=parseInt(f[3],36),last=parseInt(f[4],36),records=[],a="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_",hex=function(n){return (n<16?"0":"")+n.toString(16).toUpperCase();};if(page>last)return null;for(var i=5;i<f.length;i+=13){var code=f[i],value=f.slice(i+1,i+9).replace(/ +$/,""),rgb=0;if(${JSON.stringify(codes)}.indexOf(code)<0||!/^(?:[-+]?\\d+(?:\\.\\d+)?%?|OFF)?$/.test(value))return null;for(var j=0;j<4;j++){var digit=a.indexOf(f[i+9+j]);if(digit<0)return null;rgb=(rgb<<6)|digit;}records.push({code:code,value:value,color:"#"+hex((rgb>>>16)&255)+hex((rgb>>>8)&255)+hex(rgb&255)});}return {page:page,lastPage:last,records:records};})(_result)`;
}

function positionExpression(slot, axis, offset, labels) {
    const position = `(function(d){if(!d||!d.records[${slot}])return 0;var count=d.records.length,index=${slot},row=count<=3?0:Math.floor(index/3),inRow=count<=3?count:Math.min(3,count-row*3),column=count<=3?index:index%3,width=220,gap=26,x=(780-inRow*width-(inRow-1)*gap)/2+column*(width+gap),y=count<=3?76:(row===0?38:139);return Math.round(${axis}+${offset});})(${decoder(labels)})`;
    return position;
}

function dynamicBinding(labels, slot, kind) {
    const parsed = decoder(labels);
    if (kind.startsWith("x") || kind.startsWith("y")) {
        const axis = kind.charAt(0);
        const role = kind.slice(1);
        const offset = axis === "x" && role === "accent" ? 88 : axis === "y" && role === "value" ? 20 : axis === "y" && role === "accent" ? 81 : 0;
        return methodChain(positionExpression(slot, axis, offset, labels));
    }
    const expr = kind === "visibility" ?
        `(function(d){return !!(d&&d.records[${slot}]);})(${parsed})` :
        kind === "label" ?
            `(function(d){return d&&d.records[${slot}]?${JSON.stringify(labels)}[d.records[${slot}].code]:"";})(${parsed})` :
            kind === "value" ?
                `(function(d){return d&&d.records[${slot}]?(d.records[${slot}].value||"—"):"";})(${parsed})` :
                kind === "accent" ?
                    `(function(d){return d&&d.records[${slot}]?d.records[${slot}].color:"#00000000";})(${parsed})` :
                    kind === "empty" ?
                        `(function(d){return !d||!d.records.length?"SETTINGS UNAVAILABLE":"";})(${parsed})` :
                        `(function(d){return d&&d.lastPage>0?(d.page+1)+"/"+(d.lastPage+1):"";})(${parsed})`;
    return methodChain(expr);
}

function expectedLayout(source, labels) {
    const layout = JSON.parse(source);
    const screen = layout.children[0];
    for (let slot = 0; slot < 6; slot++) {
        const label = screen.children.find((widget) => widget.name === `Tile ${slot + 1} label`);
        const value = screen.children.find((widget) => widget.name === `Tile ${slot + 1} value`);
        const accent = screen.children.find((widget) => widget.name === `Tile ${slot + 1} accent`);
        if (!label || !value || !accent) throw new Error(`Missing authored tile ${slot + 1}`);
        label.binding = { "text.text": dynamicBinding(labels, slot, "label"), "general.visible": dynamicBinding(labels, slot, "visibility") };
        value.binding = { "text.text": dynamicBinding(labels, slot, "value"), "general.visible": dynamicBinding(labels, slot, "visibility") };
        accent.binding = { "general.backgroundColor": dynamicBinding(labels, slot, "accent"), "general.visible": dynamicBinding(labels, slot, "visibility") };
        [
            [label, "label"], [value, "value"], [accent, "accent"]
        ].forEach(([widget, role]) => {
            widget.binding["general.x"] = dynamicBinding(labels, slot, `x${role}`);
            widget.binding["general.y"] = dynamicBinding(labels, slot, `y${role}`);
        });
    }
    const empty = screen.children.find((widget) => widget.name === "Settings unavailable");
    const page = screen.children.find((widget) => widget.name === "Settings page indicator");
    if (!empty || !page) throw new Error("Missing authored Settings status widgets");
    empty.binding = { "text.text": dynamicBinding(labels, 0, "empty") };
    page.binding = {
        "text.text": dynamicBinding(labels, 0, "page"),
        "general.visible": methodChain(`(function(d){return !!(d&&d.lastPage>0);})(${decoder(labels)})`)
    };
    return layout;
}

function main() {
    const source = fs.readFileSync(editablePath, "utf8");
    const labels = settingLabels();
    const output = `${JSON.stringify(expectedLayout(source, labels), null, 2)}\n`;
    const exportSource = fs.existsSync(exportPath) ? fs.readFileSync(exportPath, "utf8") : "";
    if (checkOnly) {
        if (source !== output || exportSource !== output) {
            console.error("Settings bindings or export are out of date");
            process.exitCode = 1;
        }
        return;
    }
    fs.writeFileSync(editablePath, output);
    fs.writeFileSync(exportPath, output);
}

main();
