/* Mira: Spracheingabe für die feste Station (Handy am Ladekabel).
   1. Vosk hört offline nur auf das Weckwort „Hey Mira“ (feste Wortliste, Audio bleibt auf dem Handy).
   2. Nach dem Piepton versteht die Android-Spracherkennung den Befehl (geht dafür an Google).
      Ist sie aus oder nicht verfügbar, erkennt Vosk den Befehl offline.
   Es wird nichts aufgenommen oder gespeichert. */
(() => {
  const $ = s => document.querySelector(s);
  const btn = $("#mic"), talk = $("#talk"), stateEl = $("#state"), heard = $("#heard"), show = $("#showheard"), dot = $("#dot");
  const useGoogle = $("#google"), autostart = $("#autostart");
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const IDLE = "Ich höre auf „Hey Mira“";
  // Nur diese Wörter darf das Weckwort-Modell erkennen. Alles andere wird zu [unk].
  const GRAMMAR = JSON.stringify(["hey mira", "hallo mira", "mira", "[unk]"]);
  // Empfindlichkeit des Weckworts: Mindest-Sicherheit und ob „Hey/Hallo“ dabei sein muss
  const LEVELS = { loose: { conf: 0.45, full: false }, normal: { conf: 0.65, full: false }, strict: { conf: 0.82, full: true } };
  const levelSel = $("#wakelevel");
  try { const v = localStorage.getItem("mira.wakelevel"); if (v && LEVELS[v]) levelSel.value = v; } catch (e) {}
  levelSel.addEventListener("change", () => { try { localStorage.setItem("mira.wakelevel", levelSel.value); } catch (e) {} });
  const CMD_MS = 8000;      // so lange wird nach dem Piepton auf den Befehl gewartet (offline)
  const WORKLET = 'class P extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(4096);this.n=0}' +
    'process(i){const c=i[0]&&i[0][0];if(c){for(let k=0;k<c.length;k++){this.b[this.n++]=c[k];if(this.n===4096){this.port.postMessage(this.b,[this.b.buffer]);this.b=new Float32Array(4096);this.n=0}}}return true}}' +
    'registerProcessor("mira-mic",P)';

  let model = null, wakeRec = null, fullRec = null, ctx = null, stream = null, src = null, node = null, mute = null, lock = null, sr = null;
  let on = false, starting = false, mode = "idle", cmdTimer = 0, hideT = 0, googleBroken = false;

  const setState = t => { stateEl.textContent = t; };
  function shown(t) {
    if (!show.checked || !t) return;
    heard.textContent = "Gehört: " + t;
    clearTimeout(hideT);
    hideT = setTimeout(() => { heard.textContent = ""; }, 6000);
  }
  function beep(f) {
    try {
      if (!ctx || ctx.state !== "running") return;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f; g.gain.value = 0.08;
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + 0.12);
    } catch (e) {}
  }
  function run(cmd) {
    cmd = (cmd || "").replace(/^\s*(?:(?:hey|hallo|hi|okay|ok)\s+)?mira[\s,.!]*/i, "").trim().slice(0, 300);
    if (!cmd) return;
    window.miraSpeakNext = true;
    say(cmd, null, true);
    handle(cmd);
  }
  function backToIdle() {
    clearTimeout(cmdTimer);
    mode = "idle";
    talk.classList.remove("listen");
    setState(on ? IDLE : "Mikrofon aus");
  }

  /* ---------- Mikrofon ---------- */
  async function openMic() {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
    src = ctx.createMediaStreamSource(stream);
    src.connect(node);
    const tr = stream.getAudioTracks()[0];
    if (tr) tr.onended = () => { if (on && mode !== "google") setTimeout(resumeMic, 1000); };
  }
  function pauseMic() {
    try { src && src.disconnect(); } catch (e) {}
    try { stream && stream.getTracks().forEach(t => t.stop()); } catch (e) {}
    src = stream = null;
  }
  async function resumeMic() {
    if (!on || mode === "google") return;
    const tr = stream && stream.getAudioTracks()[0];
    if (tr && tr.readyState === "live") return;
    pauseMic();
    try {
      await openMic();
      if (ctx.state === "suspended") await ctx.resume().catch(() => {});
    } catch (e) {
      console.error(e);
      setState("Mikrofon nicht verfügbar. Ich versuche es gleich noch einmal …");
      setTimeout(resumeMic, 2000);
    }
  }
  function feed(data) {
    if (!on) return;
    if ("speechSynthesis" in window && speechSynthesis.speaking) return; // eigene Stimme nicht als Befehl hören
    try {
      if (mode === "vosk-cmd") fullRec && fullRec.acceptWaveformFloat(data, ctx.sampleRate);
      else if (mode === "idle") wakeRec && wakeRec.acceptWaveformFloat(data, ctx.sampleRate);
    } catch (e) {}
  }
  async function buildAudio() {
    ctx = new AudioContext();
    mute = ctx.createGain(); mute.gain.value = 0; mute.connect(ctx.destination);
    if (ctx.audioWorklet && window.AudioWorkletNode) {
      const url = URL.createObjectURL(new Blob([WORKLET], { type: "application/javascript" }));
      try { await ctx.audioWorklet.addModule(url); } finally { URL.revokeObjectURL(url); }
      node = new AudioWorkletNode(ctx, "mira-mic");
      node.port.onmessage = e => feed(e.data);
    } else {
      node = ctx.createScriptProcessor(4096, 1, 1);
      node.onaudioprocess = e => feed(e.inputBuffer.getChannelData(0).slice());
    }
    node.connect(mute);
  }

  /* ---------- Weckwort und Befehl ---------- */
  function onWakeResult(m) {
    const r = m && m.result; if (!r || mode !== "idle") return;
    const text = (r.text || "").trim();
    const clean = text.replace(/\[unk\]/g, "").replace(/\s+/g, " ").trim();
    if (clean) shown(clean);
    const lv = LEVELS[levelSel.value] || LEVELS.normal;
    const hit = text.match(lv.full ? /(?:^|\s)(hey|hallo) mira(?:\s|$)/ : /(?:^|\s)mira(?:\s|$)/);
    if (!hit) return;
    const words = Array.isArray(r.result) ? r.result : [];
    const need = lv.full ? [hit[1], "mira"] : ["mira"];
    for (const n of need) { const w = words.find(x => x.word === n); if (w && typeof w.conf === "number" && w.conf < lv.conf) return; }
    onWake();
  }
  function onWake() {
    beep(880);
    if (useGoogle.checked && SR && !googleBroken) startGoogle();
    else startVoskCmd();
  }
  function startVoskCmd() {
    mode = "vosk-cmd";
    talk.classList.add("listen");
    setState("Ich höre zu …");
    clearTimeout(cmdTimer);
    cmdTimer = setTimeout(() => { if (mode === "vosk-cmd") { setState("Nichts gehört."); setTimeout(backToIdle, 1500); } }, CMD_MS);
  }
  function onFullResult(m) {
    if (mode !== "vosk-cmd") return;
    const t = (m && m.result && m.result.text || "").trim();
    if (t.length < 2) return;
    shown(t); beep(660); backToIdle(); run(t);
  }
  function startGoogle(attempt = 0) {
    if (sr) return;
    mode = "google";
    talk.classList.add("listen");
    setState("Ich höre zu …");
    pauseMic(); // Android erlaubt nur einer Erkennung gleichzeitig das Mikrofon
    let done = false, safety = 0, retry = false;
    const finish = () => {
      if (done) return; done = true;
      clearTimeout(safety); sr = null;
      if (retry) { sr = null; setTimeout(() => startGoogle(1), 50); return; }
      backToIdle();
      if (on) resumeMic();
    };
    setTimeout(() => {
      try {
        sr = new SR();
        sr.lang = "de-DE"; sr.interimResults = true; sr.continuous = false; sr.maxAlternatives = 1;
        sr.onresult = e => {
          let t = "", fin = false;
          for (let i = e.resultIndex; i < e.results.length; i++) { t += e.results[i][0].transcript; if (e.results[i].isFinal) fin = true; }
          shown(t);
          if (fin) { beep(660); run(t); }
        };
        sr.onerror = e => {
          const err = e && e.error;
          if (err === "no-speech" || err === "aborted") return;
          if (err === "audio-capture" && attempt === 0) { retry = true; return; } // Mikrofon war evtl. noch belegt
          if (["not-allowed", "service-not-allowed", "audio-capture", "language-not-supported"].includes(err)) {
            googleBroken = true;
            say("Die Android-Spracherkennung ist nicht verfügbar (" + err + "). Ich verstehe Befehle jetzt offline. Sag noch einmal „Hey Mira“.");
          } else if (err === "network") {
            say("Keine Internetverbindung für die Spracherkennung. Sag noch einmal „Hey Mira“, dann versuche ich es offline.");
            googleBroken = true; setTimeout(() => { googleBroken = false; }, 5 * 60000);
          }
        };
        sr.onend = finish;
        sr.start();
        safety = setTimeout(() => { try { sr && sr.abort(); } catch (e) {} finish(); }, 9000); // bei laufendem Fernseher nicht endlos mithören
      } catch (e) {
        console.error(e); googleBroken = true; finish();
      }
    }, attempt ? 700 : 150);
  }

  /* ---------- Sprachmodell ---------- */
  async function checkModelFile() {
    const r = await fetch("model.tar.gz");
    if (!r.ok) throw new Error("model.tar.gz nicht gefunden (Status " + r.status + ")");
    // Nur den Anfang prüfen, nicht die ganzen 46 MB doppelt laden
    const total = +r.headers.get("content-length") || 0;
    const reader = r.body.getReader();
    const { value } = await reader.read();
    try { await reader.cancel(); } catch (e) {}
    if (!value || value[0] !== 0x1f || value[1] !== 0x8b) throw new Error("model.tar.gz ist kein gz-Archiv (Content-Encoding: " + (r.headers.get("content-encoding") || "keins") + ")");
    if (total && total < 20e6 && !r.headers.get("content-encoding")) throw new Error("model.tar.gz ist zu klein (" + (total / 1e6).toFixed(1) + " MB)");
  }
  async function loadModel() {
    if (model) return;
    await checkModelFile();
    const t0 = Date.now();
    const tick = setInterval(() => setState("Sprachmodell wird entpackt … " + Math.round((Date.now() - t0) / 1000) + " s"), 1000);
    try {
      model = await Promise.race([
        Vosk.createModel(new URL("model.tar.gz", location.href).href),
        new Promise((_, rej) => setTimeout(() => rej(new Error("Zeitüberschreitung nach 3 Minuten beim Laden des Sprachmodells")), 180000))
      ]);
    } finally { clearInterval(tick); }
  }

  /* ---------- Ein / Aus ---------- */
  async function start() {
    if (on || starting) return;
    starting = true; btn.disabled = true;
    try {
      setState("Sprachmodell wird geladen (beim ersten Mal ca. 46 MB) …");
      await loadModel();
      await buildAudio();
      wakeRec = new model.KaldiRecognizer(ctx.sampleRate, GRAMMAR);
      wakeRec.setWords(true);
      wakeRec.on("result", onWakeResult);
      fullRec = new model.KaldiRecognizer(ctx.sampleRate);
      fullRec.on("result", onFullResult);
      fullRec.on("partialresult", m => { if (mode === "vosk-cmd" && m.result && m.result.partial) shown(m.result.partial); });
      on = true;
      await openMic();
      try { lock = await navigator.wakeLock.request("screen"); } catch (e) {}
      dot.classList.add("on");
      btn.textContent = "Ausschalten";
      if (ctx.state !== "running") await ctx.resume().catch(() => {});
      if (ctx.state !== "running") {
        setState("Bitte einmal auf den Bildschirm tippen, dann höre ich zu.");
        document.addEventListener("pointerdown", () => ctx && ctx.resume().then(() => { if (on && mode === "idle") setState(IDLE); }), { once: true });
      } else backToIdle();
    } catch (e) {
      stop();
      console.error(e);
      if (e && e.name === "NotAllowedError") setState("Mikrofon nicht erlaubt. Erlaube es in den Browser-Einstellungen für diese Seite.");
      else setState("Fehler: " + (e && e.message ? e.message : "Sprachmodell oder Mikrofon nicht verfügbar"));
    }
    starting = false; btn.disabled = false;
  }
  function stop() {
    clearTimeout(cmdTimer);
    try { sr && sr.abort(); } catch (e) {}
    pauseMic();
    try { node && node.disconnect(); } catch (e) {}
    try { wakeRec && wakeRec.remove(); } catch (e) {}
    try { fullRec && fullRec.remove(); } catch (e) {}
    try { ctx && ctx.close(); } catch (e) {}
    try { lock && lock.release(); } catch (e) {}
    node = mute = wakeRec = fullRec = ctx = lock = sr = null;
    on = false; mode = "idle";
    dot.classList.remove("on"); talk.classList.remove("listen");
    btn.textContent = "Einschalten";
    heard.textContent = "";
  }

  btn.onclick = () => { if (on) { stop(); setState("Mikrofon aus"); } else start(); };
  // 🎤: sofort einen Befehl sprechen, ohne „Hey Mira“
  talk.onclick = () => {
    if (mode === "google") { try { sr && sr.stop(); } catch (e) {} return; }
    if (mode === "vosk-cmd") { backToIdle(); return; }
    if (useGoogle.checked && SR && !googleBroken) { if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {}); beep(880); startGoogle(); return; }
    if (on) { beep(880); startVoskCmd(); return; }
    setState(SR ? "Schalte zuerst das Mikrofon ein." : "Dieser Browser hat keine Spracherkennung. Schalte das Mikrofon ein und sag „Hey Mira“.");
  };

  // Für andere Teile (z. B. das Aufgaben-Rad): einmal ohne Weckwort zuhören
  window.miraListen = () => {
    if (mode !== "idle") return false;
    if (useGoogle.checked && SR && !googleBroken) { beep(880); startGoogle(); return true; }
    if (on) { beep(880); startVoskCmd(); return true; }
    return false;
  };

  // Station: Bildschirm anlassen und Mikrofon wiederbeleben
  document.addEventListener("visibilitychange", async () => {
    if (!on || document.visibilityState !== "visible") return;
    try { lock = await navigator.wakeLock.request("screen"); } catch (e) {}
    if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
    resumeMic();
  });
  setInterval(() => { if (on && mode === "idle") resumeMic(); }, 30000);

  if (!SR) { useGoogle.checked = false; useGoogle.disabled = true; }
  if (autostart.checked) start();
})();
