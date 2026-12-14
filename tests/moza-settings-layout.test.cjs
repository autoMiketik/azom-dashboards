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
const { expectedLayout, tileWidgets } = require("../tools/update_settings_bindings.cjs");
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

function dataWithFrame(frame, extras = {}) {
    return { CarModel: frame, SessionTypeName: "Race", ...extras };
}

function assertTileGeometry(screen, packet, count) {
    const canvasWidth = screen.general.width;
    const canvasHeight = screen.general.height;
    assert.equal(canvasWidth, 780);
    assert.equal(canvasHeight, 248);
    const boxes = [];
    for (let slot = 0; slot < count; slot++) {
        const widgets = tileWidgets(screen, slot);
        const parts = [widgets.label, widgets.value, widgets.accent].map((widget) => {
            const x = evaluate(widget, "general.x", packet);
            const y = evaluate(widget, "general.y", packet);
            const width = evaluate(widget, "general.width", packet);
            const bounds = { left: x, top: y, right: x + width, bottom: y + widget.general.height };
            assert.ok(bounds.left >= 0 && bounds.top >= 0 && bounds.right <= canvasWidth && bounds.bottom <= canvasHeight,
                `${widget.name} exceeds the authored canvas: ${JSON.stringify(bounds)}`);
            return bounds;
        });
        boxes.push({
            left: Math.min(...parts.map(({ left }) => left)),
            top: Math.min(...parts.map(({ top }) => top)),
            right: Math.max(...parts.map(({ right }) => right)),
            bottom: Math.max(...parts.map(({ bottom }) => bottom))
        });
    }
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
        assert.ok(boxes[i].right <= boxes[j].left || boxes[j].right <= boxes[i].left ||
            boxes[i].bottom <= boxes[j].top || boxes[j].bottom <= boxes[i].top, `tiles ${i + 1}/${j + 1} overlap`);
    }
    const page = screen.children.find((widget) => widget.name === "Settings page indicator");
    if (evaluate(page, "general.visible", packet)) {
        const pageBounds = { left: page.general.x, top: page.general.y,
            right: page.general.x + page.general.width, bottom: page.general.y + page.general.height };
        for (let i = 0; i < boxes.length; i++) {
            assert.ok(boxes[i].right <= pageBounds.left || pageBounds.right <= boxes[i].left ||
                boxes[i].bottom <= pageBounds.top || pageBounds.bottom <= boxes[i].top,
            `tile ${i + 1} overlaps the page indicator`);
        }
    }
    return boxes;
}

function frameFor(MozaDash, count) {
    const data = valuesFor(count);
    return MozaDash.settingsFrame({}, (name) => name === "DataCorePlugin.GameRunning" ? true :
        name === "DataCorePlugin.GameName" ? "Other Sim" : data[name.replace("DataCorePlugin.GameData.", "")], 0);
}

function encodedRecord(code, value, color = "#E8B760") {
    assert.ok(value.length <= 8);
    return code + value.padEnd(8, " ") + Buffer.from(color.slice(1), "hex").toString("base64url");
}

function encodedFrame(records) {
    return `MS100${records.join("")}`;
}

