exports.notFound = (req, res) =>
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });

exports.errorHandler = (err, req, res, next) => {
  console.error(err);
  let status = err.statusCode || 500;
  let message = err.message || "Server error";

  if (err.name === "ValidationError") status = 400;
  if (err.name === "CastError") { status = 400; message = "Invalid ID format"; }
  if (err.code === 11000) { status = 409; message = "Already exists"; }
  if (err.code === "LIMIT_FILE_SIZE") { status = 400; message = "Image must be 5MB or smaller"; }

  res.status(status).json({ message });
  
};