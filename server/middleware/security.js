// Basic protective headers on every reply
export const securityHeaders = (req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff', // never guess a file's type
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
  });
  next();
};

// Only pictures may be served from the uploads folder, and they can never run scripts
export const imagesOnly = (req, res, next) => {
  if (!/\.(jpe?g|png|webp)$/i.test(req.path)) {
    res.status(404);
    return next(new Error('File not found'));
  }
  res.set('Content-Security-Policy', "default-src 'none'; sandbox");
  next();
};

const failed = (res) => res.statusCode >= 400;

/**
 * Limits how often one caller may try something. Kept in memory, so it resets
 * when the server restarts and is counted per server process.
 *   key     who is being counted (defaults to the IP address)
 *   counts  given the finished reply, says whether the attempt stays counted
 */
export const rateLimit = ({ windowMs, max, message, key = (req) => req.ip, counts }) => {
  const hits = new Map(); // key -> { count, resetAt }

  const limit = (req, res, next) => {
    const now = Date.now();
    if (hits.size > 5000) {
      hits.forEach((v, k) => v.resetAt <= now && hits.delete(k));
    }

    const id = key(req);
    let entry = hits.get(id);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(id, entry);
    }

    if (entry.count >= max) {
      res.set('Retry-After', String(Math.ceil((entry.resetAt - now) / 1000)));
      res.status(429);
      return next(new Error(message));
    }

    // counted before the work is done, so parallel guesses cannot slip through
    entry.count += 1;
    if (counts) {
      res.on('finish', () => {
        if (!counts(res)) entry.count -= 1;
      });
    }
    next();
  };

  limit.forget = (id) => hits.delete(id); // starts this caller's count again
  return limit;
};

const MINUTE = 60 * 1000;
const email = (req) => String(req.body?.email || '').trim().toLowerCase().slice(0, 200);

const accountLimit = rateLimit({
  windowMs: 15 * MINUTE,
  max: 8,
  counts: failed,
  key: (req) => `${req.ip}|${email(req)}`,
  message: 'Too many wrong passwords. Please wait 15 minutes and try again.',
});

/** After a password reset, earlier wrong guesses should not keep the owner out. */
export const forgetFailedLogins = (ip, address) => accountLimit.forget(`${ip}|${address}`);

// wrong passwords: 8 per account and address, 40 per address, in 15 minutes
export const loginLimits = [
  rateLimit({
    windowMs: 15 * MINUTE,
    max: 40,
    counts: failed,
    message: 'Too many sign-in attempts. Please wait 15 minutes and try again.',
  }),
  accountLimit,
];

// reset emails: 20 per address and 5 per account in an hour, so nobody's inbox can be flooded
export const forgotPasswordLimits = [
  rateLimit({
    windowMs: 60 * MINUTE,
    max: 20,
    message: 'Too many password reset requests. Please try again later.',
  }),
  rateLimit({
    windowMs: 60 * MINUTE,
    max: 5,
    key: email,
    message: 'Too many password reset requests for this email. Please try again later.',
  }),
];

export const resetPasswordLimit = rateLimit({
  windowMs: 15 * MINUTE,
  max: 20,
  message: 'Too many attempts. Please wait 15 minutes and try again.',
});

export const registerLimit = rateLimit({
  windowMs: 60 * MINUTE,
  max: 20,
  message: 'Too many new accounts from this address. Please try again later.',
});

// for anything that asks for the current password (use after `protect`);
// only wrong passwords add up, so other mistakes in a form are not held against anyone
export const passwordLimit = rateLimit({
  windowMs: 15 * MINUTE,
  max: 8,
  counts: (res) => res.locals.wrongPassword === true,
  key: (req) => String(req.user._id),
  message: 'Too many attempts. Please wait 15 minutes and try again.',
});

export const reviewLimit = rateLimit({
  windowMs: 15 * MINUTE,
  max: 30,
  key: (req) => String(req.user._id),
  message: 'You are posting very quickly. Please wait a few minutes.',
});
