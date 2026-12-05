import Button from './Button';
import Icon from './Icon';
import { formatBytes } from '../../utils/format';
import styles from './UploadStatus.module.css';

/**
 * Figma A4-1 업로드 상태 (동영상 · 자료 업로드 공통)
 * status: 'uploading' | 'done' | 'failed'
 */
export default function UploadStatus({ status, loaded = 0, total = 0, doneMessage, errorMessage, onCancel, onRetry }) {
  const percent = total ? Math.min(100, Math.round((loaded / total) * 100)) : 0;

  if (status === 'uploading') {
    return (
      <div className={`${styles.box} ${styles.up}`}>
        <div className={styles.row}>
          <Icon name="upload" />
          <p className={styles.title}>업로드 중… 창을 닫지 마세요</p>
          <span className={styles.spacer} />
          <p className={styles.percent}>{percent}%</p>
        </div>
        <div className={styles.track}>
          <div className={styles.bar} style={{ width: `${percent}%` }} />
        </div>
        <div className={styles.row}>
          <p className={styles.meta}>
            {percent}%{'  ·  '}
            {formatBytes(loaded, { unitless: true })} / {formatBytes(total)}
          </p>
          <span className={styles.spacer} />
          {onCancel && (
            <button type="button" className={styles.link} onClick={onCancel}>
              업로드 취소
            </button>
          )}
        </div>
      </div>
    );
  }

  if (status === 'done') {
    return (
      <div className={`${styles.box} ${styles.ok}`}>
        <div className={styles.row}>
          <Icon name="check-circle-ok" />
          <p className={styles.title}>업로드 완료</p>
          <span className={styles.spacer} />
          <p className={styles.percent}>100%</p>
        </div>
        <div className={styles.track}>
          <div className={styles.bar} style={{ width: '100%' }} />
        </div>
        <div className={styles.row}>
          <p className={styles.meta}>{doneMessage || '항목이 커리큘럼에 추가되었습니다.'}</p>
        </div>
      </div>
    );
  }

  if (status === 'failed') {
    const message = errorMessage || '네트워크 오류로 업로드하지 못했습니다.';
    return (
      <div className={`${styles.box} ${styles.fail}`}>
        <div className={styles.row}>
          <Icon name="alert-fail" />
          <p className={styles.title}>업로드 실패</p>
          <span className={styles.spacer} />
          <p className={styles.percent}>{message}</p>
        </div>
        <div className={styles.track}>
          <div className={styles.bar} style={{ width: `${percent}%` }} />
        </div>
        <div className={styles.row}>
          <p className={styles.meta}>{message}</p>
          <span className={styles.spacer} />
          {onRetry && (
            <Button variant="danger" onClick={onRetry}>
              다시 시도
            </Button>
          )}
        </div>
      </div>
    );
  }
  return null;
}
