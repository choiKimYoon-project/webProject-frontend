// [최현준] 메인 화면 강의 카드 (Figma 02 메인 · 카드)
//  썸네일 / 제목(2줄) / 강의자명 / ★ 평점 (수강평 수) · 등록일
import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../common/Icon';
import { formatDate } from '../../utils/format';
import styles from './LectureCard.module.css';

// 썸네일이 없을 때 쓰는 그라데이션 (강의 ID 로 고정 선택)
const GRADIENTS = [
  ['#12b886', '#0b7285'],
  ['#2b8a3e', '#0ca678'],
  ['#5c940d', '#2b8a3e'],
  ['#1971c2', '#4c6ef5'],
  ['#0b7285', '#1864ab'],
  ['#f59f00', '#e8590c'],
  ['#7048e8', '#ae3ec9'],
  ['#c2255c', '#862e9c'],
];

function gradientOf(id) {
  const n = [...String(id)].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const [a, b] = GRADIENTS[n % GRADIENTS.length];
  return `linear-gradient(135deg, ${a}, ${b})`;
}

export default function LectureCard({ lecture, to }) {
  const [broken, setBroken] = useState(false);
  const showImage = lecture.thumbnailUrl && !broken;

  return (
    <Link to={to} className={styles.card}>
      <div className={styles.thumb} style={showImage ? undefined : { background: gradientOf(lecture._id) }}>
        {showImage ? (
          <img src={lecture.thumbnailUrl} alt="" className={styles.image} onError={() => setBroken(true)} />
        ) : (
          <span className={styles.thumbText}>{lecture.title}</span>
        )}
      </div>
      <div className={styles.body}>
        <p className={styles.title}>{lecture.title}</p>
        <p className={styles.instructor}>{lecture.instructorName}</p>
        <p className={styles.rating}>
          <Icon name="star" />
          {lecture.avgScore != null ? (
            <>
              <strong>{Number(lecture.avgScore).toFixed(1)}</strong>
              <span className={styles.count}>({lecture.reviewCount})</span>
            </>
          ) : (
            <span className={styles.count}>평점 없음</span>
          )}
          {lecture.createdAt && (
            <time className={styles.date} dateTime={lecture.createdAt}>
              {formatDate(lecture.createdAt)} 등록
            </time>
          )}
        </p>
      </div>
    </Link>
  );
}
