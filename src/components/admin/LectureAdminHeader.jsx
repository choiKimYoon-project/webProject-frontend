// 관리자용 강의 상세 상단 (Figma CourseSummary + Tabs)
// ※ 관리자 강의 상세(김성주) 화면에 같은 영역이 있으면 그 컴포넌트를 쓰고 이 파일은 지워도 됩니다.
import { NavLink, useNavigate } from 'react-router-dom';
import Button from '../common/Button';
import Icon from '../common/Icon';
import DeleteLectureButton from './DeleteLectureButton'; // [최현준] 강의 전체 삭제
import styles from './LectureAdminHeader.module.css';

export default function LectureAdminHeader({ lecture, qnaCount }) {
  const navigate = useNavigate();
  const base = `/admin/lectures/${lecture._id}`;
  const tabs = [
    { to: base, label: '커리큘럼 관리', end: true },
    { to: `${base}/reviews`, label: `수강평 관리 ${lecture.reviewCount ?? ''}`.trim() },
    { to: `${base}/qna`, label: `질의응답 ${qnaCount ?? ''}`.trim() },
  ];

  return (
    <>
      <section className={styles.summary}>
        <div className={styles.thumb}>
          {lecture.thumbnailUrl ? <img src={lecture.thumbnailUrl} alt="" /> : <span>{lecture.title.split(' ')[0]}</span>}
        </div>
        <div className={styles.info}>
          <p className={styles.breadcrumb}>관리 대시보드{'  /  '}등록된 내 강의</p>
          <h1 className={styles.title}>{lecture.title}</h1>
          <div className={styles.meta}>
            <span className={styles.instructor}>{lecture.instructorName}</span>
            <span className={styles.dot}>·</span>
            <span>수강생 {(lecture.studentCount ?? 0).toLocaleString()}명</span>
            <span className={styles.dot}>·</span>
            <Icon name="star" />
            <span>
              {lecture.avgScore != null ? lecture.avgScore.toFixed(1) : '-'} (수강평 {lecture.reviewCount ?? 0})
            </span>
          </div>
        </div>
        <span className={styles.spacer} />
        <Button variant="secondary" onClick={() => navigate(`/lectures/${lecture._id}`)}>
          수강자 화면으로 보기
        </Button>
        <Button variant="secondary" onClick={() => navigate(`${base}/edit`)}>
          강의 정보 수정
        </Button>
        <DeleteLectureButton lectureId={lecture._id} />
      </section>
      <nav className={styles.tabs}>
        {tabs.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => `${styles.tab} ${isActive ? styles.tabActive : ''}`}>
            <span>{t.label}</span>
            <span className={styles.underline} />
          </NavLink>
        ))}
      </nav>
    </>
  );
}
