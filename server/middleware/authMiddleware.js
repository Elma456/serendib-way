import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const getToken = (req) => {
  const h = req.headers.authorization;
  return h && h.startsWith('Bearer ') ? h.split(' ')[1] : null;
};

const isTokenError = (err) =>
  ['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError', 'CastError'].includes(err.name);

// The account behind a token, or null if it may no longer be used
const findUser = async (token) => {
  const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  const user = await User.findById(decoded.id).select('-password');

  // missing, soft-deleted or deactivated accounts are rejected
  if (!user || user.isDeleted || user.isActive === false) return null;

  // changing the password signs out every older session
  if (user.passwordChangedAt && decoded.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)) {
    return null;
  }
  return user;
};

// Requires login
export const protect = async (req, res, next) => {
  const token = getToken(req);
  if (!token) {
    res.status(401);
    return next(new Error('Not authorized, no token'));
  }
  try {
    const user = await findUser(token);
    if (!user) {
      res.status(401);
      return next(new Error('Not authorized, please sign in again'));
    }
    req.user = user;
    next();
  } catch (err) {
    // a database problem is not a bad token: do not sign the visitor out for it
    if (!isTokenError(err)) return next(err);
    res.status(401);
    next(new Error('Not authorized, please sign in again'));
  }
};

// Login optional: guests pass through, users get req.user
export const optionalAuth = async (req, res, next) => {
  try {
    const token = getToken(req);
    const user = token && (await findUser(token));
    if (user) req.user = user;
    next();
  } catch (err) {
    if (!isTokenError(err)) return next(err);
    next(); // invalid token: treat as guest
  }
};
