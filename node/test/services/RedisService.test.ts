import { describe, test, expect, afterAll } from "bun:test";
import Redis from "ioredis";
import { config } from "dotenv";
import { resolve } from "path";

const envPath = resolve(import.meta.dir, "../../../.env");
config({ path: envPath});

const redis = new Redis({
  host: process.env.REDIS_HOST || "localhost",
  port: parseInt(process.env.REDIS_PORT || "6379"),
});

describe("RedisService", () => {
  test("set and get values from Redis", async () => {
    await redis.set("testKey", "testValue");
    const value = await redis.get("testKey");
    expect(value).toBe("testValue");
    // Cleanup
    await redis.del("testKey");
  });

  test("cache operations", async () => {
    const key = "cache:test";
    const value = JSON.stringify({ data: "test data" });

    await redis.set(key, value, "EX", 60);
    const retrieved = await redis.get(key);
    expect(retrieved).toBe(value);

    await redis.del(key);
    const deleted = await redis.get(key);
    expect(deleted).toBeNull();
  });
});

afterAll(async () => {
  await redis.quit();
});
