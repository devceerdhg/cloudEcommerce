import { Router } from 'express';
import { deleteReview } from '../controllers/review.controller.js';
import { protect } from '../middlewares/auth.middleware.js';

const router = Router();

router.delete('/:reviewId', protect, deleteReview);

export default router;
