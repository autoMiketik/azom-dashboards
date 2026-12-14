const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const extensions = path.join(__dirname, "../dashboards/JavascriptExtensions");
const library = fs.readFileSync(path.join(extensions, "MozaDash.js"), "utf8");
const palette = fs.readFileSync(path.join(extensions, "MozaDashConfig.js"), "utf8");
const codes = "BATMES";
const defaults = ["#E8B760", "#67C8C1", "#B5A1EC", "#7DA8EA", "#E59BAA", "#B6C77B"];
const sharedValues = { BrakeBias: 0.55, ABSLevel: 2, TCLevel: 3, ECUMap: 4, EngineBrake: 5, TC_B: 6 };

function load({ config, configFirst = false, synthetic = "" } = {}) {
    const context = vm.createContext({});
    const run = (source, filename) => vm.runInContext(source, context, { filename });
    if (configFirst && config !== undefined) run(config, "MozaDashConfig.js");
    // Exercise the production detector and pager with fixture-only controls and sources.
    const marker = "    return {\n        version: version,";
    if (synthetic) assert.ok(library.includes(marker));
    run(library.replace(marker, () => synthetic + marker), "MozaDash.js");
    if (!configFirst && config !== undefined) run(config, "MozaDashConfig.js");
    return context;
}

function telemetry({ game = "iRacing", running = true, ...data } = {}) {
    const values = { CarId: "unknown", TrackId: "spa", SessionTypeName: "Race", ...data };
    const prop = (name) => {
        if (name === "DataCorePlugin.GameRunning") return running;
        if (name === "DataCorePlugin.GameName") return game;
        const prefix = "DataCorePlugin.GameData.";
        assert.ok(name.startsWith(prefix), name);
        return values[name.slice(prefix.length)];
    };
    return { values, prop, setGame: (value) => { game = value; }, setRunning: (value) => { running = value; } };
}

function decode(frame) {
    assert.match(frame, /^MS1(?:[A-Z0-9]{2}(?:[A-Z0-9][\x20-\x7E]{8}[A-Za-z0-9_-]{4}){1,6})?$/);
    const records = [];
    for (let offset = 5; offset < frame.length; offset += 13) {
        records.push({
            code: frame[offset],
            value: frame.slice(offset + 1, offset + 9).trimEnd(),
            color: "#" + Buffer.from(frame.slice(offset + 9, offset + 13), "base64url").toString("hex").toUpperCase()
        });
    }
    return { page: parseInt(frame[3], 36), lastPage: parseInt(frame[4], 36), records };
}

function recordCodes(frame) {
    return decode(frame).records.map(({ code }) => code).join("");
}

function withExtraControls(count, config) {
    const extraCodes = "CDFGHIJ".slice(0, count);
    const synthetic = `
    "${extraCodes}".split("").forEach(function (code) {
        controls[code] = { label: "Fixture " + code, color: "#FFFFFF",
            sources: [gameData + "Fixture" + code], display: discreteMode };
    });
    sharedProfile.order += "${extraCodes}";
`;
    const { MozaDash } = load({ synthetic, config });
    const fixtureValues = Object.fromEntries([...extraCodes].map((code, i) => ["Fixture" + code, i]));
    return { MozaDash, ...telemetry({ ...sharedValues, ...fixtureValues }) };
}

test("offline simulation loads the public globals in either order and returns independent label copies", () => {
    for (const options of [{}, { config: palette }, { config: palette, configFirst: true }]) {
        const { MozaDash } = load(options);
        assert.equal(MozaDash.version(), "MozaDash 1");
        const labels = MozaDash.settingLabels();
        assert.deepEqual({ ...labels }, {
            B: "Brake Bias", A: "ABS", T: "Traction Control",
            M: "Engine Map", E: "Engine Braking", S: "TC 2"
        });
        labels.B = "Changed";
        assert.equal(MozaDash.settingLabels().B, "Brake Bias");
        const { prop } = telemetry(sharedValues);
        assert.deepEqual(decode(MozaDash.settingsFrame({}, prop, 0)).records.map(({ color }) => color), defaults);
    }
});

