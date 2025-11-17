require("dotenv").config();
const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const roundsRouter = require("./routes/rounds");

const app = express();
app.use(cors());
app.use(bodyParser.json());

app.use("/api/rounds", roundsRouter);

// simple root
app.get("/", (req, res) => res.send("Plinko Lab API"));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
