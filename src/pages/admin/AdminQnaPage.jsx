// =====================================================================
//  [윤나경] A7 강의 상세 · 질의응답 관리 (관리자)  /admin/lectures/:lectureId/qna
// =====================================================================
import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getAdminQnaSummary } from '../../api/lecture';
import AdminGate from '../../components/common/AdminGate';
import Header from '../../components/common/Header';
import AdminQnaPanel from '../../components/admin/AdminQnaPanel';
import LectureAdminHeader from '../../components/admin/LectureAdminHeader';

export default function AdminQnaPage() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-canvas)' }}>
      <Header />
      <AdminGate>
        <AdminQna />
      </AdminGate>
    </div>
  );
}

function AdminQna() {
  const { lectureId } = useParams();
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    getAdminQnaSummary(lectureId)
      .then(setSummary)
      .catch((e) => setError(e.message));
  }, [lectureId]);
  useEffect(load, [load]);

  if (error) return <p style={{ padding: 80, textAlign: 'center', color: 'var(--text-secondary)' }}>{error}</p>;
  if (!summary) return null;

  return (
    <>
      <LectureAdminHeader lecture={summary.lecture} qnaCount={summary.counts.total} />
      <AdminQnaPanel sections={summary.sections} />
    </>
  );
}