test("offline binding evaluation renders one to six controls in centered, non-overlapping rows", () => {
    const { MozaDash } = loadLibrary();
    const cardWidths = [760, 370, 240, 210, 210, 210];
    for (let count = 1; count <= 6; count++) {
        const packet = dataWithFrame(frameFor(MozaDash, count));
        const boxes = assertTileGeometry(settingScreen, packet, count);
        for (let slot = 0; slot < 6; slot++) {
            const widgets = tileWidgets(settingScreen, slot);
            const visible = slot < count;
            assert.equal(evaluate(widgets.label, "general.visible", packet), visible);
            assert.equal(evaluate(widgets.value, "general.visible", packet), visible);
            assert.equal(evaluate(widgets.accent, "general.visible", packet), visible);
            if (!visible) continue;
            for (const widget of Object.values(widgets)) {
                assert.equal(evaluate(widget, "general.width", packet), cardWidths[count - 1]);
            }
            assert.equal(evaluate(widgets.label, "text.fontSize", packet), count <= 3 ? 19 : 15);
            assert.equal(evaluate(widgets.value, "text.fontSize", packet), count <= 3 ? 46 : 42);
            assert.equal(evaluate(widgets.label, "text.text", packet), Object.values(labels)[slot]);
        }
        if (count <= 3) {
            assert.ok(boxes.every(({ top }) => top === boxes[0].top));
            assert.equal((boxes[0].left + boxes.at(-1).right) / 2, settingScreen.general.width / 2);
        }
        if (count >= 4) assert.ok(boxes[3].top > boxes[0].top);
        if (count === 5) assert.equal(boxes[3].left + boxes[4].right, settingScreen.general.width);
    }
    assert.equal(tileWidgets(settingScreen, 0).label.general.width, 240);
    assert.equal(tileWidgets(settingScreen, 0).label.text.fontSize, 19);
    assert.equal(tileWidgets(settingScreen, 0).value.text.fontSize, 46);
    assert.equal(tileWidgets(settingScreen, 0).accent.general.width, 240);
    assert.equal(tileWidgets(settingScreen, 0).accent.general.height, 82);
    const packet = dataWithFrame(frameFor(loadLibrary().MozaDash, 4));
    assert.equal(evaluate(tileWidgets(settingScreen, 0).label, "general.width", packet), 210);
    assert.equal(evaluate(tileWidgets(settingScreen, 0).value, "text.fontSize", packet), 42);
    const smallPacket = dataWithFrame(frameFor(loadLibrary().MozaDash, 3));
    assert.equal(evaluate(tileWidgets(settingScreen, 0).label, "general.width", smallPacket), 240);
    assert.equal(evaluate(tileWidgets(settingScreen, 0).value, "text.fontSize", smallPacket), 46);
});

test("renders the setting palette as a full-card background beneath its text", () => {
    const packet = dataWithFrame(encodedFrame([encodedRecord("B", "55.0%", "#12E7FF")]));
    const { label, value, accent } = tileWidgets(settingScreen, 0);
    assert.equal(evaluate(accent, "general.backgroundColor", packet), "#12E7FF");
    assert.equal(evaluate(accent, "general.x", packet), evaluate(label, "general.x", packet));
    assert.equal(evaluate(accent, "general.y", packet), evaluate(label, "general.y", packet));
    assert.ok(accent.general.height >= value.general.y - label.general.y + value.general.height);
    const order = settingScreen.children.map((widget) => widget.name);
    assert.ok(order.indexOf(accent.name) < order.indexOf(label.name));
    assert.ok(order.indexOf(accent.name) < order.indexOf(value.name));
});

test("uses dark text and readable sizes for the two-decimal Brake Bias value", () => {
    const { MozaDash } = loadLibrary();
    const widgets = tileWidgets(settingScreen, 0);
    const normal = dataWithFrame(encodedFrame([encodedRecord("B", "55.24%", "#E8B760")]));
    const compact = dataWithFrame(frameFor(MozaDash, 6));
    assert.equal(widgets.label.text.fontColor.color, "#0D1117");
    assert.equal(widgets.value.text.fontColor.color, "#0D1117");
    assert.equal(evaluate(widgets.value, "text.fontSize", normal), 46);
    assert.equal(evaluate(widgets.value, "text.fontSize", compact), 42);
});

test("keeps the Settings status header and decoded tile colors in the AZOM export", () => {
    const exported = readJson("dashboards/exports/02-settings.mzdash");
    const screen = exported.children[0];
    const packet = dataWithFrame(encodedFrame([encodedRecord("B", "55.0%", "#12E7FF")]));
    const expected = [
        ["Position", "text.text", { CurrentPos: 4 }, "P4"],
        ["Gap ahead", "text.text", { TimeGapCarAhead: 2.25 }, "1.3 s"],
        ["Gap behind", "text.text", { TimeGapCarBehind: 1.75 }, "0.8 s"],
        ["Session time", "text.text", { SessionTypeName: "2:05.000~" }, "2:05.000"]
    ];
    for (const [name, property, telemetry, value] of expected) {
        const widget = screen.children.find((item) => item.name === name);
        assert.ok(widget, `Settings includes ${name}`);
        assert.equal(evaluate(widget, property, telemetry), value);
    }
    const accent = tileWidgets(screen, 0).accent;
    assert.equal(accent.general.backgroundColor.color, "#E8B760");
    assert.equal(evaluate(accent, "general.backgroundColor", packet), "#12E7FF");
    assert.equal(screen.children.find((widget) => widget.name === "Settings page indicator").general.y, 48);
});

