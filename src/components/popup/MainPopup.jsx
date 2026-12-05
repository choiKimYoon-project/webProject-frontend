// =====================================================================
//  [윤나경] 메인 화면 팝업 (Figma 03 메인 · 팝업 노출 / PopupModal)
//  사용법 (메인 화면 담당): 메인 페이지 JSX 어디든 <MainPopup /> 한 줄만 넣으면 됨
//    - 관리자가 활성화한 팝업 1개를 메인 진입 시 표시
//    - [닫기] / X 버튼, [오늘 하루 보지 않기] (이 브라우저에서 오늘 자정까지 숨김)
//  preview 를 넘기면 서버 조회 없이 그 팝업을 보여줌 (관리자 미리보기)
// =====================================================================
import { useEffect, useState } from 'react';
import { getActivePopup } from '../../api/lecture';
import Icon from '../common/Icon';
import styles from './MainPopup.module.css';

const HIDE_KEY = 'learnhub.popup.hiddenUntil';

function isHiddenToday(popupId) {
  try {
    const saved = JSON.parse(localStorage.getItem(HIDE_KEY) || 'null');
    return saved && saved.popupId === popupId && Date.now() < saved.until;
  } catch {
    return false;
  }
}

function hideForToday(popupId) {
  const midnight = new Date();
  midnight.setHours(24, 0, 0, 0);
  try {
    localStorage.setItem(HIDE_KEY, JSON.stringify({ popupId, until: midnight.getTime() }));
  } catch {
    /* 저장소를 못 쓰는 환경이면 이번만 닫힘 */
  }
}

export default function MainPopup({ preview = null, onClose }) {
  const [popup, setPopup] = useState(preview);
  const [skipToday, setSkipToday] = useState(false);

  useEffect(() => {
    if (preview) return undefined;
    let alive = true;
    getActivePopup()
      .then(({ popup: p }) => alive && p && !isHiddenToday(String(p._id)) && setPopup(p))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [preview]);

  useEffect(() => {
    if (!popup) return undefined;
    const onKey = (e) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!popup) return null;

  function close() {
    if (skipToday && !preview) hideForToday(String(popup._id));
    setPopup(null);
    onClose?.();
  }

  return (
    <div className={styles.overlay} onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className={styles.modal} role="dialog" aria-modal="true" aria-label="공지 팝업">
        <div className={styles.imageArea}>
          <img src={popup.url} alt={popup.originalName || '공지 팝업 이미지'} className={styles.image} />
        </div>
        <div className={styles.footer}>
          <label className={styles.skip}>
            <input type="checkbox" checked={skipToday} onChange={(e) => setSkipToday(e.target.checked)} />
            <span className={styles.checkbox} aria-hidden="true" />
            <span>오늘 하루 보지 않기</span>
          </label>
          <span className={styles.spacer} />
          <button type="button" className={styles.closeText} onClick={close}>
            닫기
          </button>
        </div>
        <button type="button" className={styles.closeBtn} onClick={close} aria-label="팝업 닫기">
          <Icon name="x-popup" />
        </button>
      </div>
    </div>
  );
}
