import { Admin } from "../models/Admin.js";
import { generateToken } from "../utils/jwt.js";
import { UnauthorizedError, BadRequestError } from "../utils/errors.js";

interface LoginCredentials {
  email: string;
  password: string;
}

interface LoginResult {
  token: string;
  user: {
    id: number;
    email: string;
    role: string;
    name: string;
  };
}

export class AuthController {
  private adminModel: Admin;

  constructor() {
    this.adminModel = new Admin();
  }

  async loginAdmin(credentials: LoginCredentials): Promise<LoginResult> {
    const { email, password } = credentials;

    if (!email || !password) {
      throw new BadRequestError("Email and password are required");
    }

    const admin = await this.adminModel.findByEmail(email);
    if (!admin) {
      throw new UnauthorizedError("Invalid email or password");
    }

    const isValidPassword = await this.adminModel.verifyPassword(password, admin.password);
    if (!isValidPassword) {
      throw new UnauthorizedError("Invalid email or password");
    }

    const token = generateToken({
      id: admin.id,
      email: admin.email,
      role: admin.role,
    });

    return {
      token,
      user: {
        id: admin.id,
        email: admin.email,
        role: admin.role,
        name: admin.full_name,
      },
    };
  }

  async getAdminById(id: number) {
    const admin = await this.adminModel.findById(id);
    if (!admin) {
      throw new UnauthorizedError("Admin not found");
    }
    return admin;
  }
}