test("produces one to six ordered tiles, with an 83-byte maximum and an empty frame", () => {
    const { MozaDash } = load();
    assert.equal(MozaDash.settingsFrame({}, telemetry().prop, 0), "MS1");
    assert.equal(MozaDash.settingsFrame({}, telemetry({ ...sharedValues, running: false }).prop, 0), "MS1");
    for (let count = 1; count <= 6; count++) {
        const { prop } = telemetry(Object.fromEntries(Object.entries(sharedValues).slice(0, count)));
        const frame = MozaDash.settingsFrame({}, prop, 0);
        assert.equal(frame.slice(0, 5), "MS100");
        assert.equal(recordCodes(frame), codes.slice(0, count));
        assert.equal(Buffer.byteLength(frame, "ascii"), 5 + 13 * count);
        assert.equal(frame.slice(5, 14), "B55.0%   ");
    }
});

test("uses exact iRacing IDs or documented aliases and keeps other cars on shared controls", () => {
    const { MozaDash } = load();
    const cases = [
        [{ CarId: " AudiR18 " }, "B"],
        [{ CarId: "Porsche 919" }, "B"],
        [{ CarId: "DallaraP217" }, "BT"],
        [{ CarId: "", CarModel: " HPD   ARX-01c " }, "BT"],
        [{ CarId: "LigierJSP320" }, "BT"],
        [{ CarId: "acuraarx06gtp" }, "BT"],
        [{ CarId: "bmwlmdh" }, "BT"],
        [{ CarId: "", CarModel: "Cadillac V-Series.R" }, "BT"],
        [{ CarId: "porsche963gtp" }, "BT"],
        [{ CarId: "ferrari499p" }, "BT"],
        [{ CarId: "", CarModel: "Aston Martin Valkyrie AMR-LMH" }, "B"],
        [{ CarId: "dallarap217-suffix" }, codes],
        [{ CarId: "unknown", CarModel: "Aston Martin Valkyrie AMR-LMH" }, codes],
        [{ CarId: "", CarModel: "Aston Martin Valkyrie AMR-LMH Extra" }, codes],
        [{ CarId: "mercedesw13" }, codes],
        [{ CarId: "dallarair18" }, codes],
        [{ CarId: "dallarap217", game: "Other Sim" }, codes]
    ];
    for (const [car, expected] of cases) {
        const { prop } = telemetry({ ...sharedValues, ...car, dcThrottleShape: 2, BrakeMigration: -2 });
        assert.equal(recordCodes(MozaDash.settingsFrame({}, prop, 0)), expected, JSON.stringify(car));
    }
});

test("keeps all 37 reviewed Phase 1 identities on their approved Settings order and six sources", () => {
    const { MozaDash } = load();
    const cases = [
        ["Acura ARX-06 GTP", "acuraarx06gtp", "BT"],
        ["Audi R18", "audir18", "B"],
        ["BMW M Hybrid V8", "bmwlmdh", "BT"],
        ["Cadillac V-Series.R GTP", "cadillacvseriesgtp", "BT"],
        ["Dallara P217", "dallarap217", "BT"],
        ["Ferrari 499P", "ferrari499p", "BT"],
        ["HPD ARX-01c", "hpdarx01c", "BT"],
        ["Ligier JS P320", "ligierjsp320", "BT"],
        ["Porsche 919", "porsche919", "B"],
        ["Porsche 963 GTP", "porsche963gtp", "BT"],
        ["Aston Martin Valkyrie AMR-LMH", "", "B"],
        ["Formula Vee - Conqueror", "formulavee", codes],
        ["Formula Vee - Sabre", "formulavee", codes],
        ["Formula Vee - Classic", "formulavee", codes],
        ["Dallara IL-15", "dallarail15", codes],
        ["Super Formula Lights", "superformulalights324", codes],
        ["Super Formula SF23 - Honda", "superformulasf23/honda", codes],
        ["Super Formula SF23 - Toyota", "superformulasf23/toyota", codes],
        ["Ray FF1600", "raygr22", codes],
        ["Mercedes-AMG W13 E Performance", "mercedesw13", codes],
        ["Mercedes-AMG W12 E Performance", "mercedesw12", codes],
        ["Indy Pro 2000 PM-18", "indypropm18", codes],
        ["FIA F4", "formulair04", codes],
        ["Dallara iR-01", "dallarair01", codes],
        ["USF 2000", "usf2000usf17", codes],
        ["McLaren MP4-30", "mclarenmp430", codes],
        ["Williams FW31", "williamsfw31", codes],
        ["Dallara IR18", "dallarair18", codes],
        ["Formula Renault 3.5", "formularenault35", codes],
        ["Dallara F3", "dallaraf3", codes],
        ["Formula Renault 2.0", "formularenault20", codes],
        ["Pro Mazda", "formulamazda", codes],
        ["Skip Barber Formula 2000", "rt2000", codes],
        ["Lotus 49", "lotus49", codes],
        ["Lotus 79", "lotus79", codes],
        ["Dallara DW12", "dallaradw12", codes],
        ["Dallara IR-05", "dallara", codes]
    ];
    assert.equal(cases.length, 37);
    const settingNames = new Set([
        "BrakeBias", "ABSLevel", "TCLevel", "ECUMap", "EngineBrake", "TC_B"
    ]);
    const contextNames = new Set(["CarId", "CarModel", "TrackId", "SessionTypeName", "IsSessionRestart"]);
    for (const [name, token, expected] of cases) {
        const car = token ? { CarId: token } : { CarId: "", CarModel: name };
        const { prop } = telemetry({ ...sharedValues, ...car });
        const reads = [];
        const frame = MozaDash.settingsFrame({}, (property) => {
            if (property.startsWith("DataCorePlugin.GameData.")) {
                const field = property.slice("DataCorePlugin.GameData.".length);
                if (!contextNames.has(field)) reads.push(field);
            }
            return prop(property);
        }, 0);
        assert.equal(recordCodes(frame), expected, name);
        assert.deepEqual(reads, expected.split("").map((code) => ({
            B: "BrakeBias", A: "ABSLevel", T: "TCLevel", M: "ECUMap", E: "EngineBrake", S: "TC_B"
        })[code]), name);
        assert.ok(reads.every((field) => settingNames.has(field)), name);
    }
});

