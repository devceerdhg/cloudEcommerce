import { Router } from 'express';
import { deleteReview, getMyReviews } from '../controllers/review.controller.js';
import { protect } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/my-reviews', protect, getMyReviews);
router.delete('/:reviewId', protect, deleteReview);

export default router;
