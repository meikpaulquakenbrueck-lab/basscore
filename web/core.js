export const presets = {
  Druck: [4, 2, 0, 0, 1, -4],
  Tiefe: [7, 1, -1, 0, 1, -8],
  Stimme: [-4, -2, 1, 3, 1, -4],
  Klarheit: [0, -1, 0, 2, 3, -5],
  Neutral: [0, 0, 0, 0, 0, 0],
};
export const gain = (db) => 10 ** (db / 20);
export const reserve = (a) =>
  Math.max(-18, -a.reduce((s, n) => s + Math.max(n, 0), 0));
export function wav(buffer) {
  const n = buffer.numberOfChannels,
    size = buffer.length * n * 2;
  const b = new ArrayBuffer(44 + size),
    v = new DataView(b);
  const put = (offset, s) => {
    for (let i = 0; i < s.length; i++) v.setUint8(offset + i, s.charCodeAt(i));
  };
  const u = (o, x) => v.setUint32(o, x, true);
  put(0, "RIFF");
  u(4, 36 + size);
  put(8, "WAVEfmt ");
  u(16, 16);
  v.setUint16(20, 1, true);
  v.setUint16(22, n, true);
  u(24, buffer.sampleRate);
  u(28, buffer.sampleRate * n * 2);
  v.setUint16(32, n * 2, true);
  v.setUint16(34, 16, true);
  put(36, "data");
  u(40, size);
  for (let c = 0; c < n; c++) {
    const ch = buffer.getChannelData(c);
    for (let i = 0; i < ch.length; i++) {
      const y = Math.min(1, Math.max(-1, ch[i]));
      v.setInt16(
        44 + 2 * (i * n + c),
        Math.round(y * (y < 0 ? 32768 : 32767)),
        true,
      );
    }
  }
  return b;
}
export function graph(ctx, src, dest) {
  const pre = ctx.createGain(),
    dry = ctx.createGain(),
    wet = ctx.createGain();
  src.connect(dry).connect(dest);
  src.connect(pre);
  let prev = pre;
  const filters = [60, 160, 600, 3000, 10000].map((f, i) => {
    const b = ctx.createBiquadFilter();
    b.type = i === 0 ? "lowshelf" : i === 4 ? "highshelf" : "peaking";
    b.frequency.value = f;
    b.Q.value = 1.1;
    prev.connect(b);
    prev = b;
    return b;
  });
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -2;
  limiter.knee.value = 2;
  limiter.ratio.value = 18;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.15;
  prev.connect(limiter).connect(wet).connect(dest);
  return (a, original = false, instant = false) => {
    const set = (p, x) => {
      if (instant) p.value = x;
      else p.setTargetAtTime(x, ctx.currentTime, 0.012);
    };
    set(pre.gain, gain(a[5]));
    filters.forEach((f, i) => set(f.gain, a[i]));
    set(dry.gain, original ? 1 : 0);
    set(wet.gain, original ? 0 : 1);
  };
}
