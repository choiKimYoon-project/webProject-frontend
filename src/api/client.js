// =====================================================================
//  API 클라이언트 (모든 요청은 /api, 세션 쿠키 포함)
// =====================================================================
export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function parse(res) {
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) throw new ApiError(data?.message || '요청을 처리하지 못했습니다.', res.status);
  return data;
}

export async function api(path, { method = 'GET', body, signal } = {}) {
  const isForm = body instanceof FormData;
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'include',
      signal,
      headers: body && !isForm ? { 'Content-Type': 'application/json' } : undefined,
      body: isForm ? body : body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new ApiError('서버에 연결할 수 없습니다.', 0);
  }
  return parse(res);
}

/**
 * 진행률이 필요한 업로드 (XMLHttpRequest)
 * @returns {{ promise: Promise<any>, abort: () => void }}
 */
export function uploadWithProgress(path, formData, { method = 'POST', onProgress } = {}) {
  const xhr = new XMLHttpRequest();
  const promise = new Promise((resolve, reject) => {
    xhr.open(method, `/api${path}`);
    xhr.withCredentials = true;
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded, e.total);
    xhr.onload = () => {
      let data = null;
      try {
        data = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        data = null;
      }
      if (xhr.status >= 200 && xhr.status < 300) resolve(data);
      else reject(new ApiError(data?.message || '업로드에 실패했습니다.', xhr.status));
    };
    xhr.onerror = () => reject(new ApiError('네트워크 오류로 업로드하지 못했습니다.', 0));
    xhr.onabort = () => reject(new ApiError('업로드를 취소했습니다.', -1));
    xhr.send(formData);
  });
  return { promise, abort: () => xhr.abort() };
}

/** 페이지를 떠날 때 저장 (sendBeacon → POST) */
export function beacon(path, data) {
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  if (navigator.sendBeacon?.(`/api${path}`, blob)) return;
  fetch(`/api${path}`, { method: 'POST', credentials: 'include', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).catch(() => {});
}
