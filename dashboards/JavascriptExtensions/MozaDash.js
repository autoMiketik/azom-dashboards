// SimHub global extension for the MOZA Settings page and change overlay.
var MozaDash = (function () {
    "use strict";

    var gameData = "DataCorePlugin.GameData.";
    var durationMs = 5000;
    var framePrefix = "MS1";
    var colorAlphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

    // Codes are part of the MS1 packet contract. Keep them stable when editing the palette.
    var controls = {
        B: { label: "Brake Bias", colorKey: "brakeBias", color: "#E8B760",
            sources: [gameData + "BrakeBias"], display: brakeBias },
        A: { label: "ABS", colorKey: "abs", color: "#67C8C1",
            sources: [gameData + "ABSLevel"], display: discreteMode },
        T: { label: "Traction Control", colorKey: "tractionControl", color: "#B5A1EC",
            sources: [gameData + "TCLevel"], display: tractionControl },
        M: { label: "Engine Map", colorKey: "engineMap", color: "#7DA8EA",
            sources: [gameData + "ECUMap"], display: discreteMode },
        E: { label: "Engine Braking", colorKey: "engineBraking", color: "#E59BAA",
            sources: [gameData + "EngineBrake"], display: discreteMode },
        S: { label: "TC 2", colorKey: "tc2", color: "#B6C77B",
            sources: [gameData + "TC_B"], display: discreteMode }
    };

    // Reviewed Phase 1 identity aliases affect car selection only; they do not add sources.
    var iracingProfiles = [
        { cars: [["audir18", "audi r18", "audi r18 lmp1"],
            ["porsche919", "porsche 919", "porsche 919 lmp1"]], order: "B" },
        { cars: [["dallarap217", "dallara p217", "dallara p217 lmp2"],
            ["hpdarx01c", "hpd arx-01c", "hpd arx 01c"],
            ["acuraarx06gtp", "acura arx-06"], ["bmwlmdh", "bmw m hybrid v8", "bmw m hybrid v8 evo"],
            ["cadillacvseriesgtp", "cadillac v-series.r"], ["porsche963gtp", "porsche 963"],
            ["ferrari499p", "ferrari 499p"]], order: "BT" },
        { cars: [["ligierjsp320", "ligier js p320"]], order: "BT", zeroTcIsOff: true },
        { cars: [["aston martin valkyrie amr-lmh"]], order: "B" },
        { cars: [["dallarair18", "dallara ir18 indycar"],
            ["mclarenmp430", "mclaren honda mp4-30"], ["williamsfw31", "williams-toyota fw31"],
            ["mercedesw12", "mercedes-amg f1 w12 e performance"],
            ["mercedesw13", "mercedes-amg f1 w13 e performance"],
            ["usf2000usf17", "usf2000"], ["indypropm18", "indy pro 2000"],
            ["dallara", "dallara ir05- circa 2009"]], order: "BATMES" }
    ];
    var sharedProfile = { order: "BATMES" };

    function normalizeId(value) {
        return value == null ? "" : String(value).trim().toLowerCase().replace(/\s+/g, " ");
    }

    function recognizedCar(identifier) {
        for (var i = 0; i < iracingProfiles.length; i++) {
            var profile = iracingProfiles[i];
            for (var j = 0; j < profile.cars.length; j++) {
                var aliases = profile.cars[j];
                if (aliases.indexOf(identifier) !== -1) return { profile: profile, identity: aliases[0] };
            }
        }
        return null;
    }

    function resolveCar(game, carId, carModel) {
        if (game === "iracing") {
            var recognized = carId !== "" ? recognizedCar(carId) : recognizedCar(carModel);
            if (recognized) return recognized;
            if (carId !== "") return { profile: sharedProfile, identity: carId };
        }
        return { profile: sharedProfile, identity: carId || carModel };
    }

    function number(value) {
        if (typeof value === "string" &&
                /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value.trim())) {
            value = Number(value);
        }
        return typeof value === "number" && isFinite(value) ? value : null;
    }

    function brakeBias(value) {
        // SimHub sources can report a fraction or a front-axle percentage.
        if (value > 0 && value <= 1) value *= 100;
        // Reject implausible front-bias readings, including fraction/percent sentinels.
        return value >= 10 && value <= 90 ? value.toFixed(2).replace(/0$/, "") + "%" : null;
    }

    function discreteMode(value) {
        // Shared discrete indices are non-negative integers. Bound them to two digits.
        return value >= 0 && value <= 99 && value === Math.floor(value) ? String(value) : null;
    }

    function tractionControl(value, profile) {
        return value === 0 && profile.zeroTcIsOff ? "OFF" : discreteMode(value);
    }

    function readControl(control, prop, profile) {
        for (var i = 0; i < control.sources.length; i++) {
            var path = control.sources[i];
            var raw = number(prop(path));
            var display = raw === null ? null : control.display(raw, profile);
            if (display !== null) {
                return { source: path, value: /^[\x20-\x7B\x7D-\x7E]{1,8}$/.test(display) ? display : null };
            }
        }
        return { source: null, value: null };
    }

    function gameFlag(value) {
        return value === true || value === 1 || normalizeId(value) === "true" || value === "1";
    }

    // Both mappings run the same detector, using state scoped to their own formula.
    function update(root, key, prop, now) {
        if (!gameFlag(prop("DataCorePlugin.GameRunning"))) {
            root[key] = null;
            return null;
        }

        var game = normalizeId(prop("DataCorePlugin.GameName"));
        var carId = normalizeId(prop(gameData + "CarId"));
        var carModel = normalizeId(prop(gameData + "CarModel"));
        var car = resolveCar(game, carId, carModel);
        var profile = car.profile;
        var context = JSON.stringify([game, car.identity, normalizeId(prop(gameData + "TrackId")),
            normalizeId(prop(gameData + "SessionTypeName")), gameFlag(prop(gameData + "IsSessionRestart"))]);
        var previous = root[key];
        if (previous && previous.context !== context) previous = null;

        var readings = {};
        var codes = [];
        for (var i = 0; i < profile.order.length; i++) {
            var code = profile.order.charAt(i);
            var reading = readControl(controls[code], prop, profile);
            // A usable source admits a tile for this context. Keep its position through dropouts.
            if (reading.source !== null || (previous && previous.readings[code])) {
                codes.push(code);
                readings[code] = reading;
            }
        }

        if (!previous || codes.join("") !== previous.codes.join("")) {
            root[key] = {
                context: context, readings: readings, codes: codes,
                active: null, changedAt: null, pinnedIndex: null, page: 0, pageStartedAt: now
            };
            return root[key];
        }

        var changedIndex = null;
        for (var j = 0; j < codes.length; j++) {
            var current = readings[codes[j]];
            var prior = previous.readings[codes[j]];
            if (current.source === prior.source && current.value !== null &&
                    prior.value !== null && current.value !== prior.value) {
                changedIndex = j;
                break;
            }
        }

        if (changedIndex !== null) {
            previous.active = codes[changedIndex];
            previous.changedAt = now;
            previous.pinnedIndex = changedIndex;
            previous.postHoldStartedAt = null;
        } else if (previous.active !== null &&
                (now - previous.changedAt >= durationMs || readings[previous.active].value === null ||
                readings[previous.active].source !== previous.readings[previous.active].source)) {
            previous.active = null;
        }
        previous.readings = readings;
        return previous;
    }

    function config() {
        return typeof MozaDashConfig === "object" && MozaDashConfig !== null ? MozaDashConfig : {};
    }

    function positiveInteger(value, fallback, maximum) {
        return typeof value === "number" && isFinite(value) && value > 0 &&
            value === Math.floor(value) && value <= maximum ? value : fallback;
    }

    function luminance(color) {
        var rgb = parseInt(color.slice(1), 16);
        return 0.2126 * linearChannel(rgb >> 16) + 0.7152 * linearChannel((rgb >> 8) & 255) +
            0.0722 * linearChannel(rgb & 255);
    }

    function linearChannel(byte) {
        var channel = byte / 255;
        return channel <= 0.04045 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
    }

    var foregroundLuminance = luminance("#0D1117");

    function accent(control, palette) {
        var color = palette && palette[control.colorKey];
        if (typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color)) {
            var background = luminance(color);
            var lighter = Math.max(background, foregroundLuminance);
            var darker = Math.min(background, foregroundLuminance);
            if ((lighter + 0.05) / (darker + 0.05) >= 4.5) return color.toUpperCase();
        }
        return control.color;
    }

    function encodeColor(color) {
        var rgb = parseInt(color.slice(1), 16);
        return colorAlphabet.charAt(rgb >> 18) + colorAlphabet.charAt((rgb >> 12) & 63) +
            colorAlphabet.charAt((rgb >> 6) & 63) + colorAlphabet.charAt(rgb & 63);
    }

    /** Return the installation probe string. */
    function version() {
        return "MozaDash 1";
    }

    /** Return the overlay payload for AZOM's SessionTypeName mapping. */
    function settingNotice(root, prop, now) {
        var state = update(root, "mozaDashNotice", prop, now === undefined ? Date.now() : now);
        if (!state || state.active === null) return "";
        var control = controls[state.active];
        return [control.label, state.readings[state.active].value, accent(control, config().colors)].join("|");
    }

    /** Return the session header and current setting notice in one SessionTypeName packet. */
    function sessionHeader(root, prop, now) {
        if (now === undefined) now = Date.now();
        function numeric(value) {
            if (value === null || value === undefined || value === "") return null;
            if (typeof value === "object" && value.TotalSeconds !== undefined) {
                value = value.TotalSeconds;
            }
            if (typeof value === "string" && !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value.trim())) {
                var time = /^([+-])?(?:(\d+)\.)?(\d+):([0-5]?\d):([0-5]?\d)(?:\.(\d+))?$/.exec(value.trim());
                if (!time) return null;
                var fraction = time[6] ? Number("0." + time[6]) : 0;
                value = Number(time[2] || 0) * 86400 + Number(time[3]) * 3600 +
                    Number(time[4]) * 60 + Number(time[5]) + fraction;
                if (time[1] === "-") value *= -1;
            }
            var parsed = Number(value);
            return isFinite(parsed) ? parsed : null;
        }
        var remaining = numeric(prop("DataCorePlugin.GameData.SessionTimeLeft"));
        var completed = numeric(prop("DataCorePlugin.GameData.CompletedLaps"));
        var sessionName = prop("DataCorePlugin.GameData.SessionTypeName");
        var game = normalizeId(prop("DataCorePlugin.GameName"));
        var playerCar = normalizeId(prop("DataCorePlugin.GameData.CarId"));
        var track = normalizeId(prop("DataCorePlugin.GameData.TrackId"));
        var restarted = gameFlag(prop("DataCorePlugin.GameData.IsSessionRestart"));
        var rawPrefix = "DataCorePlugin.GameRawData.Telemetry.";
        var lapContext = JSON.stringify([game, playerCar, track, sessionName, restarted,
            numeric(prop(rawPrefix + "SessionNum"))]);
        if (root.mozaLapContext !== lapContext) {
            root.mozaLapContext = lapContext;
            root.mozaLapHistory = {};
        }
        var raceSession = /race/i.test(String(sessionName || ""));
        var clock = "";
        var lap = "";
        if (remaining !== null && remaining >= 0) {
            var minutes = Math.floor(remaining / 60);
            var seconds = Math.floor(remaining % 60);
            var millis = Math.floor((remaining % 1) * 1000);
            clock = String(minutes) + ":" + (seconds < 10 ? "0" : "") + seconds + "." +
                (millis < 100 ? (millis < 10 ? "00" : "0") : "") + millis;
        }
        // GameData.TotalLaps can be populated during timed events, so it cannot identify race mode.
        var scheduledLaps = numeric(prop(rawPrefix + "SessionLapsTotal"));
        if (scheduledLaps === null || scheduledLaps <= 0 || scheduledLaps > 1000 ||
                scheduledLaps !== Math.floor(scheduledLaps)) scheduledLaps = null;
        if (raceSession && completed !== null && completed >= 0 && completed <= 100000 &&
                completed === Math.floor(completed)) {
            if (scheduledLaps !== null) {
                lap = String(completed) + "/" + String(scheduledLaps) + " laps";
            } else if (remaining !== null && remaining >= 0) {
                // These raw paths are unverified candidates listed in leader-telemetry-research.md.
                var positions = prop(rawPrefix + "CarIdxPosition");
                var cars = prop(rawPrefix + "CarIdxLapCompleted");
                var fractions = prop(rawPrefix + "CarIdxLapDistPct");
                var lastLaps = prop(rawPrefix + "CarIdxLastLapTime");
                var onPitRoad = prop(rawPrefix + "CarIdxOnPitRoad");
                var leader = -1;
                if (positions && cars && fractions && lastLaps) {
                    for (var i = 0; i < positions.length; i++) {
                        if (numeric(positions[i]) === 1) { leader = i; break; }
                    }
                }
                if (leader >= 0 && leader < cars.length && leader < fractions.length && leader < lastLaps.length) {
                    var laps = numeric(cars[leader]);
                    var fraction = numeric(fractions[leader]);
                    var pace = numeric(lastLaps[leader]);
                    var onPit = onPitRoad && gameFlag(onPitRoad[leader]);
                    if (fraction !== null && fraction >= 0 && fraction <= 100 && fraction > 1) fraction /= 100;
                    if (laps !== null && laps >= 0 && laps <= 100000 && fraction !== null && fraction >= 0 && fraction <= 1) {
                        var validPace = pace !== null && pace > 0 && pace < 3600;
                        var historyKey = String(leader);
                        var histories = root.mozaLapHistory;
                        var history = histories[historyKey] ||
                            (histories[historyKey] = { completed: null, pitLap: false, times: [] });
                        if (history.completed === null) {
                            history.completed = laps;
                            history.pitLap = false;
                            if (!onPit && validPace) history.times.push(pace);
                        } else if (laps < history.completed) {
                            history.completed = laps;
                            history.pitLap = onPit;
                            history.times = [];
                        } else if (laps > history.completed) {
                            if (!history.pitLap && !onPit && validPace) history.times.push(pace);
                            history.completed = laps;
                            history.pitLap = false;
                        }
                        if (onPit) history.pitLap = true;
                        if (history.times.length > 3) history.times.shift();
                        if (!onPit && history.times.length) {
                            pace = history.times.reduce(function (sum, value) { return sum + value; }, 0) /
                                history.times.length;
                            var estimate = laps + fraction + remaining / pace;
                            var rounded = String(Math.floor(estimate * 10 + 0.5) / 10).replace(/\.0$/, "");
                            lap = String(completed) + "/" + rounded + " laps";
                        }
                    }
                }
            }
        }
        var session = !lap && !clock ? "--:--.---" : !lap ? clock : !clock ? lap :
            (Math.floor(now / 5000) % 2 === 0 ? clock : lap);
        return session + "~" + settingNotice(root, prop, now);
    }

    /** Return the current Settings page packet for AZOM's CarModel mapping. */
    function settingsFrame(root, prop, now) {
        if (now === undefined) now = Date.now();
        var state = update(root, "mozaDashSettings", prop, now);
        if (!state || !state.codes.length) return framePrefix;

        var settings = config();
        var tiles = positiveInteger(settings.tilesPerPage, 6, 6);
        var interval = positiveInteger(settings.pageSeconds, 8, Number.MAX_VALUE / 1000) * 1000;
        var lastPage = Math.ceil(state.codes.length / tiles) - 1;

        if (state.pinnedIndex != null && state.tiles !== tiles) state.postHoldStartedAt = null;
        if (state.pinnedIndex != null) {
            state.page = Math.floor(state.pinnedIndex / tiles);
            var holdEndsAt = state.changedAt + durationMs;
            if (now < holdEndsAt) {
                state.pageStartedAt = holdEndsAt;
            } else if (state.postHoldStartedAt == null) {
                state.postHoldStartedAt = now;
            }
        } else if (state.tiles !== tiles) {
            state.page = 0;
            state.pageStartedAt = now;
        }
        var intervalStartedAt = state.pinnedIndex != null && state.postHoldStartedAt != null ?
            state.postHoldStartedAt : state.pageStartedAt;
        if (now - intervalStartedAt >= interval) {
            state.pinnedIndex = null;
            state.postHoldStartedAt = null;
            state.page = (state.page + 1) % (lastPage + 1);
            state.pageStartedAt = now;
        }
        state.tiles = tiles;

        var frame = framePrefix + state.page.toString(36).toUpperCase() + lastPage.toString(36).toUpperCase();
        var start = state.page * tiles;
        var codes = state.codes.slice(start, start + tiles);
        for (var i = 0; i < codes.length; i++) {
            var code = codes[i];
            var value = state.readings[code].value || "";
            frame += code + (value + "        ").slice(0, 8) + encodeColor(accent(controls[code], settings.colors));
        }
        return frame;
    }

    /** Return a fresh code-to-label table for the Settings layout generator. */
    function settingLabels() {
        var labels = {};
        Object.keys(controls).forEach(function (code) {
            labels[code] = controls[code].label;
        });
        return labels;
    }

    return {
        version: version,
        settingNotice: settingNotice,
        sessionHeader: sessionHeader,
        settingsFrame: settingsFrame,
        settingLabels: settingLabels
    };
}());
