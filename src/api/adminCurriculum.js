// [김성주] TASK 3 - 기존 lecture.js의 담당 기능을 덮어쓰지 않는다.
import { api } from './client';
const base = id => `/admin/lectures/${id}`;
export const getAdminCurriculum = (id, signal) => api(`${base(id)}/curriculum`, { signal });
export const createSection = (id, title) => api(`${base(id)}/sections`, { method: 'POST', body: { title } });
export const updateSection = (id, sectionId, title) => api(`${base(id)}/sections/${sectionId}`, { method: 'PATCH', body: { title } });
export const deleteSection = (id, sectionId) => api(`${base(id)}/sections/${sectionId}`, { method: 'DELETE' });
