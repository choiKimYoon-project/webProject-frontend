import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import Icon from './Icon';
import styles from './Toast.module.css';

const ToastContext = createContext({ show: () => {} });

/** Figma Toast/Success · Toast/Error (우측 상단, 3초 후 자동으로 닫힘) */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const seq = useRef(0);

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);
  const show = useCallback(
    (message, type = 'success') => {
      const id = ++seq.current;
      setToasts((list) => [...list, { id, message, type }]);
      setTimeout(() => dismiss(id), 3000);
    },
    [dismiss]
  );
  const value = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className={styles.stack} role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`${styles.toast} ${t.type === 'error' ? styles.error : styles.success}`}>
            <Icon name={t.type === 'error' ? 'alert-toast' : 'check-circle-toast'} />
            <p className={styles.message}>{t.message}</p>
            <button type="button" className={styles.close} onClick={() => dismiss(t.id)} aria-label="알림 닫기">
              <Icon name="x-toast" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
