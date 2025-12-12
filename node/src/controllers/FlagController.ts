import { FeatureFlag, BatchFlagInput } from "../models/FeatureFlag.js";
import { BadRequestError } from "../utils/errors.js";

export class FlagController {
  private flagModel: FeatureFlag;

  constructor() {
    this.flagModel = new FeatureFlag();
  }

  async getGlobalFlags() {
    return await this.flagModel.getGlobalFlags();
  }

  validateFlagInput(flags: BatchFlagInput, minReasonLength: number = 20) {
    if (!flags || typeof flags !== "object") {
      throw new BadRequestError("flags object is required");
    }

    const requiredFeatures = ["checkout_enabled", "chat_enabled", "auction_enabled"];
    for (const feature of requiredFeatures) {
      if (!flags[feature as keyof BatchFlagInput]) {
        throw new BadRequestError(`Missing flag: ${feature}`);
      }

      const flag = flags[feature as keyof BatchFlagInput];
      if (typeof flag.is_enabled !== "boolean") {
        throw new BadRequestError(`Invalid is_enabled for ${feature}`);
      }

      if (!flag.is_enabled) {
        if (!flag.reason || flag.reason.trim().length < minReasonLength) {
          throw new BadRequestError(`Reason required (min ${minReasonLength} characters) when disabling ${feature}`);
        }
      }
    }
  }

  async updateGlobalFlags(flags: BatchFlagInput) {
    this.validateFlagInput(flags, 20);
    return await this.flagModel.updateGlobalFlags(flags);
  }

  async getAllUserFlags() {
    return await this.flagModel.getAllUserFlags();
  }

  async getUserFlags(userId: number) {
    if (isNaN(userId)) {
      throw new BadRequestError("Invalid user ID");
    }

    const allUserFlags = await this.flagModel.getAllUserFlags();
    return allUserFlags.filter((flag) => flag.user_id === userId);
  }

  async updateUserFlags(userId: number, flags: BatchFlagInput) {
    if (isNaN(userId)) {
      throw new BadRequestError("Invalid user ID");
    }

    this.validateFlagInput(flags, 10);
    return await this.flagModel.updateUserFlags(userId, flags);
  }
}
