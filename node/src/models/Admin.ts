import { DatabaseService } from "../services/DatabaseService.js";
import bcrypt from "bcrypt";

interface AdminUser {
  id: number;
  email: string;
  password: string;
  role: string;
  full_name: string;
  created_at: Date;
}

export class Admin {
  private db: DatabaseService;

  constructor() {
    this.db = DatabaseService.getInstance();
  }

  async findByEmail(email: string): Promise<AdminUser | null> {
    const result = await this.db.query(
      "SELECT id, email, password, role, full_name, created_at FROM users WHERE email = $1 AND role = $2",
      [email, "ADMIN"]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return result.rows[0];
  }

  async verifyPassword(password: string, hash: string): Promise<boolean> {
    return await bcrypt.compare(password, hash);
  }

  async findById(id: number): Promise<Omit<AdminUser, "password"> | null> {
    const result = await this.db.query(
      "SELECT id, email, role, full_name, created_at FROM users WHERE id = $1 AND role = $2",
      [id, "ADMIN"]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return result.rows[0];
  }
}
