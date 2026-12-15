import express from 'express';
import { getAbout } from '../controllers/aboutController.js';
import { optionalAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public: NO protect() here. optionalAuth lets guests through and
// just identifies the user if a valid token is sent.
router.get('/', optionalAuth, getAbout);

export default router;