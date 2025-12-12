import Redis from "ioredis";

class RedisService {
  private static instance: RedisService;
  private client: Redis;

  private constructor() {
    this.client = new Redis({
      host: process.env.REDIS_HOST,
      port: parseInt(process.env.REDIS_PORT!, 10),
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
    });

    this.client.on("connect", () => {
      console.log("Redis connected");
    });

    this.client.on("error", (err) => {
      console.error("Redis error:", err);
    });
  }

  public static getInstance(): RedisService {
    if (!RedisService.instance) {
      RedisService.instance = new RedisService();
    }
    return RedisService.instance;
  }

  public async get(key: string): Promise<string | null> {
    return await this.client.get(key);
  }

  public async set(key: string, value: string, ttl?: number, nx?: "NX"): Promise<string | null> {
    if (nx === "NX") {
      if (ttl) {
        return await this.client.set(key, value, "EX", ttl, "NX");
      } else {
        return await this.client.set(key, value, "NX");
      }
    } else {
      if (ttl) {
        await this.client.setex(key, ttl, value);
      } else {
        await this.client.set(key, value);
      }
      return "OK";
    }
  }

  public async del(key: string): Promise<void> {
    await this.client.del(key);
  }

  public async keys(pattern: string): Promise<string[]> {
    return await this.client.keys(pattern);
  }

  public async validatePHPSession(sessionId: string): Promise<any | null> {
    const key = `PHPREDIS_SESSION:${sessionId}`;
    const sessionData = await this.get(key);

    if (!sessionData) {
      return null;
    }

    try {
      const parsed = this.parsePhpSession(sessionData);
      return parsed;
    } catch (error) {
      console.error("Failed to parse PHP session:", error);
      return null;
    }
  }

  private parsePhpSession(data: string): any {
    const result: any = {};
    const regex = /([a-zA-Z_][a-zA-Z0-9_]*)\|([^;]+);/g;
    let match;

    while ((match = regex.exec(data)) !== null) {
      const key = match[1]!;
      const value = match[2]!;

      try {
        result[key] = this.unserializeValue(value);
      } catch (e) {
        result[key] = value;
      }
    }

    return result;
  }

  private unserializeValue(value: string): any {
    if (value.startsWith("i:")) {
      return parseInt(value.substring(2), 10);
    } else if (value.startsWith("s:")) {
      const match = value.match(/s:(\d+):"(.*)"/);
      return match ? match[2] : value;
    } else if (value.startsWith("b:")) {
      return value.substring(2) === "1";
    } else if (value.startsWith("a:")) {
      return {};
    }
    return value;
  }

  public async isFeatureEnabled(feature: string, userId?: number): Promise<boolean> {
    if (userId) {
      const userKey = `feature:${feature}:${userId}`;
      const userValue = await this.get(userKey);
      if (userValue !== null) {
        try {
          const parsed = JSON.parse(userValue);
          return parsed.is_enabled;
        } catch {
          return userValue === "true" || userValue === "1";
        }
      }
    }

    const globalKey = `feature:${feature}`;
    const globalValue = await this.get(globalKey);
    if (globalValue !== null) {
      try {
        const parsed = JSON.parse(globalValue);
        return parsed.is_enabled;
      } catch {
        return globalValue === "true" || globalValue === "1";
      }
    }

    return true;
  }

  public getClient(): Redis {
    return this.client;
  }
}

export { RedisService };
