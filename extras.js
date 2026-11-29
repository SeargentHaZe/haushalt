/* Mira: Zusatzfunktionen. Timer, Stoppuhr, Erinnerungen, Aufgaben-Rad, Würfel, Münze,
   Haushalts-Log, Kochmodus, Wetter, Rechnen, Umrechnen, Countdown, Notizen, Nachtmodus.
   Alles läuft im Browser. Nur das Wetter fragt Open-Meteo (kostenlos, ohne Anmeldung). */
(() => {
  const $ = s => document.querySelector(s);
  const base = window.handle;
  const NLU = window.miraNLU;
  const p2 = n => String(n).padStart(2, "0");
  const isoD = d => d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate());
  const ld = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const sv = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const strArr = (a, d) => Array.isArray(a) ? a.filter(x => typeof x === "string" && x.trim()).map(x => x.trim().slice(0, 60)).slice(0, 24) : d;
  const capF = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  const num = s => { s = String(s).trim().replace(",", "."); if (/^\d+(\.\d+)?$/.test(s)) return +s; const n = NLU.numw(s); return isNaN(n) ? NaN : n; };
  const NUM = "(\\d+(?:[.,]\\d+)?|[a-zäöüß]+(?:und[a-zäöüß]+)?)";
  function talkBack(t) { window.miraSpeakNext = true; say(t); return true; }
  const sayT = t => { say(t); return true; };
  function speakOnly(t) {
    if (!$("#speak").checked || !("speechSynthesis" in window)) return;
    try { const u = new SpeechSynthesisUtterance(t); u.lang = "de-DE"; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {}
  }

  /* ---------- Ton ---------- */
  let actx = null;
  const ac = () => { try { if (!actx) actx = new AudioContext(); if (actx.state === "suspended") actx.resume(); } catch (e) {} return actx; };
  document.addEventListener("pointerdown", ac);
  function tone(f, dur, when = 0, vol = 0.12, type = "sine") {
    const c = ac(); if (!c) return;
    try {
      const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + when;
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
    } catch (e) {}
  }
  const tick = () => tone(1400, 0.03, 0, 0.05, "square");
  const fanfare = () => { tone(523, 0.15); tone(659, 0.15, 0.15); tone(784, 0.3, 0.3); };

  /* ---------- Bühne (Vollbild-Einblendung) ---------- */
  const stage = $("#stage"), stageBox = $("#stagebox");
  let stageKind = null, stageT = 0, stageOnClose = null;
  function showStage(kind, node, ms, onClose) {
    clearTimeout(stageT);
    if (stageOnClose && stageKind !== kind) { const f = stageOnClose; stageOnClose = null; f(); }
    stageKind = kind; stageOnClose = onClose || null;
    stageBox.replaceChildren(node);
    stage.classList.add("show");
    document.body.classList.add("awake");
    if (ms) stageT = setTimeout(() => hideStage(kind), ms);
  }
  function hideStage(kind) {
    if (kind && kind !== stageKind) return;
    clearTimeout(stageT);
    stage.classList.remove("show");
    const f = stageOnClose; stageOnClose = null; stageKind = null;
    stageBox.replaceChildren();
    if (f) f();
    nightCheck();
  }
  $("#stageclose").onclick = () => { stopAlarm(); hideStage(); };
  function el(t, c, x) { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }

  /* ---------- Alarm ---------- */
  let alarmT = 0, alarmEnd = 0;
  function startAlarm(title, sub, spoken) {
    stopAlarm();
    const box = el("div", "alarm");
    box.append(el("div", "big", title), el("div", "sub", sub || ""), el("div", "hint", "Tippen oder „Hey Mira, stopp“ sagen"));
    box.onclick = () => { stopAlarm(); hideStage("alarm"); };
    showStage("alarm", box, 0, stopAlarm);
    alarmEnd = Date.now() + 60000;
    let n = 0;
    const ring = () => {
      if (Date.now() > alarmEnd) { stopAlarm(); return; }
      if (n % 6 === 0 && spoken) speakOnly(spoken);
      else { tone(880, 0.18); tone(1175, 0.18, 0.22); }
      n++; alarmT = setTimeout(ring, 1300);
    };
    ring();
    say(title + (sub ? " " + sub : ""));
  }
  function stopAlarm() { clearTimeout(alarmT); alarmT = 0; alarmEnd = 0; }
  const alarmOn = () => alarmT !== 0;

  /* ---------- Timer und Stoppuhr ---------- */
  const bar = $("#timers");
  let timers = ld("mira.timers", []).filter(t => t && typeof t.end === "number" && typeof t.label === "string");
  let sw = ld("mira.stopwatch", { start: 0, acc: 0, run: false });
  const saveT = () => { sv("mira.timers", timers); sv("mira.stopwatch", sw); };
  const fmt = ms => { ms = Math.max(0, ms); const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ":" + p2(m) : m) + ":" + p2(s % 60); };
  const fmtSW = ms => { const t = Math.floor(ms / 100), s = Math.floor(t / 10), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ":" + p2(m) : p2(m)) + ":" + p2(s % 60) + "," + (t % 10); };
  const swNow = () => sw.acc + (sw.run ? Date.now() - sw.start : 0);
  function durWords(ms) {
    const s = Math.round(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), r = s % 60, o = [];
    if (h) o.push(h + (h === 1 ? " Stunde" : " Stunden"));
    if (m) o.push(m + (m === 1 ? " Minute" : " Minuten"));
    if (r && !h) o.push(r + (r === 1 ? " Sekunde" : " Sekunden"));
    return o.join(" und ") || "0 Sekunden";
  }
  function renderBar() {
    bar.replaceChildren();
    timers.forEach(t => {
      const c = el("button", "chip", "⏳ " + t.label + " " + fmt(t.end - Date.now()));
      c.title = "Timer löschen"; c.onclick = () => { timers = timers.filter(x => x !== t); saveT(); renderBar(); };
      bar.append(c);
    });
    if (sw.run || sw.acc) {
      const c = el("button", "chip sw", "⏱ " + fmtSW(swNow()) + (sw.run ? "" : " (pausiert)"));
      c.onclick = () => { if (sw.run) { sw.acc = swNow(); sw.run = false; } else { sw.start = Date.now(); sw.run = true; } saveT(); renderBar(); };
      bar.append(c);
    }
    bar.classList.toggle("empty", !bar.children.length);
  }
  setInterval(() => {
    const now = Date.now();
    const due = timers.filter(t => t.end <= now);
    if (due.length) {
      timers = timers.filter(t => t.end > now); saveT();
      const t = due[0];
      if (now - t.end < 5 * 60000) startAlarm("⏰ " + t.label, t.reminder ? "Erinnerung" : "Der Timer ist abgelaufen.", t.reminder ? "Erinnerung: " + t.label : "Der Timer " + t.label + " ist abgelaufen.");
      else say("Der Timer „" + t.label + "“ ist abgelaufen, während Mira geschlossen war.");
    }
    if (timers.length || sw.run || bar.children.length) renderBar();
  }, 250);

  function parseDur(q) {
    let ms = 0, hit = false, s = " " + q + " ";
    s = s.replace(/\b(?:eine\s+)?(halbe|viertel)\s+stunde\b/, (m, k) => { ms += (k === "halbe" ? 30 : 15) * 60000; hit = true; return " "; });
    s = s.replace(/\b(?:anderthalb|eineinhalb)\s+(stunden|minuten)\b/, (m, u) => { ms += 1.5 * (u[0] === "s" ? 3600000 : 60000); hit = true; return " "; });
    s = s.replace(new RegExp("\\b" + NUM + "\\s*(stunden|stunde|std|minuten|minute|min|sekunden|sekunde|sek)\\b", "g"), (m, n, u) => {
      const v = num(n); if (isNaN(v) || v <= 0) return m;
      ms += v * (u[0] === "s" && u[1] === "t" ? 3600000 : u[0] === "m" ? 60000 : 1000); hit = true; return " ";
    });
    s = s.replace(/\bund\s+eine?\s+halbe\b/, () => { ms += 30000; return " "; });
    return hit && ms > 0 && ms <= 24 * 3600000 ? { ms, rest: s.replace(/\s+/g, " ").trim() } : null;
  }
  function timerCmd(q) {
    let m;
    if (/\b(timer|wecker)\b.*\b(stopp|stop|aus|löschen|lösche|abbrechen|beenden)\b|^(lösche|stoppe|beende|entferne)\s+(den\s+|alle\s+)?timer/.test(q)) {
      if (!timers.length) return sayT("Es läuft kein Timer.");
      const k = q.replace(/\b(timer|wecker|stopp|stop|aus|löschen|lösche|abbrechen|beenden|stoppe|beende|entferne|den|die|alle|bitte)\b/g, " ").trim();
      const t = k && !/alle/.test(q) ? timers.find(x => x.label.toLowerCase().includes(k)) : null;
      if (t) timers = timers.filter(x => x !== t); else timers = /alle/.test(q) || timers.length === 1 ? [] : timers.slice(0, -1);
      saveT(); renderBar(); return talkBack(t ? "Timer „" + t.label + "“ ist gelöscht." : "Timer gelöscht.");
    }
    if (/\bwie\s*lange\s+(noch|läuft)\b|\b(rest|restzeit)\b.*\btimer\b|\btimer\b.*\bnoch\b/.test(q) && !/stoppuhr/.test(q)) {
      if (!timers.length) return sayT("Es läuft kein Timer.");
      return talkBack(timers.map(t => t.label + ": noch " + durWords(t.end - Date.now())).join("\n"));
    }
    const remind = q.match(/^erinnere?\s+(?:mich|uns)\s+in\s+(.+)$/);
    if (remind) {
      const d = parseDur(remind[1]); if (!d) return null;
      const label = capF(d.rest.replace(/^(?:an|daran)\s+/, "").replace(/^(?:den|die|das|dem)\s+/, "").replace(/^dass\s+/, "")) || "Erinnerung";
      timers.push({ label: label.slice(0, 40), end: Date.now() + d.ms, reminder: true }); saveT(); renderBar();
      return talkBack("Ich erinnere dich in " + durWords(d.ms) + " an " + label + ".");
    }
    if (/\b(timer|wecker|kurzzeitwecker|eieruhr)\b/.test(q) || (m = q.match(/^(?:stell|stelle)\b/))) {
      const d = parseDur(q);
      if (!d) return /\b(timer|kurzzeitwecker|eieruhr)\b/.test(q) ? say("Wie lange? Zum Beispiel: Timer 10 Minuten Nudeln.") : null;
      const label = capF(d.rest.replace(/\b(stelle|stell|setze|setz|starte|start|neuen?|einen|ein|timer|wecker|kurzzeitwecker|eieruhr|auf|für|von|mit|bitte|mal|mir|uns|den|die|das|dem)\b/g, " ").replace(/\s+/g, " ").trim()) || "Timer " + (timers.length + 1);
      timers.push({ label: label.slice(0, 40), end: Date.now() + d.ms }); saveT(); renderBar();
      return talkBack("Timer „" + label + "“ läuft: " + durWords(d.ms) + ".");
    }
    return null;
  }
  function stopwatchCmd(q) {
    if (!/\bstoppuhr\b/.test(q)) return null;
    if (/zurück|reset|null|löschen|neu\b/.test(q)) { sw = { start: 0, acc: 0, run: false }; saveT(); renderBar(); return talkBack("Stoppuhr zurückgesetzt."); }
    if (/\b(stopp|stop|halt|anhalten|pause|pausieren|beenden|aus)\b/.test(q)) {
      if (!sw.run) return sayT("Die Stoppuhr läuft nicht.");
      sw.acc = swNow(); sw.run = false; saveT(); renderBar(); return talkBack("Stoppuhr angehalten bei " + durWords(sw.acc) + ".");
    }
    if (/\bwie\s*(lange|viel)|\bzeit\b|\bstand\b/.test(q)) return talkBack(sw.run || sw.acc ? "Die Stoppuhr steht bei " + durWords(swNow()) + "." : "Die Stoppuhr läuft nicht.");
    if (!sw.run) { if (!/weiter/.test(q)) sw.acc = 0; sw.start = Date.now(); sw.run = true; saveT(); renderBar(); tone(880, 0.1); return talkBack(/weiter/.test(q) ? "Stoppuhr läuft weiter." : "Stoppuhr läuft."); }
    return sayT("Die Stoppuhr läuft schon: " + fmtSW(swNow()));
  }

  /* ---------- Erinnerungen an Termine ---------- */
  let notified = ld("mira.notified", []);
  function checkEvents() {
    const now = new Date(), nowS = isoD(now) + "T" + p2(now.getHours()) + ":" + p2(now.getMinutes());
    const past = new Date(now - 10 * 60000), pastS = isoD(past) + "T" + p2(past.getHours()) + ":" + p2(past.getMinutes());
    for (const v of events) {
      if (!v.h) continue;
      const at = v.d + "T" + v.h, key = at + " " + v.t;
      if (at <= nowS && at >= pastS && !notified.includes(key)) {
        notified.push(key); notified = notified.slice(-200); sv("mira.notified", notified);
        if (!alarmOn()) startAlarm("📅 " + v.t, "Termin um " + v.h + " Uhr", "Termin: " + v.t);
        break;
      }
    }
  }
  setInterval(checkEvents, 15000);
  const snooze = () => { const now = new Date(); events.forEach(v => { if (v.h && v.d + "T" + v.h < isoD(now) + "T" + p2(now.getHours()) + ":" + p2(now.getMinutes())) { const k = v.d + "T" + v.h + " " + v.t; if (!notified.includes(k)) notified.push(k); } }); sv("mira.notified", notified.slice(-200)); };
  snooze(); // beim Start keine alten Termine nachläuten

  /* ---------- Aufgaben-Rad ---------- */
  const DEFAULT_TASKS = ["Staubsaugen", "Geschirrspülmaschine ausräumen", "Müll runtertragen", "Wäsche zusammenlegen", "Käfig von Balu reinigen", "Katze füttern"];
  let tasks = strArr(ld("mira.wheel", DEFAULT_TASKS), DEFAULT_TASKS), names = strArr(ld("mira.names", []), []);
  const COLORS = ["#7c3aed", "#14b8a6", "#f59e0b", "#ec4899", "#3b82f6", "#22c55e", "#ef4444", "#a855f7", "#06b6d4", "#eab308", "#f97316", "#10b981"];
  let wheel = null; // {list, kind, angle, spinning, last}
  const lastPick = {};
  function wheelSVG(list) {
    const ns = "http://www.w3.org/2000/svg", n = list.length, R = 200, svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "-210 -210 420 420"); svg.setAttribute("class", "wheel");
    const g = document.createElementNS(ns, "g"); svg.append(g);
    list.forEach((t, i) => {
      const a0 = (i / n) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2;
      const path = document.createElementNS(ns, "path");
      path.setAttribute("d", n === 1 ? `M0,-${R}A${R},${R} 0 1,1 -0.01,-${R}Z` : `M0,0L${R * Math.cos(a0)},${R * Math.sin(a0)}A${R},${R} 0 ${a1 - a0 > Math.PI ? 1 : 0},1 ${R * Math.cos(a1)},${R * Math.sin(a1)}Z`);
      path.setAttribute("fill", COLORS[i % COLORS.length]); path.setAttribute("stroke", "#0f0a24"); path.setAttribute("stroke-width", "3");
      g.append(path);
      const mid = (a0 + a1) / 2, tx = document.createElementNS(ns, "text");
      const label = t.length > 24 ? t.slice(0, 23) + "…" : t;
      const fs = Math.max(10, Math.min(n > 8 ? 14 : 17, (R - 50) / (label.length * 0.58)));
      tx.setAttribute("x", 0); tx.setAttribute("y", 0); tx.setAttribute("fill", "#fff");
      tx.setAttribute("font-size", fs.toFixed(1)); tx.setAttribute("font-weight", "700");
      tx.setAttribute("text-anchor", "end"); tx.setAttribute("dominant-baseline", "middle");
      tx.setAttribute("transform", `rotate(${mid * 180 / Math.PI}) translate(${R - 14},0)`);
      tx.textContent = label; g.append(tx);
    });
    const hub = document.createElementNS(ns, "circle"); hub.setAttribute("r", 26); hub.setAttribute("fill", "#0f0a24"); hub.setAttribute("stroke", "#fff"); hub.setAttribute("stroke-width", "4"); svg.append(hub);
    return { svg, g };
  }
  function showWheel(kind) {
    const list = kind === "who" ? names : tasks;
    if (kind === "who" && list.length < 2) return sayT("Für „Wer ist dran?“ brauche ich mindestens zwei Namen. Sag zum Beispiel: Füge Anna zu den Namen hinzu. Oder trage sie im Menü ein.");
    if (list.length < 2) return sayT("Auf dem Rad stehen zu wenige Aufgaben. Sag zum Beispiel: Füge Fenster putzen zum Rad hinzu.");
    const box = el("div", "wheelbox"), { svg, g } = wheelSVG(list);
    const wrap = el("div", "wheelwrap"); wrap.append(el("div", "pointer"), svg);
    const title = el("div", "sub", kind === "who" ? "Wer ist dran?" : "Aufgaben-Rad");
    const hint = el("div", "hint", "Sag „los“ oder tippe auf das Rad");
    box.append(title, wrap, hint);
    wheel = { list, kind, g, hint, angle: 0, spinning: false };
    wrap.onclick = () => spinWheel();
    showStage("wheel", box, 60000, () => { wheel = null; });
    setTimeout(() => { if (wheel && !wheel.spinning && window.miraListen) window.miraListen(); }, 400);
  }
  function spinWheel() {
    if (!wheel || wheel.spinning) return;
    const w = wheel, n = w.list.length;
    let pick = Math.floor(Math.random() * n);
    if (n > 2 && pick === lastPick[w.kind]) pick = (pick + 1 + Math.floor(Math.random() * (n - 1))) % n;
    lastPick[w.kind] = pick;
    w.spinning = true; w.hint.textContent = "";
    clearTimeout(stageT);
    const seg = 360 / n, jitter = (Math.random() - 0.5) * seg * 0.6;
    const target = 360 * (5 + Math.floor(Math.random() * 3)) + (360 - (pick + 0.5) * seg) + jitter;
    const t0 = performance.now(), dur = 5200, from = w.angle % 360;
    let lastSeg = -1;
    const ease = t => 1 - Math.pow(1 - t, 4);
    const frame = now => {
      if (wheel !== w) return;
      const t = Math.min(1, (now - t0) / dur), a = from + (target - from) * ease(t);
      w.g.setAttribute("transform", `rotate(${a})`);
      const s = Math.floor(((360 - (a % 360)) % 360) / seg);
      if (s !== lastSeg) { lastSeg = s; tick(); }
      if (t < 1) requestAnimationFrame(frame);
      else {
        w.angle = a; fanfare();
        const res = w.list[pick];
        const r = el("div", "result"); r.append(el("div", "big", res));
        w.hint.replaceWith(r);
        speakOnly((w.kind === "who" ? "Dran ist: " : "Deine Aufgabe: ") + res);
        say((w.kind === "who" ? "🎯 Dran ist: " : "🎯 Aufgabe: ") + res);
        stageT = setTimeout(() => hideStage("wheel"), 3000);
      }
    };
    requestAnimationFrame(frame);
  }
  function wheelCmd(q) {
    let m;
    if (wheel && /^(los|dreh|drehen|dreh es|dreh das rad|start|starten|und los|jetzt|go|dreh dich)\b/.test(q)) { spinWheel(); return true; }
    if (/\bwer\s+ist\s+dran\b|\bwer\s+muss\b|\bnamens?\s*rad\b/.test(q)) { showWheel("who"); return true; }
    if ((m = q.match(/^(?:füge|füg|setze|setz|schreibe|schreib|nimm)\s+(.+?)\s+(?:zu\s+den|zu|auf\s+die|in\s+die)\s+namen\s*(?:hinzu|dazu)?$/) || q.match(/^namen?\s+(.+?)\s+hinzufügen$/))) {
      const nn = m[1].split(/\s*(?:,|\bund\b)\s*/).map(x => capF(x.trim())).filter(Boolean);
      names = [...new Set([...names, ...nn])].slice(0, 12); sv("mira.names", names); syncMenu();
      return talkBack(nn.join(", ") + (nn.length > 1 ? " sind" : " ist") + " jetzt beim „Wer ist dran?“-Rad dabei."), true;
    }
    if ((m = q.match(/^(?:füge|füg|setze|setz|schreibe|schreib|pack|packe|nimm)\s+(.+?)\s+(?:zum|zu dem|aufs|auf das|ins|in das)\s+(?:aufgaben\s*)?rad\s*(?:hinzu|dazu|drauf)?$/) || q.match(/^(.+?)\s+(?:zum|aufs)\s+rad\s+hinzufügen$/))) {
      const t = capF(m[1].replace(/^(?:die\s+aufgabe|aufgabe)\s+/, "").trim()).slice(0, 60);
      if (tasks.some(x => x.toLowerCase() === t.toLowerCase())) return sayT("„" + t + "“ ist schon auf dem Rad."), true;
      tasks.push(t); tasks = tasks.slice(0, 12); sv("mira.wheel", tasks); syncMenu();
      return talkBack("„" + t + "“ ist jetzt auf dem Rad."), true;
    }
    if ((m = q.match(/^(?:entferne|entfern|lösche|lösch|streiche|streich|nimm)\s+(.+?)\s+(?:vom|von dem|aus dem)\s+(?:aufgaben\s*)?rad\s*(?:runter|weg|raus)?$/))) {
      const k = m[1].toLowerCase(), i = tasks.findIndex(x => x.toLowerCase().includes(k));
      if (i < 0) return sayT("„" + capF(m[1]) + "“ steht nicht auf dem Rad."), true;
      const t = tasks.splice(i, 1)[0]; sv("mira.wheel", tasks); syncMenu();
      return talkBack("„" + t + "“ ist vom Rad entfernt."), true;
    }
    if (/\bwas\b.*\b(auf dem|am)\s+rad\b|\brad\b.*\b(aufgaben|zeigen)\b.*\bwelche\b/.test(q)) return sayT("Auf dem Rad: " + tasks.join(", ") + (names.length ? "\nNamen: " + names.join(", ") : "")), true;
    if (/\b(zeig|zeige|öffne|starte|hol)\b.*\brad\b|^(das\s+)?(aufgaben\s*)?rad$|\bdreh\b.*\brad\b|\bglücks?rad\b|\baufgabenrad\b/.test(q)) {
      showWheel("tasks"); if (/\bdreh/.test(q)) setTimeout(spinWheel, 600); return true;
    }
    return null;
  }

  /* ---------- Würfel und Münze ---------- */
  const PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
  const FACE_ROT = { 1: [0, 0], 2: [90, 0], 3: [0, -90], 4: [0, 90], 5: [-90, 0], 6: [0, 180] };
  function dieNode() {
    const scene = el("div", "die-scene"), cube = el("div", "die");
    [["front", 1], ["back", 6], ["right", 3], ["left", 4], ["top", 5], ["bottom", 2]].forEach(([cls, n]) => {
      const f = el("div", "face " + cls);
      for (let i = 1; i <= 9; i++) { const p = el("span", PIPS[n].includes(i) ? "pip" : ""); f.append(p); }
      cube.append(f);
    });
    scene.append(cube); return { scene, cube };
  }
  function rollDice(count) {
    count = Math.max(1, Math.min(3, count || 1));
    const box = el("div", "dicebox"), row = el("div", "dicerow"), res = [];
    box.append(el("div", "sub", count > 1 ? count + " Würfel" : "Würfel"), row);
    const dice = [];
    for (let i = 0; i < count; i++) { const d = dieNode(); row.append(d.scene); dice.push(d); res.push(1 + Math.floor(Math.random() * 6)); }
    showStage("dice", box, 0);
    const dur = 1900;
    dice.forEach((d, i) => {
      const [rx, ry] = FACE_ROT[res[i]], kx = 360 * (3 + i), ky = 360 * (2 + i), kz = (Math.random() < .5 ? -1 : 1) * 360;
      d.scene.animate([
        { transform: "translate(-60vw,-30vh) scale(.5)" },
        { transform: "translate(-10vw,6vh) scale(1)", offset: 0.45 },
        { transform: "translate(4vw,-6vh) scale(1)", offset: 0.65 },
        { transform: "translate(0,0) scale(1)", offset: 0.85 },
        { transform: "translate(0,0) scale(1)" }
      ], { duration: dur + i * 150, easing: "ease-out", fill: "forwards" });
      d.cube.animate([
        { transform: "rotateX(0) rotateY(0) rotateZ(0)" },
        { transform: `rotateX(${rx + kx}deg) rotateY(${ry + ky}deg) rotateZ(${kz}deg)` }
      ], { duration: dur + i * 150, easing: "cubic-bezier(.15,.7,.25,1)", fill: "forwards" });
    });
    [0, 300, 650, 900, 1150].forEach(t => setTimeout(() => tone(180 + Math.random() * 80, 0.06, 0, 0.15, "triangle"), t));
    setTimeout(() => {
      const sum = res.reduce((a, b) => a + b, 0), txt = count > 1 ? res.join(" + ") + " = " + sum : String(res[0]);
      const r = el("div", "result"); r.append(el("div", "big", txt)); box.append(r);
      fanfare(); speakOnly(count > 1 ? "Gewürfelt: " + res.join(" und ") + ", zusammen " + sum : "Eine " + res[0]);
      say("🎲 Gewürfelt: " + txt);
      stageT = setTimeout(() => hideStage("dice"), 3000);
    }, dur + count * 150 + 100);
  }
  function flipCoin() {
    const heads = Math.random() < 0.5;
    const box = el("div", "coinbox"), coin = el("div", "coin");
    const f1 = el("div", "cface heads"); f1.append(el("span", "", "👑"), el("b", "", "Kopf"));
    const f2 = el("div", "cface tails"); f2.append(el("span", "", "1"), el("b", "", "Zahl"));
    coin.append(f1, f2); box.append(el("div", "sub", "Münzwurf"), coin);
    showStage("coin", box, 0);
    const turns = 360 * 8 + (heads ? 0 : 180), dur = 2000;
    coin.animate([
      { transform: "translateY(0) rotateX(0deg) scale(1)" },
      { transform: `translateY(-38vh) rotateX(${turns * 0.5}deg) scale(1.15)`, offset: 0.45 },
      { transform: `translateY(0) rotateX(${turns * 0.92}deg) scale(1)`, offset: 0.85 },
      { transform: `translateY(-3vh) rotateX(${turns * 0.97}deg) scale(1)`, offset: 0.92 },
      { transform: `translateY(0) rotateX(${turns}deg) scale(1)` }
    ], { duration: dur, easing: "cubic-bezier(.3,.6,.4,1)", fill: "forwards" });
    tone(1800, 0.08, 0, 0.08); setTimeout(() => tone(1500, 0.08, 0, 0.1), dur * 0.85);
    setTimeout(() => {
      const t = heads ? "Kopf" : "Zahl";
      const r = el("div", "result"); r.append(el("div", "big", t)); box.append(r);
      fanfare(); speakOnly(t); say("🪙 Münzwurf: " + t);
      stageT = setTimeout(() => hideStage("coin"), 3000);
    }, dur + 150);
  }
  function randomCmd(q) {
    let m;
    if (/\b(münze|münzwurf|kopf oder zahl|zahl oder kopf)\b/.test(q)) { flipCoin(); return true; }
    if (/\bwürfel|\bwürfle\b|\bwürfeln\b/.test(q)) {
      m = q.match(new RegExp(NUM + "\\s+würfel")); let n = m ? num(m[1]) : 1;
      if (isNaN(n)) n = /zwei|zwo|beide|2/.test(q) ? 2 : 1;
      rollDice(n); return true;
    }
    return null;
  }

  /* ---------- Haushalts-Log ---------- */
  let hlog = ld("mira.log", []).filter(x => x && typeof x.t === "string" && typeof x.at === "number");
  const STOP = new Set("der die das den dem des ein eine einen einem einer von vom zum zur im in am an auf und mit ist sind wurde wurden habe hat haben ich wir du er sie es zuletzt letzte letzten mal das-letzte wann noch heute gerade schon jetzt bitte mira".split(" "));
  const DONE = "(gereinigt|geputzt|sauber gemacht|saubergemacht|gefüttert|gemacht|erledigt|gewechselt|gegossen|gesaugt|gestaubsaugt|staubgesaugt|gewischt|gewaschen|ausgeräumt|eingeräumt|runtergebracht|rausgebracht|weggebracht|geleert|gebügelt|zusammengelegt|aufgeräumt|gekehrt|sauber)";
  const toks = s => s.toLowerCase().replace(/[^a-zäöüß0-9 ]/g, " ").split(/\s+/).filter(w => w.length > 1 && !STOP.has(w));
  const stem = w => w.replace(/(en|er|es|e|n|s)$/, "");
  function logScore(a, b) { const A = toks(a).map(stem), B = toks(b).map(stem); return A.filter(x => B.some(y => y.startsWith(x) || x.startsWith(y))).length; }
  const ago = at => {
    const d = new Date(at), t0 = new Date(); t0.setHours(0, 0, 0, 0);
    const days = Math.round((t0 - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
    const hm = p2(d.getHours()) + ":" + p2(d.getMinutes()) + " Uhr";
    return days === 0 ? "heute um " + hm : days === 1 ? "gestern um " + hm : "vor " + days + " Tagen (" + d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" }) + ")";
  };
  function logCmd(q) {
    let m;
    if ((m = q.match(/^wann\s+(?:wurde|wurden|habe ich|haben wir|hat|hab ich|war)\s+(.+)$/))) {
      const what = m[1].replace(new RegExp("\\b" + DONE + "\\b.*$"), "").trim();
      let best = null, sc = 0;
      for (const e of hlog) { const s = logScore(what, e.t); if (s > sc || (s === sc && s && e.at > best.at)) { best = e; sc = s; } }
      if (!best) return sayT("Dazu habe ich noch nichts notiert. Sag nach der Arbeit zum Beispiel: Balus Käfig ist gereinigt."), true;
      return talkBack(best.t + ": zuletzt " + ago(best.at) + "."), true;
    }
    if (/^(was|welche)\b.*\b(heute|gestern)\b.*\b(erledigt|gemacht|geschafft)\b/.test(q)) {
      const t0 = new Date(); t0.setHours(0, 0, 0, 0); if (/gestern/.test(q)) t0.setDate(t0.getDate() - 1);
      const t1 = +t0 + 864e5, l = hlog.filter(e => e.at >= +t0 && e.at < t1);
      return sayT(l.length ? "Erledigt:\n" + l.map(e => "• " + e.t + " (" + p2(new Date(e.at).getHours()) + ":" + p2(new Date(e.at).getMinutes()) + ")").join("\n") : "Dafür ist nichts notiert."), true;
    }
    m = q.match(new RegExp("^(?:(?:ich habe|ich hab|wir haben|hab)\\s+)?(.+?)\\s+(?:(?:ist|sind|wurde|wurden)\\s+)?" + DONE + "(?:\\s+(?:worden|haben))?$"));
    if (m && !/\bliste\b/.test(q)) {
      const what = m[1].replace(/^(?:den|die|das|dem)\s+/, "").trim();
      if (!what || what.split(" ").length > 6) return null;
      const k = what.toLowerCase();
      if (items.some(x => !x.done && x.t.toLowerCase().includes(k))) return null; // gehört zur Einkaufsliste
      const label = capF(what + " " + m[2]);
      hlog.push({ t: label, at: Date.now() }); hlog = hlog.slice(-300); sv("mira.log", hlog);
      return talkBack("Notiert: " + label + ", heute um " + p2(new Date().getHours()) + ":" + p2(new Date().getMinutes()) + " Uhr."), true;
    }
    return null;
  }

  /* ---------- Kochmodus ---------- */
  let cook = null;
  function recipeSteps(r) {
    const lines = r.text.split("\n").map(x => x.trim()).filter(x => x.length > 2);
    const iZ = lines.findIndex(x => /^zutaten\b/i.test(x)), iS = lines.findIndex(x => /^(zubereitung|anleitung|so geht'?s|arbeitsschritte)\b/i.test(x));
    const ingr = iZ >= 0 ? lines.slice(iZ + 1, iS > iZ ? iS : undefined).filter(x => !/^\n/.test(x)).slice(0, 30) : [];
    let steps = iS >= 0 ? lines.slice(iS + 1) : lines;
    const stop = steps.findIndex(x => /^(varianten|tipps?|anmerkungen|weblinks|siehe auch|einzelnachweise|quellen|beilagen|bilder)\b/i.test(x));
    if (stop > 0) steps = steps.slice(0, stop);
    steps = steps.filter(x => x.length > 8).slice(0, 40);
    return { ingr, steps };
  }
  function showCook() {
    const s = cook.steps[cook.i], box = el("div", "cookbox");
    box.append(el("div", "sub", cook.title + " · Schritt " + (cook.i + 1) + " von " + cook.steps.length), el("div", "step", s.replace(/^•\s*/, "")));
    const nav = el("div", "bar");
    const b = (t, f) => { const x = el("button", "ghost", t); x.onclick = e => { e.stopPropagation(); f(); }; nav.append(x); };
    b("◀ Zurück", () => cookGo(-1)); b("🔁", () => cookGo(0)); b("Weiter ▶", () => cookGo(1)); b("✕", endCook);
    box.append(nav, el("div", "hint", "„Hey Mira, weiter“ · „zurück“ · „wiederholen“ · „Zutaten“ · „Kochmodus beenden“"));
    showStage("cook", box, 0, () => { cook = null; });
    speakOnly(s.replace(/^•\s*/, ""));
  }
  function cookGo(d) {
    if (!cook) return;
    const n = cook.i + d;
    if (n >= cook.steps.length) { say("Das war der letzte Schritt. Guten Appetit!"); speakOnly("Das war der letzte Schritt. Guten Appetit!"); return; }
    cook.i = Math.max(0, n); showCook();
  }
  function endCook() { hideStage("cook"); cook = null; }
  function cookCmd(q) {
    if (cook) {
      if (/^(weiter|nächster|nächste|next|ok weiter|und weiter|fertig)\b/.test(q) && !/beenden/.test(q)) { cookGo(1); return true; }
      if (/^(zurück|vorheriger|vorige)\b/.test(q)) { cookGo(-1); return true; }
      if (/^(wiederhol|nochmal|noch mal|bitte nochmal)/.test(q)) { cookGo(0); return true; }
      if (/^zutaten\b|\bwas brauche ich\b/.test(q)) { const t = cook.ingr.length ? cook.ingr.join(", ") : "Keine Zutatenliste gefunden."; say("Zutaten: " + t); speakOnly("Zutaten: " + t); return true; }
      if (/\b(beenden|beende|aus|stopp|ende|schluss)\b/.test(q)) { endCook(); talkBack("Kochmodus beendet."); return true; }
    }
    if (/\bkochmodus\b|\bschritt für schritt\b|\blies\b.*\brezept\b.*\bvor\b|\brezept\b.*\bvorlesen\b/.test(q)) {
      const r = window.miraLastRecipe;
      if (!r) return sayT("Such zuerst ein Rezept, zum Beispiel: Rezept Kürbissuppe. Dann sag: Kochmodus."), true;
      const { ingr, steps } = recipeSteps(r);
      if (!steps.length) return sayT("In diesem Rezept habe ich keine Schritte gefunden."), true;
      cook = { title: r.title, ingr, steps, i: 0 };
      if (ingr.length) say("Zutaten für " + r.title + ":\n" + ingr.map(x => x.startsWith("•") ? x : "• " + x).join("\n"));
      showCook(); return true;
    }
    return null;
  }

  /* ---------- Wetter (Open-Meteo) ---------- */
  const WMO = { 0: ["☀️", "klar"], 1: ["🌤️", "überwiegend klar"], 2: ["⛅", "teils bewölkt"], 3: ["☁️", "bedeckt"], 45: ["🌫️", "Nebel"], 48: ["🌫️", "Nebel mit Reif"], 51: ["🌦️", "leichter Nieselregen"], 53: ["🌦️", "Nieselregen"], 55: ["🌧️", "starker Nieselregen"], 56: ["🌧️", "gefrierender Nieselregen"], 57: ["🌧️", "gefrierender Nieselregen"], 61: ["🌦️", "leichter Regen"], 63: ["🌧️", "Regen"], 65: ["🌧️", "starker Regen"], 66: ["🌧️", "gefrierender Regen"], 67: ["🌧️", "gefrierender Regen"], 71: ["🌨️", "leichter Schneefall"], 73: ["🌨️", "Schneefall"], 75: ["❄️", "starker Schneefall"], 77: ["🌨️", "Schneegriesel"], 80: ["🌦️", "Regenschauer"], 81: ["🌧️", "Regenschauer"], 82: ["⛈️", "heftige Regenschauer"], 85: ["🌨️", "Schneeschauer"], 86: ["🌨️", "starke Schneeschauer"], 95: ["⛈️", "Gewitter"], 96: ["⛈️", "Gewitter mit Hagel"], 99: ["⛈️", "Gewitter mit Hagel"] };
  async function weather(q) {
    let m = q.match(/\b(?:in|für)\s+([a-zäöüß][a-zäöüß .-]{1,40}?)(?:\s+(?:heute|morgen|übermorgen|am wochenende))?\s*$/);
    let city = m ? m[1].trim() : (ld("mira.city", "") || "");
    if (!city) return sayT("Für welche Stadt? Sag zum Beispiel: Wetter in Hildesheim. Ich merke mir die Stadt, oder trage sie im Menü ein.");
    const day = /übermorgen/.test(q) ? 2 : /morgen/.test(q) ? 1 : 0;
    try {
      const g = await (await fetch("https://geocoding-api.open-meteo.com/v1/search?count=1&language=de&format=json&name=" + encodeURIComponent(city), { referrerPolicy: "no-referrer" })).json();
      const loc = g.results && g.results[0]; if (!loc) return sayT("Die Stadt „" + city + "“ habe ich nicht gefunden.");
      if (m) { sv("mira.city", loc.name); syncMenu(); }
      const u = "https://api.open-meteo.com/v1/forecast?latitude=" + loc.latitude + "&longitude=" + loc.longitude +
        "&current=temperature_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=3";
      const w = await (await fetch(u, { referrerPolicy: "no-referrer" })).json();
      const d = w.daily, c = w.current, [ic, tx] = WMO[d.weather_code[day]] || ["🌡️", ""];
      const rain = d.precipitation_probability_max[day];
      let t = ["Heute", "Morgen", "Übermorgen"][day] + " in " + loc.name + ": " + ic + " " + tx + ", " + Math.round(d.temperature_2m_min[day]) + " bis " + Math.round(d.temperature_2m_max[day]) + " Grad, Regenrisiko " + rain + " Prozent.";
      if (day === 0 && c) t = "Jetzt in " + loc.name + ": " + Math.round(c.temperature_2m) + " Grad, " + ((WMO[c.weather_code] || ["", ""])[1]) + ".\n" + t;
      if (/schirm|regnet|regen/.test(q)) t += rain >= 50 ? "\nNimm lieber einen Schirm mit. ☂️" : rain >= 25 ? "\nEin Schirm schadet nicht." : "\nKein Schirm nötig.";
      talkBack(t + "\n\nQuelle: Open-Meteo");
    } catch (e) { say("Das Wetter konnte ich gerade nicht abrufen. Ist das Internet da?"); }
  }

  /* ---------- Rechnen und Umrechnen ---------- */
  const fmtN = x => (Math.round(x * 1000) / 1000).toLocaleString("de-DE");
  function numTok(s) { s = s.trim(); if (/^-?\d+([.,]\d+)?$/.test(s)) return +s.replace(",", "."); return num(s); }
  function calc(q) {
    let s = q.replace(/^(was|wie viel|wieviel)\s+(ist|sind|ergibt|macht|gibt)\s+/, "").replace(/^rechne\s+/, "").replace(/\?$/, "").trim();
    let m;
    if ((m = s.match(/^(?:die\s+)?(?:quadrat)?wurzel\s+(?:aus|von)\s+(\S+)$/))) { const a = numTok(m[1]); return isNaN(a) || a < 0 ? null : ["Die Wurzel aus " + fmtN(a), Math.sqrt(a)]; }
    if ((m = s.match(/^(\S+)\s+prozent\s+(?:von|aus)\s+(\S+)$/))) { const a = numTok(m[1]), b = numTok(m[2]); return isNaN(a) || isNaN(b) ? null : [fmtN(a) + " Prozent von " + fmtN(b), a * b / 100]; }
    if ((m = s.match(/^(\S+)\s+(plus|\+|minus|-|mal|x|×|\*|geteilt durch|durch|\/|hoch)\s+(\S+)$/))) {
      const a = numTok(m[1]), b = numTok(m[3]), op = m[2]; if (isNaN(a) || isNaN(b)) return null;
      let r; if (/plus|\+/.test(op)) r = a + b; else if (/minus|-/.test(op)) r = a - b; else if (/mal|x|×|\*/.test(op)) r = a * b; else if (/hoch/.test(op)) r = Math.pow(a, b); else { if (b === 0) return ["Durch null", NaN]; r = a / b; }
      return [fmtN(a) + " " + op + " " + fmtN(b), r];
    }
    return null;
  }
  const UNITS = {
    g: ["mass", 1], gramm: ["mass", 1], kg: ["mass", 1000], kilo: ["mass", 1000], kilogramm: ["mass", 1000], pfund: ["mass", 500], unze: ["mass", 28.35], unzen: ["mass", 28.35], oz: ["mass", 28.35],
    ml: ["vol", 1], milliliter: ["vol", 1], l: ["vol", 1000], liter: ["vol", 1000], cl: ["vol", 10], zentiliter: ["vol", 10], dl: ["vol", 100], deziliter: ["vol", 100], tasse: ["vol", 250], tassen: ["vol", 250], cup: ["vol", 240], cups: ["vol", 240], el: ["vol", 15], esslöffel: ["vol", 15], tl: ["vol", 5], teelöffel: ["vol", 5],
    mm: ["len", 1], millimeter: ["len", 1], cm: ["len", 10], zentimeter: ["len", 10], m: ["len", 1000], meter: ["len", 1000], km: ["len", 1e6], kilometer: ["len", 1e6], zoll: ["len", 25.4], inch: ["len", 25.4], fuß: ["len", 304.8], meile: ["len", 1609344], meilen: ["len", 1609344]
  };
  function convert(q) {
    const m = q.match(/(?:wie viel|wieviel|wie viele)?\s*(?:sind|ist)?\s*(\S+)\s+([a-zäöüß]+)\s+in\s+([a-zäöüß]+)\??$/);
    if (!m) return null;
    const v = numTok(m[1]), a = m[2], b = m[3];
    if (isNaN(v)) return null;
    if (/^grad|celsius$/.test(a) && /fahrenheit/.test(b)) return talkBack(fmtN(v) + " °C sind " + fmtN(v * 9 / 5 + 32) + " °F."), true;
    if (/fahrenheit/.test(a) && /celsius|grad/.test(b)) return talkBack(fmtN(v) + " °F sind " + fmtN((v - 32) * 5 / 9) + " °C."), true;
    const ua = UNITS[a], ub = UNITS[b];
    if (!ua || !ub) return null;
    if (ua[0] !== ub[0]) return sayT("Das lässt sich ohne Angabe der Zutat nicht umrechnen (Gewicht und Volumen sind verschieden)."), true;
    return talkBack(fmtN(v) + " " + a + " sind " + fmtN(v * ua[1] / ub[1]) + " " + b + "."), true;
  }

  /* ---------- Countdown, Uhrzeit ---------- */
  function easter(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return new Date(y, mo - 1, da); }
  function countdown(q) {
    const m = q.match(/^wie\s*viele\s+tage\s+(?:sind\s+es\s+)?(?:noch\s+)?bis\s+(?:zum\s+|zur\s+|nach\s+)?(.+)$/) || q.match(/^wann\s+ist\s+(weihnachten|silvester|ostern|neujahr|nikolaus|heiligabend)\??$/);
    if (!m) return null;
    const what = m[1].trim(), t0 = new Date(); t0.setHours(0, 0, 0, 0);
    const y = t0.getFullYear(); let d = null, name = capF(what);
    const fixed = { weihnachten: [12, 24, "Heiligabend"], heiligabend: [12, 24, "Heiligabend"], silvester: [12, 31, "Silvester"], neujahr: [1, 1, "Neujahr"], nikolaus: [12, 6, "Nikolaus"], halloween: [10, 31, "Halloween"], valentinstag: [2, 14, "Valentinstag"] };
    const k = Object.keys(fixed).find(x => what.includes(x));
    if (k) { const [mo, da, n] = fixed[k]; d = new Date(y, mo - 1, da); if (d < t0) d = new Date(y + 1, mo - 1, da); name = n; }
    else if (/ostern/.test(what)) { d = easter(y); if (d < t0) d = easter(y + 1); name = "Ostern"; }
    else { const w = NLU.when(what); if (w.d) { d = new Date(w.d + "T00:00"); name = d.toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" }); } }
    if (!d) return sayT("Das Datum habe ich nicht verstanden. Zum Beispiel: Wie viele Tage bis Weihnachten?"), true;
    const n = Math.round((d - t0) / 864e5);
    return talkBack(n === 0 ? name + " ist heute! 🎉" : "Bis " + name + " sind es noch " + n + (n === 1 ? " Tag" : " Tage") + " (" + d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" }) + ")."), true;
  }

  /* ---------- Notizen ---------- */
  let notes = ld("mira.notes", []).filter(x => x && typeof x.t === "string").map(x => ({ t: x.t.slice(0, 200), at: +x.at || Date.now() }));
  function renderNotes() {
    const u = $("#notes"); if (!u) return; u.replaceChildren();
    if (!notes.length) u.append(el("p", "muted", "Keine Notizen. Sag zum Beispiel: Hey Mira … notiere Handwerker kommt Dienstag."));
    notes.forEach((n, i) => { const r = el("div", "row"), s = el("span", "", n.t), x = el("button", "x", "×"); x.setAttribute("aria-label", "Notiz löschen"); x.onclick = () => { notes.splice(i, 1); sv("mira.notes", notes); renderNotes(); }; r.append(s, x); u.append(r); });
  }
  function notesCmd(q, raw) {
    let m;
    if (/^(zeig|zeige|lies|was)\b.*\bnotiz|\bnotizen\b.*\b(zeigen|vorlesen)\b|^(was habe ich|was haben wir)\s+notiert/.test(q)) return talkBack(notes.length ? "Notizen:\n" + notes.map(n => "• " + n.t).join("\n") : "Es gibt keine Notizen."), true;
    if (/^(lösche|lösch|entferne)\s+alle\s+notizen$/.test(q)) { notes = []; sv("mira.notes", notes); renderNotes(); return talkBack("Alle Notizen sind gelöscht."), true; }
    if ((m = q.match(/^(?:lösche|lösch|entferne|streiche)\s+(?:die\s+)?notiz\s+(.+)$/))) {
      const i = notes.findIndex(n => n.t.toLowerCase().includes(m[1])); if (i < 0) return sayT("Diese Notiz finde ich nicht."), true;
      const n = notes.splice(i, 1)[0]; sv("mira.notes", notes); renderNotes(); return talkBack("Notiz „" + n.t + "“ gelöscht."), true;
    }
    if ((m = q.match(/^(?:notiere|notier|notiz|neue notiz|merk dir|merke dir|schreib auf|schreibe auf)[:,]?\s+(?:dass\s+)?(.+)$/))) {
      const w = NLU.when(m[1]); if (w.d || w.h) return null; // mit Datum: als Termin behandeln
      const i0 = String(raw).toLowerCase().indexOf(m[1]); const t = capF(i0 >= 0 ? String(raw).slice(i0, i0 + m[1].length) : m[1]).slice(0, 200); notes.unshift({ t, at: Date.now() }); notes = notes.slice(0, 50); sv("mira.notes", notes); renderNotes();
      return talkBack("Notiert: " + t), true;
    }
    return null;
  }

  /* ---------- Nachtmodus ---------- */
  const nightChk = $("#night");
  let awakeT = 0;
  function nightCheck() {
    const h = new Date().getHours(), isNight = nightChk.checked && (h >= 22 || h < 6);
    document.body.classList.toggle("night", isNight && !document.body.classList.contains("awake") && !stage.classList.contains("show"));
  }
  function wake(ms = 60000) { document.body.classList.add("awake"); clearTimeout(awakeT); awakeT = setTimeout(() => { document.body.classList.remove("awake"); nightCheck(); }, ms); nightCheck(); }
  document.addEventListener("pointerdown", () => wake());
  setInterval(nightCheck, 60000);

  /* ---------- Menü: Rad, Namen, Stadt ---------- */
  function syncMenu() { $("#wheeltasks").value = tasks.join("\n"); $("#wheelnames").value = names.join("\n"); $("#city").value = ld("mira.city", ""); }
  $("#wheeltasks").addEventListener("change", e => { tasks = strArr(e.target.value.split("\n"), DEFAULT_TASKS); if (tasks.length < 2) tasks = DEFAULT_TASKS.slice(); sv("mira.wheel", tasks); syncMenu(); });
  $("#wheelnames").addEventListener("change", e => { names = strArr(e.target.value.split("\n"), []); sv("mira.names", names); syncMenu(); });
  $("#city").addEventListener("change", e => { sv("mira.city", e.target.value.trim().slice(0, 60)); });
  $("#testwheel").onclick = () => { $("#menu").classList.remove("open"); showWheel("tasks"); };

  /* ---------- Befehle verteilen ---------- */
  function handle(raw) {
    const q = NLU.clean(String(raw || "")).replace(/[,!]/g, " ").replace(/\s+/g, " ").trim();
    if (!q) return;
    wake(90000);
    if (alarmOn() && /^(stopp|stop|aus|ruhe|ok|okay|alarm aus|danke|ist gut|schon gut|alles klar|halt)\b/.test(q)) { stopAlarm(); hideStage("alarm"); return sayT("Alarm aus."); }
    if (stageKind === "dice" || stageKind === "coin") hideStage();
    let r;
    if ((r = cookCmd(q))) return;
    if ((r = wheelCmd(q))) return;
    if (/^(nachtmodus)\s+(an|ein|einschalten)$/.test(q)) { nightChk.checked = true; nightChk.dispatchEvent(new Event("change")); nightCheck(); return sayT("Nachtmodus ist an (22 bis 6 Uhr)."); }
    if (/^(nachtmodus)\s+(aus|ausschalten)$/.test(q)) { nightChk.checked = false; nightChk.dispatchEvent(new Event("change")); nightCheck(); return sayT("Nachtmodus ist aus."); }
    if (/^(wie spät|wie viel uhr|wieviel uhr)/.test(q)) { const d = new Date(); return talkBack("Es ist " + d.getHours() + ":" + p2(d.getMinutes()) + " Uhr."); }
    if (/^(welcher tag|welches datum|der wievielte|den wievielten)/.test(q)) return talkBack("Heute ist " + new Date().toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) + ".");
    if ((r = stopwatchCmd(q))) return;
    if ((r = timerCmd(q))) return;
    if ((r = randomCmd(q))) return;
    if (/\bwetter\b|\bregnet es\b|\bregen\b.*\b(heute|morgen)\b|\bschirm\b|\bwie warm\b|\bwie kalt\b|\btemperatur\b/.test(q)) return void weather(q);
    if ((r = countdown(q))) return;
    if ((r = notesCmd(q, raw))) return;
    const c = /^(was|wie viel|wieviel)\s+(ist|sind|ergibt|macht|gibt)\s+|^rechne\s+|^\d/.test(q) ? calc(q) : null;
    if (c) return talkBack(isNaN(c[1]) ? "Durch null kann man nicht teilen." : c[0] + " ist " + fmtN(c[1]) + ".");
    if (/\bin\s+[a-zäöüß]+\??$/.test(q) && (r = convert(q))) return;
    if ((r = logCmd(q))) return;
    return base(raw);
  }
  window.handle = handle;

  renderBar(); renderNotes(); syncMenu(); nightCheck();
})();
