import jwt from "jsonwebtoken";

export interface JWTPayload {
  id: number;
  email: string;
  role: string;
}

function getJWTSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not defined in environment variables");
  }
  return secret;
}

function getJWTExpiry(): string {
  return process.env.JWT_EXPIRY || "24h";
}

export function generateToken(payload: JWTPayload): string {
  return jwt.sign(payload, getJWTSecret(), {
    // cast to the specific type allowed by the library
    expiresIn: getJWTExpiry() as jwt.SignOptions["expiresIn"],
  });
}

export function verifyToken(token: string): JWTPayload {
  return jwt.verify(token, getJWTSecret()) as JWTPayload;
}
