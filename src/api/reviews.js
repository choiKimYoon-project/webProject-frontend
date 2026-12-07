// [김성주] TASK 5 - 수강평 API
import { api } from "./client";

const base = (id) => `/lectures/${encodeURIComponent(id)}/reviews`;

export const getReviews = (id, page = 1, signal, expectedUserId) =>
  api(
    `${base(id)}?page=${page}${
      expectedUserId
        ? `&expectedUserId=${encodeURIComponent(expectedUserId)}`
        : ""
    }`,
    { signal },
  );

export const saveMyReview = (id, score, content, expectedUserId) =>
  api(`${base(id)}/me`, {
    method: "PUT",
    body: { score, content, expectedUserId },
  });
