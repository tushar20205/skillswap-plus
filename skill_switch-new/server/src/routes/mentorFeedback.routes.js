/* ═══════════════════════════════════════════
   MentorFeedback Routes
   ═══════════════════════════════════════════ */

const express = require('express');
const router = express.Router();

const {
  submit,
  getPending,
  listAuditions,
  listCandidates,
  getCandidateDetail,
  promoteCandidate,
  rejectCandidate
} = require('../controllers/mentorFeedback.controller');
const { protect, restrictTo } = require('../middleware/auth');
const { ROLES } = require('../utils/constants');

// Public list of upcoming audition sessions for the marketplace.
router.get('/auditions', listAuditions);

router.use(protect);

// Learner endpoints.
router.post('/', submit);
router.get('/pending', getPending);

// Admin endpoints.
router.get('/candidates', restrictTo(ROLES.ADMIN), listCandidates);
router.get('/candidates/:id', restrictTo(ROLES.ADMIN), getCandidateDetail);
router.patch('/candidates/:id/promote', restrictTo(ROLES.ADMIN), promoteCandidate);
router.patch('/candidates/:id/reject', restrictTo(ROLES.ADMIN), rejectCandidate);

module.exports = router;
