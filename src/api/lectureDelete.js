// [최현준] 강의 전체 삭제 API (관리자)
import { api } from './client';

export const getLectureDeleteImpact = (lectureId) => api(`/admin/lectures/${lectureId}/delete-impact`);
export const deleteLecture = (lectureId) => api(`/admin/lectures/${lectureId}`, { method: 'DELETE' });
