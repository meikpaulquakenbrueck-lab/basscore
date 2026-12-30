import { presets, wav, graph, reserve } from "./core.js";
import { $, on, say, slider, val, surface, color, download } from "./ui.js";
const player = $("player"),
  ids = ["b0", "b1", "b2", "b3", "b4", "pre"],
  values = () => ids.map(val);
let ctx,
  analyzer,
  stream,
  input,
  file,
  url,
  apply,
  original = false,
  saving = false;
function changed() {
  apply?.(values(), original);
  for (const b of $("presets").children)
    b.setAttribute(
      "aria-pressed",
      String(presets[b.textContent].every((v, i) => v === values()[i])),
    );
}
const sync = ids.map((id) => slider(id, changed));
function preset(n) {
  presets[n].forEach((v, i) => ($(ids[i]).value = v));
  sync.forEach((f) => f());
}
for (const name of Object.keys(presets).slice(0, -1)) {
  const b = document.createElement("button");
  b.textContent = name;
  b.onclick = () => preset(name);
  $("presets").append(b);
}
changed();
on("flat", () => preset("Neutral"));
on("headroom", () => {
  $("pre").value = reserve(values().slice(0, 5));
  sync[5]();
});
on("bypass", () => {
  original = !original;
  $("bypass").setAttribute("aria-pressed", String(original));
  $("bypass").textContent = original ? "EQ aktivieren" : "Original hören";
  changed();
  say(
    original
      ? "Originalsignal aktiv. Der Export verwendet weiterhin die EQ-Einstellungen."
      : "Klangprofil aktiv.",
  );
});
async function ready() {
  if (!ctx) {
    ctx = new AudioContext();
    const mix = ctx.createGain();
    ctx.createMediaElementSource(player).connect(mix);
    analyzer = ctx.createAnalyser();
    analyzer.fftSize = 4096;
    analyzer.smoothingTimeConstant = 0.8;
    analyzer.connect(ctx.destination);
    apply = graph(ctx, mix, analyzer);
    apply(values(), original, true);
    input = mix;
  }
  await ctx.resume();
}
let capture;
function unshare() {
  const old = stream;
  stream = null;
  capture?.disconnect();
  capture = null;
  old?.getTracks().forEach((t) => t.stop());
  player.hidden = false;
  $("share").textContent = "Tab-Audio";
  $("mode").textContent = "Bereit";
  $("track").textContent = file?.name || "Lokale Audiodatei wählen";
  $("save").disabled = !file || saving;
}
on(
  "file",
  async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    await ready();
    player.pause();
    unshare();
    if (url) URL.revokeObjectURL(url);
    file = f;
    url = URL.createObjectURL(f);
    player.src = url;
    $("track").textContent = f.name;
    $("save").disabled = saving;
    say("Drücke Play. Alle Klangregler reagieren während der Wiedergabe.");
  },
  "change",
);
on(
  "player",
  async () => {
    await ready();
    $("mode").textContent = "Wiedergabe";
  },
  "play",
);
on(
  "player",
  () => {
    $("mode").textContent = "Pause";
  },
  "pause",
);
on(
  "player",
  () => say("Der Browser konnte die Datei nicht abspielen.", true),
  "error",
);
on("share", async () => {
  if (stream) {
    unshare();
    say("Freigabe beendet.");
    return;
  }
  if (!navigator.mediaDevices?.getDisplayMedia)
    throw Error("Tab-Audio ist in diesem Browser nicht verfügbar.");
  const shared = await navigator.mediaDevices.getDisplayMedia({
    video: { displaySurface: "browser" },
    audio: { suppressLocalAudioPlayback: true },
    selfBrowserSurface: "exclude",
    systemAudio: "exclude",
  });
  try {
    if (
      !shared.getAudioTracks().length ||
      shared.getVideoTracks()[0]?.getSettings().displaySurface !== "browser"
    )
      throw Error("Wähle einen Browser-Tab und aktiviere die Audiofreigabe.");
    await ready();
    player.pause();
    stream = shared;
    capture = ctx.createMediaStreamSource(stream);
    capture.connect(input);
    for (const t of stream.getTracks())
      t.onended = () => {
        if (stream === shared) unshare();
      };
    player.hidden = true;
    $("track").textContent = "Freigegebenes Tab-Audio";
    $("save").disabled = true;
    $("share").textContent = "Freigabe beenden";
    $("mode").textContent = "Live";
    say(
      "Du hörst den freigegebenen Tab. Bei doppeltem Ton die Freigabe beenden.",
    );
  } catch (err) {
    shared.getTracks().forEach((t) => t.stop());
    unshare();
    throw err;
  }
});
on("save", async () => {
  const source = file;
  if (!source || saving) return;
  if (
    source.size > 96 * 1024 * 1024 ||
    !Number.isFinite(player.duration) ||
    player.duration > 360
  )
    throw Error(
      "Der Export unterstützt geladene Audiodateien bis 6 Minuten und 96 MiB.",
    );
  saving = true;
  $("save").disabled = true;
  const settings = values();
  say("WAV wird lokal berechnet …");
  try {
    const audio = await ctx.decodeAudioData(await source.arrayBuffer());
    if (audio.duration > 360) throw Error("Datei ist länger als 6 Minuten.");
    const off = new OfflineAudioContext(
      2,
      Math.ceil(audio.duration * 44100),
      44100,
    );
    const src = off.createBufferSource();
    src.buffer = audio;
    graph(off, src, off.destination)(settings, false, true);
    src.start(0);
    const out = await off.startRendering();
    download(
      new Blob([wav(out)], { type: "audio/wav" }),
      source.name.replace(/\.[^.]+$/, "") + "-BASSCORE.wav",
    );
    say("WAV erstellt. Das Original bleibt unverändert.");
  } finally {
    saving = false;
    $("save").disabled = !file || !!stream;
  }
});
let bins;
function render() {
  requestAnimationFrame(render);
  const s = surface("scope");
  if (!s) return;
  const { g, w, h } = s;
  if (analyzer) {
    bins ??= new Uint8Array(analyzer.frequencyBinCount);
    analyzer.getByteFrequencyData(bins);
  }
  g.strokeStyle = "#25313e";
  for (let i = 0; i < 5; i++) {
    g.beginPath();
    g.moveTo(0, (h * i) / 5);
    g.lineTo(w, (h * i) / 5);
    g.stroke();
  }
  const count = Math.floor(w / 9),
    width = w / count,
    grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#e1fff7");
  grad.addColorStop(0.4, color);
  grad.addColorStop(1, "#23695e");
  g.fillStyle = grad;
  for (let i = 0; i < count; i++) {
    const hz = 32 * 500 ** (i / count),
      height = Math.max(
        3,
        ((bins?.[Math.round((hz * 4096) / (ctx?.sampleRate || 48000))] || 0) /
          255) **
          1.7 *
          (h - 5),
      );
    g.fillRect(i * width, h - height, width - 3, height);
  }
}
render();
function close() {
  unshare();
  player.pause();
  if (url) URL.revokeObjectURL(url);
  ctx?.close();
}
window.addEventListener("cleanup", close, { once: true });
window.addEventListener("pagehide", close, { once: true });
say(
  "Öffne eine eigene Audiodatei oder teile den Ton eines Browser-Tabs. Andere Windows-Apps bleiben unverändert.",
);
