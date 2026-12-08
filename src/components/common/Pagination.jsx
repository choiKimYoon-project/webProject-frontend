// [최현준] 페이지네이션 (Figma: ‹ 1 2 3 4 5 ›)
import styles from './Pagination.module.css';

const WINDOW = 5; // 한 번에 보여줄 페이지 번호 수

export default function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;

  // 현재 페이지가 가운데 오도록 5개 구간 계산
  let start = Math.max(1, page - Math.floor(WINDOW / 2));
  const end = Math.min(totalPages, start + WINDOW - 1);
  start = Math.max(1, end - WINDOW + 1);
  const pages = Array.from({ length: end - start + 1 }, (_, i) => start + i);

  return (
    <nav className={styles.nav} aria-label="페이지 이동">
      <button
        type="button"
        className={styles.item}
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        aria-label="이전 페이지"
      >
        ‹
      </button>
      {pages.map((p) => (
        <button
          key={p}
          type="button"
          className={`${styles.item} ${p === page ? styles.active : ''}`}
          onClick={() => onChange(p)}
          aria-current={p === page ? 'page' : undefined}
        >
          {p}
        </button>
      ))}
      <button
        type="button"
        className={styles.item}
        onClick={() => onChange(page + 1)}
        disabled={page >= totalPages}
        aria-label="다음 페이지"
      >
        ›
      </button>
    </nav>
  );
}
