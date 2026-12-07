// [김성주] 강의 상세 조회 API (TASK 1)
import { api } from './client';

export const getLectureDetail = (lectureId, signal) =>
  api(`/lectures/${encodeURIComponent(lectureId)}`, { signal });
