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

function tileWidgets(screen, slot) {
    const number = slot + 1;
    const label = screen.children.find((widget) => widget.name === `Tile ${number} label`);
    const value = screen.children.find((widget) => widget.name === `Tile ${number} value`);
    const accent = screen.children.find((widget) => widget.name === `Tile ${number} accent`);
    if (!label || !value || !accent) throw new Error(`Missing authored tile ${number}`);
    return { label, value, accent };
}

function geometryFor(screen) {
    const canvas = screen.general;
    const page = screen.children.find((widget) => widget.name === "Settings page indicator");
    const headerDivider = screen.children.find((widget) => widget.name === "Status bar divider");
    if (!canvas || !Number.isFinite(canvas.width) || !Number.isFinite(canvas.height) || !page || !headerDivider) {
        throw new Error("Missing authored Settings canvas, header, or page indicator geometry");
    }
    const first = tileWidgets(screen, 0);
    const second = tileWidgets(screen, 1);
    const fourth = tileWidgets(screen, 3);
    const coordinateValues = [first.label.general.x, first.label.general.y,
        first.value.general.x, first.value.general.y, first.accent.general.x, first.accent.general.y,
        second.label.general.x, fourth.label.general.y, page.general.x, page.general.y, page.general.height];
    const dimensions = [first.label.general.width, first.label.general.height,
        first.value.general.width, first.value.general.height, first.accent.general.width, first.accent.general.height];
    if (coordinateValues.some((coordinate) => !Number.isFinite(coordinate))) {
        throw new Error("Authored Settings tile positions must be finite numbers");
    }
    if (dimensions.some((dimension) => !Number.isFinite(dimension) || dimension <= 0)) {
        throw new Error("Authored Settings tile dimensions must be positive numbers");
    }

    const valueOffsetX = first.value.general.x - first.label.general.x;
    const valueOffsetY = first.value.general.y - first.label.general.y;
    const accentOffsetX = first.accent.general.x - first.label.general.x;
    const accentOffsetY = first.accent.general.y - first.label.general.y;
    const left = Math.min(0, valueOffsetX, accentOffsetX);
    const right = Math.max(first.label.general.width, valueOffsetX + first.value.general.width,
        accentOffsetX + first.accent.general.width);
    const top = Math.min(0, valueOffsetY, accentOffsetY);
    const bottom = Math.max(first.label.general.height, valueOffsetY + first.value.general.height,
        accentOffsetY + first.accent.general.height);
    const width = right - left;
    const height = bottom - top;
    const valueOffset = [valueOffsetX - left, valueOffsetY - top];
    const accentOffset = [accentOffsetX - left, accentOffsetY - top];
    const gapX = Math.max(0, second.label.general.x - first.label.general.x - width);
    const geometry = {
        canvasWidth: canvas.width,
        canvasHeight: canvas.height,
        headerBottom: headerDivider.general.y + headerDivider.general.height + 3,
        tileWidth: width,
        compactWidth: Math.max(1, width - 30),
        marginX: Math.max(0, Math.floor((canvas.width - (3 * width + 2 * gapX)) / 2)),
        tileHeight: height,
        gapX,
        gapY: Math.max(0, fourth.label.general.y - first.label.general.y - height),
        pageTop: page.general.y + page.general.height,
        xOffsets: [-left, valueOffset[0], 0],
        yOffsets: [-top, valueOffset[1], accentOffset[1]],
        maxColumns: 0
    };
    if (![geometry.canvasWidth, geometry.canvasHeight, geometry.pageTop].every(Number.isFinite) ||
            geometry.canvasWidth <= 0 || geometry.canvasHeight <= 0 || geometry.pageTop < 0) {
        throw new Error("Authored Settings canvas and page indicator bounds are invalid");
    }

    for (let slot = 0; slot < 6; slot++) {
        const widgets = tileWidgets(screen, slot);
        if (widgets.label.general.width !== first.label.general.width ||
                widgets.label.general.height !== first.label.general.height ||
                widgets.value.general.width !== first.value.general.width ||
                widgets.value.general.height !== first.value.general.height ||
                widgets.accent.general.width !== first.accent.general.width ||
                widgets.accent.general.height !== first.accent.general.height ||
                widgets.value.general.x - widgets.label.general.x !== valueOffsetX ||
                widgets.value.general.y - widgets.label.general.y !== valueOffsetY ||
                widgets.accent.general.x - widgets.label.general.x !== accentOffsetX ||
                widgets.accent.general.y - widgets.label.general.y !== accentOffsetY) {
            throw new Error("Authored Settings tiles must use consistent dimensions and label/value offsets");
        }
    }

    geometry.maxColumns = Math.floor((geometry.canvasWidth + geometry.gapX) /
        (geometry.tileWidth + geometry.gapX));
    if (geometry.maxColumns < 1) {
        throw new Error("Authored Settings tile is wider than the Settings canvas");
    }
    for (let count = 1; count <= 6; count++) validateFit(geometry, count, false);
    for (let count = 1; count <= 5; count++) validateFit(geometry, count, true);
    return geometry;
}

