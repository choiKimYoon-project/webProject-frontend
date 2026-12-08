// 공통 헤더 (Figma Header / Admin).
// ※ 메인·로그인 담당(최현준, 김성주)이 헤더를 만들면 그 컴포넌트로 교체해도 됩니다.
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import Badge from './Badge';
import Button from './Button';
import Icon from './Icon';
import styles from './Header.module.css';

export default function Header() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <header className={styles.header}>
      <Link to="/" className={styles.logo} aria-label="LearnHub 홈으로" onClick={() => window.scrollTo({ top: 0 })}>
        <span className={styles.logoMark}>
          <Icon name="book" />
        </span>
        <span className={styles.logoText}>LearnHub</span>
      </Link>
      <span className={styles.spacer} />
      {isAdmin && (
        <span className={styles.adminActions}>
          <Button variant="secondary" onClick={() => navigate('/admin/lectures/new')}>
            + 강의 생성
          </Button>
          <Button variant="secondary" onClick={() => navigate('/admin/popups')}>
            팝업 관리
          </Button>
          <span className={styles.divider} />
        </span>
      )}
      {user ? (
        <>
          <span className={styles.avatar}>{user.name?.[0] || '?'}</span>
          <span className={styles.name}>{user.name} 님</span>
          {isAdmin && <Badge>관리자</Badge>}
          <Button variant="ghost" onClick={async () => { await logout(); navigate('/'); }}>
            로그아웃
          </Button>
        </>
      ) : (
        // 로그인 후 지금 보던 화면으로 돌아오도록 현재 경로 전달
        <Button onClick={() => navigate('/login', { state: { from: location.pathname + location.search } })}>로그인</Button>
      )}
    </header>
  );
}
