/* ═══════════════════════════════════════════
   SkillSwap+ — User Service
   Profile fetching and updating
   ═══════════════════════════════════════════ */

import api from './api.js';

/**
 * Get the authenticated user's full profile.
 * @returns {Object} user object
 */
export async function getProfile() {
  const res = await api.get('/users/profile');
  if (res.error) return null;
  return res.data?.data?.user || null;
}

/**
 * Update the authenticated user's profile.
 * @param {Object} data — { name, bio, skillsOffered, skillsWanted }
 * @returns {Object} updated user object
 */
export async function updateProfile(data) {
  const res = await api.put('/users/profile', data);
  if (res.error) throw new Error(res.message);
  return res.data?.data?.user || null;
}

/**
 * Get the authenticated user's referral code + stats + history.
 */
export async function getMyReferral() {
  const res = await api.get('/users/me/referral');
  if (res.error) throw new Error(res.message);
  return res.data?.data || null;
}

/**
 * Get a user's public profile by ID.
 * @param {string} id
 * @returns {Object} user object (public fields)
 */
export async function getUserById(id) {
  const res = await api.get(`/users/${id}`);
  if (res.error) return null;
  return res.data?.data?.user || null;
}

/**
 * Upload profile picture avatar.
 * @param {File} file
 */
export async function uploadProfilePicture(file) {
  const formData = new FormData();
  formData.append('avatar', file);
  const res = await api.post('/users/profile/avatar', formData);
  if (res.error) throw new Error(res.message);
  return res.data?.data?.profilePicture || null;
}

/**
 * Submit an application to become a mentor.
 * @param {Object} data — { expertise, experience, portfolio, motivation }
 * @returns {Object} created application
 */
export async function applyMentor(data) {
  const res = await api.post('/mentor-applications', data);
  if (res.error) throw new Error(res.message);
  return res.data?.data?.application || null;
}

/**
 * Get the authenticated user's latest mentor application (or null).
 * @returns {Object|null}
 */
export async function getMyMentorApplication() {
  const res = await api.get('/mentor-applications/me');
  if (res.error) return null;
  return res.data?.data?.application || null;
}
