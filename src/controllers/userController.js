import { db } from "../prisma/db.js";
import { deleteUsersAuth0 } from "../services/auth0Service.js";

export const getAllUsers = async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.max(1, Number.parseInt(req.query.limit, 10) || 20);
    const offset = (page - 1) * limit;
    const sortOrder = req.query.order === "asc" ? "asc" : "desc";

    const usersPlan = db.sql.public.User.select(
      "id",
      "name",
      "email",
      "lastLogin",
      "status",
    )
      .orderBy((f) => f.lastLogin, { direction: sortOrder })
      .orderBy((f) => f.id, { direction: sortOrder })
      .limit(limit)
      .offset(offset)
      .build();

    const countPlan = db.sql.public.User.select("id").build();

    const [users, allIds] = await Promise.all([
      db.query(usersPlan),
      db.query(countPlan),
    ]);

    const totalCount = allIds.length;

    return res.json({
      currentUser: {
        id: req.currentUser.id,
        name: req.currentUser.name,
        email: req.currentUser.email,
      },
      users,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const blockSelectedUsers = async (req, res, next) => {
  try {
    const { ids } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return next({
        statusCode: 400,
        message: "No users selected",
        isOperational: true,
      });
    }

    const numericIds = ids.map(Number);
    await db.orm.public.User.where((u) => u.id.in(numericIds)).updateAll({
      status: "blocked",
    });

    const selfBlocked = numericIds.includes(req.currentUser.id);
    if (selfBlocked) {
      req.session?.destroy?.(() => {});
    }
    return res.json({
      message: "Selected users have been blocked",
      redirect: selfBlocked ? "/loginPage.html" : null,
    });
  } catch (error) {
    next(error);
  }
};

export const unblockSelectedUsers = async (req, res, next) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return next({
        statusCode: 400,
        message: "No users selected",
        isOperational: true,
      });
    }
    const numericIds = ids.map(Number);
    await db.orm.public.User
      .where((u) => u.id.in(numericIds))
      .where((u) => u.status.eq("blocked"))
      .where((u) => u.isVerified.eq(true))
      .updateAll({
        status: "active",
      });
     await db.orm.public.User
      .where((u) => u.id.in(numericIds))
      .where((u) => u.status.eq("blocked"))
      .where((u) => u.isVerified.eq(false))
      .updateAll({
        status: "unverified",
      });
    return res.json({
      message: "Selected users have been unblocked",
    });
  } catch (error) {
    next(error);
  }
};

export const deleteSelectedUsers = async (req, res, next) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return next({
        statusCode: 400,
        message: "No users selected",
        isOperational: true,
      });
    }
    const numericIds = ids.map(Number);
    const targetUsers = await db.orm.public.User.select("id", "email")
      .where((u) => u.id.in(numericIds))
      .all();
    await db.orm.public.User.where((u) => u.id.in(numericIds)).deleteAll();
    await deleteUsersAuth0(targetUsers.map((u) => u.email)).catch(
      console.error,
    );
    const selfDeleted = numericIds.includes(req.currentUser.id);
    if (selfDeleted) {
      req.session?.destroy?.(() => {});
    }
    return res.json({
      message: "Selected users have been deleted",
      redirect: selfDeleted ? "/loginPage.html" : null,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteUnverifiedUsers = async (req, res, next) => {
  try {
    const plan = db.sql.public.User.delete()
      .where((f, fns) => fns.eq(f.status, "unverified"))
      .returning("id", "email")
      .build();
    const deleted = await db.query(plan);

    let warning = null;
    try {
      await deleteUsersAuth0(deleted.map((user) => user.email));
    } catch (error) {
      console.error("Failed Auth0:", error.message);
      warning = "Local records were deleted. Auth0 failed";
    }

    const selfDeleted = deleted.some((user) => user.id === req.currentUser.id);
    if (selfDeleted) req.session?.destroy?.(() => {});

    return res.json({
      message: "Unverified users deleted",
      warning,
      redirect: selfDeleted ? "/loginPage.html" : null,
    });
  } catch (error) {
    next(error);
  }
};