test("resolves reviewed archive aliases to stable CarId identities when CarId is absent", () => {
    const { MozaDash } = load();
    const cases = [
        ["BMW M Hybrid V8 Evo", "bmwlmdh", "BT"],
        ["Audi R18 LMP1", "audir18", "B"],
        ["Porsche 919 LMP1", "porsche919", "B"],
        ["HPD ARX 01c", "hpdarx01c", "BT"],
        ["Dallara P217 LMP2", "dallarap217", "BT"],
        ["Dallara IR18 INDYCAR", "dallarair18", codes],
        ["McLaren Honda MP4-30", "mclarenmp430", codes],
        ["Williams-Toyota FW31", "williamsfw31", codes],
        ["Mercedes-AMG F1 W12 E Performance", "mercedesw12", codes],
        ["Mercedes-AMG F1 W13 E Performance", "mercedesw13", codes],
        ["USF2000", "usf2000usf17", codes],
        ["Indy Pro 2000", "indypropm18", codes],
        ["Dallara IR05- Circa 2009", "dallara", codes]
    ];
    for (const [CarModel, CarId, expected] of cases) {
        const { values, prop } = telemetry({ ...sharedValues, CarId: "", CarModel, BrakeBias: 55 });
        const root = {};
        assert.equal(recordCodes(MozaDash.settingsFrame(root, prop, 0)), expected, CarModel);
        assert.equal(MozaDash.settingNotice(root, prop, 0), "", CarModel);
        values.CarId = CarId;
        values.BrakeBias = 56;
        assert.equal(recordCodes(MozaDash.settingsFrame(root, prop, 1)), expected, CarModel);
        assert.equal(MozaDash.settingNotice(root, prop, 1), "Brake Bias|56.0%|#E8B760", CarModel);
    }
    const { prop } = telemetry({ ...sharedValues, CarId: "", CarModel: " bMw   M hYbRiD v8 EvO " });
    assert.equal(recordCodes(MozaDash.settingsFrame({}, prop, 0)), "BT");
});

test("keeps SF23 identities distinct while sharing fallback and rebaselining on a car switch", () => {
    const { MozaDash } = load();
    const { values, prop } = telemetry({ ...sharedValues, CarId: "superformulasf23/honda", BrakeBias: 55 });
    const root = {};
    assert.equal(recordCodes(MozaDash.settingsFrame(root, prop, 0)), codes);
    assert.equal(MozaDash.settingNotice(root, prop, 0), "");
    values.CarId = "superformulasf23/toyota";
    values.BrakeBias = 56;
    assert.equal(recordCodes(MozaDash.settingsFrame(root, prop, 1)), codes);
    assert.equal(MozaDash.settingNotice(root, prop, 1), "");
    values.TCLevel = 4;
    assert.equal(MozaDash.settingNotice(root, prop, 2), "Traction Control|4|#B5A1EC");
});

