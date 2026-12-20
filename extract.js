"use strict";
const filename = "scimitar_final.xex";
const expected = "4af86b7eb4630379cafac1a8a5ee6f25caa5352182e380f52ca6d1052bad1a98";
const sector = 2048;
const decode = bytes => new TextDecoder("latin1").decode(bytes);

async function extract(iso) {
  async function read(start, length) {
    if (start + length > iso.size) throw Error("The disc image is incomplete. Check that the download finished.");
    const bytes = await iso.slice(start, start + length).arrayBuffer();
    if (bytes.byteLength !== length) throw Error("Couldn’t read the file. Save it on this device and try again.");
    return new DataView(bytes);
  }
  for (const base of [0, 0xfb20, 0x20600, 0x2080000, 0xfd90000]) {
    const pos = base + 32 * sector;
    if (pos + 28 > iso.size) continue;
    const header = await read(pos, 28);
    if (decode(new Uint8Array(header.buffer, 0, 20)) !== "MICROSOFT*XBOX*MEDIA") continue;
    const size = header.getUint32(24, true);
    if (!size || size > 32 * 1024 * 1024) throw Error("Invalid Xbox directory.");
    const table = await read(base + sector * header.getUint32(20, true), size);
    const pending = [0], seen = new Set();
    while (pending.length) {
      const p = pending.pop();
      if (seen.has(p) || p + 14 > size) continue;
      if (seen.size >= 65536) throw Error("Invalid directory structure.");
      seen.add(p);
      const left = table.getUint16(p, true), right = table.getUint16(p + 2, true);
      if (left === 65535) {
        if (p % sector) pending.push(Math.ceil(p / sector) * sector);
        continue;
      }
      if (left) pending.push(left * 4);
      if (right) pending.push(right * 4);
      const n = table.getUint8(p + 13);
      if (!n || p + 14 + n > size || (table.getUint8(p + 12) & 16)) continue;
      const name = decode(new Uint8Array(table.buffer, p + 14, n)).toLowerCase();
      if (name !== filename) continue;
      const length = table.getUint32(p + 8, true);
      const mismatch = "This edition doesn’t match the port. Use Disc 1 with media ID 45F25A2A.";
      if (length !== 13541376) throw Error(mismatch);
      const data = await read(base + sector * table.getUint32(p + 4, true), length);
      const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
      if (Array.from(digest, b => b.toString(16).padStart(2,"0")).join("") !== expected) throw Error(mismatch);
      return new File([data], filename, {type:"application/octet-stream"});
    }
    throw Error("Campaign file missing. Choose Assassin’s Creed III Disc 1, the single-player disc.");
  }
  throw Error("No Xbox 360 partition found. Choose the unpacked Disc 1 ISO.");
}

if (typeof module !== "undefined") module.exports = extract;
