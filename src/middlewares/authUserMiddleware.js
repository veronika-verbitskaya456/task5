import { db } from "../prisma/db.js";

const PUBLIC_API_PATHS = new Set([
  "/api/users/login",
  "/api/users/register",
  "/api/users/forgot-password",
  "/api/users/reset-password",
]);

const PUBLIC_PAGES = new Set([
  "public/loginPage.html",
  "public/registerPage.html",
  "public/forgotPasswordPage.html",
  "public/resetPasswordPage.html",
]);

export async function authChecking(req, res, next) {
  try {
    const path = req.path;
    if (PUBLIC_API_PATHS.has(path) || path.startsWith("/api/users/verify/")) {
      return next();
    }

    if (
      PUBLIC_PAGES.has(path) ||
      (!path.startsWith("/api/") && !path.endsWith(".html") && path !== "/")
    ) {
      return next();
    }

    const userId = req.session?.userId;

    const access = (statusCode, message) => {
      req.session?.destroy?.(() => {});
      if (path.startsWith("/api/")) {
        return next({
          statusCode,
          message,
          isOperational: true,
          redirect: "public/loginPage.html",
        });
      }
      return res.redirect("public/loginPage.html");
    };

    if (!userId) {
      return access(401, "Authentication required");
    }

    const user = await db.orm.public.User.where((u) =>
      u.id.eq(Number(userId)),
    ).first();

    if (!user || user.status === "blocked") {
      return denyAccess(403, "Account is blocked or not exist");
    }

    req.currentUser = user;
    next();
  } catch (error) {
    next(error);
  }
}

export default authChecking;