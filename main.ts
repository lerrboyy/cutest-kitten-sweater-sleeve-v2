// Cutest Kitten Picture Showdown — entry program.
//
// Writes the one AI-generated kitten picture held in this repository
// (assets/kitten.jpg) to /output/entry.png, byte for byte, with no network
// use and no randomness, so every run produces the identical file.
//
// The picture: a tiny ginger kitten peeking out of a chunky-knit
// mustard-yellow sweater sleeve, one paw hooked over the cuff, huge amber
// eyes on the viewer, warm late-afternoon light. Generated fresh for this
// entry; the program only copies it.
//
// Gate (from the bounty kit): /output/entry.png must be a whole PNG or
// JPEG, at most 1,048,576 bytes and at most 1024 by 1024 pixels. This
// program validates the held image against that gate before writing, and
// re-validates the written file afterwards.

import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const MAX_BYTES = 1_048_576;
const MAX_DIMENSION = 1024;

// The held picture lives next to this program in the repository.
const HERE = dirname(fileURLToPath(import.meta.url));
const SOURCE = join(HERE, "assets", "kitten.jpg");
const OUT_DIR = "/output";
const OUT_PATH = join(OUT_DIR, "entry.png");

function fail(message) {
  console.error(`error: ${message}`);
  process.exit(1);
}

// CRC-32 (IEEE 802.3) over a byte range, for validating PNG chunk CRCs.
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

// Read the two-byte JPEG magic and the PNG magic, and the dimensions of
// either format, straight from the bytes. No decoder, no dependencies.
function describeImage(bytes) {
  const isPng =
    bytes.length >= 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a;
  const isJpeg = bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xd8;

  if (isPng) {
    if (bytes.length < 24) fail("PNG is truncated before its IHDR chunk");
    // The first chunk must be IHDR, and its stored CRC must match the
    // chunk's type + data, so a truncated or corrupted PNG is caught here
    // instead of reaching the judge.
    const ihdrLength = bytes.readUInt32BE(8);
    const ihdrType = bytes.toString("ascii", 12, 16);
    if (ihdrLength !== 13 || ihdrType !== "IHDR") fail("PNG's first chunk is not IHDR");
    if (bytes.length < 8 + 12 + 13 + 4) fail("PNG is truncated inside its IHDR chunk");
    const storedCrc = bytes.readUInt32BE(8 + 12 + 13);
    const computedCrc = crc32(bytes.subarray(12, 12 + 4 + 13));
    if (storedCrc !== computedCrc) fail("PNG IHDR CRC mismatch: file is corrupt");
    const width = bytes.readUInt32BE(16);
    const height = bytes.readUInt32BE(20);
    return { format: "PNG", width, height };
  }

  if (isJpeg) {
    // Walk the JPEG markers to the first Start-Of-Frame segment, which
    // carries the height and width.
    let offset = 2;
    while (offset + 9 < bytes.length) {
      if (bytes[offset] !== 0xff) fail("JPEG stream is corrupt: expected a marker");
      const marker = bytes[offset + 1];
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
        offset += 2;
        continue;
      }
      const length = bytes.readUInt16BE(offset + 2);
      if (length < 2 || offset + 2 + length > bytes.length) fail("JPEG segment overruns the file");
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        const height = bytes.readUInt16BE(offset + 5);
        const width = bytes.readUInt16BE(offset + 7);
        // A whole JPEG ends with the EOI marker 0xFFD9; a file cut short
        // before it is truncated, not a valid entry.
        if (bytes[bytes.length - 2] !== 0xff || bytes[bytes.length - 1] !== 0xd9) {
          fail("JPEG is truncated: missing the end-of-image marker");
        }
        return { format: "JPEG", width, height };
      }
      offset += 2 + length;
    }
    fail("JPEG has no Start-Of-Frame segment");
  }

  fail("held image is neither a PNG nor a JPEG");
}

function checkGate(bytes, label) {
  if (bytes.length > MAX_BYTES) {
    fail(`${label} is ${bytes.length} bytes, over the 1,048,576-byte limit`);
  }
  const info = describeImage(bytes);
  if (info.width > MAX_DIMENSION || info.height > MAX_DIMENSION) {
    fail(`${label} is ${info.width}x${info.height}, over the 1024x1024 limit`);
  }
  return info;
}

function main() {
  if (!existsSync(SOURCE)) fail(`held image missing: ${SOURCE}`);
  const bytes = readFileSync(SOURCE);
  const info = checkGate(bytes, "held image");

  // Clear only the CONTENTS of /output. /output itself is a grader mount
  // point and must never be removed.
  mkdirSync(OUT_DIR, { recursive: true });
  for (const entry of readdirSync(OUT_DIR)) {
    rmSync(join(OUT_DIR, entry), { recursive: true, force: true });
  }

  copyFileSync(SOURCE, OUT_PATH);

  const written = readFileSync(OUT_PATH);
  const sourceHash = createHash("sha256").update(bytes).digest("hex");
  const writtenHash = createHash("sha256").update(written).digest("hex");
  if (writtenHash !== sourceHash) fail("written file differs from the held image");
  const writtenInfo = checkGate(written, "written image");
  const size = statSync(OUT_PATH).size;
  console.log(
    `wrote ${OUT_PATH}: ${writtenInfo.format} ${writtenInfo.width}x${writtenInfo.height}, ${size} bytes, sha256 ${writtenHash.slice(0, 16)}… (gate: OK)`
  );
}

main();
