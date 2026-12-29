import { db } from "../prisma/db.js";
import {
  registerAuth0,
  loginAuth0,
  sendPassResetAuth0,
} from "../services/auth0Service.js";

export const createUser = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name?.trim() || !email?.trim() || !password) {
      return next({
        statusCode: 400,
        message: "Name, email, and password are required",
        isOperational: true,
      });
    }
    const newUser = await db.orm.public.User.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password: "auth0-managed-user",
    });

    try {
      await registerAuth0(name.trim(), email.trim().toLowerCase(), password);
    } catch (auth0Error) {
      await db.orm.public.User.where((u) => u.id.eq(newUser.id)).deleteFirst();
      return next(auth0Error);
    }

    return res.status(201).json({
      message: "Confirmation email has been sent",
    });
  } catch (error) {
    next(error);
  }
};

export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email?.trim() || !password) {
      return next({
        statusCode: 400,
        message: "Email and password are required",
        isOperational: true,
      });
    }
    const dbUser = await db.orm.public.User.where((u) =>
      u.email.eq(email.trim().toLowerCase()),
    ).first();

    if (!dbUser) {
      return next({
        statusCode: 401,
        message: "Invalid email or password",
        isOperational: true,
      });
    }

    if (dbUser.status === "blocked") {
      return next({
        statusCode: 403,
        message: "Your account is blocked",
        isOperational: true,
      });
    }
    const auth0Profile = await loginAuth0(email.trim().toLowerCase(), password);
    const isVerifiedNow =
      dbUser.isVerified || Boolean(auth0Profile.email_verified);

    const nextStatus =
      dbUser.status === "unverified" && isVerifiedNow
        ? "active"
        : dbUser.status;
        
    await db.orm.public.User.where((u) => u.id.eq(dbUser.id)).updateFirst({
      status: nextStatus,
      isVerified: isVerifiedNow,
      lastLogin: new Date(),
    });
    req.session.userId = dbUser.id;
    return res.json({
      message: "Login successful",
      redirect: "/index.html",
    });
  } catch (error) {
    next(error);
  }
};

export const forgotPasswordQuery = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email?.trim()) {
      return next({
        statusCode: 400,
        message: "Email is required",
        isOperational: true,
      });
    }
    await sendPassResetAuth0(email.trim().toLowerCase());
    return res.json({
      message: "Password reset link has been sent",
    });
  } catch (error) {
    next(error);
  }
};

export const logoutUser = (req, res, next) => {
  req.session.destroy((err) => {
    if (err) {
      return next(err);
    }
    res.clearCookie("connect.sid");
    return res.json({ message: "Logged out", redirect: "/loginPage.html" });
  });
};

export const verifyUser = async (req, res, next) => {
  try {
    const userId = Number(req.params.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      return next({
        statusCode: 400,
        message: "Invalid link",
        isOperational: true,
      });
    }

    await db.orm.public.User.where((u) => u.id.eq(userId)).updateFirst({
      isVerified: true,
    });

    await db.orm.public.User.where((user) =>
      user.id.eq(userId).and(user.status.eq("unverified")),
    ).updateFirst({
      status: "active",
    });

    return res.redirect("/loginPage.html?verified=1");
  } catch (error) {
    next(error);
  }
};
