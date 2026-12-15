import User from '../models/User.js';
import { MAX_PASSWORD, MIN_PASSWORD, signToken, text } from '../utils/auth.js';
import { deleteUploads } from '../utils/files.js';

const formatUser = (u) => ({
  _id: u._id,
  name: u.name,
  email: u.email,
  phone: u.phone,
  homeCity: u.homeCity,
  profilePhoto: u.profilePhoto,
  role: u.role,
  wishlist: u.wishlist,
});

// the signed-in account including its password hash, for checking a password
const withPassword = (id) =>
  User.findById(id).select('+password +resetTokenHash +resetTokenExpires');

// a reset link emailed earlier must not outlive a change of password or address
const cancelResetLink = (user) => {
  user.resetTokenHash = undefined;
  user.resetTokenExpires = undefined;
};

// a wrong guess is flagged on the reply, where the request limit counts it
const matchesCurrent = async (res, user, value) => {
  if (typeof value !== 'string' || !value) return false;
  const ok = value.length <= MAX_PASSWORD && (await user.matchPassword(value));
  if (!ok) res.locals.wrongPassword = true;
  return ok;
};

// @route  GET /api/users/profile
export const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user || user.isDeleted) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(formatUser(user));
  } catch (err) {
    next(err);
  }
};

// @route  PUT /api/users/profile   (multipart/form-data)
// Changing the email address also needs `currentPassword`.
export const updateProfile = async (req, res, next) => {
  const uploaded = req.file ? (req.file.savedUrl || `/uploads/${req.file.filename}`) : '';
  const fail = (status, message) => {
    deleteUploads([uploaded]); // nothing was saved, so drop the new photo
    return res.status(status).json({ success: false, message });
  };

  try {
    const user = await withPassword(req.user._id);
    if (!user || user.isDeleted) return fail(404, 'User not found');

    const body = req.body || {};
    const { name, email, phone, homeCity } = body;
    if ([name, email, phone, homeCity].some((v) => v !== undefined && typeof v !== 'string')) {
      return fail(400, 'Invalid profile details');
    }

    if (name !== undefined) {
      if (!name.trim()) return fail(400, 'Name cannot be empty');
      user.name = name.trim();
    }

    if (email !== undefined) {
      const newEmail = text(email).toLowerCase();
      if (newEmail !== user.email) {
        if (!/^\S+@\S+\.\S+$/.test(newEmail)) return fail(400, 'Please provide a valid email');
        if (!(await matchesCurrent(res, user, body.currentPassword))) {
          return fail(400, 'Enter your current password to change your email');
        }
        const other = await User.findOne({ email: newEmail, _id: { $ne: user._id } });
        if (other) {
          if (!other.isDeleted) return fail(400, 'Email is already in use');
          other.releaseEmail();
          await other.save();
        }
        user.email = newEmail;
        cancelResetLink(user);
      }
    }

    if (phone !== undefined) {
      const p = phone.trim();
      if (p && !/^\+?[0-9\s-]{7,15}$/.test(p)) return fail(400, 'Please provide a valid phone number');
      user.phone = p;
    }

    if (homeCity !== undefined) user.homeCity = homeCity.trim().slice(0, 80);

    const oldPhoto = user.profilePhoto;
    if (uploaded) user.profilePhoto = uploaded;

    const updated = await user.save();
    if (uploaded) deleteUploads([oldPhoto]); // only after the new one is saved
    res.json(formatUser(updated));
  } catch (err) {
    deleteUploads([uploaded]);
    next(err);
  }
};

// @route  PUT /api/users/profile/password  { currentPassword, newPassword }
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    const fail = (message) => res.status(400).json({ success: false, message });

    if (
      typeof newPassword !== 'string' ||
      newPassword.length < MIN_PASSWORD ||
      newPassword.length > MAX_PASSWORD
    ) {
      return fail(`The new password must be ${MIN_PASSWORD} to ${MAX_PASSWORD} characters`);
    }

    const user = await withPassword(req.user._id);
    // 400, not 401: a mistyped password must not sign the visitor out
    if (!(await matchesCurrent(res, user, currentPassword))) return fail('Your current password is not correct');
    if (newPassword === currentPassword) return fail('Choose a password you are not using now');

    user.password = newPassword;
    user.passwordChangedAt = new Date(); // signs out other sessions
    cancelResetLink(user);
    await user.save();

    res.json({ success: true, message: 'Password changed', token: signToken(user._id) });
  } catch (err) {
    next(err);
  }
};

// @route  DELETE /api/users/profile/photo
export const removeProfilePhoto = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user || user.isDeleted) {
      return res.status(404).json({ message: 'User not found' });
    }
    deleteUploads([user.profilePhoto]);
    user.profilePhoto = '';
    await user.save();
    res.json(formatUser(user));
  } catch (err) {
    next(err);
  }
};
