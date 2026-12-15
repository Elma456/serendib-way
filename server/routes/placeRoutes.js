import express from 'express';
import { getPlaces, getFilterOptions, getPlaceById } from '../controllers/placeController.js';
import { optionalAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', optionalAuth, getPlaces);
router.get('/filters', getFilterOptions); // must stay above '/:id'
router.get('/:id', optionalAuth, getPlaceById);

export default router;
