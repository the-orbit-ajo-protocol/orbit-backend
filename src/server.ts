import express from "express";
import cors from "cors";
import helmet from "helmet";
import { createServer } from "node:http";

// Soroban's u64/i128/u128 types decode to native `bigint`, which
// `JSON.stringify`/`res.json()` can't serialize by default.
(BigInt.prototype as unknown as { toJSON: () => string }).toJSON = function () {
  return this.toString();
};
import { config } from "./config.js";
import { orbitsRouter } from "./routes/orbits.js";
import { factoryRouter } from "./routes/factory.js";
import { txRouter } from "./routes/tx.js";
import { sep24Router } from "./routes/sep24.js";
import { initWebSocketHub } from "./ws/hub.js";
import { startIndexer } from "./indexer/poller.js";

const app = express();
app.use(helmet());
app.use(cors({ origin: config.corsOrigin }));
app.use(express.json());

app.get("/health", (_req, res) => res.json({ ok: true }));
app.use("/api/orbits", orbitsRouter);
app.use("/api/factory", factoryRouter);
app.use("/api/tx", txRouter);
app.use("/api/sep24", sep24Router);

const server = createServer(app);
initWebSocketHub(server);
startIndexer();

server.listen(config.port, () => {
  console.log(`ORBIT backend listening on :${config.port}`);
});
