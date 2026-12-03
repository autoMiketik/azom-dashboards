#!/usr/bin/env node

const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const layouts = ["01-race", "02-settings", "03-qualy"];

function main() {
    layouts.forEach((name) => {
        const editableFile = path.join(root, `dashboards/editable/${name}.mzdash`);
        const exportFile = path.join(root, `dashboards/exports/${name}.mzdash`);
        const layout = JSON.parse(fs.readFileSync(editableFile, "utf8"));
        const widgets = layout.children[0].children;
        const session = widgets.find((item) => item.name === "Session time");
        if (!session) throw new Error(`Missing Session time field in ${name}`);
        session.binding["text.text"] = { methods: ["Telemetry.get(\"v1/gameData/SessionTypeName\").value",
            "((v)=>{if(v===undefined||v===null)return '--:--.---';const s=String(v);if(s.indexOf('~')>=0)return s.split('~')[0];const n=Number(Telemetry.get('v1/gameData/SessionTimeLeft').value);if(!isFinite(n)||n<0)return '--:--.---';const m=Math.floor(n/60),whole=Math.floor(n%60),ms=Math.floor((n%1)*1000),msText=ms<10?'00'+ms:ms<100?'0'+ms:String(ms);return String(m)+':'+(whole<10?'0':'')+String(whole)+'.'+msText;})(_result)"], type: "METHOD_CHAINING" };
        widgets.forEach((widget) => {
            const part = widget.name === "Setting change backdrop" ? 2 :
                widget.name === "Setting change heading" ? 0 : widget.name === "Setting change notice" ? 1 : null;
            if (part === null) return;
            Object.keys(widget.binding || {}).forEach((property) => {
                widget.binding[property].methods = ["Telemetry.get(\"v1/gameData/SessionTypeName\").value",
                    `((v)=>{if(v===undefined||v===null)return ${part === 2 ? "'#00000000'" : "''"};const s=String(v),i=s.indexOf('~'),n=i>=0?s.slice(i+1):s,p=n.split('|');return p.length===3?p[${part}]:${part === 2 ? "'#00000000'" : "''"};})(_result)`];
            });
        });
        const output = `${JSON.stringify(layout, null, 2)}\n`;
        fs.writeFileSync(editableFile, output);
        fs.writeFileSync(exportFile, output);
    });
}

if (require.main === module) main();