function layoutForCount(geometry, count, multipage) {
    const preferredColumns = count <= 3 ? count : 3;
    const columns = Math.min(preferredColumns, geometry.maxColumns);
    const rows = Math.ceil(count / columns);
    const top = multipage ? geometry.pageTop : geometry.headerBottom;
    const availableHeight = geometry.canvasHeight - top;
    const spareHeight = availableHeight - rows * geometry.tileHeight;
    if (spareHeight < 0) return null;
    const gapY = rows > 1 ? Math.min(geometry.gapY, spareHeight / (rows - 1)) : 0;
    return {
        columns,
        rows,
        top: top + Math.round((availableHeight - rows * geometry.tileHeight - (rows - 1) * gapY) / 2),
        gapY
    };
}

function validateFit(geometry, count, multipage) {
    if (!layoutForCount(geometry, count, multipage)) {
        throw new Error(`Authored Settings tile geometry cannot fit ${count} controls within ` +
            `${geometry.canvasWidth}x${geometry.canvasHeight}${multipage ? " with the page indicator" : ""}`);
    }
}

function decoder(labels) {
    const codes = Object.keys(labels).join("");
    return `(function(f){if(typeof f!=="string"||!/^MS1(?:[0-9A-Z][0-9A-Z](?:[A-Z0-9][\\x20-\\x7E]{8}[A-Za-z0-9_-]{4}){1,6})?$/.test(f))return null;if(f==="MS1")return {page:0,lastPage:0,records:[]};var page=parseInt(f[3],36),lastPage=parseInt(f[4],36),records=[],seen={},a="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_",hex=function(n){return (n<16?"0":"")+n.toString(16).toUpperCase();};if(page>lastPage)return null;for(var i=5;i<f.length;i+=13){var code=f[i],value=f.slice(i+1,i+9).replace(/ +$/,""),rgb=0;if(${JSON.stringify(codes)}.indexOf(code)<0||seen[code]||!/^(?:[-+]?\\d+(?:\\.\\d+)?%?|OFF)?$/.test(value))return null;seen[code]=true;if(value!==""){if(code==="B"){var bias=Number(value.slice(0,-1));if(!/^\\d{2}\\.\\d{1,2}%$/.test(value)||bias<10||bias>90)return null;}else if(!(code==="T"&&value==="OFF")&&!/^(?:[0-9]|[1-9][0-9])$/.test(value))return null;}for(var j=0;j<4;j++){var digit=a.indexOf(f[i+9+j]);if(digit<0)return null;rgb=(rgb<<6)|digit;}records.push({code:code,value:value,color:"#"+hex((rgb>>>16)&255)+hex((rgb>>>8)&255)+hex(rgb&255)});}return {page:page,lastPage:lastPage,records:records};})(_result)`;
}

function positionExpression(slot, axis, role, labels, geometry) {
    const offsetIndex = { label: 0, value: 1, accent: 2 }[role];
    const layout = JSON.stringify(geometry);
    return `(function(d){if(!d||!d.records[${slot}])return 0;var g=${layout},count=d.records.length,preferred=count<=3?Math.max(1,count):3,columns=Math.min(preferred,g.maxColumns),rows=Math.ceil(count/columns),row=Math.floor(${slot}/columns),inRow=Math.min(columns,count-row*columns),column=${slot}%columns,width=count<=3?Math.floor((g.canvasWidth-2*g.marginX-(columns-1)*g.gapX)/columns):g.compactWidth,top=d.lastPage>0?g.pageTop:g.headerBottom,available=g.canvasHeight-top,spare=available-rows*g.tileHeight,gapY=rows>1?Math.min(g.gapY,spare/(rows-1)):0,y=top+Math.round((available-rows*g.tileHeight-(rows-1)*gapY)/2)+row*(g.tileHeight+gapY),x=(g.canvasWidth-inRow*width-(inRow-1)*g.gapX)/2+column*(width+g.gapX);return Math.round(${axis === "x" ? `x+g.xOffsets[${offsetIndex}]` : `y+g.yOffsets[${offsetIndex}]`});})(${decoder(labels)})`;
}

