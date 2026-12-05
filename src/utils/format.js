const pad = (n) => String(n).padStart(2, '0');

/** 2026.11.24 */
export function formatDate(value) {
  if (!value) return '';
  const d = new Date(value);
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
}

/** 2026.11.24 21:10 */
export function formatDateTime(value) {
  if (!value) return '';
  const d = new Date(value);
  return `${formatDate(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** 754 → 12:34, 3723 → 1:02:03 */
export function formatTime(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${pad(m)}:${pad(s % 60)}`;
}

/** 12.4MB / 0.9MB / 512KB (unitless: 숫자만) */
export function formatBytes(bytes, { unitless = false } = {}) {
  const b = Number(bytes) || 0;
  if (b >= 1024 * 1024 * 1024) return `${(b / 1024 ** 3).toFixed(1)}${unitless ? '' : 'GB'}`;
  if (b >= 1024 * 100) return `${(b / 1024 ** 2).toFixed(1)}${unitless ? '' : 'MB'}`;
  return `${Math.max(1, Math.round(b / 1024))}${unitless ? '' : 'KB'}`;
}
