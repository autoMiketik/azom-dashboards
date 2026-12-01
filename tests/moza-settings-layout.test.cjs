const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const readJson = (file) => JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
const librarySource = fs.readFileSync(path.join(root, "dashboards/JavascriptExtensions/MozaDash.js"), "utf8");
const libraryConfig = fs.readFileSync(path.join(root, "dashboards/JavascriptExtensions/MozaDashConfig.js"), "utf8");
const settings = readJson("dashboards/editable/02-settings.mzdash");
const settingScreen = settings.children[0];
const labels = { B: "Brake Bias", A: "ABS", T: "Traction Control", M: "Engine Map", E: "Engine Braking", S: "TC 2" };
const props = ["BrakeBias", "ABSLevel", "TCLevel", "ECUMap", "EngineBrake", "TC_B"];
const valuesFor = (count = 6) => Object.fromEntries(props.slice(0, count).map((name, index) => [name, index === 0 ? 55 : index]));

function loadLibrary(config = libraryConfig) {
    const context = vm.createContext({});
    vm.runInContext(config, context, { filename: "MozaDashConfig.js" });
    vm.runInContext(librarySource, context, { filename: "MozaDash.js" });
    return context;
}

function fakeTelemetry(data) {
    return { get(path) { return { value: data[path.replace("v1/gameData/", "")] }; } };
}

function evaluate(widget, property, data) {
    const chain = widget.binding[property];
    assert.ok(chain, `${widget.name} has ${property}`);
    const context = vm.createContext({ Telemetry: fakeTelemetry(data) });
    let result;
    for (const method of chain.methods) {
        context._result = result;
        result = vm.runInContext(method, context, { filename: `${widget.name}:${property}` });
    }
    return result;
}

function tileWidgets(index) {
    const number = index + 1;
    return {
        label: settingScreen.children.find((widget) => widget.name === `Tile ${number} label`),
        value: settingScreen.children.find((widget) => widget.name === `Tile ${number} value`),
        accent: settingScreen.children.find((widget) => widget.name === `Tile ${number} accent`)
    };
}

function dataWithFrame(frame, extras = {}) {
    return { CarModel: frame, SessionTypeName: "Race", ...extras };
}

test("offline binding evaluation renders one to six controls in centered, non-overlapping rows", () => {
    const { MozaDash } = loadLibrary();
    for (let count = 1; count <= 6; count++) {
        const data = valuesFor(count);
        const frame = MozaDash.settingsFrame({}, (name) => name === "DataCorePlugin.GameRunning" ? true :
            name === "DataCorePlugin.GameName" ? "Other Sim" : data[name.replace("DataCorePlugin.GameData.", "")], 0);
        const packet = dataWithFrame(frame);
        const boxes = [];
        for (let slot = 0; slot < 6; slot++) {
            const widgets = tileWidgets(slot);
            const visible = slot < count;
            assert.equal(evaluate(widgets.label, "general.visible", packet), visible);
            assert.equal(evaluate(widgets.value, "general.visible", packet), visible);
            assert.equal(evaluate(widgets.accent, "general.visible", packet), visible);
            if (!visible) continue;
            const x = evaluate(widgets.label, "general.x", packet);
            const y = evaluate(widgets.label, "general.y", packet);
            assert.equal(evaluate(widgets.value, "general.x", packet), x);
            assert.equal(evaluate(widgets.value, "general.y", packet), y + 20);
            assert.equal(evaluate(widgets.accent, "general.x", packet), x + 88);
            assert.equal(evaluate(widgets.accent, "general.y", packet), y + 81);
            assert.equal(evaluate(widgets.label, "text.text", packet), Object.values(labels)[slot]);
            boxes.push({ x, y, right: x + 220, bottom: y + 85 });
        }
        for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
            assert.ok(boxes[i].right <= boxes[j].x || boxes[j].right <= boxes[i].x ||
                boxes[i].bottom <= boxes[j].y || boxes[j].bottom <= boxes[i].y, `count ${count}: ${i}/${j}`);
        }
        if (count <= 3) assert.equal((boxes[0].x + boxes.at(-1).right) / 2, 390);
        if (count === 5) assert.equal(boxes[3].x + boxes[4].right, 780);
    }
});

