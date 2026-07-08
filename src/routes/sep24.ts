import { Router } from "express";
import { z } from "zod";
import {
  Asset,
  BASE_FEE,
  Keypair,
  Operation,
  TransactionBuilder,
} from "@stellar/stellar-sdk";
import { config } from "../config.js";
import { rpc } from "../stellar/clients.js";

export const sep24Router = Router();

const NGN_PER_USDC = 1500;

const depositSchema = z.object({
  address: z.string(),
  ngnAmount: z.number().positive(),
});

// Mock SEP-24 anchor. Real fiat rails (bank transfer, KYC, a real anchor
// TOML/interactive flow) are out of scope here — this simulates the
// Naira-in side and then actually moves testnet funds so the demo is a real
// on-chain balance change, not just a UI number. The sample orbit deployed
// from this project uses native XLM's Stellar Asset Contract as its
// placeholder token, so a plain classic payment of native XLM is exactly
// equivalent to "crediting USDC" for that orbit.
sep24Router.post("/deposit", async (req, res) => {
  const parsed = depositSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  if (!config.sep24FaucetSecretKey) {
    res.status(503).json({ error: "SEP24_FAUCET_SECRET_KEY is not configured on this server" });
    return;
  }

  const { address, ngnAmount } = parsed.data;
  const usdcAmount = Math.round(ngnAmount / NGN_PER_USDC);
  if (usdcAmount <= 0) {
    res.status(400).json({ error: `ngnAmount too small to convert to a positive amount (rate: ${NGN_PER_USDC} NGN/USDC)` });
    return;
  }

  try {
    const faucet = Keypair.fromSecret(config.sep24FaucetSecretKey);
    const account = await rpc.getAccount(faucet.publicKey());
    const tx = new TransactionBuilder(account, {
      fee: BASE_FEE,
      networkPassphrase: config.networkPassphrase,
    })
      .addOperation(
        Operation.payment({
          destination: address,
          asset: Asset.native(),
          amount: usdcAmount.toFixed(7),
        })
      )
      .setTimeout(30)
      .build();
    tx.sign(faucet);

    const sendResult = await rpc.sendTransaction(tx);
    if (sendResult.status === "ERROR") {
      res.status(400).json({ error: "Faucet payment rejected", details: sendResult.errorResult });
      return;
    }

    res.json({ ngnAmount, usdcAmount, rate: NGN_PER_USDC, hash: sendResult.hash, status: sendResult.status });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

const withdrawSchema = z.object({
  address: z.string(),
  usdcAmount: z.number().positive(),
});

// Simulated only — a real off-ramp would require the member to sign a
// payment to the anchor first, then trigger a bank transfer. Recorded here
// purely so the frontend has something to show; no funds move.
sep24Router.post("/withdraw", async (req, res) => {
  const parsed = withdrawSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const { usdcAmount } = parsed.data;
  res.json({
    simulated: true,
    usdcAmount,
    ngnAmount: usdcAmount * NGN_PER_USDC,
    rate: NGN_PER_USDC,
  });
});
