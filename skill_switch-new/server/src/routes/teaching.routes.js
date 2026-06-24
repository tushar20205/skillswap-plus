/* ═══════════════════════════════════════════
   Teaching Routes — mentor insights
   ═══════════════════════════════════════════ */

const express = require('express');
const router = express.Router();

const { getMentorInsights } = require('../controllers/teaching.controller');
const { getMyActiveNotes, dismissNote } = require('../controllers/mentorNote.controller');
const { protect, restrictTo } = require('../middleware/auth');
const { ROLES } = require('../utils/constants');

router.use(protect, restrictTo(ROLES.MENTOR, ROLES.ADMIN, ROLES.MENTOR_CANDIDATE));

router.get('/insights', getMentorInsights);
router.get('/notes', getMyActiveNotes);
router.patch('/notes/:id/dismiss', dismissNote);

module.exports = router;
