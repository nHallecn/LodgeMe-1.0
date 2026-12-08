const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  const known = { ER_DUP_ENTRY: 409, ER_ROW_IS_REFERENCED_2: 409, ER_NO_REFERENCED_ROW_2: 400, ER_CHECK_CONSTRAINT_VIOLATED: 400 };
  const proposed = err.statusCode || err.status || known[err.code] || 500;
  const status = Number.isInteger(proposed) && proposed >= 400 && proposed <= 599 ? proposed : 500;
  if (status >= 500) console.error("Request failed:", err.code || err.name);
  const message = status >= 500 ? "Internal Server Error" :
    known[err.code] ? "Request conflicts with existing records or data constraints" :
    status === 413 ? "Request body too large" :
    err.type === "entity.parse.failed" ? "Invalid request body" : err.message;
  res.status(status).json({message});
};
module.exports = errorHandler;
