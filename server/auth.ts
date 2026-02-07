import type { Express, RequestHandler } from "express";
import { ensureDefaultAdmin, getUserFromJwt, setupLocalAuth } from "./auth/local";
import { isGitHubAuthEnabled, setupGitHubAuth } from "./auth/github";

export async function setupAuth(app: Express) {
  await ensureDefaultAdmin();
  setupLocalAuth(app);

  if (isGitHubAuthEnabled()) {
    setupGitHubAuth(app);
  }
}

export const requireAuth: RequestHandler = async (req, res, next) => {
  if (req.isAuthenticated && req.isAuthenticated()) {
    return next();
  }

  const user = await getUserFromJwt(req);
  if (!user) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  (req as { user?: typeof user }).user = user;
  return next();
};
