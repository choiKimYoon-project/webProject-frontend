// 공통 헤더 (Figma Header / Admin).
// ※ 메인·로그인 담당(최현준, 김성주)이 헤더를 만들면 그 컴포넌트로 교체해도 됩니다.
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import Badge from './Badge';
import Button from './Button';
import Icon from './Icon';
import styles from './Header.module.css';

export default function Header() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className={styles.header}>
      <Link to="/" className={styles.logo}>
        <span className={styles.logoMark}>
          <Icon name="book" />
        </span>
        <span className={styles.logoText}>LearnHub</span>
      </Link>
      <span className={styles.spacer} />
      {isAdmin && (
        <>
          <Button variant="secondary" onClick={() => navigate('/admin/lectures/new')}>
            + 강의 생성
          </Button>
          <Button variant="secondary" onClick={() => navigate('/admin/popups')}>
            팝업 관리
          </Button>
          <span className={styles.divider} />
        </>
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
        <Button onClick={() => navigate('/login')}>로그인</Button>
      )}
    </header>
  );
}