test("validates numeric sources and preserves zero and the Ligier OFF mode", () => {
    const { MozaDash } = load();
    const { values, prop } = telemetry({ CarId: "ligierjsp320", BrakeBias: " 0.551 ", TCLevel: "0" });
    const root = {};
    assert.deepEqual(decode(MozaDash.settingsFrame(root, prop, 0)).records.map(({ value }) => value), ["55.1%", "OFF"]);
    MozaDash.settingNotice(root, prop, 0);
    values.TCLevel = 1;
    assert.equal(MozaDash.settingNotice(root, prop, 1), "Traction Control|1|#B5A1EC");
    values.TCLevel = 0;
    assert.equal(MozaDash.settingNotice(root, prop, 2), "Traction Control|OFF|#B5A1EC");

    const invalid = telemetry({ BrakeBias: 0, ABSLevel: -1, TCLevel: 0, ECUMap: 1.5, EngineBrake: true, TC_B: " " });
    const records = decode(MozaDash.settingsFrame({}, invalid.prop, 0)).records;
    assert.deepEqual(records, [{ code: "T", value: "0", color: "#B5A1EC" }]);
    for (const BrakeBias of [0.02, 1, 5, -55, 101, "0x37", false, Infinity]) {
        assert.equal(MozaDash.settingsFrame({}, telemetry({ BrakeBias }).prop, 0), "MS1");
    }
});

test("preserves Brake Bias hundredths in the Settings packet", () => {
    const { MozaDash } = load();
    const { prop } = telemetry({ BrakeBias: 55.24 });
    assert.equal(decode(MozaDash.settingsFrame({}, prop, 0)).records[0].value, "55.24%");
});

test("legacy notice formula preserves Brake Bias hundredths", () => {
    const source = fs.readFileSync(path.join(extensions, "../setting-change-notice.js"), "utf8")
        .split("\n").find((line) => line.startsWith("js:")).replace(/^js:\s*return\s*/, "");
    const values = {
        "DataCorePlugin.GameRunning": true,
        "DataCorePlugin.GameName": "iRacing",
        "DataCorePlugin.GameData.CarId": "unknown",
        "DataCorePlugin.GameData.TrackId": "spa",
        "DataCorePlugin.GameData.SessionTypeName": "Race",
        "DataCorePlugin.GameData.IsSessionRestart": false,
        "DataCorePlugin.GameData.BrakeBias": 55
    };
    const context = vm.createContext({ root: {}, $prop: (name) => values[name] });
    const evaluate = () => vm.runInContext(source, context);
    assert.equal(evaluate(), "");
    values["DataCorePlugin.GameData.BrakeBias"] = 55.24;
    assert.equal(evaluate(), "Brake Bias|55.24%|#E8B760");
});

test("legacy notice formula rejects implausible Brake Bias values", () => {
    const source = fs.readFileSync(path.join(extensions, "../setting-change-notice.js"), "utf8")
        .split("\n").find((line) => line.startsWith("js:")).replace(/^js:\s*return\s*/, "");
    const values = {
        "DataCorePlugin.GameRunning": true,
        "DataCorePlugin.GameName": "iRacing",
        "DataCorePlugin.GameData.CarId": "unknown",
        "DataCorePlugin.GameData.TrackId": "spa",
        "DataCorePlugin.GameData.SessionTypeName": "Race",
        "DataCorePlugin.GameData.IsSessionRestart": false,
        "DataCorePlugin.GameData.BrakeBias": 55
    };
    const context = vm.createContext({ root: {}, $prop: (name) => values[name] });
    const evaluate = () => vm.runInContext(source, context);
    assert.equal(evaluate(), "");
    values["DataCorePlugin.GameData.BrakeBias"] = 5;
    assert.equal(evaluate(), "");
});