function widthBinding(labels, role, geometry) {
    const offsetIndex = { label: 0, value: 1, accent: 2 }[role];
    const offset = role === "accent" ? 0 : geometry.xOffsets[offsetIndex];
    const layout = JSON.stringify(geometry);
    return methodChain(`(function(d){if(!d||!d.records)return 0;var g=${layout},count=d.records.length,preferred=count<=3?Math.max(1,count):3,columns=Math.min(preferred,g.maxColumns),width=count<=3?Math.floor((g.canvasWidth-2*g.marginX-(columns-1)*g.gapX)/columns):g.compactWidth;return Math.max(1,Math.floor(width-${offset}));})(${decoder(labels)})`);
}

function sizeBinding(labels, kind) {
    const parsed = decoder(labels);
    return methodChain(`(function(d){return d&&d.records.length<=3?${kind === "label" ? 19 : 46}:${kind === "label" ? 15 : 42};})(${parsed})`);
}

function dynamicBinding(labels, slot, kind, geometry) {
    const parsed = decoder(labels);
    if (kind.startsWith("x") || kind.startsWith("y")) {
        const axis = kind.charAt(0);
        const role = kind.slice(1);
        return methodChain(positionExpression(slot, axis, role, labels, geometry));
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
        const { label, value, accent } = tileWidgets(screen, slot);
        accent.general.x = label.general.x;
        accent.general.y = label.general.y;
        accent.general.width = label.general.width;
        accent.general.height = Math.max(label.general.height,
            value.general.y - label.general.y + value.general.height) + 4;
    }
    const geometry = geometryFor(screen);
    for (let slot = 0; slot < 6; slot++) {
        const { label, value, accent } = tileWidgets(screen, slot);
        label.text.fontColor.color = "#0D1117";
        value.text.fontColor.color = "#0D1117";
        value.text.fontSize = 46;
        label.binding = { "text.text": dynamicBinding(labels, slot, "label", geometry), "general.visible": dynamicBinding(labels, slot, "visibility", geometry) };
        value.binding = { "text.text": dynamicBinding(labels, slot, "value", geometry), "general.visible": dynamicBinding(labels, slot, "visibility", geometry) };
        accent.binding = { "general.backgroundColor": dynamicBinding(labels, slot, "accent", geometry), "general.visible": dynamicBinding(labels, slot, "visibility", geometry) };
        label.binding["general.width"] = widthBinding(labels, "label", geometry);
        value.binding["general.width"] = widthBinding(labels, "value", geometry);
        accent.binding["general.width"] = widthBinding(labels, "accent", geometry);
        label.binding["text.fontSize"] = sizeBinding(labels, "label");
        value.binding["text.fontSize"] = sizeBinding(labels, "value");
        [
            [label, "label"], [value, "value"], [accent, "accent"]
        ].forEach(([widget, role]) => {
            widget.binding["general.x"] = dynamicBinding(labels, slot, `x${role}`, geometry);
            widget.binding["general.y"] = dynamicBinding(labels, slot, `y${role}`, geometry);
        });
    }
    const empty = screen.children.find((widget) => widget.name === "Settings unavailable");
    const page = screen.children.find((widget) => widget.name === "Settings page indicator");
    if (!empty || !page) throw new Error("Missing authored Settings status widgets");
    empty.binding = { "text.text": dynamicBinding(labels, 0, "empty", geometry) };
    page.binding = {
        "text.text": dynamicBinding(labels, 0, "page", geometry),
        "general.visible": methodChain(`(function(d){return !!(d&&d.lastPage>0);})(${decoder(labels)})`)
    };
    screen.children = [
        ...screen.children.filter((widget) => /^Tile [1-6] accent$/.test(widget.name)),
        ...screen.children.filter((widget) => !/^Tile [1-6] accent$/.test(widget.name))
    ];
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

if (require.main === module) main();

module.exports = { expectedLayout, tileWidgets };
