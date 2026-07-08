import { Router } from "express";
import { z } from "zod";
import { TransactionBuilder } from "@stellar/stellar-sdk";
import { config } from "../config.js";
import { rpc } from "../stellar/clients.js";

export const txRouter = Router();

const submitSchema = z.object({ xdr: z.string() });

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

txRouter.post("/submit", async (req, res) => {
  const parsed = submitSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  try {
    const envelope = TransactionBuilder.fromXDR(parsed.data.xdr, config.networkPassphrase);
    const sendResult = await rpc.sendTransaction(envelope);

    if (sendResult.status === "ERROR") {
      res.status(400).json({ error: "Transaction rejected", details: sendResult.errorResult });
      return;
    }

    let getResult = await rpc.getTransaction(sendResult.hash);
    const deadline = Date.now() + 30_000;
    while (getResult.status === "NOT_FOUND" && Date.now() < deadline) {
      await sleep(1000);
      getResult = await rpc.getTransaction(sendResult.hash);
    }

    res.json({ hash: sendResult.hash, status: getResult.status });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});
