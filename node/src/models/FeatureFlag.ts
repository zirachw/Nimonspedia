import { DatabaseService } from "../services/DatabaseService.js";
import { RedisService } from "../services/RedisService.js";

export type FeatureName = "checkout_enabled" | "chat_enabled" | "auction_enabled";

export interface FeatureFlagData {
  access_id: number;
  user_id: number | null;
  feature_name: FeatureName;
  is_enabled: boolean;
  reason: string | null;
  updated_at: Date;
}

export interface FlagInput {
  is_enabled: boolean;
  reason: string | null;
}

export interface BatchFlagInput {
  checkout_enabled: FlagInput;
  chat_enabled: FlagInput;
  auction_enabled: FlagInput;
}

export class FeatureFlag {
  private db: DatabaseService;
  private redis: RedisService;

  constructor() {
    this.db = DatabaseService.getInstance();
    this.redis = RedisService.getInstance();
  }

  async getGlobalFlags(): Promise<FeatureFlagData[]> {
    const result = await this.db.query(
      `SELECT access_id, user_id, feature_name, is_enabled, reason, updated_at
       FROM user_feature_access
       WHERE user_id IS NULL
       ORDER BY feature_name`
    );

    return result.rows;
  }

  async updateGlobalFlags(flags: BatchFlagInput): Promise<FeatureFlagData[]> {
    const client = await this.db.getClient();

    try {
      await client.query("BEGIN");

      const results: FeatureFlagData[] = [];
      const featureNames: FeatureName[] = ["checkout_enabled", "chat_enabled", "auction_enabled"];

      for (const featureName of featureNames) {
        const flagInput = flags[featureName];
        const reason = flagInput.is_enabled ? null : flagInput.reason;
        const result = await client.query(
          `UPDATE user_feature_access
           SET is_enabled = $1, reason = $2, updated_at = CURRENT_TIMESTAMP
           WHERE user_id IS NULL AND feature_name = $3
           RETURNING access_id, user_id, feature_name, is_enabled, reason, updated_at`,
          [flagInput.is_enabled, reason, featureName]
        );

        if (result.rowCount === 0) {
          throw new Error(`Global feature flag ${featureName} not found`);
        }

        results.push(result.rows[0]);

        const pattern = `feature:${featureName}:user:*`;
        const keys = await this.redis.keys(pattern);
        if (keys.length > 0) {
          await Promise.all(keys.map((key: string) => this.redis.del(key)));
        }
      }

      await client.query("COMMIT");
      return results;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async getAllUserFlags(): Promise<FeatureFlagData[]> {
    const result = await this.db.query(
      `SELECT access_id, user_id, feature_name, is_enabled, reason, updated_at
       FROM user_feature_access
       WHERE user_id IS NOT NULL
       ORDER BY user_id, feature_name`
    );

    return result.rows;
  }

  async updateUserFlags(userId: number, flags: BatchFlagInput): Promise<FeatureFlagData[]> {
    const client = await this.db.getClient();

    try {
      await client.query("BEGIN");

      const results: FeatureFlagData[] = [];
      const featureNames: FeatureName[] = ["checkout_enabled", "chat_enabled", "auction_enabled"];

      for (const featureName of featureNames) {
        const flagInput = flags[featureName];
        const reason = flagInput.is_enabled ? null : flagInput.reason;
        const result = await client.query(
          `UPDATE user_feature_access
           SET is_enabled = $1, reason = $2, updated_at = CURRENT_TIMESTAMP
           WHERE user_id = $3 AND feature_name = $4
           RETURNING access_id, user_id, feature_name, is_enabled, reason, updated_at`,
          [flagInput.is_enabled, reason, userId, featureName]
        );

        if (result.rowCount === 0) {
          throw new Error(`User feature flag ${featureName} not found for user ${userId}`);
        }

        results.push(result.rows[0]);
        await this.redis.del(`feature:${featureName}:user:${userId}`);
      }

      await client.query("COMMIT");
      return results;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async getEffectiveFlags(
    userId: number
  ): Promise<Record<FeatureName, boolean>> {
    const allFeatures: FeatureName[] = ["checkout_enabled", "chat_enabled", "auction_enabled"];
    const result: Record<FeatureName, boolean> = {} as any;

    for (const featureName of allFeatures) {
      const cacheKey = `feature:${featureName}:user:${userId}`;
      const cached = await this.redis.get(cacheKey);

      if (cached !== null) {
        result[featureName] = cached === "true";
        continue;
      }

      const flagResult = await this.db.query(
        `SELECT is_enabled, user_id
         FROM user_feature_access
         WHERE feature_name = $1 AND (user_id IS NULL OR user_id = $2)
         ORDER BY feature_name`,
        [featureName, userId]
      );

      let isEnabled = true;

      if (flagResult.rows.length > 0) {
        isEnabled = flagResult.rows.every((row: { is_enabled: boolean }) => row.is_enabled);
      }

      result[featureName] = isEnabled;

      await this.redis.set(cacheKey, String(isEnabled), 300);
    }

    return result;
  }
}
