import passport from "passport";
import session from "express-session";
import type { Express } from "express";
import connectPg from "connect-pg-simple";
import { Strategy as GitHubStrategy, type Profile } from "passport-github2";
import { storage } from "../storage";

const defaultCallbackUrl = "http://localhost:5000/api/auth/github/callback";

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

function getSessionStore() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL must be set");
  }

  if (!process.env.SESSION_SECRET) {
    throw new Error("SESSION_SECRET must be set");
  }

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

function getGitHubCallbackUrl() {
  return process.env.GITHUB_CALLBACK_URL || defaultCallbackUrl;
}

export function isGitHubAuthEnabled() {
  return process.env.ENABLE_GITHUB_AUTH === "true";
}

export function setupGitHubAuth(app: Express) {
  if (!process.env.GITHUB_CLIENT_ID || !process.env.GITHUB_CLIENT_SECRET) {
    throw new Error("GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET must be set");
  }

  app.set("trust proxy", 1);
  app.use(getSessionStore());
  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new GitHubStrategy(
      {
        clientID: process.env.GITHUB_CLIENT_ID,
        clientSecret: process.env.GITHUB_CLIENT_SECRET,
        callbackURL: getGitHubCallbackUrl(),
      },
      async (
        _accessToken: string,
        _refreshToken: string,
        profile: Profile,
        done: (error: Error | null, user?: Express.User | false) => void,
      ) => {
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
}
