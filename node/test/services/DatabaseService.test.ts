import { describe, test, expect } from "bun:test";
import { Pool } from "pg";
import { config } from "dotenv";
import { resolve } from "path";

const envPath = resolve(import.meta.dir, "../../../.env");
config({ path: envPath});

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST || "localhost",
  database: process.env.DB_NAME,
  password: process.env.DB_PASS,
  port: parseInt(process.env.DB_PORT || "5432"),
});

describe("DatabaseService", () => {
  test("simple SELECT query", async () => {
    const client = await pool.connect();
    try {
      const res = await client.query("SELECT NOW() as current_time");
      expect(res.rows.length).toBeGreaterThan(0);
      expect(res.rows[0].current_time).toBeDefined();
    } finally {
      client.release();
    }
  });

  test("connection pool is working", async () => {
    const result = await pool.query("SELECT 1 + 1 as sum");
    expect(result.rows[0].sum).toBe(2);
  });
});
