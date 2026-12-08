// =====================================================================
//  [최현준] 로그인 (Figma 01 로그인)
//   - 회원가입 없이 미리 등록된 계정(users)으로 로그인 → POST /api/auth/login
//   - 세션은 express-session (MongoDB sessions 컬렉션) 이 관리, 브라우저에는 쿠키만
//   - 실패 시 폼 상단에 안내 문구
//   - 성공 시 로그인 전에 보던 화면(state.from)으로, 없으면 메인으로
// =====================================================================
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import Icon from '../components/common/Icon';
import styles from './LoginPage.module.css';

export default function LoginPage() {
  const { user, loading, refresh } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from && location.state.from !== '/login' ? location.state.from : '/';

  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // 이미 로그인된 상태로 들어오면 바로 돌려보냄
  useEffect(() => {
    if (!loading && user) navigate(from, { replace: true });
  }, [loading, user, from, navigate]);

  const submit = async (e) => {
    e.preventDefault();
    if (!loginId.trim() || !password) {
      setError('아이디와 비밀번호를 입력해 주세요.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await api('/auth/login', { method: 'POST', body: { loginId: loginId.trim(), password } });
      await refresh(); // AuthContext 의 user 갱신 → 위 useEffect 가 이동시킴
    } catch (err) {
      setError(err.status === 401 ? '아이디 또는 비밀번호가 올바르지 않습니다.' : err.message);
      setPassword('');
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.page}>
      <form className={styles.card} onSubmit={submit} noValidate>
        <Link to="/" className={styles.logo}>
          <span className={styles.logoMark}>
            <Icon name="book" />
          </span>
          <span className={styles.logoText}>LearnHub</span>
        </Link>

        <div className={styles.heading}>
          <h1 className={styles.title}>로그인</h1>
          <p className={styles.subtitle}>미리 등록된 계정으로 로그인해 주세요.</p>
        </div>

        {error && (
          <p className={styles.error} role="alert">
            <Icon name="alert-fail" />
            {error}
          </p>
        )}

        <label className={styles.field}>
          <span className={styles.label}>아이디</span>
          <input
            className={styles.input}
            value={loginId}
            onChange={(e) => setLoginId(e.target.value)}
            placeholder="아이디를 입력하세요"
            autoComplete="username"
            autoFocus
          />
        </label>

        <label className={styles.field}>
          <span className={styles.label}>비밀번호</span>
          <input
            className={styles.input}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="비밀번호를 입력하세요"
            autoComplete="current-password"
          />
        </label>

        <button type="submit" className={styles.submit} disabled={submitting}>
          {submitting ? '로그인 중…' : '로그인'}
        </button>

        <Link to="/" className={styles.back}>
          <span aria-hidden="true">←</span>
          메인으로 돌아가기
        </Link>

        <div className={styles.testAccounts}>
          <p className={styles.testTitle}>테스트 계정</p>
          <p className={styles.testText}>수강자 student · 관리자 admin</p>
        </div>
      </form>
    </div>
  );
}
