/* ═══════════════════════════════════════════
   SkillSwap+ — Assignment Service
   ═══════════════════════════════════════════ */

import api from './api.js';

/**
 * Create a new assignment (mentor only).
 * @param {Object} data — { title, description, sessionId, dueDate, maxScore, status }
 * @param {File} file — optional file attachment
 */
export async function createAssignment(data, file) {
  if (file) {
    const formData = new FormData();
    Object.entries(data).forEach(([key, val]) => {
      formData.append(key, val);
    });
    formData.append('file', file);
    const res = await api.post('/assignments', formData);
    if (res.error) throw new Error(res.message);
    return res.data?.data?.assignment || null;
  } else {
    const res = await api.post('/assignments', data);
    if (res.error) throw new Error(res.message);
    return res.data?.data?.assignment || null;
  }
}

/**
 * Get all assignments for a session (filtered by student/mentor role on the server).
 * @param {string} sessionId
 */
export async function getSessionAssignments(sessionId) {
  const res = await api.get(`/assignments/session/${sessionId}`);
  if (res.error) return [];
  return res.data?.data?.assignments || [];
}

/**
 * Get a single assignment by ID.
 * @param {string} id
 */
export async function getAssignmentById(id) {
  const res = await api.get(`/assignments/${id}`);
  if (res.error) return null;
  return res.data?.data?.assignment || null;
}

/**
 * Update an assignment (mentor only).
 * @param {string} id
 * @param {Object} data — { title, description, dueDate, maxScore, status }
 * @param {File} file — optional file attachment
 */
export async function updateAssignment(id, data, file) {
  if (file) {
    const formData = new FormData();
    Object.entries(data).forEach(([key, val]) => {
      formData.append(key, val);
    });
    formData.append('file', file);
    const res = await api.patch(`/assignments/${id}`, formData);
    if (res.error) throw new Error(res.message);
    return res.data?.data?.assignment || null;
  } else {
    const res = await api.patch(`/assignments/${id}`, data);
    if (res.error) throw new Error(res.message);
    return res.data?.data?.assignment || null;
  }
}

/**
 * Delete an assignment (mentor only).
 * @param {string} id
 */
export async function deleteAssignment(id) {
  const res = await api.delete(`/assignments/${id}`);
  if (res.error) throw new Error(res.message);
  return res.data?.data || null;
}

/**
 * Submit or update homework (student only).
 * @param {string} id — Assignment ID
 * @param {Object} data — { content, attachments }
 */
export async function submitAssignment(id, data) {
  const res = await api.post(`/assignments/${id}/submit`, data);
  if (res.error) throw new Error(res.message);
  return res.data?.data?.assignment || null;
}

/**
 * Grade a student's submission (mentor only).
 * @param {string} id — Assignment ID
 * @param {string} submissionId
 * @param {Object} data — { grade, feedback }
 */
export async function gradeSubmission(id, submissionId, data) {
  const res = await api.patch(`/assignments/${id}/submissions/${submissionId}/grade`, data);
  if (res.error) throw new Error(res.message);
  return res.data?.data?.assignment || null;
}

/**
 * Submit or update homework with a file upload (student only).
 * @param {string} id — Assignment ID
 * @param {string} content — text comment
 * @param {File} file — File object to upload
 */
export async function submitAssignmentWithFile(id, content, file) {
  const formData = new FormData();
  if (content !== undefined) formData.append('content', content);
  if (file) formData.append('file', file);

  const res = await api.post(`/assignments/${id}/submit-file`, formData);
  if (res.error) throw new Error(res.message);
  return res.data?.data?.assignment || null;
}

/**
 * Get all assignments for the current user's sessions.
 */
export async function getMyAssignments() {
  const res = await api.get('/assignments/my-assignments');
  if (res.error) return [];
  return res.data?.data?.assignments || [];
}

