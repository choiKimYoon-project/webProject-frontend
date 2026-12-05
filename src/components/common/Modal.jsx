import { useEffect } from 'react';
import Icon from './Icon';
import styles from './Modal.module.css';

/** 공통 모달 셸 (Figma Modal: 흰 배경 · radius 16 · padding 28 · 그림자) */
export default function Modal({ title, subtitle, width = 560, onClose, children, footer, closeDisabled = false }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !closeDisabled && onClose?.();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, closeDisabled]);

  return (
    <div className={styles.overlay} onMouseDown={(e) => e.target === e.currentTarget && !closeDisabled && onClose?.()}>
      <div className={styles.modal} style={{ width }} role="dialog" aria-modal="true" aria-label={title}>
        <div className={styles.head}>
          <div className={styles.titles}>
            <h2 className={styles.title}>{title}</h2>
            {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
          </div>
          <button type="button" className={styles.close} onClick={onClose} disabled={closeDisabled} aria-label="닫기">
            <Icon name="x-modal" />
          </button>
        </div>
        {children}
        {footer && <div className={styles.footer}>{footer}</div>}
      </div>
    </div>
  );
}
