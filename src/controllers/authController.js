import { sendVerificationEmail } from "../services/emailService.js";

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
      data: {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password: "auth0-managed-user",
      },
    });

    try {
      await registerInAuth0(name.trim(), email.trim().toLowerCase(), password);
    } catch (auth0Error) {
      await db.orm.public.User.where((u) => u.id.eq(newUser.id)).delete();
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

    const user = await db.or.public.User.where((user) =>
      user.email.eq(email.trim().toLowerCase()),
    ).first();

    if (!user) {
      return next({
        statusCode: 401,
        message: "Invalid email or password",
        isOperational: true,
      });
    }

    if (user.status === "blocked") {
      return next({
        statusCode: 403,
        message: "Your account is blocked",
        isOperational: true,
      });
    }

    const oidcProfile = await loginInAuth0(normalizedEmail, password);
    const nextStatus =
      dbUser.status === "unverified" && oidcProfile.email_verified
        ? "active"
        : dbUser.status;

    await db.orm.public.User.where((u) => u.id.eq(dbUser.id)).update({
      data: {
        status: nextStatus,
        lastLoginAt: new Date(),
      },
    });

    req.session.userId = dbUser.id;

    return res.json({
      message: "Login successful",
      redirect: "public/index.html",
    });
  } catch (error) {
    next(error);
  }
};

export const forgotPasswordQuery = async(req, res, next) => {
  
}

export const logoutUser = async (req, res, next) => {
  if (!req.session) {
    return res.json({
      message: "Logged out",
      redirect: "/login",
    });
  }

  req.session.destroy((err) => {
    if (err) {
      return next(err);
    }
    return res.json({ message: "Logged out", redirect: "/login" });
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

    await db.orm.public.User.where((user) =>
      user.id.eq(userId).and(user.status.eq("unverified")),
    ).update({
      data: {
        status: "active",
      },
    });

    return res.redirect("/login?verified=1");
  } catch (error) {
    next(error);
  }
};

