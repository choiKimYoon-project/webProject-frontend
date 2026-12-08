// =====================================================================
//  [최현준] 검색과 정렬 바 (Figma 02 · 04 · 05 메인)
//   [강의 제목 ▾] [🔍 검색어 입력          ] [검색]      [최신순 | 평점순]
//   - 검색 기준: 강의 제목 / 강의자명
//   - 정렬: 최신순 / 평점순 (누르면 바로 적용)
//   배치는 화면 폭에 따라 LectureSearchBar.module.css 에서 바뀜
// =====================================================================
import { useState } from 'react';
import styles from './LectureSearchBar.module.css';

export const SEARCH_FIELDS = [
  { value: 'title', label: '강의 제목' },
  { value: 'instructor', label: '강의자명' },
];
// 평점순 버튼은 누를 때마다 높은순(rating) ↔ 낮은순(rating_asc) 전환
const isRating = (sort) => sort === 'rating' || sort === 'rating_asc';
const SORTS = [
  { key: 'latest', active: (sort) => sort === 'latest', next: () => 'latest', label: () => '최신순' },
  {
    key: 'rating',
    active: isRating,
    next: (sort) => (sort === 'rating' ? 'rating_asc' : 'rating'),
    label: (sort) => (sort === 'rating_asc' ? '평점 낮은순 ↑' : sort === 'rating' ? '평점 높은순 ↓' : '평점순'),
    title: '다시 누르면 높은순 ↔ 낮은순이 바뀝니다',
  },
];

export function SearchIcon({ className }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
      <path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/**
 * @param {{ field: string, q: string, sort: string, onSearch: (field, q) => void, onSort: (sort) => void }} props
 * key 를 바꿔 주면(URL 변경 시) 입력값이 URL 값으로 다시 맞춰짐
 */
export default function LectureSearchBar({ field, q, sort, onSearch, onSort }) {
  const [draftField, setDraftField] = useState(field);
  const [draftQ, setDraftQ] = useState(q);

  const submit = (e) => {
    e.preventDefault();
    onSearch(draftField, draftQ.trim());
  };

  return (
    <form className={styles.bar} onSubmit={submit} role="search">
      <label className={styles.field}>
        <span className="sr-only">검색 기준</span>
        <select value={draftField} onChange={(e) => setDraftField(e.target.value)} className={styles.select}>
          {SEARCH_FIELDS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
      </label>

      <label className={styles.inputWrap}>
        <span className="sr-only">검색어</span>
        <SearchIcon className={styles.inputIcon} />
        <input
          type="search"
          className={styles.input}
          value={draftQ}
          onChange={(e) => setDraftQ(e.target.value)}
          placeholder="검색어를 입력하세요 (강의 제목 / 강의자명)"
          maxLength={50}
        />
      </label>

      <button type="submit" className={styles.submit} aria-label="검색">
        <SearchIcon className={styles.submitIcon} />
        <span className={styles.submitText}>검색</span>
      </button>

      <div className={styles.sort} role="group" aria-label="정렬">
        {SORTS.map((s) => (
          <button
            key={s.key}
            type="button"
            className={`${styles.sortBtn} ${s.active(sort) ? styles.sortActive : ''}`}
            aria-pressed={s.active(sort)}
            title={s.title}
            onClick={() => onSort(s.next(sort))}
          >
            {s.label(sort)}
          </button>
        ))}
      </div>
    </form>
  );
}