test("derives safe positions from altered authored tile dimensions", () => {
    const authored = readJson("dashboards/editable/02-settings.mzdash");
    for (const widget of authored.children[0].children) {
        if (/^Tile [1-6] label$/.test(widget.name) || /^Tile [1-6] value$/.test(widget.name)) {
            widget.general.width = 230;
        }
        if (/^Tile [1-6] accent$/.test(widget.name)) {
            widget.general.width = 50;
            widget.general.x += 25;
        }
    }
    const generated = expectedLayout(JSON.stringify(authored), labels);
    const screen = generated.children[0];
    const { MozaDash } = loadLibrary();
    for (let count = 1; count <= 6; count++) {
        const packet = dataWithFrame(frameFor(MozaDash, count));
        const boxes = assertTileGeometry(screen, packet, count);
        if (count <= 3) assert.equal((boxes[0].left + boxes.at(-1).right) / 2, screen.general.width / 2);
        if (count === 5) assert.equal(boxes[3].left + boxes[4].right, screen.general.width);
    }

    const offsetAccent = readJson("dashboards/editable/02-settings.mzdash");
    for (const widget of offsetAccent.children[0].children) {
        if (/^Tile [1-6] accent$/.test(widget.name)) {
            widget.general.width = 50;
            widget.general.x += 25;
        }
    }
    const offsetScreen = expectedLayout(JSON.stringify(offsetAccent), labels).children[0];
    for (let count = 1; count <= 6; count++) {
        const packet = dataWithFrame(frameFor(MozaDash, count));
        const boxes = assertTileGeometry(offsetScreen, packet, count);
        for (let slot = 0; slot < count; slot++) {
            const accent = tileWidgets(offsetScreen, slot).accent;
            assert.equal(evaluate(accent, "general.x", packet), boxes[slot].left);
            assert.equal(evaluate(accent, "general.width", packet), boxes[slot].right - boxes[slot].left);
        }
    }

    const tooWide = readJson("dashboards/editable/02-settings.mzdash");
    for (const widget of tooWide.children[0].children) {
        if (/^Tile [1-6] label$/.test(widget.name)) widget.general.width = 300;
    }
    assert.throws(() => expectedLayout(JSON.stringify(tooWide), labels),
        /Authored Settings tile geometry cannot fit \d controls within 780x248/);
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
        assertTileGeometry(settingScreen, packet, 3);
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
    assert.equal(evaluate(tileWidgets(settingScreen, 0).label, "general.visible", packet), true);
    assert.equal(evaluate(tileWidgets(settingScreen, 0).label, "text.text", packet), "Brake Bias");
    assert.equal(evaluate(tileWidgets(settingScreen, 0).value, "text.text", packet), "55.0%");
});

test("renders a two-decimal Brake Bias packet as valid Settings data", () => {
    const packet = dataWithFrame(encodedFrame([encodedRecord("B", "55.24%")]));
    const status = settingScreen.children.find((widget) => widget.name === "Settings unavailable");
    assert.equal(evaluate(status, "text.text", packet), "");
    assert.equal(evaluate(tileWidgets(settingScreen, 0).value, "text.text", packet), "55.24%");
});

test("clears empty and malformed frames, marks unavailable values, and decodes tile accents", () => {
    const { MozaDash } = loadLibrary(libraryConfig.replace("#E8B760", "#12E7FF"));
    const status = settingScreen.children.find((widget) => widget.name === "Settings unavailable");
    for (const frame of ["MS1", "MS100B55.0%   A   0???"]) {
        const packet = dataWithFrame(frame);
        assert.equal(evaluate(status, "text.text", packet), "SETTINGS UNAVAILABLE");
        for (let slot = 0; slot < 6; slot++) assert.equal(evaluate(tileWidgets(settingScreen, slot).label, "general.visible", packet), false);
    }
    const data = valuesFor();
    const prop = (name) => name === "DataCorePlugin.GameRunning" ? true : name === "DataCorePlugin.GameName" ?
        "Other Sim" : data[name.replace("DataCorePlugin.GameData.", "")];
    const state = {};
    let frame = MozaDash.settingsFrame(state, prop, 0);
    assert.equal(evaluate(tileWidgets(settingScreen, 0).accent, "general.backgroundColor", dataWithFrame(frame)), "#12E7FF");
    data.TC_B = null;
    frame = MozaDash.settingsFrame(state, prop, 1);
    const packet = dataWithFrame(frame);
    assert.equal(evaluate(tileWidgets(settingScreen, 5).label, "general.visible", packet), true);
    assert.equal(evaluate(tileWidgets(settingScreen, 5).value, "text.text", packet), "—");
    assert.equal(evaluate(status, "text.text", packet), "");
});

