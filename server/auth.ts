import passport from "passport";
import session from "express-session";
import type { Express, RequestHandler } from "express";
import connectPg from "connect-pg-simple";
import { Strategy as GitHubStrategy, type Profile } from "passport-github2";
import { storage } from "./storage";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL must be set");
}

if (!process.env.SESSION_SECRET) {
  throw new Error("SESSION_SECRET must be set");
}

if (!process.env.GITHUB_CLIENT_ID || !process.env.GITHUB_CLIENT_SECRET) {
  throw new Error("GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET must be set");
}

const defaultCallbackUrl = "http://localhost:5000/api/auth/github/callback";
const githubCallbackUrl =
  process.env.GITHUB_CALLBACK_URL || defaultCallbackUrl;

function splitDisplayName(displayName?: string) {
  if (!displayName) {
    return { firstName: undefined, lastName: undefined };
  }

  const trimmed = displayName.trim();
  if (!trimmed) {
    return { firstName: undefined, lastName: undefined };
  }

  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) {
    return { firstName: parts[0], lastName: undefined };
  }

  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(" "),
  };
}

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000;
  const pgStore = connectPg(session);
  const sessionStore = new pgStore({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: false,
    ttl: sessionTtl,
    tableName: "sessions",
  });

  return session({
    secret: process.env.SESSION_SECRET,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: sessionTtl,
    },
  });
}

async function upsertGitHubUser(profile: Profile) {
  const emails = profile.emails ?? [];
  const photos = profile.photos ?? [];
  const displayName = profile.displayName || profile.username || "";
  const { firstName, lastName } = splitDisplayName(displayName);

  const user = await storage.upsertUser({
    id: `github:${profile.id}`,
    authProvider: "github",
    authProviderId: profile.id,
    email: emails[0]?.value,
    firstName,
    lastName,
    profileImageUrl: photos[0]?.value,
  });

  return user;
}

export async function setupAuth(app: Express) {
  app.set("trust proxy", 1);
  app.use(getSession());
  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new GitHubStrategy(
      {
        clientID: process.env.GITHUB_CLIENT_ID,
        clientSecret: process.env.GITHUB_CLIENT_SECRET,
        callbackURL: githubCallbackUrl,
      },
      async (_accessToken, _refreshToken, profile, done) => {
        try {
          const user = await upsertGitHubUser(profile);
          return done(null, user);
        } catch (error) {
          return done(error as Error);
        }
      },
    ),
  );

  passport.serializeUser((user: Express.User, cb) => {
    const userId = (user as { id?: string }).id ?? user;
    cb(null, userId);
  });

  passport.deserializeUser(async (id: string, cb) => {
    try {
      const user = await storage.getUser(id);
      cb(null, user ?? false);
    } catch (error) {
      cb(error as Error);
    }
  });

  app.get(
    "/api/auth/github",
    passport.authenticate("github", { scope: ["read:user", "user:email"] }),
  );

  app.get(
    "/api/auth/github/callback",
    passport.authenticate("github", { failureRedirect: "/?auth=failed" }),
    (_req, res) => {
      res.redirect("/");
    },
  );

  app.get("/api/logout", (req, res) => {
    req.logout((err) => {
      if (err) {
        res.status(500).json({ message: "Failed to logout" });
        return;
      }

      req.session.destroy(() => {
        res.redirect("/");
      });
    });
  });
}

export const isAuthenticated: RequestHandler = (req, res, next) => {
  if (req.isAuthenticated && req.isAuthenticated()) {
    return next();
  }

  return res.status(401).json({ message: "Unauthorized" });
};