test("compares displayed precision, prioritizes brake bias, and clears exactly 5000 ms after a repeat", () => {
    const { MozaDash } = load();
    const { values, prop } = telemetry(sharedValues);
    const root = {};
    assert.equal(MozaDash.settingNotice(root, prop, 0), "");
    values.BrakeBias = "55.04";
    values.TCLevel = "3";
    assert.equal(MozaDash.settingNotice(root, prop, 30), "Brake Bias|55.04%|#E8B760");
    values.BrakeBias = 55.2;
    values.ABSLevel = 3;
    assert.equal(MozaDash.settingNotice(root, prop, 50), "Brake Bias|55.2%|#E8B760");
    assert.equal(MozaDash.settingNotice(root, prop, 1000), "Brake Bias|55.2%|#E8B760");
    values.TCLevel = 4;
    assert.equal(MozaDash.settingNotice(root, prop, 2000), "Traction Control|4|#B5A1EC");
    assert.equal(MozaDash.settingNotice(root, prop, 6999), "Traction Control|4|#B5A1EC");
    assert.equal(MozaDash.settingNotice(root, prop, 7000), "");
});

test("uses the runtime clock when the mapping omits the test time", () => {
    const context = load({ config: "var MozaDashConfig = { tilesPerPage: 1, pageSeconds: 1 };" });
    const { MozaDash } = context;
    const { values, prop } = telemetry({ BrakeBias: 55, ABSLevel: 0 });
    const root = {};
    vm.runInContext("var clock = 0; Date.now = function () { return clock; };", context);
    assert.equal(MozaDash.settingNotice(root, prop), "");
    assert.equal(recordCodes(MozaDash.settingsFrame(root, prop)), "B");
    context.clock = 1000;
    assert.equal(recordCodes(MozaDash.settingsFrame(root, prop)), "A");
    values.BrakeBias = 56;
    assert.equal(MozaDash.settingNotice(root, prop), "Brake Bias|56.0%|#E8B760");
    context.clock = 6000;
    assert.equal(MozaDash.settingNotice(root, prop), "");
});

test("keeps the setting baseline when the model arrives for a prototype or shared-profile car ID", () => {
    const { MozaDash } = load();
    const cars = [
        ["dallarap217", "Dallara P217"], ["mercedesw13", "Mercedes W13"],
        ["unknown", "Aston Martin Valkyrie AMR-LMH"]
    ];
    for (const [CarId, CarModel] of cars) {
        const { values, prop } = telemetry({ CarId, BrakeBias: 55 });
        const root = {};
        assert.equal(MozaDash.settingNotice(root, prop, 0), "");
        values.CarModel = CarModel;
        values.BrakeBias = 56;
        assert.equal(MozaDash.settingNotice(root, prop, 1), "Brake Bias|56.0%|#E8B760", CarId);
    }
});

test("keeps the recognized car baseline across either model and ID arrival order", () => {
    const { MozaDash } = load();
    for (const [initial, arriving] of [
        [{ CarId: "", CarModel: "Dallara P217" }, { CarId: "dallarap217" }],
        [{ CarId: "dallarap217", CarModel: "" }, { CarModel: "Dallara P217" }]
    ]) {
        const { values, prop } = telemetry({ ...sharedValues, ...initial, BrakeBias: 55 });
        const root = {};
        assert.equal(recordCodes(MozaDash.settingsFrame(root, prop, 0)), "BT");
        assert.equal(MozaDash.settingNotice(root, prop, 0), "");
        Object.assign(values, arriving, { BrakeBias: 56 });
        assert.equal(MozaDash.settingNotice(root, prop, 1), "Brake Bias|56.0%|#E8B760");
    }
});

test("a nonempty unknown car ID ignores a conflicting recognized model", () => {
    const { MozaDash } = load();
    const { values, prop } = telemetry({ ...sharedValues, CarId: "unknown", CarModel: "Dallara P217", BrakeBias: 55 });
    const root = {};
    assert.equal(recordCodes(MozaDash.settingsFrame(root, prop, 0)), codes);
    assert.equal(MozaDash.settingNotice(root, prop, 0), "");
    values.CarModel = "Aston Martin Valkyrie AMR-LMH";
    values.BrakeBias = 56;
    assert.equal(recordCodes(MozaDash.settingsFrame(root, prop, 1)), codes);
    assert.equal(MozaDash.settingNotice(root, prop, 1), "Brake Bias|56.0%|#E8B760");
    values.CarModel = "BMW M Hybrid V8 Evo";
    values.BrakeBias = 56.2;
    assert.equal(recordCodes(MozaDash.settingsFrame(root, prop, 2)), codes);
    assert.equal(MozaDash.settingNotice(root, prop, 2), "Brake Bias|56.2%|#E8B760");
});

