const fs = require("node:fs");
// Node 24 openAsBlob truncates these >8 GiB files to 32-bit lengths.
function disc(path) {
  return {size:fs.statSync(path).size, slice(start,end) {
    const fd = fs.openSync(path, "r");
    try {
      const data = Buffer.alloc(end-start);
      assert.equal(fs.readSync(fd,data,0,data.length,start),data.length);
      return new Blob([data]);
    } finally { fs.closeSync(fd); }
  }};
}
const assert = require("node:assert/strict");
const extract = require("./extract.js");
(async () => {
  const [good, wrong] = process.argv.slice(2);
  const iso = disc(good);
  let total = 0;
  const file = await extract({size:iso.size, slice(start,end) {
    total += end - start;
    return iso.slice(start,end);
  }});
  assert.equal(file.name, "scimitar_final.xex");
  assert.equal(file.size, 13541376);
  assert(total < 15 * 1024 * 1024);
  console.log("Verified Disc 1. Bytes read:", total, "of", iso.size);
  await assert.rejects(extract(disc(wrong)), /Campaign file missing|edition/);
  await assert.rejects(extract(new Blob(["bad"])), /partition/);
  console.log("Rejected wrong disc and invalid file.");
})();
