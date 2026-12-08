// =====================================================================
//  [최현준] 메인 화면 (Figma 02 데스크톱 2×4 · 04 태블릿 4×2 · 05 모바일 8×1 · 03 팝업 · 06 검색 결과 없음)
//   - 등록된 강의를 한 페이지 8개씩 표시 + 페이지네이션
//   - 화면 폭에 따라 4열 / 2열 / 1열 (MainPage.module.css 미디어쿼리)
//   - 검색: 강의 제목 / 강의자명,  정렬: 최신순 / 평점순
//   - 카드 클릭: 수강자 → 강의 상세, 관리자 → 관리자 강의 상세
//   - 검색어·기준·정렬·페이지는 URL(?q=&field=&sort=&page=) 에 저장 → 새로고침/뒤로가기 유지
// =====================================================================
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getLectures } from '../api/mainLectures';
import { useAuth } from '../auth/AuthContext';
import Header from '../components/common/Header';
import Pagination from '../components/common/Pagination';
import LectureCard from '../components/lecture/LectureCard';
import LectureSearchBar, { SearchIcon } from '../components/lecture/LectureSearchBar';
import MainPopup from '../components/popup/MainPopup';
import styles from './MainPage.module.css';

/** URL 쿼리 → 검색 조건 (잘못된 값은 기본값) */
function readParams(params) {
  return {
    page: Math.max(1, Number.parseInt(params.get('page'), 10) || 1),
    field: params.get('field') === 'instructor' ? 'instructor' : 'title',
    q: (params.get('q') || '').trim(),
    sort: ['rating', 'rating_asc'].includes(params.get('sort')) ? params.get('sort') : 'latest',
  };
}

/** 검색 조건 → URL 쿼리 (기본값은 생략해서 주소를 짧게) */
function toParams({ page, field, q, sort }) {
  const next = new URLSearchParams();
  if (q) {
    next.set('q', q);
    if (field !== 'title') next.set('field', field);
  }
  if (sort !== 'latest') next.set('sort', sort);
  if (page > 1) next.set('page', String(page));
  return next;
}

export default function MainPage() {
  const { isAdmin } = useAuth();
  const [params, setParams] = useSearchParams();
  const query = readParams(params);
  const { page, field, q, sort } = query;

  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setError('');
    getLectures({ page, field, q, sort }, controller.signal)
      .then(setData)
      .catch((e) => e.name !== 'AbortError' && setError(e.message));
    return () => controller.abort();
  }, [page, field, q, sort, reload]);

  const update = (patch) => {
    setParams(toParams({ ...query, ...patch }));
    window.scrollTo({ top: 0 });
  };

  const fieldLabel = field === 'instructor' ? '강의자명' : '강의 제목';

  return (
    <div className={styles.page}>
      <Header />
      <MainPopup />

      <main className={styles.main}>
        <div className={styles.titleRow}>
          {q ? (
            <h1 className={styles.title}>‘{q}’ 검색 결과</h1>
          ) : (
            <h1 className={styles.title}>전체 강의</h1>
          )}
          {data && <span className={styles.total}>{q ? `${data.total}개` : `총 ${data.total}개 강의`}</span>}
        </div>

        <LectureSearchBar
          // URL 이 바뀌면(뒤로가기, 전체 강의 보기 등) 입력창도 URL 값으로 맞춤
          key={`${field}|${q}`}
          field={field}
          q={q}
          sort={sort}
          onSearch={(f, text) => update({ field: f, q: text, page: 1 })}
          onSort={(s) => update({ sort: s, page: 1 })}
        />

        {error ? (
          <div className={styles.message}>
            <p>{error}</p>
            <button type="button" className={styles.retry} onClick={() => setReload((n) => n + 1)}>
              다시 시도
            </button>
          </div>
        ) : !data ? (
          <div className={styles.message}>불러오는 중…</div>
        ) : data.items.length === 0 ? (
          q ? (
            // Figma 06 메인 · 검색 결과 없음
            <div className={styles.message}>
              <span className={styles.emptyIcon}>
                <SearchIcon />
              </span>
              <p className={styles.emptyTitle}>검색 결과가 없습니다</p>
              <p className={styles.emptyText}>
                {fieldLabel}에서 ‘{q}’에 해당하는 강의를 찾지 못했어요.
                <br />
                다른 검색어나 검색 기준(강의 제목 / 강의자명)으로 다시 시도해 보세요.
              </p>
              <button type="button" className={styles.showAll} onClick={() => update({ q: '', field: 'title', page: 1 })}>
                전체 강의 보기
              </button>
            </div>
          ) : (
            <div className={styles.message}>아직 등록된 강의가 없습니다.</div>
          )
        ) : (
          <>
            <ul className={styles.grid}>
              {data.items.map((lecture) => (
                <li key={lecture._id}>
                  <LectureCard
                    lecture={lecture}
                    to={isAdmin ? `/admin/lectures/${lecture._id}` : `/lectures/${lecture._id}`}
                  />
                </li>
              ))}
            </ul>
            <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => update({ page: p })} />
          </>
        )}
      </main>

      <footer className={styles.footer}>© 2026 LearnHub · 2026-2 웹프로그래밍 팀 프로젝트</footer>
    </div>
  );
}
