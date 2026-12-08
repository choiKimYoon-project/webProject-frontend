// 관리자 전용 화면 보호: 로그인/권한이 없으면 안내만 보여줌
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';

export default function AdminGate({ children }) {
  const { loading, user, isAdmin } = useAuth();
  const location = useLocation();
  if (loading) return null;
  if (!isAdmin) {
    return (
      <div style={{ padding: 80, textAlign: 'center', color: 'var(--text-secondary)' }}>
        <p style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>
          {user ? '관리자만 접근할 수 있는 화면입니다.' : '로그인이 필요합니다.'}
        </p>
        <Link to={user ? '/' : '/login'} state={user ? undefined : { from: location.pathname }} style={{ color: 'var(--brand-primary-dark)', fontWeight: 500 }}>
          {user ? '메인으로 돌아가기' : '로그인하러 가기'}
        </Link>
      </div>
    );
  }
  return children;
}
