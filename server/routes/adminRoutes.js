import express from 'express';
import {
  adminGetPlaces,
  createPlace,
  updatePlace,
  deletePlace,
  getAllUsers,
  setUserActive,
  deleteUser,
} from '../controllers/adminController.js';
import { protect } from '../middleware/authMiddleware.js';
import { adminOnly } from '../middleware/roleMiddleware.js';
import { uploadImages } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.use(protect, adminOnly); // everything below is admin only

// ---------- Places ----------
router.get('/places', adminGetPlaces);
router.post('/places', uploadImages, createPlace);
router.put('/places/:id', uploadImages, updatePlace);
router.delete('/places/:id', deletePlace);

// ---------- Users ----------
router.get('/users', getAllUsers);
router.patch('/users/:id', setUserActive); // deactivate or activate
router.delete('/users/:id', deleteUser); // soft delete

export default router;
