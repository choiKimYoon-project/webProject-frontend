// [김성주] TASK 4 - 강의 생성 / 정보 수정 API
import { api, uploadWithProgress } from './client';
const base = '/admin/lectures';
export const getLectureForEdit = (id, signal) => api(`${base}/${id}/edit`, { signal });
export function saveLecture(id, values, file, onProgress) {
  const form = new FormData();
  for (const key of ['title', 'instructorName', 'description']) form.append(key, values[key].trim());
  if (file) form.append('image', file);
  return uploadWithProgress(id ? `${base}/${id}` : base, form, { method: id ? 'PUT' : 'POST', onProgress });
}
