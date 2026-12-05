// 임시 홈: 메인 화면(최현준)이 들어오기 전까지 윤나경 담당 화면으로 이동하는 링크 + 메인 팝업 확인용.
// 메인 화면이 완성되면 이 파일을 지우고, 메인 페이지에 <MainPopup /> 한 줄을 넣어 주세요.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { api } from '../api/client';
import Button from '../components/common/Button';
import Header from '../components/common/Header';
import MainPopup from '../components/popup/MainPopup';

export default function DevHome() {
  const { user, refresh } = useAuth();
  const [lectureId, setLectureId] = useState('');
  const [loginId, setLoginId] = useState('admin');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');

  const login = async (e) => {
    e.preventDefault();
    try {
      await api('/auth/login', { method: 'POST', body: { loginId, password } });
      setMsg('');
      refresh();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const box = { background: '#fff', border: '1px solid var(--border-default)', borderRadius: 16, padding: 24 };
  const input = { padding: '10px 12px', border: '1px solid var(--border-default)', borderRadius: 8, fontSize: 14 };
  const id = lectureId.trim();

  return (
    <div style={{ minHeight: '100vh' }}>
      <Header />
      <MainPopup />
      <main style={{ maxWidth: 720, margin: '48px auto', display: 'flex', flexDirection: 'column', gap: 16, padding: '0 24px' }}>
        <h1 style={{ fontSize: 24 }}>윤나경 담당 화면 (개발용 임시 홈)</h1>

        {!user && (
          <form style={{ ...box, display: 'flex', gap: 8, alignItems: 'center' }} onSubmit={login}>
            <input style={input} value={loginId} onChange={(e) => setLoginId(e.target.value)} placeholder="아이디" />
            <input style={input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="비밀번호" />
            <Button type="submit">로그인</Button>
            {msg && <span style={{ color: 'var(--status-danger)', fontSize: 13 }}>{msg}</span>}
          </form>
        )}

        <div style={{ ...box, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, color: 'var(--text-secondary)' }}>
            강의 ID (lectures._id)
            <input style={input} value={lectureId} onChange={(e) => setLectureId(e.target.value)} placeholder="예) 6752a1..." />
          </label>
          <ul style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingLeft: 18, fontSize: 14 }}>
            <li>{id ? <a href={`/lectures/${id}/watch`} target="_blank" rel="noreferrer">강의 보기 (새 탭)</a> : '강의 보기 — 강의 ID 입력'}</li>
            <li>{id ? <Link to={`/admin/lectures/${id}/qna`}>질의응답 관리 (관리자)</Link> : '질의응답 관리 — 강의 ID 입력'}</li>
            <li>{id ? <Link to={`/admin/lectures/${id}/materials`}>강의 자료 관리 (관리자)</Link> : '강의 자료 관리 — 강의 ID 입력'}</li>
            <li><Link to="/admin/popups">팝업 관리 (관리자)</Link></li>
          </ul>
        </div>
      </main>
    </div>
  );
}