test("resets for car, game, track, session, restart, and newly eligible settings", () => {
    const { MozaDash } = load();
    const { values, prop, setGame, setRunning } = telemetry({ BrakeBias: 55 });
    const root = {};
    assert.equal(MozaDash.settingNotice(root, prop, 0), "");
    const resets = [
        () => { values.CarId = "dallarap217"; },
        () => { values.TrackId = "monza"; },
        () => { values.SessionTypeName = "Qualify"; },
        () => { values.IsSessionRestart = true; },
        () => { values.IsSessionRestart = false; },
        () => { setGame("Other Sim"); },
        () => { values.ABSLevel = 0; },
        (now) => {
            setRunning(false);
            assert.equal(MozaDash.settingNotice(root, prop, now), "");
            setRunning(true);
        }
    ];
    resets.forEach((reset, i) => {
        const now = i * 200;
        values.BrakeBias += 0.2;
        assert.match(MozaDash.settingNotice(root, prop, now + 1), /^Brake Bias\|/);
        reset(now + 100);
        values.BrakeBias += 0.2;
        assert.equal(MozaDash.settingNotice(root, prop, now + 101), "");
    });
});

test("resets the baseline and page when eligible codes change or reorder at the same count", () => {
    const { MozaDash } = load({
        config: "var MozaDashConfig = { tilesPerPage: 1, pageSeconds: 1 };",
        synthetic: '    iracingProfiles.push({ cars: [["fixture"]], order: "AB" });\n'
    });
    for (const [model, expected] of [["Dallara P217", "BT"], ["fixture", "AB"]]) {
        const { values, prop } = telemetry({ CarId: "", BrakeBias: 55, ABSLevel: 2 });
        const root = {};
        const frame = (now) => MozaDash.settingsFrame(root, prop, now);
        assert.equal(MozaDash.settingNotice(root, prop, 0), "");
        assert.equal(recordCodes(frame(0)), "B");
        assert.equal(recordCodes(frame(1000)), "A");
        values.CarModel = model;
        values.TCLevel = 3;
        values.BrakeBias = 56;
        assert.equal(MozaDash.settingNotice(root, prop, 1001), "");
        assert.equal(recordCodes(frame(1001)), expected[0]);
        assert.equal(recordCodes(frame(2000)), expected[0]);
        assert.equal(recordCodes(frame(2001)), expected[1]);
    }
});

test("retains unavailable tiles and rebaselines after a dropout or change of source", () => {
    const { MozaDash } = load({
        synthetic: `
    controls.Q = { label: "Fixture Offset", color: "#67C8C1",
        sources: [gameData + "Primary", gameData + "Fallback"],
        display: function (value) { return Math.abs(value) <= 100000000 ? value.toFixed(1) : null; } };
    sharedProfile.order += "Q";
`
    });
    const { values, prop } = telemetry({ BrakeBias: 55, Primary: -0.5, Fallback: 3 });
    const root = {};
    const sample = (now, expectedValue, expectedNotice) => {
        const frame = MozaDash.settingsFrame(root, prop, now);
        assert.equal(recordCodes(frame), "BQ");
        assert.equal(decode(frame).records[1].value, expectedValue);
        assert.equal(MozaDash.settingNotice(root, prop, now), expectedNotice);
    };

    sample(0, "-0.5", "");
    values.Primary = 0;
    sample(1, "0.0", "Fixture Offset|0.0|#67C8C1");
    values.Primary = null;
    sample(2, "3.0", "");
    values.Fallback = 2;
    sample(3, "2.0", "Fixture Offset|2.0|#67C8C1");
    values.Fallback = undefined;
    sample(4, "", "");
    values.Primary = -1;
    sample(5, "-1.0", "");
    values.Primary = -2;
    sample(6, "-2.0", "Fixture Offset|-2.0|#67C8C1");
    values.Primary = 100000000;
    sample(7, "", "");
    values.Primary = 1;
    sample(8, "1.0", "");
});

test("rotates through seven and thirteen controls and advances only once after a long gap", () => {
    for (const [extras, expected] of [[1, [codes, "C"]], [7, [codes, "CDFGHI", "J"]]]) {
        const { MozaDash, prop } = withExtraControls(extras);
        const root = {};
        const check = (now, page) => {
            const frame = MozaDash.settingsFrame(root, prop, now);
            assert.equal(recordCodes(frame), expected[page]);
            assert.equal(decode(frame).page, page);
            assert.equal(decode(frame).lastPage, expected.length - 1);
        };
        check(0, 0);
        check(7999, 0);
        check(8000, 1);
        check(80000, 2 % expected.length);
        check(87999, 2 % expected.length);
        check(88000, 3 % expected.length);
    }
});

