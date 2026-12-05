import styles from './Badge.module.css';

/** Figma Badge: brand / neutral / warning */
export default function Badge({ tone = 'brand', className = '', children }) {
  return <span className={`${styles.badge} ${styles[tone]} ${className}`}>{children}</span>;
}
