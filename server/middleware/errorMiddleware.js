export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export const notFound = (req, res, next) => {
  res.status(404);
  next(new Error(`Not found: ${req.originalUrl}`));
};

export const errorHandler = (err, req, res, next) => {
  // body parser errors carry their own status; controllers set it on the response
  let status = err.status || (res.statusCode >= 400 ? res.statusCode : 500);
  let message = err.message || 'Server error';

  if (err.code === 11000) {
    status = 400;
    message = `${Object.keys(err.keyValue || {})[0] || 'This'} already exists`;
  }
  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join(', ');
  }
  if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid value';
  }
  if (err.type === 'entity.parse.failed') message = 'The request body is not valid JSON';

  // unexpected failures are logged here, never described to the caller
  if (status >= 500) {
    console.error(err);
    message = 'Something went wrong on the server';
  }

  res.status(status).json({
    success: false,
    message,
    // code details only when a developer asks for them
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });
};
