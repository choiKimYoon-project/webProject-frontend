// [최현준] 관리자 커리큘럼에서 동영상 변환 상태 표시 (READY 는 표시 안 함)
import styles from './VideoStatusBadge.module.css';

const LABELS = {
  UPLOADING: ['업로드 중', 'info'],
  UPLOADED: ['변환 대기', 'info'],
  PROCESSING: ['변환 중', 'warning'],
  FAILED: ['변환 실패', 'danger'],
};

export default function VideoStatusBadge({ status }) {
  const label = LABELS[status];
  if (!label) return null;
  const [text, tone] = label;
  return (
    <span className={`${styles.badge} ${styles[tone]}`} title={status === 'FAILED' ? '수정에서 파일을 다시 올려 주세요.' : undefined}>
      {status === 'PROCESSING' && <span className={styles.spinner} aria-hidden="true" />}
      {text}
    </span>
  );
}
