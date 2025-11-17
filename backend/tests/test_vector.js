const {
  sha256hex,
  prngFromCombinedSeed,
  generatePegMap
} = require("../lib/fairness");

const assert = require("assert");

const rows = 12;
const serverSeed = "b2a5f3f32a4d9c6ee7a8c1d33456677890abcdeffedcba0987654321ffeeddcc";
const nonce = "42";
const clientSeed = "candidate-hello";

const expected = {
  commitHex: "bb9acdc67f3f18f3345236a01f0e5072596657a9005c7d8a22cff061451a6b34",
  combinedSeed: "e1dddf77de27d395ea2be2ed49aa2a59bd6bf12ee8d350c16c008abd406c07e0",
  firstRand5: [
    0.1106166649,
    0.7625129214,
    0.0439292176,
    0.4578678815,
    0.3438999297
  ]
};

const commitHex = sha256hex(`${serverSeed}:${nonce}`);
console.log("commitHex:", commitHex);
assert.strictEqual(commitHex, expected.commitHex, "commitHex mismatch");

const combinedSeed = sha256hex(`${serverSeed}:${clientSeed}:${nonce}`);
console.log("combinedSeed:", combinedSeed);
assert.strictEqual(combinedSeed, expected.combinedSeed, "combinedSeed mismatch");

const prng = prngFromCombinedSeed(combinedSeed);
const got = [];
for (let i = 0; i < 5; i++) {
  got.push(prng.rand());
}
console.log("first 5 rand():", got.map(v => v.toFixed(10)));
for (let i = 0; i < 5; i++) {
  const diff = Math.abs(got[i] - expected.firstRand5[i]);
  console.log(i, got[i], expected.firstRand5[i], "diff", diff);
  assert(diff < 1e-7, `rand[${i}] mismatch`);
}
console.log("Test vector matched ✅");
