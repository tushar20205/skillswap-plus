/* ═══════════════════════════════════════════
   MentorFeedback Service
   Owns audition feedback + auto-promotion of
   mentor candidates to full mentors.
   ═══════════════════════════════════════════ */

const MentorFeedback = require('../models/MentorFeedback');
const Session = require('../models/Session');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { ROLES, NOTIFICATION_TYPE } = require('../utils/constants');
const { createNotification } = require('./notification.service');

// Auto-promotion thresholds (Decision A1 from the demo plan).
const PROMOTE_MIN_FEEDBACKS = 3;
const PROMOTE_MIN_AVG_RATING = 4.0;

/**
 * Submit feedback for a candidate's audition session.
 * Triggers auto-promotion check after save.
 */
async function submitFeedback({ learnerId, sessionId, rating, comments }) {
  const session = await Session.findById(sessionId);
  if (!session) throw new AppError('Session not found.', 404);
  if (!session.auditionFor) throw new AppError('This session is not an audition.', 400);

  // Learner must have attended (participants list).
  const attended = session.participants.some(p => String(p) === String(learnerId));
  if (!attended) throw new AppError('You can only rate audition sessions you attended.', 403);

  // Can't rate yourself.
  if (String(session.auditionFor) === String(learnerId)) {
    throw new AppError('You cannot rate your own audition.', 400);
  }

  let feedback;
  try {
    feedback = await MentorFeedback.create({
      candidate: session.auditionFor,
      learner: learnerId,
      session: sessionId,
      rating,
      comments: comments || ''
    });
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError('You have already rated this audition.', 409);
    }
    throw err;
  }

  // Check for auto-promotion.
  await checkAndPromote(session.auditionFor);

  return feedback;
}

/**
 * Check whether the candidate meets promotion criteria.
 * Promotes + notifies if so.
 */
async function checkAndPromote(candidateId) {
  const candidate = await User.findById(candidateId);
  if (!candidate || candidate.role !== ROLES.MENTOR_CANDIDATE) return;

  const stats = await MentorFeedback.aggregate([
    { $match: { candidate: candidate._id } },
    {
      $group: {
        _id: '$candidate',
        count: { $sum: 1 },
        avg: { $avg: '$rating' }
      }
    }
  ]);

  const { count = 0, avg = 0 } = stats[0] || {};
  if (count >= PROMOTE_MIN_FEEDBACKS && avg >= PROMOTE_MIN_AVG_RATING) {
    candidate.role = ROLES.MENTOR;
    await candidate.save();

    await createNotification(
      candidate._id,
      NOTIFICATION_TYPE.MENTOR_APPLICATION_UPDATE,
      `You're now a verified Mentor! Average rating ${avg.toFixed(1)} ★ from ${count} learners.`,
      'verified',
      'emerald',
      '#/teaching'
    );

    return { promoted: true, count, avg };
  }

  return { promoted: false, count, avg };
}

/**
 * Aggregated stats per candidate, for admin overview.
 */
async function getCandidateStats(candidateId) {
  const stats = await MentorFeedback.aggregate([
    { $match: { candidate: require('mongoose').Types.ObjectId.createFromHexString(String(candidateId)) } },
    {
      $group: {
        _id: '$candidate',
        count: { $sum: 1 },
        avg: { $avg: '$rating' }
      }
    }
  ]);
  return stats[0] || { count: 0, avg: 0 };
}

/**
 * List feedback for a specific candidate (admin view).
 */
async function listFeedbackForCandidate(candidateId) {
  return MentorFeedback.find({ candidate: candidateId })
    .sort({ createdAt: -1 })
    .populate('learner', 'name profilePicture')
    .populate('session', 'title date')
    .lean();
}

/**
 * Sessions the user attended that they haven't rated yet (for "rate now" prompts).
 */
async function getPendingFeedback(learnerId) {
  const attendedAuditions = await Session.find({
    auditionFor: { $ne: null },
    participants: learnerId
  })
    .populate('auditionFor', 'name profilePicture role')
    .lean();

  const ratedSessionIds = await MentorFeedback.find({ learner: learnerId })
    .distinct('session');
  const ratedSet = new Set(ratedSessionIds.map(String));

  return attendedAuditions.filter(s => !ratedSet.has(String(s._id)));
}

/**
 * Admin overview: list all mentor candidates with their stats + audition session.
 */
async function listCandidatesWithStats() {
  const candidates = await User.find({ role: ROLES.MENTOR_CANDIDATE })
    .select('name email profilePicture createdAt')
    .lean();

  const result = await Promise.all(candidates.map(async (c) => {
    const [stats, auditionSession, feedbacks] = await Promise.all([
      getCandidateStats(c._id),
      Session.findOne({ auditionFor: c._id }).sort({ date: -1 }).lean(),
      MentorFeedback.find({ candidate: c._id })
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('learner', 'name profilePicture')
        .lean()
    ]);
    return {
      ...c,
      stats: {
        feedbackCount: stats.count,
        avgRating: stats.avg ? Number(stats.avg.toFixed(2)) : 0
      },
      auditionSession,
      recentFeedbacks: feedbacks
    };
  }));

  return result;
}

/**
 * Admin manually promotes a candidate to mentor.
 */
async function adminPromote(candidateId) {
  const candidate = await User.findById(candidateId);
  if (!candidate) throw new AppError('User not found.', 404);
  if (candidate.role !== ROLES.MENTOR_CANDIDATE) {
    throw new AppError('User is not a mentor candidate.', 400);
  }
  candidate.role = ROLES.MENTOR;
  await candidate.save();

  await createNotification(
    candidate._id,
    NOTIFICATION_TYPE.MENTOR_APPLICATION_UPDATE,
    'You\'re now a verified Mentor! An admin has approved your promotion.',
    'verified',
    'emerald',
    '#/teaching'
  );

  return candidate;
}

/**
 * Admin manually rejects a candidate — reverts to user role.
 */
async function adminReject(candidateId, reason) {
  const candidate = await User.findById(candidateId);
  if (!candidate) throw new AppError('User not found.', 404);
  if (candidate.role !== ROLES.MENTOR_CANDIDATE) {
    throw new AppError('User is not a mentor candidate.', 400);
  }
  candidate.role = ROLES.USER;
  await candidate.save();

  await createNotification(
    candidate._id,
    NOTIFICATION_TYPE.MENTOR_APPLICATION_UPDATE,
    `After review, you have not been promoted to mentor.${reason ? ' Reason: ' + reason : ''} You may reapply.`,
    'info',
    'amber',
    '#/mentor-apply'
  );

  return candidate;
}

module.exports = {
  submitFeedback,
  checkAndPromote,
  getCandidateStats,
  listFeedbackForCandidate,
  getPendingFeedback,
  listCandidatesWithStats,
  adminPromote,
  adminReject,
  PROMOTE_MIN_FEEDBACKS,
  PROMOTE_MIN_AVG_RATING
};