test("paginates thirteen controls at every valid tilesPerPage setting", () => {
    const order = codes + "CDFGHIJ";
    for (let tiles = 1; tiles <= 6; tiles++) {
        const config = `var MozaDashConfig = { tilesPerPage: ${tiles} };`;
        const { MozaDash, prop } = withExtraControls(7, config);
        const root = {};
        const check = (now, page) => {
            const frame = MozaDash.settingsFrame(root, prop, now);
            const { page: framePage, lastPage } = decode(frame);
            assert.equal(recordCodes(frame), order.slice(page * tiles, (page + 1) * tiles));
            assert.equal(framePage, page);
            assert.equal(lastPage, Math.ceil(order.length / tiles) - 1);
        };
        check(0, 0);
        check(7999, 0);
        check(8000, 1);
    }
});

test("uses custom page settings, pins a changed hidden page, and gives it a full interval after the hold", () => {
    const config = "var MozaDashConfig = { tilesPerPage: 3, pageSeconds: 2 };";
    const { MozaDash, prop, values } = withExtraControls(1, config);
    const root = {};
    const frame = (now) => MozaDash.settingsFrame(root, prop, now);
    const notice = (now) => MozaDash.settingNotice(root, prop, now);

    assert.equal(recordCodes(frame(0)), "BAT");
    assert.equal(notice(0), "");
    assert.equal(recordCodes(frame(1999)), "BAT");
    assert.equal(recordCodes(frame(2000)), "MES");
    values.FixtureC = 1;
    assert.equal(recordCodes(frame(2100)), "C");
    assert.equal(notice(2100), "Fixture C|1|#FFFFFF");
    values.FixtureC = 2;
    assert.equal(recordCodes(frame(3000)), "C");
    assert.equal(notice(3000), "Fixture C|2|#FFFFFF");
    values.FixtureC = null;
    assert.equal(recordCodes(frame(7000)), "C");
    assert.equal(decode(frame(7000)).records[0].value, "");
    assert.equal(notice(7000), "");
    assert.equal(recordCodes(frame(8000)), "C");
    assert.equal(recordCodes(frame(9999)), "C");
    assert.equal(recordCodes(frame(10000)), "BAT");
    assert.equal(recordCodes(frame(12000)), "MES");
    values.TrackId = "monza";
    assert.equal(recordCodes(frame(12001)), "BAT");
});

test("starts the post-hold interval on the first resumed Settings frame", () => {
    const { MozaDash, prop, values } = withExtraControls(1,
        "var MozaDashConfig = { tilesPerPage: 3, pageSeconds: 2 };");
    const root = {};
    const frame = (now) => MozaDash.settingsFrame(root, prop, now);
    assert.equal(recordCodes(frame(0)), "BAT");
    values.FixtureC = 1;
    assert.equal(recordCodes(frame(100)), "C");

    assert.equal(recordCodes(frame(5200)), "C");
    assert.equal(recordCodes(frame(7199)), "C");
    assert.equal(recordCodes(frame(7200)), "BAT");
});

for (const dropout of [false, true]) {
    test(`keeps the ${dropout ? "unavailable" : "changed"} setting pinned through resizing, the hold, and a full interval`, () => {
        const config = "var MozaDashConfig = { tilesPerPage: 1, pageSeconds: 2 };";
        const context = load({ config });
        const { MozaDash } = context;
        const { values, prop } = telemetry(sharedValues);
        const root = {};
        const frame = (now) => MozaDash.settingsFrame(root, prop, now);
        const notice = (now) => MozaDash.settingNotice(root, prop, now);
        assert.equal(notice(0), "");
        for (let page = 0; page < codes.length; page++) {
            assert.equal(recordCodes(frame(2000 * page)), codes[page]);
        }

        values.TC_B = 7;
        assert.deepEqual(decode(frame(10100)), {
            page: 5, lastPage: 5, records: [{ code: "S", value: "7", color: defaults[5] }]
        });
        assert.equal(notice(10100), "TC 2|7|" + defaults[5]);
        if (dropout) {
            values.TC_B = null;
            assert.equal(notice(11000), "");
            assert.equal(recordCodes(frame(11000)), "S");
        }
        context.MozaDashConfig.tilesPerPage = 2;
        for (const now of [12000, 15099, 15100, 17099]) {
            assert.deepEqual(decode(frame(now)), {
                page: 2, lastPage: 2, records: [
                    { code: "E", value: "5", color: defaults[4] },
                    { code: "S", value: dropout ? "" : "7", color: defaults[5] }
                ]
            });
        }
        assert.equal(recordCodes(frame(17100)), "BA");
    });
}

