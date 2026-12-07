// [김성주] TASK 5 - 수강평 API
import { api } from './client';
const base = id => `/lectures/${encodeURIComponent(id)}/reviews`;
export const getReviews = (id, page = 1, signal) => api(`${base(id)}?page=${page}`, { signal });
export const saveMyReview = (id, score, content) => api(`${base(id)}/me`, { method: 'PUT', body: { score, content } });
