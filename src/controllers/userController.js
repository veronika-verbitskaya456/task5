export const getAllUsers = async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.max(1, Number.parseInt(req.query.limit, 10) || 20);
    const offset = (page - 1) * limit;

    const [users, totalCountUsers] = await Promise.all([
      db.orm.public.User.select("id", "email", "name", "status", "lastLogin")
        .orderBy((user) => user.lastLogin, "desc")
        .limit(limit)
        .offset(offset)
        .all(),
      db.orm.public.User.count(),
    ]);

    const pages = Math.ceil(totalCountUsers / limit);

    return res.json({
      users,
      pagination: {
        page,
        limit,
        totalCountUsers,
        pages,
      },
    });
  } catch (error) {
    next(error);
  }
};
