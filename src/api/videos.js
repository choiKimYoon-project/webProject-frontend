// [최현준] 동영상 업로드 API (관리자)
import { api, uploadWithProgress } from './client';

/** 동영상 항목 추가 → { promise, abort } */
export function createVideo(lectureId, sectionId, { title, file, position }, onProgress) {
  const form = new FormData();
  form.append('title', title);
  if (position) form.append('position', String(position)); // 챕터 안 순서 (없으면 맨 뒤)
  form.append('file', file);
  return uploadWithProgress(`/admin/lectures/${lectureId}/sections/${sectionId}/videos`, form, { onProgress });
}

/** 동영상 항목 수정 (제목 / 순서 / 파일 교체) → { promise, abort } */
export function updateVideo(videoId, { title, file, position }, onProgress) {
  const form = new FormData();
  if (title) form.append('title', title);
  if (position) form.append('position', String(position));
  if (file) form.append('file', file);
  return uploadWithProgress(`/admin/videos/${videoId}`, form, { method: 'PUT', onProgress });
}

export const getVideo = (videoId) => api(`/admin/videos/${videoId}`);
export const getVideoDeleteImpact = (videoId) => api(`/admin/videos/${videoId}/delete-impact`);
export const deleteVideo = (videoId) => api(`/admin/videos/${videoId}`, { method: 'DELETE' });
