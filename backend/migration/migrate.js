import pg from "pg";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

const { Client } = pg;

const __dirname = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({
  path: path.join(__dirname, "..", ".env.development"),
});

const client = new Client({
  connectionString: process.env.DATABASE_URL,
});

const migrationsDir = __dirname;

const run = async () => {
  await client.connect();

  const { rows } = await client.query("SELECT current_database() AS db");
  console.log("Connected database:", rows[0].db);

  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  try {
    await client.query("BEGIN");

    // Wipe everything: tables, views, types, functions, sequences
    await client.query("DROP SCHEMA public CASCADE");
    await client.query("CREATE SCHEMA public");

    for (const file of files) {
      console.log(`Running ${file}...`);
      const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
      await client.query(sql);
      console.log(`✓ ${file}`);
    }

    await client.query("COMMIT");
    console.log("Database reset and all migrations applied.");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    await client.end().catch(() => {});
  }
};

run().catch((err) => {
  console.error("Migration failed:", err);
  process.exitCode = 1;
});