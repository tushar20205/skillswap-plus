/* ═══════════════════════════════════════════
   Admin Routes — platform management (admin only)
   ═══════════════════════════════════════════ */

const express = require('express');
const router = express.Router();

const { getOverview, listAllSessions, getInsights, listMentorsWithStats } = require('../controllers/admin.controller');
const { getTagTaxonomy, createNote, listNotesForMentor } = require('../controllers/mentorNote.controller');
const { protect, restrictTo } = require('../middleware/auth');
const { ROLES } = require('../utils/constants');

router.use(protect, restrictTo(ROLES.ADMIN));

router.get('/overview', getOverview);
router.get('/insights', getInsights);
router.get('/mentors', listMentorsWithStats);
router.get('/mentors/note-tags', getTagTaxonomy);
router.post('/mentors/:id/notes', createNote);
router.get('/mentors/:id/notes', listNotesForMentor);
router.get('/sessions', listAllSessions);

module.exports = router;
