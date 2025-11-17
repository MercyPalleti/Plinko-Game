const express = require("express");
const router = express.Router();
const { v4: uuidv4 } = require("uuid");
const {
  sha256hex,
  prngFromCombinedSeed,
  generatePegMap,
  pegMapHashOf,
  computePathAndBin
} = require("../lib/fairness");

const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const ROWS = 12;

router.post("/commit", async (req, res) => {
  // create a round with serverSeed and nonce and store commitHex
  // Server chooses random serverSeed and nonce
  const serverSeed = cryptoRandomHex(32); // 32 bytes -> 64 hex chars
  const nonce = Math.floor(Math.random() * 1e9).toString();
  const commitHex = sha256hex(`${serverSeed}:${nonce}`);
  // persist round
  const round = await prisma.round.create({
    data: {
      status: "CREATED",
      nonce,
      commitHex,
      serverSeed: null,
      clientSeed: "",
      combinedSeed: "",
      pegMapHash: "",
      rows: ROWS,
      dropColumn: 0,
      binIndex: 0,
      payoutMultiplier: 1.0,
      betCents: 0,
      pathJson: []
    }
  });
  // store serverSeed in memory in DB? We will keep it in DB only after reveal.
  // To allow reveal later, we need to temporarily store the serverSeed somewhere safe; here for simplicity we store
  // the seed in a temporary in-memory map keyed by round.id. In production use a secrets store.
  // For this test assignment, we'll store in a simple object.
  serverSeedStore[round.id] = serverSeed;
  res.json({ roundId: round.id, commitHex, nonce });
});

router.post("/:id/start", async (req, res) => {
  const id = req.params.id;
  const { clientSeed, betCents = 100, dropColumn = 6 } = req.body;
  const r = await prisma.round.findUnique({ where: { id } });
  if (!r) return res.status(404).json({ error: "Round not found" });
  if (!serverSeedStore[id]) return res.status(400).json({ error: "Server seed not prepared for round" });

  const serverSeed = serverSeedStore[id];
  const nonce = r.nonce;
  const combinedSeed = sha256hex(`${serverSeed}:${clientSeed}:${nonce}`);
  const prng = prngFromCombinedSeed(combinedSeed);

  // Generate peg map using PRNG (consuming PRNG stream)
  const pegMap = generatePegMap(prng, ROWS);
  const pegHash = pegMapHashOf(pegMap);

  // For decisions, we need to use same prng stream order: generatePath with same PRNG (which is already advanced by generatePegMap).
  const { binIndex, decisions } = computePathAndBin(prng, pegMap, dropColumn);

  // simple payout multiplier mapping (edges pay more)
  const paytable = makePaytable(ROWS); // array length ROWS+1
  const payoutMultiplier = paytable[binIndex];

  const updated = await prisma.round.update({
    where: { id },
    data: {
      status: "STARTED",
      clientSeed,
      combinedSeed,
      pegMapHash: pegHash,
      dropColumn,
      binIndex,
      payoutMultiplier,
      betCents,
      pathJson: decisions
    }
  });

  res.json({
    roundId: id,
    pegMapHash: pegHash,
    rows: ROWS,
    binIndex,
    decisions
  });
});

router.post("/:id/reveal", async (req, res) => {
  const id = req.params.id;
  const serverProvidedSeed = req.body.serverSeed;
  const r = await prisma.round.findUnique({ where: { id } });
  if (!r) return res.status(404).json({ error: "Round not found" });
  const expectedStoredSeed = serverSeedStore[id];
  if (!expectedStoredSeed) return res.status(400).json({ error: "Server seed not available to reveal (maybe already revealed)" });
  // If client provided a seed, validate? We accept provided seed only if matches stored one
  if (serverProvidedSeed && serverProvidedSeed !== expectedStoredSeed) {
    return res.status(400).json({ error: "serverSeed does not match stored seed for this round" });
  }
  const serverSeed = expectedStoredSeed;
  // compute commit
  const commitHex = sha256hex(`${serverSeed}:${r.nonce}`);
  if (commitHex !== r.commitHex) {
    // This should not happen
  }
  const updated = await prisma.round.update({
    where: { id },
    data: {
      status: "REVEALED",
      serverSeed,
      revealedAt: new Date()
    }
  });
  // Optionally remove seed from in-memory store
  delete serverSeedStore[id];
  res.json({ roundId: id, serverSeed });
});

router.get("/:id", async (req, res) => {
  const id = req.params.id;
  const r = await prisma.round.findUnique({ where: { id } });
  if (!r) return res.status(404).json({ error: "Round not found" });
  res.json(r);
});

router.get("/verify", async (req, res) => {
  const { serverSeed, clientSeed, nonce, dropColumn } = req.query;
  if (!serverSeed || !clientSeed || !nonce) {
    return res.status(400).json({ error: "serverSeed, clientSeed and nonce required" });
  }
  const commitHex = sha256hex(`${serverSeed}:${nonce}`);
  const combinedSeed = sha256hex(`${serverSeed}:${clientSeed}:${nonce}`);
  const prng = prngFromCombinedSeed(combinedSeed);
  const pegMap = generatePegMap(prng, ROWS);
  const pegHash = pegMapHashOf(pegMap);
  const { binIndex, decisions } = computePathAndBin(prng, pegMap, parseInt(dropColumn ?? Math.floor(ROWS/2)));
  res.json({ commitHex, combinedSeed, pegMapHash: pegHash, binIndex, decisions });
});

module.exports = router;

/* helpers and small store below */

const serverSeedStore = {}; // simple in-memory store for chosen server seeds

function cryptoRandomHex(bytes) {
  return require("crypto").randomBytes(bytes).toString("hex");
}

function makePaytable(R) {
  // symmetrical payout: edges higher value
  const N = R + 1;
  const table = new Array(N);
  const center = Math.floor(R/2);
  for (let i = 0; i < N; i++) {
    const dist = Math.abs(i - center);
    // simple mapping: center = 1.0; edges up to 3.0
    const multiplier = 1 + (dist / center) * 2; // 1..3
    table[i] = Math.round(multiplier * 1000) / 1000;
  }
  return table;
}
