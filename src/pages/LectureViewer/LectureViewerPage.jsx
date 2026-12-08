// =====================================================================
//  [윤나경] 09 강의 보기 · 새 탭 (동영상 + 커리큘럼 + Q&A)
//    /lectures/:lectureId/watch              → 마지막으로 본 동영상(없으면 첫 동영상)으로 이동
//    /lectures/:lectureId/videos/:videoId    → 강의 보기
// =====================================================================
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { getViewer } from '../../api/lecture';
import { useAuth } from '../../auth/AuthContext'; // [최현준] 비로그인 차단
import Icon from '../../components/common/Icon';
import CurriculumSidebar from './CurriculumSidebar';
import VideoPlayer from './VideoPlayer';
import QnaPanel, { useQuestions } from './QnaPanel';
import styles from './LectureViewer.module.css';

/** 커리큘럼을 [{ ...item, number, section }] 로 펼침 (번호는 강의 전체 항목 순서) */
function flatten(sections) {
  let n = 0;
  return sections.flatMap((s) => s.items.map((item) => ({ ...item, number: ++n, section: s })));
}

export default function LectureViewerPage() {
  const { lectureId, videoId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [qnaOpen, setQnaOpen] = useState(true);
  const qna = useQuestions(videoId);
  const { user, loading: authLoading } = useAuth();

  useEffect(() => {
    let alive = true;
    setError('');
    getViewer(lectureId)
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [lectureId]);

  const items = useMemo(() => (data ? flatten(data.sections) : []), [data]);
  const videos = useMemo(() => items.filter((i) => i.type === 'video'), [items]);
  const currentIndex = videos.findIndex((v) => String(v._id) === videoId);
  const current = videos[currentIndex];

  useEffect(() => {
    if (current) document.title = `${current.title} | ${data.lecture.title}`;
  }, [current, data]);

  // [최현준] 끝까지 본 동영상을 서버가 완료 처리하면 화면의 진도도 같이 갱신
  const markCompleted = useCallback((id) => {
    setData((d) => {
      if (!d) return d;
      let changed = false;
      const sections = d.sections.map((s) => ({
        ...s,
        items: s.items.map((it) => {
          if (it.type === 'video' && String(it._id) === String(id) && !it.completed) {
            changed = true;
            return { ...it, completed: true };
          }
          return it;
        }),
      }));
      if (!changed) return d;
      return { ...d, sections, progress: { ...d.progress, completedVideos: d.progress.completedVideos + 1, lastVideoId: id } };
    });
  }, []);

  // [최현준] 비로그인 사용자는 강의 보기 불가 → 로그인 후 이 화면으로 돌아옴
  if (!authLoading && !user) return <Navigate to="/login" state={{ from: window.location.pathname }} replace />;
  if (error) return <ViewerMessage lectureId={lectureId} message={error} />;
  if (!data) return <div className={styles.page} />;

  // /watch → 이어볼 동영상으로 이동
  if (!videoId) {
    const target = videos.find((v) => String(v._id) === String(data.progress.lastVideoId)) || videos[0];
    if (!target) return <ViewerMessage lectureId={lectureId} message="아직 등록된 동영상이 없습니다." />;
    return <Navigate to={`/lectures/${lectureId}/videos/${target._id}`} replace />;
  }
  if (!current) return <ViewerMessage lectureId={lectureId} message="동영상을 찾을 수 없습니다." />;

  const prev = videos[currentIndex - 1];
  const next = videos[currentIndex + 1];
  const go = (v) => navigate(`/lectures/${lectureId}/videos/${v._id}`);

  return (
    <div className={styles.page}>
      <header className={styles.topBar}>
        <Link to={`/lectures/${lectureId}`} className={styles.back}>
          <Icon name="arrow-left" />
          <span>강의 상세로</span>
        </Link>
        <span className={styles.topDivider} />
        <span className={styles.lectureTitle}>{data.lecture.title}</span>
        <span className={styles.slash}>/</span>
        <span className={styles.currentTitle}>
          {current.number}. {current.title}
        </span>
        <span className={styles.spacer} />
        <button
          type="button"
          className={`${styles.qnaToggle} ${qnaOpen ? styles.qnaToggleOn : ''}`}
          onClick={() => setQnaOpen((o) => !o)}
          aria-pressed={qnaOpen}
        >
          <Icon name="msg" />
          <span>Q&amp;A {qna.questions.length}</span>
        </button>
      </header>

      <div className={styles.body}>
        <CurriculumSidebar
          sections={data.sections}
          items={items}
          progress={data.progress}
          currentId={current._id}
          onSelect={go}
        />

        <main className={styles.playerColumn}>
          <VideoPlayer key={current._id} video={current} onCompleted={markCompleted} />
          <section className={styles.videoInfo}>
            <h1 className={styles.videoTitle}>
              {current.number}. {current.title}
            </h1>
            <p className={styles.sectionName}>{current.section.title}</p>
            <div className={styles.navButtons}>
              <button type="button" className={styles.prevBtn} disabled={!prev} onClick={() => go(prev)}>
                ◀&nbsp;&nbsp;이전 항목
              </button>
              <button type="button" className={styles.nextBtn} disabled={!next} onClick={() => go(next)}>
                다음 항목&nbsp;&nbsp;▶
              </button>
            </div>
          </section>
        </main>

        {qnaOpen && <QnaPanel videoId={current._id} qna={qna} onClose={() => setQnaOpen(false)} />}
      </div>
    </div>
  );
}

function ViewerMessage({ lectureId, message }) {
  return (
    <div className={styles.page}>
      <header className={styles.topBar}>
        <Link to={`/lectures/${lectureId}`} className={styles.back}>
          <Icon name="arrow-left" />
          <span>강의 상세로</span>
        </Link>
      </header>
      <div className={styles.message}>{message}</div>
    </div>
  );
}