test("rejects duplicate and impossible setting records while preserving valid boundaries", () => {
    const status = settingScreen.children.find((widget) => widget.name === "Settings unavailable");
    const valid = encodedFrame([
        encodedRecord("B", "10.0%"), encodedRecord("A", "99"), encodedRecord("T", "OFF"),
        encodedRecord("M", "0"), encodedRecord("E", "99"), encodedRecord("S", "")
    ]);
    const validPacket = dataWithFrame(valid);
    assert.equal(evaluate(status, "text.text", validPacket), "");
    assert.deepEqual(Array.from({ length: 6 }, (_, slot) => evaluate(tileWidgets(settingScreen, slot).value, "text.text", validPacket)),
        ["10.0%", "99", "OFF", "0", "99", "—"]);

    const upperBrakeBias = dataWithFrame(encodedFrame([
        encodedRecord("B", "90.0%")
    ]));
    assert.equal(evaluate(tileWidgets(settingScreen, 0).value, "text.text", upperBrakeBias), "90.0%");

    const brake = encodedRecord("B", "55.0%");
    const invalidFrames = [
        encodedFrame([brake, brake]),
        encodedFrame([encodedRecord("B", "99999999")]),
        encodedFrame([encodedRecord("A", "100")]),
        encodedFrame([encodedRecord("B", "9.9%")])
    ];
    for (const frame of invalidFrames) {
        const packet = dataWithFrame(frame);
        assert.equal(evaluate(status, "text.text", packet), "SETTINGS UNAVAILABLE");
        for (let slot = 0; slot < 6; slot++) {
            assert.equal(evaluate(tileWidgets(settingScreen, slot).label, "general.visible", packet), false);
        }
    }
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
    const captured = { ...values, SessionTypeName: `Race~${notice}` };
    const settingsBackdrop = settingScreen.children.find((widget) => widget.name === "Setting change backdrop");
    const settingsHeading = settingScreen.children.find((widget) => widget.name === "Setting change heading");
    const settingsNotice = settingScreen.children.find((widget) => widget.name === "Setting change notice");
    assert.equal(evaluate(settingsBackdrop, "general.backgroundColor", captured), "#12E7FF");
    assert.equal(evaluate(settingsHeading, "text.text", captured), "Brake Bias");
    assert.equal(evaluate(settingsNotice, "text.text", captured), "56.2%");
    const expired = { ...captured, SessionTypeName: "Race~" };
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

test("shares the session and lap header formatter across all dashboards", () => {
    const names = ["01-race", "02-settings", "03-qualy"];
    const screens = names.map((name) => readJson(`dashboards/editable/${name}.mzdash`).children[0].children);
    const bindings = screens.map((widgets) => widgets
        .find((widget) => widget.name === "Session time").binding["text.text"].methods[0]);
    assert.ok(bindings.every((binding) => binding === 'Telemetry.get("v1/gameData/SessionTypeName").value'));
    const rawNames = JSON.stringify(names.map((name) => readJson(`dashboards/editable/${name}.mzdash`)))
        .match(/Telemetry\.get\("([^"]+)"\)/g) || [];
    assert.ok(rawNames.every((call) => call.startsWith('Telemetry.get("v1/gameData/')));
    const raceWidgets = screens[0];
    assert.equal(evaluate(raceWidgets.find((widget) => widget.name === "Session time"), "text.text",
        { SessionTypeName: "Brake Bias|56.0%|#E8B760", SessionTimeLeft: 125 }), "2:05.000");
    assert.equal(evaluate(raceWidgets.find((widget) => widget.name === "Setting change heading"), "text.text",
        { SessionTypeName: "Brake Bias|56.0%|#E8B760" }), "Brake Bias");
    assert.equal(evaluate(raceWidgets.find((widget) => widget.name === "Setting change notice"), "text.text",
        { SessionTypeName: "Brake Bias|56.0%|#E8B760" }), "56.0%");
    assert.equal(evaluate(raceWidgets.find((widget) => widget.name === "Setting change backdrop"),
        "general.backgroundColor", { SessionTypeName: "Brake Bias|56.0%|#E8B760" }), "#E8B760");
});

test("profile mapping reads raw SimHub inputs and formats overall P1 session laps", () => {
    const profile = readJson("dashboards/profiles/iRacing-MOZA-Dashboards.shmozawheel");
    const formula = profile.ChannelMappings["wheel:MOZA Race"]["v1/gameData/SessionTypeName"];
    assert.match(formula, /^js:return /);
    assert.match(formula, /CarIdxPosition/);
    assert.match(formula, /settingNotice\(root, prop, now\)/);
    for (const dashboard of ["wheel:MOZA Race", "wheel:MOZA Settings", "wheel:MOZA Qualy"]) {
        assert.equal(profile.ChannelMappings[dashboard]["v1/gameData/SessionTypeName"], formula);
    }
    const settingsFrame = profile.ChannelMappings["wheel:MOZA Settings"]["v1/gameData/CarModel"];
    assert.match(settingsFrame, /return MozaDash\.settingsFrame\(root, \$prop\);/);
    assert.equal(profile.ChannelMappings["wheel:MOZA Race"]["v1/gameData/CarModel"], undefined);
    assert.equal(profile.ChannelMappings["wheel:MOZA Qualy"]["v1/gameData/CarModel"], undefined);
    const state = {};
    function render(extra, now = 5000, session = "Race", rootState = state) {
        const data = { "DataCorePlugin.GameData.SessionTimeLeft": 60, "DataCorePlugin.GameData.CompletedLaps": 4,
            "DataCorePlugin.GameData.TotalLaps": 0, "DataCorePlugin.GameData.SessionTypeName": session,
            "DataCorePlugin.GameRunning": true, "DataCorePlugin.GameData.IsSessionRestart": false,
            "DataCorePlugin.GameData.BrakeBias": 55, ...extra };
        const context = vm.createContext({ root: rootState, $prop: (name) => data[name], Date: { now: () => now } });
        return vm.runInContext(formula.slice("js:return ".length), context);
    }
    const raw = "DataCorePlugin.GameRawData.Telemetry.";
    const leader = { [raw + "CarIdxPosition"]: [2, 1, 3], [raw + "CarIdxClassPosition"]: [1, 2, 1],
        [raw + "CarIdxLapCompleted"]: [9, 10, 8],
        [raw + "CarIdxLapDistPct"]: [50, 25, 70], [raw + "CarIdxLastLapTime"]: [90, 100, 80] };
    assert.equal(render(leader), "4/10.9 laps~");
    assert.equal(render({ ...leader, "DataCorePlugin.GameData.TotalLaps": 16 }), "4/10.9 laps~");
    assert.equal(render({ ...leader, [raw + "SessionLapsTotal"]: 16 }), "4/16 laps~");
    assert.equal(render({ ...leader, [raw + "SessionLapsTotal"]: 0,
        "DataCorePlugin.GameData.TotalLaps": 16 }), "4/10.9 laps~");
    assert.equal(render({ ...leader, [raw + "CarIdxPosition"]: [1, 2, 3] }), "4/10.2 laps~");
    assert.equal(render({ ...leader, [raw + "CarIdxPosition"]: [] }), "1:00.000~");
    assert.equal(render({ ...leader, [raw + "CarIdxLastLapTime"]: [90, 0, 80] }), "4/10.9 laps~");
    assert.equal(render({ ...leader, [raw + "CarIdxLastLapTime"]: [90, 0, 80] }, 5000, "Race", {}),
        "1:00.000~");
    assert.equal(render({ ...leader, [raw + "CarIdxLapDistPct"]: [50, 200, 70] }), "1:00.000~");
    assert.equal(render({}, 0), "1:00.000~");
    assert.equal(render(leader, 5000, "Practice"), "1:00.000~");
    assert.equal(render(leader, 5001), "4/10.9 laps~");
    const changed = { ...leader, "DataCorePlugin.GameData.BrakeBias": 56.24 };
    assert.equal(render(changed, 5002), "4/10.9 laps~Brake Bias|56.24%|#E8B760");
    assert.equal(render(changed, 10003), "1:00.000~");
    assert.equal(render({ "DataCorePlugin.GameData.SessionTimeLeft": "00:05:00" }, 0, "Practice", {}),
        "5:00.000~");
    assert.equal(render({ "DataCorePlugin.GameData.SessionTimeLeft": { TotalSeconds: 300 } }, 0, "Practice", {}),
        "5:00.000~");
});

test("generated wheel profile resolves a reviewed archive alias through CarModel", () => {
    const profile = readJson("dashboards/profiles/iRacing-MOZA-Dashboards.shmozawheel");
    const formula = profile.ChannelMappings["wheel:MOZA Settings"]["v1/gameData/CarModel"];
    const values = {
        "DataCorePlugin.GameRunning": true,
        "DataCorePlugin.GameName": "iRacing",
        "DataCorePlugin.GameData.CarId": "",
        "DataCorePlugin.GameData.CarModel": "BMW M Hybrid V8 Evo",
        "DataCorePlugin.GameData.TrackId": "spa",
        "DataCorePlugin.GameData.SessionTypeName": "Race",
        "DataCorePlugin.GameData.IsSessionRestart": false,
        "DataCorePlugin.GameData.BrakeBias": 55,
        "DataCorePlugin.GameData.ABSLevel": 2,
        "DataCorePlugin.GameData.TCLevel": 3,
        "DataCorePlugin.GameData.ECUMap": 4,
        "DataCorePlugin.GameData.EngineBrake": 5,
        "DataCorePlugin.GameData.TC_B": 6
    };
    const context = vm.createContext({ root: {}, $prop: (name) => values[name] });
    const frame = vm.runInContext(formula.slice("js:return ".length), context);
    const codes = [];
    for (let offset = 5; offset < frame.length; offset += 13) codes.push(frame[offset]);
    assert.equal(codes.join(""), "BT");
});

test("tracks recent overall-leader laps by session and skips an observed pit lap", () => {
    const profile = readJson("dashboards/profiles/iRacing-MOZA-Dashboards.shmozawheel");
    const formula = profile.ChannelMappings["wheel:MOZA Race"]["v1/gameData/SessionTypeName"];
    const root = {};
    const raw = "DataCorePlugin.GameRawData.Telemetry.";
    function render(extra, now = 5000) {
        const data = { "DataCorePlugin.GameData.SessionTimeLeft": 300,
            "DataCorePlugin.GameData.CompletedLaps": 4, "DataCorePlugin.GameData.TotalLaps": 0,
            "DataCorePlugin.GameData.SessionTypeName": "Race", "DataCorePlugin.GameName": "iRacing",
            "DataCorePlugin.GameData.CarId": "dallarap217", "DataCorePlugin.GameData.TrackId": "spa",
            "DataCorePlugin.GameData.IsSessionRestart": false, "DataCorePlugin.GameRunning": true,
            [raw + "CarIdxPosition"]: [1, 2], [raw + "CarIdxLapCompleted"]: [10, 8],
            [raw + "CarIdxLapDistPct"]: [50, 30], [raw + "CarIdxLastLapTime"]: [100, 90],
            [raw + "CarIdxOnPitRoad"]: [false, false], ...extra };
        const context = vm.createContext({ root, $prop: (name) => data[name], Date: { now: () => now } });
        return vm.runInContext(formula.slice("js:return ".length), context);
    }

    assert.equal(render({}), "4/13.5 laps~");
    assert.equal(render({ [raw + "CarIdxLapCompleted"]: [11, 8], [raw + "CarIdxLastLapTime"]: [120, 90] }, 5001),
        "4/14.2 laps~");
    assert.equal(render({ [raw + "CarIdxLapCompleted"]: [11, 8], [raw + "CarIdxOnPitRoad"]: [true, false] }, 5002),
        "5:00.000~");
    assert.equal(render({ [raw + "CarIdxLapCompleted"]: [12, 8], [raw + "CarIdxLastLapTime"]: [50, 90],
        [raw + "CarIdxOnPitRoad"]: [false, false] }, 5003), "4/15.2 laps~");
    assert.equal(render({ [raw + "CarIdxLapCompleted"]: [13, 8], [raw + "CarIdxLastLapTime"]: [90, 90] }, 5004),
        "4/16.4 laps~");
    assert.equal(render({ "DataCorePlugin.GameData.SessionTypeName": "Practice",
        [raw + "CarIdxPosition"]: undefined, [raw + "CarIdxLapCompleted"]: undefined,
        [raw + "CarIdxLapDistPct"]: undefined, [raw + "CarIdxLastLapTime"]: undefined }, 5005), "5:00.000~");
    assert.equal(render({ [raw + "CarIdxLapCompleted"]: [13, 8], [raw + "CarIdxLastLapTime"]: [200, 90] }, 5006),
        "4/15 laps~");
    assert.equal(render({ "DataCorePlugin.GameData.IsSessionRestart": true,
        [raw + "CarIdxLapCompleted"]: [13, 8], [raw + "CarIdxLastLapTime"]: [90, 90] }, 5007), "4/16.8 laps~");
});
