/* ═══════════════════════════════════════════
   Mentor Application Routes
   ═══════════════════════════════════════════ */

const express = require('express');
const router = express.Router();

const {
  applyForMentor,
  getMyApplication,
  listApplications,
  reviewApplication
} = require('../controllers/mentorApplication.controller');
const { protect, restrictTo } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { ROLES } = require('../utils/constants');
const {
  applyMentorSchema,
  reviewApplicationSchema
} = require('../validators/mentorApplication.validator');

// Authenticated user routes
router.post('/', protect, validate(applyMentorSchema), applyForMentor);
router.get('/me', protect, getMyApplication);

// Admin routes
router.get('/', protect, restrictTo(ROLES.ADMIN), listApplications);
router.patch('/:id', protect, restrictTo(ROLES.ADMIN), validate(reviewApplicationSchema), reviewApplication);

module.exports = router;
