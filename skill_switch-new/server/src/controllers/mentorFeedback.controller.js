/* ═══════════════════════════════════════════
   MentorFeedback Controller
   ═══════════════════════════════════════════ */

const mentorFeedbackService = require('../services/mentorFeedback.service');
const Session = require('../models/Session');
const { ROLES } = require('../utils/constants');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');

/**
 * POST /api/mentor-feedback
 * Body: { sessionId, rating (1-5), comments? }
 */
const submit = catchAsync(async (req, res) => {
  const { sessionId, rating, comments } = req.body;
  if (!sessionId) throw new AppError('sessionId is required.', 400);
  if (!rating || rating < 1 || rating > 5) {
    throw new AppError('Rating must be between 1 and 5.', 400);
  }

  const feedback = await mentorFeedbackService.submitFeedback({
    learnerId: req.user._id,
    sessionId,
    rating: Number(rating),
    comments: comments || ''
  });

  res.status(201).json({ status: 'success', data: { feedback } });
});

/**
 * GET /api/mentor-feedback/pending
 * Audition sessions the learner attended but hasn't rated.
 */
const getPending = catchAsync(async (req, res) => {
  const pending = await mentorFeedbackService.getPendingFeedback(req.user._id);
  res.status(200).json({ status: 'success', data: { pending } });
});

/**
 * GET /api/mentor-feedback/auditions
 * Public-ish list of upcoming audition sessions (for marketplace section).
 */
const listAuditions = catchAsync(async (req, res) => {
  const auditions = await Session.find({
    auditionFor: { $ne: null },
    status: 'open'
  })
    .sort({ date: 1 })
    .populate('auditionFor', 'name profilePicture bio')
    .populate('host', 'name profilePicture')
    .lean();

  res.status(200).json({ status: 'success', data: { auditions } });
});

/**
 * GET /api/mentor-feedback/candidates  (admin)
 */
const listCandidates = catchAsync(async (req, res) => {
  const candidates = await mentorFeedbackService.listCandidatesWithStats();
  res.status(200).json({ status: 'success', data: { candidates } });
});

/**
 * GET /api/mentor-feedback/candidates/:id  (admin)
 */
const getCandidateDetail = catchAsync(async (req, res) => {
  const [stats, feedbacks] = await Promise.all([
    mentorFeedbackService.getCandidateStats(req.params.id),
    mentorFeedbackService.listFeedbackForCandidate(req.params.id)
  ]);
  res.status(200).json({ status: 'success', data: { stats, feedbacks } });
});

/**
 * PATCH /api/mentor-feedback/candidates/:id/promote  (admin)
 */
const promoteCandidate = catchAsync(async (req, res) => {
  const user = await mentorFeedbackService.adminPromote(req.params.id);
  res.status(200).json({ status: 'success', message: 'Promoted to mentor', data: { user } });
});

/**
 * PATCH /api/mentor-feedback/candidates/:id/reject  (admin)
 */
const rejectCandidate = catchAsync(async (req, res) => {
  const user = await mentorFeedbackService.adminReject(req.params.id, req.body?.reason);
  res.status(200).json({ status: 'success', message: 'Candidate reverted to user', data: { user } });
});

module.exports = {
  submit,
  getPending,
  listAuditions,
  listCandidates,
  getCandidateDetail,
  promoteCandidate,
  rejectCandidate
};
