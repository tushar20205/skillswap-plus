/* ═══════════════════════════════════════════
   User Routes
   ═══════════════════════════════════════════ */

const express = require('express');
const router = express.Router();

const { getProfile, updateProfile, getUserById, uploadProfilePicture, getMyReferral } = require('../controllers/user.controller');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { updateProfileSchema } = require('../validators/user.validator');
const { upload } = require('../middleware/upload');

// Protected routes
router.get('/profile',  protect, getProfile);
router.put('/profile',  protect, validate(updateProfileSchema), updateProfile);
router.post('/profile/avatar', protect, upload.single('avatar'), uploadProfilePicture);
router.get('/me/referral', protect, getMyReferral);

// Public routes (must come last so /me/referral isn't shadowed)
router.get('/:id', getUserById);

module.exports = router;
