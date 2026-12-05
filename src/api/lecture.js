// [윤나경] 강의보기 · 이전 시청 기록 · Q&A · 파일 관리 · 팝업 API
import { api, beacon, uploadWithProgress } from './client';

// ---------- 강의보기 / 이어보기 ----------
export const getViewer = (lectureId) => api(`/lectures/${lectureId}/viewer`);
export const getProgress = (videoId) => api(`/videos/${videoId}/progress`);
export const saveProgress = (videoId, data) => api(`/videos/${videoId}/progress`, { method: 'PUT', body: data });
export const saveProgressOnLeave = (videoId, data) => beacon(`/videos/${videoId}/progress`, data);

// ---------- Q&A ----------
export const getQuestions = (videoId) => api(`/videos/${videoId}/questions`);
export const createQuestion = (videoId, data) => api(`/videos/${videoId}/questions`, { method: 'POST', body: data });
export const getAdminQnaSummary = (lectureId) => api(`/admin/lectures/${lectureId}/qna`);
export const saveReply = (questionId, content) =>
  api(`/admin/questions/${questionId}/reply`, { method: 'PUT', body: { content } });

// ---------- 파일 관리 (챕터 자료 항목) ----------
export const getAdminDocuments = (lectureId) => api(`/admin/lectures/${lectureId}/documents`);
export function createDocument(lectureId, sectionId, { title, file }, onProgress) {
  const form = new FormData();
  form.append('title', title);
  form.append('file', file);
  return uploadWithProgress(`/admin/lectures/${lectureId}/sections/${sectionId}/documents`, form, { onProgress });
}
export function updateDocument(documentId, { title, file }, onProgress) {
  const form = new FormData();
  if (title) form.append('title', title);
  if (file) form.append('file', file);
  return uploadWithProgress(`/admin/documents/${documentId}`, form, { method: 'PUT', onProgress });
}
export const deleteDocument = (documentId) => api(`/admin/documents/${documentId}`, { method: 'DELETE' });

// ---------- 팝업 ----------
export const getActivePopup = () => api('/popups/active');
export const getAdminPopup = () => api('/admin/popups');
export function createPopup(file) {
  const form = new FormData();
  form.append('image', file);
  return api('/admin/popups', { method: 'POST', body: form });
}
export const setPopupActive = (id, isActive) => api(`/admin/popups/${id}`, { method: 'PATCH', body: { isActive } });
export const deletePopup = (id) => api(`/admin/popups/${id}`, { method: 'DELETE' });