test("keeps each overflow page stationary and shows only a multipage indicator", () => {
    const config = libraryConfig.replace("tilesPerPage: 6", "tilesPerPage: 3");
    const { MozaDash } = loadLibrary(config);
    const data = valuesFor();
    const prop = (name) => name === "DataCorePlugin.GameRunning" ? true : name === "DataCorePlugin.GameName" ?
        "Other Sim" : data[name.replace("DataCorePlugin.GameData.", "")];
    const rootState = {};
    const first = MozaDash.settingsFrame(rootState, prop, 0);
    const second = MozaDash.settingsFrame(rootState, prop, 8000);
    for (const [frame, indicator] of [[first, "1/2"], [second, "2/2"]]) {
        const packet = dataWithFrame(frame);
        const pageWidget = settingScreen.children.find((widget) => widget.name === "Settings page indicator");
        assert.equal(evaluate(pageWidget, "text.text", packet), indicator);
        assert.equal(evaluate(pageWidget, "general.visible", packet), true);
        for (let slot = 0; slot < 3; slot++) assert.equal(evaluate(tileWidgets(slot).label, "general.x", packet), [34, 280, 526][slot]);
    }
    const { MozaDash: singlePageDash } = loadLibrary();
    const singleValues = valuesFor(3);
    const single = singlePageDash.settingsFrame({}, (name) => name === "DataCorePlugin.GameRunning" ? true :
        name === "DataCorePlugin.GameName" ? "Other Sim" : singleValues[name.replace("DataCorePlugin.GameData.", "")], 0);
    assert.equal(evaluate(settingScreen.children.find((widget) => widget.name === "Settings page indicator"),
        "general.visible", dataWithFrame(single)), false);
});

test("decodes uppercase base-36 page headers through D and renders their tile data", () => {
    const { MozaDash } = loadLibrary();
    const values = valuesFor(1);
    const prop = (name) => name === "DataCorePlugin.GameRunning" ? true : name === "DataCorePlugin.GameName" ?
        "Other Sim" : values[name.replace("DataCorePlugin.GameData.", "")];
    const frame = MozaDash.settingsFrame({}, prop, 0);
    const packet = dataWithFrame(`MS1DD${frame.slice(5)}`);
    const pageWidget = settingScreen.children.find((widget) => widget.name === "Settings page indicator");
    assert.equal(evaluate(pageWidget, "text.text", packet), "14/14");
    assert.equal(evaluate(tileWidgets(0).label, "general.visible", packet), true);
    assert.equal(evaluate(tileWidgets(0).label, "text.text", packet), "Brake Bias");
    assert.equal(evaluate(tileWidgets(0).value, "text.text", packet), "55.0%");
});

test("clears empty and malformed frames, marks unavailable values, and decodes tile accents", () => {
    const { MozaDash } = loadLibrary(libraryConfig.replace("#E8B760", "#12E7FF"));
    const status = settingScreen.children.find((widget) => widget.name === "Settings unavailable");
    for (const frame of ["MS1", "MS100B55.0%   A   0???"]) {
        const packet = dataWithFrame(frame);
        assert.equal(evaluate(status, "text.text", packet), "SETTINGS UNAVAILABLE");
        for (let slot = 0; slot < 6; slot++) assert.equal(evaluate(tileWidgets(slot).label, "general.visible", packet), false);
    }
    const data = valuesFor();
    const prop = (name) => name === "DataCorePlugin.GameRunning" ? true : name === "DataCorePlugin.GameName" ?
        "Other Sim" : data[name.replace("DataCorePlugin.GameData.", "")];
    const state = {};
    let frame = MozaDash.settingsFrame(state, prop, 0);
    assert.equal(evaluate(tileWidgets(0).accent, "general.backgroundColor", dataWithFrame(frame)), "#12E7FF");
    data.TC_B = null;
    frame = MozaDash.settingsFrame(state, prop, 1);
    const packet = dataWithFrame(frame);
    assert.equal(evaluate(tileWidgets(5).label, "general.visible", packet), true);
    assert.equal(evaluate(tileWidgets(5).value, "text.text", packet), "—");
    assert.equal(evaluate(status, "text.text", packet), "");
});

