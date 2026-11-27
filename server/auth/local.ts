import type { Express, Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { storage } from "../storage";

const AUTH_COOKIE_NAME = "auth_token";
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const TOKEN_ISSUER = "democrazia2.0";

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET must be set");
  }
  return secret;
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function signAuthToken(userId: string) {
  const secret = getJwtSecret();
  return jwt.sign({ sub: userId }, secret, {
    issuer: TOKEN_ISSUER,
    expiresIn: "7d",
  });
}

function setAuthCookie(res: Response, token: string) {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: TOKEN_TTL_MS,
    path: "/",
  });
}

export function clearAuthCookie(res: Response) {
  res.clearCookie(AUTH_COOKIE_NAME, {
    path: "/",
  });
}

function readToken(req: Request) {
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
  if (cookieToken) {
    return cookieToken;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return undefined;
  }

  const [scheme, token] = authHeader.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) {
    return undefined;
  }

  return token;
}

export async function getUserFromJwt(req: Request) {
  const token = readToken(req);
  if (!token) {
    return undefined;
  }

  try {
    const secret = getJwtSecret();
    const payload = jwt.verify(token, secret, {
      issuer: TOKEN_ISSUER,
    });

    if (typeof payload !== "object" || payload === null) {
      return undefined;
    }

    const userId = (payload as { sub?: string }).sub;
    if (!userId) {
      return undefined;
    }

    return await storage.getUser(userId);
  } catch (error) {
    return undefined;
  }
}

export async function ensureDefaultAdmin() {
  const adminEmail = "admin@democrazia.it";
  const normalizedEmail = normalizeEmail(adminEmail);
  const existingUser = await storage.getUserByEmail(normalizedEmail);

  let userId = existingUser?.id;
  if (!existingUser) {
    userId = `local:${normalizedEmail}`;
    await storage.upsertUser({
      id: userId,
      authProvider: "local",
      authProviderId: normalizedEmail,
      email: normalizedEmail,
      firstName: "Admin",
      lastName: "Democrazia",
      role: "admin",
    });
  }

  if (!userId) {
    return;
  }

  const existingCredential = await storage.getLocalCredential(userId);
  if (!existingCredential) {
    const adminPassword = process.env.DEFAULT_ADMIN_PASSWORD
      ?? (process.env.NODE_ENV === "production" ? undefined : "Democrazia2.0");
    if (!adminPassword) {
      throw new Error("DEFAULT_ADMIN_PASSWORD must be set in production");
    }
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await storage.upsertLocalCredential({
      userId,
      passwordHash,
    });
  }
}

export function setupLocalAuth(app: Express) {
  getJwtSecret();

  app.post("/api/auth/login", async (req, res) => {
    const email = typeof req.body?.email === "string" ? req.body.email : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!email || !password) {
      res.status(400).json({ message: "Email and password are required" });
      return;
    }

    const normalizedEmail = normalizeEmail(email);
    const user = await storage.getUserByEmail(normalizedEmail);
    if (!user) {
      res.status(401).json({ message: "Invalid credentials" });
      return;
    }

    const credential = await storage.getLocalCredential(user.id);
    if (!credential) {
      res.status(401).json({ message: "Invalid credentials" });
      return;
    }

    const isValid = await bcrypt.compare(password, credential.passwordHash);
    if (!isValid) {
      res.status(401).json({ message: "Invalid credentials" });
      return;
    }

    const token = signAuthToken(user.id);
    setAuthCookie(res, token);
    res.json(user);
  });

  app.post("/api/auth/logout", (req, res) => {
    clearAuthCookie(res);

    if (typeof req.logout === "function") {
      req.logout((err) => {
        if (err) {
          res.status(500).json({ message: "Failed to logout" });
          return;
        }

        if (req.session) {
          req.session.destroy(() => {
            res.status(204).end();
          });
          return;
        }

        res.status(204).end();
      });
      return;
    }

    res.status(204).end();
  });
}
