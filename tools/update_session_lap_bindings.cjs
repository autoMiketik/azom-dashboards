#!/usr/bin/env node

const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const layouts = ["01-race", "02-settings", "03-qualy"];

function main() {
    layouts.forEach((name) => {
        const file = path.join(root, `dashboards/editable/${name}.mzdash`);
        const layout = JSON.parse(fs.readFileSync(file, "utf8"));
        const widgets = layout.children[0].children;
        const session = widgets.find((item) => item.name === "Session time");
        if (!session) throw new Error(`Missing Session time field in ${name}`);
        session.binding["text.text"] = { methods: ["Telemetry.get(\"v1/gameData/SessionTypeName\").value",
            "((v)=>v===undefined||v===null?\"--:--.---\":String(v).split(\"~\")[0])(_result)"], type: "METHOD_CHAINING" };
        widgets.forEach((widget) => {
            const part = widget.name === "Setting change backdrop" ? 2 :
                widget.name === "Setting change heading" ? 0 : widget.name === "Setting change notice" ? 1 : null;
            if (part === null) return;
            Object.keys(widget.binding || {}).forEach((property) => {
                widget.binding[property].methods = ["Telemetry.get(\"v1/gameData/SessionTypeName\").value",
                    `((v)=>{if(v===undefined||v===null)return ${part === 2 ? "'#00000000'" : "''"};const n=String(v).split('~')[1]||'';const p=n.split('|');return p.length===3?p[${part}]:${part === 2 ? "'#00000000'" : "''"};})(_result)`];
            });
        });
        fs.writeFileSync(file, `${JSON.stringify(layout, null, 2)}\n`);
    });
}

if (require.main === module) main();
