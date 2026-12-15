import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { asyncHandler } from '../middleware/errorMiddleware.js';
import { forgetFailedLogins } from '../middleware/security.js';
import { MAX_PASSWORD, MIN_PASSWORD, signToken, text } from '../utils/auth.js';
import { mailer, siteUrl } from '../utils/mailer.js';

// compared against when no account matches, so both cases take about as long
const DUMMY_HASH = bcrypt.hashSync('no-such-account', 10);

const RESET_MINUTES = 30;
const FORGOT_REPLY =
  'If an account uses that email address, we have sent it a link to choose a new password.';

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');
// accounts that are allowed to be used
const usable = { isDeleted: false, isActive: { $ne: false } };

const sendResetLink = async (email) => {
  const token = crypto.randomBytes(32).toString('hex');
  const user = await User.findOneAndUpdate(
    { email, ...usable },
    {
      resetTokenHash: hashToken(token),
      resetTokenExpires: new Date(Date.now() + RESET_MINUTES * 60 * 1000),
    },
    { timestamps: false }
  );
  if (!user) return;

  // no name in the greeting: anyone can register an address with any name
  await mailer.send({
    to: user.email,
    subject: 'Choose a new Serendib Trails password',
    text: [
      'Hello,',
      '',
      'Someone asked to reset the password for this Serendib Trails account.',
      `Open this link within ${RESET_MINUTES} minutes to choose a new one:`,
      // after "#", the code is never sent to the web server or written in its logs
      `${siteUrl()}/reset-password#token=${token}`,
      '',
      'Only the newest link works. If this was not you, ignore this email and nothing changes.',
    ].join('\n'),
  });
};

const sendAuth = (res, status, user) => {
  res.status(status).json({
    success: true,
    token: signToken(user._id),
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      homeCity: user.homeCity,
      profilePhoto: user.profilePhoto,
    },
  });
};

const reject = (res, status, message) => {
  res.status(status);
  throw new Error(message);
};

// POST /api/auth/register  (public) - always creates a "user", never an admin
export const register = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const name = text(body.name);
  const email = text(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';

  if (!name || !email || !password) reject(res, 400, 'Name, email and password are required');
  if (password.length < MIN_PASSWORD || password.length > MAX_PASSWORD) {
    reject(res, 400, `Password must be ${MIN_PASSWORD} to ${MAX_PASSWORD} characters`);
  }

  const existing = await User.findOne({ email });
  if (existing) {
    if (!existing.isDeleted) reject(res, 400, 'Email already registered');
    // deleted before addresses were released automatically
    existing.releaseEmail();
    await existing.save();
  }

  const user = await User.create({ name, email, password, phone: text(body.phone), role: 'user' });
  sendAuth(res, 201, user);
});

// POST /api/auth/login  (users and admins)
export const login = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const email = text(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  if (!email || !password || password.length > MAX_PASSWORD) {
    reject(res, 400, 'Please enter your email and password');
  }

  const user = await User.findOne({ email }).select('+password');
  const matches = user ? await user.matchPassword(password) : await bcrypt.compare(password, DUMMY_HASH);

  // soft-deleted accounts get the same message, with no hint that they existed
  if (!user || user.isDeleted || !matches) reject(res, 401, 'Invalid email or password');
  if (!user.isActive) reject(res, 403, 'Your account has been deactivated');

  sendAuth(res, 200, user);
});

// GET /api/auth/me
export const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user });
});

// POST /api/auth/forgot-password  { email }
export const forgotPassword = asyncHandler(async (req, res) => {
  const email = text(req.body?.email).toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) reject(res, 400, 'Please enter a valid email address');

  // answered before the account is looked up, so neither the reply nor its timing shows who has one
  res.json({ success: true, message: FORGOT_REPLY });

  sendResetLink(email).catch((err) => console.error(`Password reset email failed: ${err.message}`));
});

// POST /api/auth/reset-password  { token, password }
export const resetPassword = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const token = text(body.token);
  const password = typeof body.password === 'string' ? body.password : '';
  if (password.length < MIN_PASSWORD || password.length > MAX_PASSWORD) {
    reject(res, 400, `Password must be ${MIN_PASSWORD} to ${MAX_PASSWORD} characters`);
  }

  // taking the link out of use and finding its account happen in one step, so it works only once
  const user = token
    ? await User.findOneAndUpdate(
        { resetTokenHash: hashToken(token), resetTokenExpires: { $gt: new Date() }, ...usable },
        { $unset: { resetTokenHash: 1, resetTokenExpires: 1 } },
        { returnDocument: 'after' }
      )
    : null;
  if (!user) reject(res, 400, 'This reset link no longer works. Please ask for a new one.');

  user.password = password;
  user.passwordChangedAt = new Date(); // signs out every older session
  await user.save();
  forgetFailedLogins(req.ip, user.email);

  res.json({ success: true, message: 'Your password has been changed. You can sign in with it now.' });
});