test("resets the page and timer when a new setting becomes eligible", () => {
    const { MozaDash } = load({ config: "var MozaDashConfig = { tilesPerPage: 1, pageSeconds: 1 };" });
    const { values, prop } = telemetry({ BrakeBias: 55, ABSLevel: 1 });
    const root = {};
    assert.equal(recordCodes(MozaDash.settingsFrame(root, prop, 0)), "B");
    assert.equal(recordCodes(MozaDash.settingsFrame(root, prop, 1000)), "A");
    values.TCLevel = 0;
    values.ABSLevel = 2;
    assert.equal(recordCodes(MozaDash.settingsFrame(root, prop, 1001)), "B");
    assert.equal(recordCodes(MozaDash.settingsFrame(root, prop, 2000)), "B");
    assert.equal(recordCodes(MozaDash.settingsFrame(root, prop, 2001)), "A");
});

test("uses uppercase base-36 page digits when one-tile pages exceed ten", () => {
    const { MozaDash, prop } = withExtraControls(7, "var MozaDashConfig = { tilesPerPage: 1, pageSeconds: 1 };");
    const root = {};
    for (let page = 0; page <= 12; page++) {
        const frame = MozaDash.settingsFrame(root, prop, 1000 * page);
        assert.equal(frame.slice(0, 5), "MS1" + "0123456789ABC"[page] + "C");
    }
    assert.equal(MozaDash.settingsFrame(root, prop, 13000).slice(0, 5), "MS10C");
});

test("falls back per config entry and uses the same accepted accent in both packets", () => {
    const { MozaDash } = load({ config: `
var MozaDashConfig = {
    tilesPerPage: 7, pageSeconds: 1.5,
    colors: { brakeBias: "#12e7ff", abs: "#222222", engineMap: "#fff", tc2: "#ffdd00" }
};` });
    const { prop, values } = telemetry(sharedValues);
    const root = {};
    assert.equal(MozaDash.settingNotice(root, prop, 0), "");
    values.BrakeBias = 56;
    const records = decode(MozaDash.settingsFrame(root, prop, 1)).records;
    assert.deepEqual(records.map(({ color }) => color),
        ["#12E7FF", defaults[1], defaults[2], defaults[3], defaults[4], "#FFDD00"]);
    assert.equal(MozaDash.settingNotice(root, prop, 1), "Brake Bias|56.0%|" + records[0].color);

    const { MozaDash: nullConfig } = load({ config: "var MozaDashConfig = null;" });
    assert.deepEqual(decode(nullConfig.settingsFrame({}, prop, 0)).records.map(({ color }) => color), defaults);

    const overflow = withExtraControls(1, "var MozaDashConfig = { tilesPerPage: 0, pageSeconds: 0 };");
    const frame = (now) => overflow.MozaDash.settingsFrame(root, overflow.prop, now);
    assert.equal(recordCodes(frame(2)), codes);
    assert.equal(recordCodes(frame(8001)), codes);
    assert.equal(recordCodes(frame(8002)), "C");
});

test("validates the sRGB contrast threshold and resolves config at evaluation time", () => {
    const script = 'var MozaDashConfig = { colors: { brakeBias: "#7b7b7b", abs: "#7c7c7c" } };';
    const context = load({ config: script, configFirst: true });
    const { MozaDash } = context;
    const { prop } = telemetry(sharedValues);
    const root = {};
    const colors = (now) => decode(MozaDash.settingsFrame(root, prop, now)).records.map(({ color }) => color);
    assert.deepEqual(colors(0).slice(0, 2), [defaults[0], "#7C7C7C"]);
    vm.runInContext('MozaDashConfig.colors.brakeBias = "#ffffff";', context);
    assert.deepEqual(colors(1).slice(0, 2), ["#FFFFFF", "#7C7C7C"]);
});
