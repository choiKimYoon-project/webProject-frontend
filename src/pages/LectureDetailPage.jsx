// [김성주] 수강자용 강의 상세 (TASK 2)
// 커리큘럼, 시청 기록, Q&A는 윤나경의 기존 API/페이지를 사용한다.
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getLectureDetail } from '../api/lectureDetail';
import { getViewer } from '../api/lecture';
import { useAuth } from '../auth/AuthContext';
import Header from '../components/common/Header';
import Button from '../components/common/Button';
import Icon from '../components/common/Icon';
import { formatDate } from '../utils/format';
import styles from './LectureDetailPage.module.css';
import LectureReviews from './LectureReviews';

export default function LectureDetailPage() {
  const { lectureId } = useParams();
  return <LectureDetail key={lectureId} lectureId={lectureId} />;
}

function LectureDetail({ lectureId }) {
  const { user, isAdmin, loading: authLoading } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [tab, setTab] = useState('dashboard');
  const [collapsed, setCollapsed] = useState(new Set());
  const [brokenThumbnail, setBrokenThumbnail] = useState('');

  // 새 탭에서 강의를 시청하고 돌아오면 진도를 다시 조회한다.
  // 세션이 바뀌어도 다른 사용자의 진도가 남지 않게 새로 읽는다.
  useEffect(() => {
    if (authLoading) return;
    let alive = true;
    let seq = 0;
    const controller = new AbortController();
    setData(null);
    setError('');

    const load = async () => {
      const current = ++seq;
      try {
        const [detail, viewer] = await Promise.all([
          getLectureDetail(lectureId, controller.signal),
          getViewer(lectureId),
        ]);
        if (!alive || current !== seq) return;
        setData({ ...viewer, lecture: detail.lecture });
        setError('');
      } catch (e) {
        if (alive && current === seq && e.name !== 'AbortError') {
          setError(e.message || '강의를 불러오지 못했습니다.');
        }
      }
    };
    const onVisible = () => { if (document.visibilityState === 'visible') load(); };
    load();
    window.addEventListener('focus', load);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      alive = false;
      controller.abort();
      window.removeEventListener('focus', load);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [lectureId, authLoading, user?.id, attempt]);

  // TASK 5: 수강평 저장 후 상단 평점·수강생 수만 즉시 갱신 (탭/진도 상태 유지).
  const updateReviewSummary = useCallback(({ avgScore, reviewCount, studentCount }) => {
    setData(old => old ? { ...old, lecture: { ...old.lecture, avgScore, reviewCount, studentCount } } : old);
  }, []);

  const toggleSection = (id) => setCollapsed((old) => {
    const next = new Set(old);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  const lecture = data?.lecture;
  const sections = data?.sections || [];
  const progress = data?.progress || {};
  const items = sections.flatMap((section) => section.items || []);
  const videos = items.filter((item) => item.type === 'video');
  const playable = (item) => Boolean(item.hlsUrl || item.originalUrl) &&
    !['UPLOADING', 'FAILED'].includes(item.uploadStatus);
  const lastVideo = videos.find((v) => v._id === progress.lastVideoId && playable(v));
  const target = lastVideo || videos.find(playable);
  const total = progress.totalVideos ?? videos.length;
  const completed = user && !isAdmin ? (progress.completedVideos ?? 0) : 0;
  const percent = total > 0 ? Math.min(100, Math.round(completed / total * 100)) : 0;
  const showThumbnail = lecture?.thumbnailUrl && brokenThumbnail !== lecture.thumbnailUrl;
  const videoUrl = (id) => `/lectures/${lectureId}/videos/${id}`;
  // [최현준] 비로그인 사용자는 동영상 재생·자료 다운로드 불가 → 로그인 페이지로 (돌아올 위치 전달)
  const guest = !authLoading && !user;
  const loginState = { from: `/lectures/${lectureId}` };

  const rating = lecture?.avgScore == null ? '-' : Number(lecture.avgScore).toFixed(1);
  const reviewCount = lecture?.reviewCount ?? 0;
  const documentCount = items.filter((item) => item.type === 'document').length;
  const recentVideo = videos.find((v) => v._id === progress.lastVideoId);
  const recentSection = sections.find((s) => s.items.some((item) => item._id === recentVideo?._id));
  const allCollapsed = sections.length > 0 && sections.every((s) => collapsed.has(s._id));
  const toggleAll = () => setCollapsed(allCollapsed ? new Set() : new Set(sections.map((s) => s._id)));
  const itemNumbers = new Map(items.map((item, index) => [item._id, index + 1]));

  return (
    <>
      <Header />
      <main className={styles.page}>
        {error && <div className={`${styles.container} ${styles.message}`} role="alert">
          <p>{error}</p>
          <Button variant="secondary" onClick={() => setAttempt((n) => n + 1)}>다시 시도</Button>
        </div>}
        {!data && !error && <p className={`${styles.container} ${styles.message}`} role="status">강의를 불러오는 중입니다.</p>}
        {lecture && (
          <>
            {isAdmin && ( /* [최현준] 관리자 → 수강자 화면 미리보기에서 관리자 화면으로 돌아가기 */
              <div className={styles.adminBar}>
                <div className={`${styles.container} ${styles.adminBarInner}`}>
                  <span>관리자 미리보기 · 수강자에게 보이는 화면입니다.</span>
                  <Link to={`/admin/lectures/${lecture._id}`} className={styles.adminBarLink}>관리자 화면으로 돌아가기 →</Link>
                </div>
              </div>
            )}
            <section className={styles.hero}>
              <div className={`${styles.container} ${styles.summary}`}>
                <div className={styles.info}>
                  <Link to="/" className={styles.back}><Icon name="arrow-left" /> 전체 강의 / 강의 상세</Link>
                  <h1>{lecture.title}</h1>
                  {lecture.description && <p className={styles.description}>{lecture.description}</p>}
                  <div className={styles.meta}>
                    <span className={styles.rating}><Stars score={lecture.avgScore} /> <strong>{rating}</strong></span>
                    <span>수강평 {reviewCount}개</span>
                    <span>수강생 <strong className={styles.studentCount}>{(lecture.studentCount ?? 0).toLocaleString()}명</strong></span>
                  </div>
                  <p className={styles.instructor}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="8" r="3"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/></svg>{lecture.instructorName}</p>
                </div>
                <div className={styles.previewCard}>
                  {target && !guest ? <a className={styles.thumbnail} href={videoUrl(target._id)} target="_blank" rel="noopener noreferrer" aria-label="동영상 재생 (새 탭)">
                    {showThumbnail ? <img src={lecture.thumbnailUrl} alt="" onError={() => setBrokenThumbnail(lecture.thumbnailUrl)} /> : <span className={styles.thumbFallback}>{lecture.title}</span>}
                    <span className={styles.playCircle} aria-hidden="true">▶</span>
                  </a> : <div className={styles.thumbnail}>{showThumbnail ? <img src={lecture.thumbnailUrl} alt="" onError={() => setBrokenThumbnail(lecture.thumbnailUrl)} /> : <span className={styles.thumbFallback}>{lecture.title}</span>}</div>}
                  <div className={styles.progressLabel}><span>진도율</span><strong>{completed} / {total}강 ({percent}%)</strong></div>
                  <div className={styles.track} role="progressbar" aria-label="학습 진도율" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><div className={styles.bar} style={{ width: `${percent}%` }} /></div>
                  {guest ? <Link className={styles.primaryLink} to="/login" state={loginState}>로그인하고 학습하기</Link> : target ? <a className={styles.primaryLink} href={videoUrl(target._id)} target="_blank" rel="noopener noreferrer"><span aria-hidden="true">▶</span> {lastVideo ? '이어보기' : '학습하기'}</a> : <Button className={styles.disabledPlay} disabled>재생 가능한 강의 없음</Button>}
                  <p className={styles.recent}>{isAdmin ? '관리자 미리보기 · 진도 미저장' : !user ? '로그인하면 강의를 보고 학습 진도를 저장할 수 있습니다.' : recentVideo ? `최근 학습: ${recentSection?.title ? recentSection.title + ' · ' : ''}${itemNumbers.get(recentVideo._id)}. ${recentVideo.title}` : '최근 학습 기록이 없습니다.'}</p>
                </div>
              </div>
            </section>

            <div className={styles.tabBar}>
              <nav className={`${styles.container} ${styles.tabs}`} aria-label="강의 상세 메뉴">
                <button type="button" aria-pressed={tab === 'dashboard'} className={tab === 'dashboard' ? styles.activeTab : ''} onClick={() => setTab('dashboard')}>대시보드</button>
                <button type="button" aria-pressed={tab === 'reviews'} className={tab === 'reviews' ? styles.activeTab : ''} onClick={() => setTab('reviews')}>수강평 {reviewCount}</button>
              </nav>
            </div>

            <div className={`${styles.container} ${styles.dashboard}`}>
              <div className={styles.mainColumn}>
                {tab === 'dashboard' ? (
                  <>
                    <section className={styles.panel}>
                      <h2>강의 소개</h2>
                      <p className={styles.intro}>{lecture.description || '등록된 강의 소개가 없습니다.'}</p>
                    </section>
                    <section className={styles.panel} aria-label="커리큘럼">
                      <div className={styles.panelHeading}>
                        <div className={styles.headingGroup}><h2>커리큘럼</h2><span className={styles.muted}>{sections.length}개 챕터 · 동영상 {videos.length} · 자료 {documentCount}</span></div>
                        {sections.length > 0 && <Button variant="secondary" className={styles.toggleAll} onClick={toggleAll}>{allCollapsed ? '모두 열기' : '모두 접기'}</Button>}
                      </div>
                      {!sections.length && <p className={styles.note}>아직 등록된 섹션이 없습니다.</p>}
                      {sections.map((section, index) => {
                        const closed = collapsed.has(section._id);
                        return (
                          <div className={styles.section} key={section._id}>
                            <button className={styles.sectionHead} type="button" onClick={() => toggleSection(section._id)} aria-expanded={!closed}>
                              <Icon name="chevron-down" className={closed ? styles.closed : undefined} />
                              <strong>챕터 {index + 1}. {section.title}</strong><span>{section.items.length}개 항목</span>
                            </button>
                            {!closed && (section.items.length ? section.items.map((item) => {
                              const doc = item.type === 'document';
                              const available = doc ? Boolean(item.downloadUrl) : playable(item);
                              const done = !doc && Boolean(user) && !isAdmin && item.completed;
                              const content = <><Icon name={doc ? 'file-info' : done ? 'check-circle-done' : 'play-circle-brand'} /><span className={styles.itemTitle}>{itemNumbers.get(item._id)}. {item.title}</span>{doc && <span className={styles.fileBadge}>자료 · ZIP</span>}<span className={doc && available && !guest ? styles.download : styles.itemState}>{guest && available ? (doc ? '로그인 후 다운로드' : '로그인 후 재생') : doc ? (available ? '다운로드' : '자료 없음') : !available ? '재생 불가' : done ? '시청 완료 · 새 탭에서 재생' : '새 탭에서 재생'}{!guest && doc && available && <Icon name="download" />}{!guest && !doc && available && <span aria-hidden="true">↗</span>}</span></>;
                              if (!available) return <div key={item._id} className={`${styles.item} ${styles.unavailable}`}>{content}</div>;
                              if (guest) return <Link key={item._id} className={styles.item} to="/login" state={loginState}>{content}</Link>;
                              return doc ? (
                                <a key={item._id} className={styles.item} href={item.downloadUrl} download={item.fileName}>{content}</a>
                              ) : (
                                <a key={item._id} className={styles.item} href={videoUrl(item._id)} target="_blank" rel="noopener noreferrer">{content}</a>
                              );
                            }) : <p className={styles.emptySection}>등록된 항목이 없습니다.</p>)}
                          </div>
                        );
                      })}
                    </section>
                  </>
                ) : (
                  <LectureReviews key={`${lectureId}:${user?.id ?? 'guest'}`} lectureId={lectureId} onSummary={updateReviewSummary} />
                )}
              </div>
              <aside className={`${styles.panel} ${styles.courseInfo}`} aria-label="강의 정보">
                <h2>강의 정보</h2>
                <dl>
                  <div><dt>강의자</dt><dd>{lecture.instructorName}</dd></div>
                  <div><dt>수강생</dt><dd className={styles.studentCountValue}>{(lecture.studentCount ?? 0).toLocaleString()}명</dd></div>
                  <div><dt>평균 별점</dt><dd>{rating === '-' ? '-' : `${rating} / 5.0`}</dd></div>
                  <div><dt>구성</dt><dd>동영상 {videos.length} · 자료 {documentCount}</dd></div>
                  <div><dt>최근 업데이트</dt><dd>{formatDate(lecture.updatedAt || lecture.createdAt) || '-'}</dd></div>
                </dl>
                <p className={styles.infoNote}>{isAdmin ? '관리자 미리보기에서는 학습 진도가 저장되지 않습니다.' : '별도 수강 신청 없이 로그인만 하면 강의를 보고 자료를 받을 수 있으며, 진도가 저장됩니다.'}</p>
              </aside>
            </div>
          </>
        )}
      </main>
    </>
  );
}

function Stars({ score }) {
  const value = Math.min(5, Math.max(0, Number(score) || 0));
  return <span className={styles.stars} role="img" aria-label={score == null ? '평점 없음' : `5점 만점에 ${value}점`}><span aria-hidden="true">★★★★★</span><span className={styles.starFill} style={{ width: `${value * 20}%` }} aria-hidden="true">★★★★★</span></span>;
}
