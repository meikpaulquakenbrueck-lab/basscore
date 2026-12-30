import { test } from "node:test";
import assert from "node:assert/strict";
import { wav, gain, reserve, presets } from "./web/core.js";
test("gain and reserve", () => {
  assert.equal(gain(0), 1);
  assert.equal(reserve([3, -4, 4]), -7);
  assert.equal(reserve([10, 12]), -18);
  for (const row of Object.values(presets)) assert.equal(row.length, 6);
});
test("stereo PCM header, interleaving and clipping", () => {
  const b = wav({
    numberOfChannels: 2,
    length: 2,
    sampleRate: 44100,
    getChannelData: (i) => (i ? [2, 0] : [-1, 0.5]),
  });
  const v = new DataView(b);
  assert.equal(v.getUint32(40, true), 8);
  assert.equal(v.getUint32(24, true), 44100);
  assert.deepEqual(
    [44, 46, 48, 50].map((i) => v.getInt16(i, true)),
    [-32768, 32767, 16384, 0],
  );
});
