// [최현준] 메인 화면 강의 목록 API
import { api } from './client';

/**
 * GET /api/lectures
 * @param {{ page?: number, field?: 'title'|'instructor', q?: string, sort?: 'latest'|'rating' }} params
 */
export function getLectures({ page = 1, field = 'title', q = '', sort = 'latest' } = {}, signal) {
  const qs = new URLSearchParams({ page: String(page), field, sort });
  if (q) qs.set('q', q);
  return api(`/lectures?${qs}`, { signal });
}
