/* ═══════════════════════════════════════════
   SkillSwap+ — Admin Service
   Platform overview + moderation (admin only)
   ═══════════════════════════════════════════ */

import api from './api.js';

/**
 * Headline platform counts for the admin overview.
 * @returns {Object} totals — { users, learners, mentors, admins, sessions, openSessions, demoSessions, completedSessions, pendingApplications, posts }
 */
export async function getOverview() {
  const res = await api.get('/admin/overview');
  if (res.error) throw new Error(res.message);
  return res.data?.data?.totals || {};
}

/**
 * Every session on the platform (for the Manage Marketplace table).
 */
export async function getAllSessions() {
  const res = await api.get('/admin/sessions');
  if (res.error) return [];
  return res.data?.data?.sessions || [];
}

/**
 * List mentor applications, optionally filtered by status ('pending' by default).
 */
export async function listApplications(status = 'pending') {
  const qs = status ? `?status=${status}` : '';
  const res = await api.get(`/mentor-applications${qs}`);
  if (res.error) throw new Error(res.message);
  return res.data?.data?.applications || [];
}

/**
 * Approve or reject a mentor application.
 * @param {string} id
 * @param {'approved'|'rejected'} decision
 * @param {string} [note]
 */
export async function reviewApplication(id, decision, note = '') {
  const res = await api.patch(`/mentor-applications/${id}`, { decision, note });
  if (res.error) throw new Error(res.message);
  return res.data?.data?.application || null;
}

/**
 * Platform-wide insights: credit pools, signups series, top mentors, top courses.
 */
export async function getInsights() {
  const res = await api.get('/admin/insights');
  if (res.error) throw new Error(res.message);
  return res.data?.data || null;
}

/**
 * Mentor-side teaching insights (for /teaching dashboard).
 */
export async function getMentorInsights() {
  const res = await api.get('/teaching/insights');
  if (res.error) throw new Error(res.message);
  return res.data?.data || null;
}

/**
 * Admin — per-mentor stats list (Mentors tab).
 */
export async function getMentorsWithStats() {
  const res = await api.get('/admin/mentors');
  if (res.error) throw new Error(res.message);
  return res.data?.data?.mentors || [];
}

/**
 * Admin — tag taxonomy for the feedback picker.
 */
export async function getMentorNoteTags() {
  const res = await api.get('/admin/mentors/note-tags');
  if (res.error) throw new Error(res.message);
  return res.data?.data?.tags || {};
}

/**
 * Admin — send a standardized note to a mentor.
 */
export async function sendMentorNote(mentorId, { tag, message }) {
  const res = await api.post(`/admin/mentors/${mentorId}/notes`, { tag, message });
  if (res.error) throw new Error(res.message);
  return res.data?.data?.note || null;
}

/**
 * Admin — full note history for one mentor.
 */
export async function listMentorNotes(mentorId) {
  const res = await api.get(`/admin/mentors/${mentorId}/notes`);
  if (res.error) throw new Error(res.message);
  return res.data?.data?.notes || [];
}

/**
 * Mentor — your own active notes from admin.
 */
export async function getMyMentorNotes() {
  const res = await api.get('/teaching/notes');
  if (res.error) throw new Error(res.message);
  return res.data?.data || { notes: [], tags: {} };
}

/**
 * Mentor — dismiss one of your notes.
 */
export async function dismissMentorNote(id) {
  const res = await api.patch(`/teaching/notes/${id}/dismiss`, {});
  if (res.error) throw new Error(res.message);
  return res.data?.data?.note || null;
}
