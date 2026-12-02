// seeds/seed.js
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

const seedsDir = __dirname;

const run = async () => {
  // The seed file contains plain-text passwords, so never run it on a real database
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to run development seed data in production.");
  }

  await client.connect();

  try {
    const { rows } = await client.query("SELECT current_database() AS db");
    console.log("Connected database:", rows[0].db);

    const files = fs
      .readdirSync(seedsDir)
      .filter((f) => f.endsWith(".sql"))
      .sort();

    if (files.length === 0) {
      console.log("No seed files found.");
      return;
    }

    await client.query("BEGIN");

    for (const file of files) {
      console.log(`Running ${file}...`);
      const sql = fs.readFileSync(path.join(seedsDir, file), "utf8");
      await client.query(sql);
      console.log(`✓ ${file}`);
    }

    await client.query("COMMIT");

    // Quick check that the data is there
    const counts = await client.query(`
      SELECT
        (SELECT COUNT(*) FROM users)      AS users,
        (SELECT COUNT(*) FROM categories) AS categories,
        (SELECT COUNT(*) FROM posts)      AS posts,
        (SELECT COUNT(*) FROM post_tags)  AS post_tags
    `);
    console.log("Seed complete:", counts.rows[0]);
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    await client.end().catch(() => {});
  }
};

run().catch((err) => {
  console.error("Seeding failed:", err);
  process.exitCode = 1;
});