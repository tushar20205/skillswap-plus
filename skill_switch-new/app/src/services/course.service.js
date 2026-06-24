/* ═══════════════════════════════════════════
   SkillSwap+ — Course Service (frontend)
   Paid multi-class courses; classes are free once enrolled.
   ═══════════════════════════════════════════ */

import api from './api.js';

function qs(query = {}) {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([k, v]) => { if (v !== undefined && v !== '') params.append(k, v); });
  const s = params.toString();
  return s ? `?${s}` : '';
}

export async function getCourses(query = {}) {
  const res = await api.get(`/courses${qs(query)}`);
  if (res.error) return { courses: [] };
  return res.data?.data || { courses: [] };
}

export async function getCourse(id) {
  const res = await api.get(`/courses/${id}`);
  if (res.error) throw new Error(res.message);
  return res.data?.data?.course || null;
}

/** { teaching: [...], learning: [...] } */
export async function getMyCourses() {
  const res = await api.get('/courses/mine');
  if (res.error) return { teaching: [], learning: [] };
  return res.data?.data || { teaching: [], learning: [] };
}

export async function createCourse(data) {
  const res = await api.post('/courses', data);
  if (res.error) throw new Error(res.message);
  return res.data?.data?.course || null;
}

export async function updateCourse(id, data) {
  const res = await api.patch(`/courses/${id}`, data);
  if (res.error) throw new Error(res.message);
  return res.data?.data?.course || null;
}

export async function deleteCourse(id) {
  const res = await api.delete(`/courses/${id}`);
  if (res.error) throw new Error(res.message);
  return res.data || { status: 'success' };
}

export async function enrollCourse(id) {
  const res = await api.post(`/courses/${id}/enroll`, {});
  if (res.error) throw new Error(res.message);
  return res.data?.data?.enrollment || res.data;
}

export async function addClass(id, data) {
  const res = await api.post(`/courses/${id}/classes`, data);
  if (res.error) throw new Error(res.message);
  return res.data?.data?.session || null;
}

export async function removeClass(id, classId) {
  const res = await api.delete(`/courses/${id}/classes/${classId}`);
  if (res.error) throw new Error(res.message);
  return true;
}

export async function completeCourse(id) {
  const res = await api.patch(`/courses/${id}/complete`, {});
  if (res.error) throw new Error(res.message);
  return res.data || { status: 'success' };
}
