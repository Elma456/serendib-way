import express from 'express';
import {
  getTripsOverview,
  getTrips,
  getTrip,
  createTrip,
  updateTrip,
  addStop,
  deleteTrip,
} from '../controllers/tripController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect); // all trip routes need login

router.get('/overview', getTripsOverview); // must stay above '/:id'
router.route('/').get(getTrips).post(createTrip);
router.route('/:id').get(getTrip).put(updateTrip).delete(deleteTrip);
router.post('/:id/stops', addStop);

export default router;
