const notFound = (req, res, next) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.originalUrl}` });
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  console.error(err);

  let status = err.statusCode || 500;
  let message = err.message || "Server error";

  // Prisma unique-constraint violation
  if (err.code === "P2002") {
    status = 400;
    const field = err.meta?.target?.join?.(", ") || "field";
    message = `Duplicate value for ${field}`;
  }

  // Prisma "record not found"
  if (err.code === "P2025") {
    status = 404;
    message = "Record not found";
  }

  res.status(status).json({ success: false, message });
};

module.exports = { notFound, errorHandler };
