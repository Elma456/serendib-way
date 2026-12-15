import express from 'express';
import { getReviews, saveReview, deleteReview } from '../controllers/reviewController.js';
import { optionalAuth, protect } from '../middleware/authMiddleware.js';
import { reviewLimit } from '../middleware/security.js';

const router = express.Router();

router.get('/places/:placeId/reviews', optionalAuth, getReviews);
router.put('/places/:placeId/reviews', protect, reviewLimit, saveReview);
router.delete('/reviews/:id', protect, deleteReview);

export default router;
