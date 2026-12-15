import express from 'express';
import {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
} from '../controllers/wishlistController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect); // all wishlist routes need login

router.get('/', getWishlist);
router.post('/:placeId', addToWishlist);
router.delete('/:placeId', removeFromWishlist);

export default router;