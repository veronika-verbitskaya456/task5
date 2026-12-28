export function errorHandler(err, req, res, next) {
  console.error("SERVER ERROR:", err);
  if (err.code === "23505" || err.cause?.code === "23505") {
    return res.status(409).json({
      status: 409,
      message: "User already exist",
      error: err.message,
    });
  }

  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({
      status: 400,
      message: "Incorrect format of query",
      error: err.message,
    });
  }

  const statusCode = err.statusCode || 500;
  const message = err.isOperational ? err.message : "Some server error";

  const responsePayload = {
    status: statusCode,
    message,
  };

  if (err.redirect) {
    responsePayload.redirect = err.redirect;
  }

  return res.status(statusCode).json(responsePayload);
}

export default errorHandler;
