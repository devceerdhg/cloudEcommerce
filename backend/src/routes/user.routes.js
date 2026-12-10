import { Router } from 'express';
import {
  addAddress,
  changePassword,
  deleteAddress,
  setDefaultAddress,
  updateAddress,
  updateProfile,
  uploadAvatar,
} from '../controllers/user.controller.js';
import { protect } from '../middlewares/auth.middleware.js';
import { uploadMemory } from '../middlewares/upload.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  addressSchema,
  changePasswordSchema,
  updateProfileSchema,
} from '../validators/user.validator.js';

const router = Router();

router.use(protect);

router.patch('/profile', validate(updateProfileSchema), updateProfile);
router.post('/avatar', uploadMemory.single('avatar'), uploadAvatar);
router.patch('/password', validate(changePasswordSchema), changePassword);

router.post('/addresses', validate(addressSchema), addAddress);
router.patch('/addresses/:addressId', validate(addressSchema), updateAddress);
router.patch('/addresses/:addressId/default', setDefaultAddress);
router.delete('/addresses/:addressId', deleteAddress);

export default router;
