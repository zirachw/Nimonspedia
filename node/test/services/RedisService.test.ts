import { describe, test, expect, afterAll } from "bun:test";
import Redis from "ioredis";
import { config } from "dotenv";
import { resolve } from "path";
import { RedisService } from "../../src/services/RedisService";

const envPath = resolve(import.meta.dir, "../../../.env");
config({ path: envPath });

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

describe("PHP Session Integration", () => {
  const redisService = RedisService.getInstance();
  const testSessionId = "test_session_" + Date.now();
  const sessionKey = `PHPREDIS_SESSION:${testSessionId}`;

  afterAll(async () => {
    // Cleanup test session
    await redis.del(sessionKey);
  });

  test("simulate PHP session storage and validate reading", async () => {
    // Simulate how PHP stores session data in Redis
    // Format: variable_name|serialized_value;
    const phpSessionData = 'user_id|i:123;username|s:8:"testuser";role|s:5:"buyer";is_logged_in|b:1;';

    // Store in Redis with PHP's default prefix
    await redis.set(sessionKey, phpSessionData);

    // Verify it was stored
    const stored = await redis.get(sessionKey);
    expect(stored).toBe(phpSessionData);

    // Now test if RedisService can parse it
    const parsedSession = await redisService.validatePHPSession(testSessionId);

    expect(parsedSession).not.toBeNull();
    expect(parsedSession.user_id).toBe(123);
    expect(parsedSession.username).toBe("testuser");
    expect(parsedSession.role).toBe("buyer");
    expect(parsedSession.is_logged_in).toBe(true);
  });

  test("parse PHP session with integer values", async () => {
    const phpSessionData = "user_id|i:456;balance|i:100000;";
    await redis.set(sessionKey, phpSessionData);

    const parsed = await redisService.validatePHPSession(testSessionId);

    expect(parsed).not.toBeNull();
    expect(parsed.user_id).toBe(456);
    expect(parsed.balance).toBe(100000);
  });

  test("parse PHP session with string values", async () => {
    const phpSessionData = 'email|s:15:"user@test.com";store_name|s:10:"Test Store";';
    await redis.set(sessionKey, phpSessionData);

    const parsed = await redisService.validatePHPSession(testSessionId);

    expect(parsed).not.toBeNull();
    expect(parsed.email).toBe("user@test.com");
    expect(parsed.store_name).toBe("Test Store");
  });

  test("parse PHP session with boolean values", async () => {
    const phpSessionData = "is_logged_in|b:1;is_verified|b:0;";
    await redis.set(sessionKey, phpSessionData);

    const parsed = await redisService.validatePHPSession(testSessionId);

    expect(parsed).not.toBeNull();
    expect(parsed.is_logged_in).toBe(true);
    expect(parsed.is_verified).toBe(false);
  });

  test("parse PHP session with mixed data types", async () => {
    const phpSessionData =
      'user_id|i:789;username|s:5:"admin";role|s:5:"admin";balance|i:500000;is_active|b:1;';
    await redis.set(sessionKey, phpSessionData);

    const parsed = await redisService.validatePHPSession(testSessionId);

    expect(parsed).not.toBeNull();
    expect(parsed.user_id).toBe(789);
    expect(parsed.username).toBe("admin");
    expect(parsed.role).toBe("admin");
    expect(parsed.balance).toBe(500000);
    expect(parsed.is_active).toBe(true);
  });

  test("return null for non-existent session", async () => {
    const parsed = await redisService.validatePHPSession("non_existent_session");
    expect(parsed).toBeNull();
  });

  test("handle invalid PHP session data gracefully", async () => {
    const invalidData = "invalid_session_data_without_proper_format";
    await redis.set(sessionKey, invalidData);

    const parsed = await redisService.validatePHPSession(testSessionId);

    // Should return empty object or handle gracefully
    expect(parsed).toBeDefined();
  });

  test("verify session TTL matches PHP configuration", async () => {
    const phpSessionData = "user_id|i:999;";
    const ttl = 86400; // 24 hours (from php.ini: session.gc_maxlifetime)

    await redis.set(sessionKey, phpSessionData, "EX", ttl);

    const remainingTtl = await redis.ttl(sessionKey);

    // TTL should be approximately 86400 seconds (allowing small time difference)
    expect(remainingTtl).toBeGreaterThan(86390);
    expect(remainingTtl).toBeLessThanOrEqual(86400);
  });

  test("simulate real buyer session from PHP", async () => {
    // Simulate a real buyer session as PHP would create it
    const realBuyerSession =
      'user_id|i:1;username|s:10:"buyer_john";email|s:18:"buyer@example.com";role|s:5:"buyer";balance|i:1000000;is_logged_in|b:1;';

    await redis.set(sessionKey, realBuyerSession, "EX", 86400);

    const parsed = await redisService.validatePHPSession(testSessionId);

    expect(parsed).not.toBeNull();
    expect(parsed.user_id).toBe(1);
    expect(parsed.username).toBe("buyer_john");
    expect(parsed.email).toBe("buyer@example.com");
    expect(parsed.role).toBe("buyer");
    expect(parsed.balance).toBe(1000000);
    expect(parsed.is_logged_in).toBe(true);
  });

  test("simulate real seller session from PHP", async () => {
    // Simulate a real seller session as PHP would create it
    const realSellerSession =
      'user_id|i:2;username|s:12:"seller_jane";email|s:19:"seller@example.com";role|s:6:"seller";store_id|i:5;store_name|s:15:"Jane\'s Bookshop";balance|i:5000000;is_logged_in|b:1;';

    await redis.set(sessionKey, realSellerSession, "EX", 86400);

    const parsed = await redisService.validatePHPSession(testSessionId);

    expect(parsed).not.toBeNull();
    expect(parsed.user_id).toBe(2);
    expect(parsed.username).toBe("seller_jane");
    expect(parsed.email).toBe("seller@example.com");
    expect(parsed.role).toBe("seller");
    expect(parsed.store_id).toBe(5);
    expect(parsed.store_name).toBe("Jane's Bookshop");
    expect(parsed.balance).toBe(5000000);
    expect(parsed.is_logged_in).toBe(true);
  });
});

afterAll(async () => {
  await redis.quit();
});
