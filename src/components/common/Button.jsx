import styles from './Button.module.css';

/** Figma Button: Primary / Secondary / Ghost / Danger */
export default function Button({ variant = 'primary', type = 'button', className = '', children, ...rest }) {
  return (
    <button type={type} className={`${styles.button} ${styles[variant]} ${className}`} {...rest}>
      {children}
    </button>
  );
}
