/* ═══════════════════════════════════════════
   Session Routes
   ═══════════════════════════════════════════ */

const express = require('express');
const router = express.Router();

const {
  createSession,
  getSessions,
  getMySessions,
  getSessionById,
  requestToJoin,
  joinSession,
  respondToRequest,
  completeSession,
  updateSession,
  deleteSession
} = require('../controllers/session.controller');

const { protect, restrictTo } = require('../middleware/auth');
const { validate, validateQuery } = require('../middleware/validate');
const { createSessionSchema, updateSessionSchema, respondRequestSchema, sessionQuerySchema } = require('../validators/session.validator');

// Protected routes (order matters — /mine before /:id)
router.post('/',           protect, restrictTo('mentor', 'admin'), validate(createSessionSchema), createSession);
router.get('/mine',        protect, getMySessions);
router.post('/:id/join',     protect, joinSession);
router.post('/:id/request',  protect, requestToJoin);
router.post('/:id/respond',  protect, validate(respondRequestSchema), respondToRequest);
router.patch('/:id/complete', protect, completeSession);
router.patch('/:id',         protect, validate(updateSessionSchema), updateSession);
router.delete('/:id',        protect, restrictTo('admin'), deleteSession);

// Public routes
router.get('/',    validateQuery(sessionQuerySchema), getSessions);
router.get('/:id', getSessionById);

module.exports = router;
