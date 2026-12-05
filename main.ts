// Final edition of the 4 December 2026 world-news broadsheet, entered in
// make.fun's "Sum up 4 December's world news in one image" bounty.
//
// The picture is baked into this repo as entry.png (a 1024x1024 palette PNG,
// 302,913 bytes). This program does not draw anything: it carries that file
// to /output/entry.png, after proving it still obeys the contest limits.
// Node 22+, standard library only, no network, no randomness — two runs
// write the same bytes.
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const SOURCE = join(HERE, "entry.png");
const TARGET = "/output/entry.png";
const MAX_BYTES = 1024 * 1024;
const MAX_SIDE = 1024;
// sha256 of entry.png exactly as committed; the written copy must hash
// to this same value, so a corrupted or swapped image can never ship.
const EXPECTED_SHA256 =
  "831c79f3e19702e9c2aa742868e52301b010e246dddb659f1a4a75e8d283fddb";

const bytes = readFileSync(SOURCE);
if (bytes.length > MAX_BYTES) {
  throw new Error(
    `entry.png is ${bytes.length} bytes, over the ${MAX_BYTES} byte limit`,
  );
}
// The file must really be a PNG: its first eight bytes are the fixed
// PNG signature. Checking this before reading the IHDR fields keeps a
// misnamed or truncated file from passing as a valid picture.
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
if (bytes.length < 24 || !bytes.subarray(0, 8).equals(PNG_SIGNATURE)) {
  throw new Error("entry.png does not start with the PNG signature");
}
// A PNG stores its width and height as big-endian uint32s at offsets
// 16 and 20 of the file, right after the 8-byte signature and the IHDR
// chunk header.
const width = bytes.readUInt32BE(16);
const height = bytes.readUInt32BE(20);
if (width > MAX_SIDE || height > MAX_SIDE) {
  throw new Error(
    `entry.png is ${width}x${height}, over the ${MAX_SIDE}x${MAX_SIDE} limit`,
  );
}
const digest = createHash("sha256").update(bytes).digest("hex");
if (digest !== EXPECTED_SHA256) {
  throw new Error(`entry.png sha256 mismatch: got ${digest}`);
}

mkdirSync("/output", { recursive: true });
copyFileSync(SOURCE, TARGET);

const copied = readFileSync(TARGET);
const copiedDigest = createHash("sha256").update(copied).digest("hex");
if (copiedDigest !== EXPECTED_SHA256) {
  throw new Error(`copied entry.png sha256 mismatch: got ${copiedDigest}`);
}
console.log(
  `wrote ${TARGET}: ${width}x${height}, ${copied.length} bytes, sha256 ${copiedDigest}`,
);
