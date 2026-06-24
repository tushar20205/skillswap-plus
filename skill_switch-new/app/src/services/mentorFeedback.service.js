/* ═══════════════════════════════════════════
   SkillSwap+ — Mentor Feedback Service
   ═══════════════════════════════════════════ */

import api from './api.js';

/**
 * Submit feedback for a candidate's audition session.
 */
export async function submitFeedback({ sessionId, rating, comments }) {
  const res = await api.post('/mentor-feedback', { sessionId, rating, comments });
  if (res.error) throw new Error(res.message);
  return res.data?.data?.feedback || null;
}

/**
 * Sessions the learner attended but hasn't rated yet.
 */
export async function getPendingFeedback() {
  const res = await api.get('/mentor-feedback/pending');
  if (res.error) return [];
  return res.data?.data?.pending || [];
}

/**
 * Public list of upcoming audition sessions for the marketplace.
 */
export async function getAuditions() {
  const res = await api.get('/mentor-feedback/auditions');
  if (res.error) return [];
  return res.data?.data?.auditions || [];
}

/**
 * Admin: list mentor candidates with stats + recent feedbacks.
 */
export async function getCandidates() {
  const res = await api.get('/mentor-feedback/candidates');
  if (res.error) return [];
  return res.data?.data?.candidates || [];
}

/**
 * Admin: detail for a single candidate (all feedbacks).
 */
export async function getCandidateDetail(id) {
  const res = await api.get(`/mentor-feedback/candidates/${id}`);
  if (res.error) return { stats: null, feedbacks: [] };
  return res.data?.data || { stats: null, feedbacks: [] };
}

/**
 * Admin: promote a candidate to mentor.
 */
export async function promoteCandidate(id) {
  const res = await api.patch(`/mentor-feedback/candidates/${id}/promote`, {});
  if (res.error) throw new Error(res.message);
  return res.data?.data?.user || null;
}

/**
 * Admin: reject a candidate (back to user).
 */
export async function rejectCandidate(id, reason) {
  const res = await api.patch(`/mentor-feedback/candidates/${id}/reject`, { reason });
  if (res.error) throw new Error(res.message);
  return res.data?.data?.user || null;
}