test("uses the captured notice sample for Settings and the unchanged Race and Qualy overlays", () => {
    const context = loadLibrary(libraryConfig.replace("#E8B760", "#12E7FF"));
    const values = { ...valuesFor(), CarId: "unknown", TrackId: "spa", SessionTypeName: "Race" };
    const prop = (name) => name === "DataCorePlugin.GameRunning" ? true : name === "DataCorePlugin.GameName" ?
        "Other Sim" : values[name.replace("DataCorePlugin.GameData.", "")];
    const state = {};
    assert.equal(context.MozaDash.settingNotice(state, prop, 0), "");
    values.BrakeBias = 56.2;
    const notice = context.MozaDash.settingNotice(state, prop, 10);
    assert.equal(notice, "Brake Bias|56.2%|#12E7FF");
    const captured = { ...values, SessionTypeName: notice };
    const settingsBackdrop = settingScreen.children.find((widget) => widget.name === "Setting change backdrop");
    const settingsHeading = settingScreen.children.find((widget) => widget.name === "Setting change heading");
    const settingsNotice = settingScreen.children.find((widget) => widget.name === "Setting change notice");
    assert.equal(evaluate(settingsBackdrop, "general.backgroundColor", captured), "#12E7FF");
    assert.equal(evaluate(settingsHeading, "text.text", captured), "Brake Bias");
    assert.equal(evaluate(settingsNotice, "text.text", captured), "56.2%");
    const expired = { ...captured, SessionTypeName: "" };
    assert.equal(evaluate(settingsBackdrop, "general.backgroundColor", expired), "#00000000");
    assert.equal(evaluate(settingsHeading, "text.text", expired), "");
    assert.equal(evaluate(settingsNotice, "text.text", expired), "");
    for (const file of ["dashboards/editable/01-race.mzdash", "dashboards/editable/03-qualy.mzdash"]) {
        const screen = readJson(file).children[0];
        assert.equal(evaluate(screen.children.find((widget) => widget.name === "Setting change backdrop"),
            "general.backgroundColor", captured), "#12E7FF");
        assert.equal(evaluate(screen.children.find((widget) => widget.name === "Setting change heading"),
            "text.text", captured), "Brake Bias");
        assert.equal(evaluate(screen.children.find((widget) => widget.name === "Setting change notice"),
            "text.text", captured), "56.2%");
    }
    values.SessionTypeName = "Race";
    assert.equal(context.MozaDash.settingNotice(state, prop, 5010), "");
});

test("preserves Settings identity, distinct widget IDs, overlay stacking, and export parity", () => {
    const source = readJson("dashboards/editable/02-settings.mzdash");
    const exported = readJson("dashboards/exports/02-settings.mzdash");
    assert.equal(source.name, "MOZA Settings");
    assert.equal(source.window.GUID, "{63ec6d8a-dbad-44c9-b9ad-9aa0cd90d8ba}");
    assert.equal(source.children[0].general.width, 780);
    assert.equal(source.children[0].general.height, 248);
    assert.equal(source.window.defaultScreenId, 0);
    assert.equal(source.version, "1.1.1");
    assert.deepEqual(source.window.idealDeviceInfos, [{
        deviceId: 8,
        hardwareVersion: "RS21-W18-HW RGB-DU-V11",
        networkId: 1,
        productType: "W18 Display"
    }]);
    assert.deepEqual(source.window.idealDeviceInfos, exported.window.idealDeviceInfos);
    assert.deepEqual(source, exported);
    const ids = settingScreen.children.map((widget) => widget.id);
    assert.equal(new Set(ids).size, ids.length);
    assert.ok(settingScreen.children.indexOf(settingScreen.children.find((widget) => widget.name === "Setting change backdrop")) >
        settingScreen.children.indexOf(settingScreen.children.find((widget) => widget.name === "Settings unavailable")));
    assert.ok(settingScreen.children.indexOf(settingScreen.children.find((widget) => widget.name === "Setting change notice")) === ids.length - 1);
});
