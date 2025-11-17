const crypto = require("crypto");

/**
 * Return hex SHA256 of input string
 */
function sha256hex(input) {
  return crypto.createHash("sha256").update(input, "utf8").digest("hex");
}

/**
 * xorshift32 RNG. Seeded with 32-bit unsigned int.
 * Returns object { nextInt(), rand() } where rand() in [0,1)
 */
function xorshift32(seed) {
  let x = seed >>> 0;
  if (x === 0) x = 0xdeadbeef >>> 0;
  return {
    nextInt() {
      // xorshift32
      x ^= x << 13;
      x = x >>> 0;
      x ^= x >>> 17;
      x = x >>> 0;
      x ^= x << 5;
      x = x >>> 0;
      return x >>> 0;
    },
    rand() {
      // produce float in [0,1)
      const v = this.nextInt() >>> 0;
      // divide by 2^32
      return (v >>> 0) / 4294967296;
    }
  };
}

/**
 * Create PRNG seeded from combinedSeed hex string:
 * use first 4 bytes (big-endian) to make 32-bit seed.
 */
function prngFromCombinedSeed(combinedSeedHex) {
  // combinedSeedHex is hex string length 64
  const first4 = combinedSeedHex.slice(0, 8); // 8 hex chars = 4 bytes
  const seed = parseInt(first4, 16) >>> 0; // big-endian already as hex string
  return xorshift32(seed);
}

/**
 * Generate peg map (rows) given PRNG and rows R
 * - For each peg produce leftBias = 0.5 + (rand() - 0.5)*0.2
 * - round to 6 decimals
 * - returns pegMap = array of rows with leftBias numbers
 */
function generatePegMap(prng, R) {
  const pegMap = [];
  for (let r = 0; r < R; r++) {
    const row = [];
    for (let p = 0; p < r + 1; p++) {
      const rr = prng.rand();
      let leftBias = 0.5 + (rr - 0.5) * 0.2;
      leftBias = Math.max(0, Math.min(1, leftBias));
      // round to 6 decimals
      leftBias = Math.round(leftBias * 1e6) / 1e6;
      row.push(leftBias);
    }
    pegMap.push(row);
  }
  return pegMap;
}

/**
 * compute pegMapHash = sha256(JSON.stringify(pegMap))
 */
function pegMapHashOf(pegMap) {
  const s = JSON.stringify(pegMap);
  return sha256hex(s);
}

/**
 * Determine path/binIndex:
 * - Start pos = 0
 * - For r in [0..R-1]:
 *   - select peg index = min(pos, r)
 *   - compute adj = (dropColumn - floor(R/2)) * 0.01
 *   - bias' = clamp(leftBias + adj, 0, 1)
 *   - draw rnd = prng.rand(); if rnd < bias' -> Left (pos unchanged); else Right (pos++)
 * - final binIndex = pos (0..R)
 * - record decisions per row as 'L' or 'R'
 */
function computePathAndBin(prng, pegMap, dropColumn) {
  const R = pegMap.length;
  let pos = 0;
  const decisions = [];
  const adj = (dropColumn - Math.floor(R / 2)) * 0.01; // small bias
  for (let r = 0; r < R; r++) {
    const pegIndex = Math.min(pos, r);
    const leftBias = pegMap[r][pegIndex];
    let biasPrime = leftBias + adj;
    if (biasPrime < 0) biasPrime = 0;
    if (biasPrime > 1) biasPrime = 1;
    const rnd = prng.rand();
    if (rnd < biasPrime) {
      decisions.push("L");
      // pos unchanged
    } else {
      decisions.push("R");
      pos += 1;
    }
  }
  return { binIndex: pos, decisions };
}

module.exports = {
  sha256hex,
  prngFromCombinedSeed,
  generatePegMap,
  pegMapHashOf,
  computePathAndBin
};
