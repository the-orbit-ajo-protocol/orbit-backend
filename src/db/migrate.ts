import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { pool } from "./pool.js";

const schemaPath = fileURLToPath(new URL("./schema.sql", import.meta.url));

async function migrate() {
  const sql = readFileSync(schemaPath, "utf8");
  await pool.query(sql);
  console.log("Migration applied.");
  await pool.end();
}

migrate().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
