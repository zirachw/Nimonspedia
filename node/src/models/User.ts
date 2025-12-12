import { DatabaseService } from "../services/DatabaseService.js";

interface UserFlag {
  feature_name: string;
  is_enabled: boolean;
  reason?: string;
}

interface UserData {
  id: number;
  email: string;
  full_name: string;
  address: string;
  role: string;
  balance: number;
  created_at: Date;
  updated_at: Date;
  flags?: UserFlag[];
}

interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export class User {
  private db: DatabaseService;

  constructor() {
    this.db = DatabaseService.getInstance();
  }

  async findAll(
    page: number = 1,
    limit: number = 10,
    search: string = "",
    role?: string
  ): Promise<PaginatedResult<UserData>> {
    const offset = (page - 1) * limit;
    const searchPattern = `%${search}%`;

    const countParams: any[] = [];
    const userParams: any[] = [];
    const conditions: string[] = [];

    // Exclude ADMIN role
    conditions.push(`role != 'ADMIN'`);

    // Search filter
    if (search) {
      conditions.push(`(full_name ILIKE $${countParams.length + 1} OR email ILIKE $${countParams.length + 1})`);
      countParams.push(searchPattern);
      userParams.push(searchPattern);
    }

    // Role filter
    if (role) {
      conditions.push(`role = $${countParams.length + 1}`);
      countParams.push(role);
      userParams.push(role);
    }

    const whereClause = conditions.length > 0 ? " WHERE " + conditions.join(" AND ") : "";

    // Count total users
    const countQuery = `SELECT COUNT(*) FROM users${whereClause}`;
    const countResult = await this.db.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);

    // Get paginated user IDs first
    userParams.push(limit, offset);
    const userQuery = `
      SELECT id, email, full_name, address, role, balance, created_at, updated_at
      FROM users
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT $${userParams.length - 1} OFFSET $${userParams.length}`;

    const userResult = await this.db.query(userQuery, userParams);

    if (userResult.rows.length === 0) {
      return {
        data: [],
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      };
    }

    // Get user IDs
    const userIds = userResult.rows.map((row: any) => row.id);

    // Fetch all flags for these users in one query
    const flagsQuery = `
      SELECT user_id, feature_name, is_enabled, reason
      FROM user_feature_access
      WHERE user_id = ANY($1)
      ORDER BY user_id, feature_name`;

    const flagsResult = await this.db.query(flagsQuery, [userIds]);

    // Group flags by user_id
    const flagsMap = new Map<number, UserFlag[]>();
    for (const row of flagsResult.rows) {
      if (!flagsMap.has(row.user_id)) {
        flagsMap.set(row.user_id, []);
      }
      flagsMap.get(row.user_id)!.push({
        feature_name: row.feature_name,
        is_enabled: row.is_enabled,
        reason: row.reason,
      });
    }

    // Combine users with their flags
    const users: UserData[] = userResult.rows.map((row: any) => ({
      id: row.id,
      email: row.email,
      full_name: row.full_name,
      address: row.address,
      role: row.role,
      balance: row.balance,
      created_at: row.created_at,
      updated_at: row.updated_at,
      flags: flagsMap.get(row.id) || [],
    }));

    return {
      data: users,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

}
