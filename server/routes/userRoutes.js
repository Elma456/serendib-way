import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { uploadProfilePhoto } from '../middleware/uploadMiddleware.js';
import { passwordLimit } from '../middleware/security.js';
import {
  getProfile,
  updateProfile,
  changePassword,
  removeProfilePhoto,
} from '../controllers/userController.js';

const router = express.Router();

router.get('/profile', protect, getProfile);
router.put('/profile', protect, passwordLimit, uploadProfilePhoto, updateProfile);
router.put('/profile/password', protect, passwordLimit, changePassword);
router.delete('/profile/photo', protect, removeProfilePhoto);

export default router;
