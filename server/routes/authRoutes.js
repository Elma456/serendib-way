import express from 'express';
import { register, login, getMe, forgotPassword, resetPassword } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import {
  loginLimits,
  registerLimit,
  forgotPasswordLimits,
  resetPasswordLimit,
} from '../middleware/security.js';

const router = express.Router();

router.post('/register', registerLimit, register); // guest becomes user
router.post('/login', loginLimits, login);         // users and admins
router.get('/me', protect, getMe);
router.post('/forgot-password', forgotPasswordLimits, forgotPassword);
router.post('/reset-password', resetPasswordLimit, resetPassword);

export default router;
