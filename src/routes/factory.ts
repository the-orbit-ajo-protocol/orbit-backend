import { Router } from "express";
import { z } from "zod";
import { factoryClient } from "../stellar/clients.js";

export const factoryRouter = Router();

const FACTORY_METHODS = new Set(["create_orbit", "set_wasm_hash", "initialize"]);

factoryRouter.get("/orbits", async (_req, res) => {
  const client = factoryClient();
  const tx = await client.get_all_orbits();
  res.json(tx.result);
});

const buildTxSchema = z.object({
  method: z.string(),
  args: z.record(z.string(), z.unknown()).default({}),
  source: z.string(),
});

// Same non-custodial pattern as orbits.ts: returns unsigned XDR for the
// caller's own wallet to sign, e.g. `create_orbit` for the group's admin.
factoryRouter.post("/tx", async (req, res) => {
  const parsed = buildTxSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const { method, args, source } = parsed.data;
  if (!FACTORY_METHODS.has(method)) {
    res.status(400).json({ error: `Unknown or read-only method: ${method}` });
    return;
  }

  try {
    const client = factoryClient(source);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const tx = await (client as any)[method](args);
    res.json({ xdr: tx.toXDR() });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});
