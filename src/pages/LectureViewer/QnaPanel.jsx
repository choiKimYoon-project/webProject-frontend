// 우측 Q&A: 질문 작성(제목·내용) → 등록, 최신 등록순 목록, 답변 대기/완료, 관리자 답변
//  - 수강자: 질문 작성 / 관리자: 질문 작성 칸 대신 각 질문 카드에서 바로 답변 등록·수정
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { createQuestion, getQuestions, saveReply } from '../../api/lecture';
import { useAuth } from '../../auth/AuthContext';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Icon from '../../components/common/Icon';
import { useToast } from '../../components/common/Toast';
import { formatDateTime } from '../../utils/format';
import styles from './LectureViewer.module.css';

/** 현재 동영상의 질문 목록 (상단 Q&A 개수와 패널이 같이 사용) */
export function useQuestions(videoId) {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    if (!videoId) return;
    setLoading(true);
    try {
      const data = await getQuestions(videoId);
      setQuestions(data.questions);
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [videoId]);

  useEffect(() => {
    setQuestions([]);
    reload();
  }, [reload]);

  const prepend = (q) => setQuestions((list) => [q, ...list]);
  const replace = (q) => setQuestions((list) => list.map((item) => (item._id === q._id ? { ...item, ...q, author: item.author } : item)));
  return { questions, loading, error, reload, prepend, replace };
}

export default function QnaPanel({ videoId, qna, onClose }) {
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setTitle('');
    setContent('');
  }, [videoId]);

  const submit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      toast.show('질문 제목과 내용을 모두 입력해 주세요.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const { question } = await createQuestion(videoId, { title, content });
      qna.prepend(question);
      setTitle('');
      setContent('');
      toast.show('질문이 등록되었습니다.');
    } catch (err) {
      toast.show(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <aside className={styles.qnaPanel} aria-label="Q&A">
      <div className={styles.qnaHead}>
        <h2 className={styles.qnaTitle}>Q&amp;A</h2>
        <span className={styles.qnaCount}>이 동영상의 질문 {qna.questions.length}</span>
        <span className={styles.spacer} />
        <button type="button" className={styles.iconBtn} onClick={onClose} aria-label="Q&A 닫기">
          <Icon name="x-qna" />
        </button>
      </div>

      {isAdmin ? (
        <div className={`${styles.askBox} ${styles.askLogin}`}>
          <span className={styles.askHint}>관리자는 질문 대신 아래 질문에 바로 답변할 수 있어요.</span>
        </div>
      ) : user ? (
        <form className={styles.askBox} onSubmit={submit}>
          <input
            className={styles.askInput}
            placeholder="질문 제목을 입력하세요"
            value={title}
            maxLength={100}
            onChange={(e) => setTitle(e.target.value)}
          />
          <textarea
            className={styles.askTextarea}
            placeholder="질문 내용을 입력하세요"
            value={content}
            maxLength={2000}
            onChange={(e) => setContent(e.target.value)}
          />
          <div className={styles.askFoot}>
            <span className={styles.askHint}>답변은 관리자만 작성할 수 있어요</span>
            <span className={styles.spacer} />
            <Button type="submit" disabled={submitting}>
              {submitting ? '등록 중…' : '질문 등록'}
            </Button>
          </div>
        </form>
      ) : (
        <div className={`${styles.askBox} ${styles.askLogin}`}>
          <span className={styles.askHint}>질문을 남기려면 로그인해 주세요.</span>
          <Link to="/login" state={{ from: window.location.pathname }} className={styles.askLoginLink}>
            로그인
          </Link>
        </div>
      )}

      {qna.error && <p className={styles.qnaEmpty}>{qna.error}</p>}
      {!qna.loading && !qna.error && qna.questions.length === 0 && (
        <p className={styles.qnaEmpty}>아직 등록된 질문이 없어요. 첫 질문을 남겨 보세요.</p>
      )}
      {qna.questions.map((q) => (
        <QnaCard key={q._id} question={q} isAdmin={isAdmin} onReplied={qna.replace} />
      ))}
    </aside>
  );
}

function QnaCard({ question, isAdmin, onReplied }) {
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const showEditor = isAdmin && (!question.reply || editing);

  const startEdit = () => {
    setDraft(question.reply?.content || '');
    setEditing(true);
  };

  const submitReply = async () => {
    if (!draft.trim()) return toast.show('답변 내용을 입력해 주세요.', 'error');
    setSaving(true);
    try {
      const { question: updated } = await saveReply(question._id, draft);
      onReplied(updated);
      toast.show(question.reply ? '답변을 수정했습니다.' : '답변을 등록했습니다.');
      setEditing(false);
      setDraft('');
    } catch (e) {
      toast.show(e.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className={styles.qnaCard}>
      {question.answered ? <Badge>답변 완료</Badge> : <Badge tone="warning">답변 대기</Badge>}
      <h3 className={styles.qTitle}>{question.title}</h3>
      <p className={styles.qContent}>{question.content}</p>
      <p className={styles.qMeta}>
        {question.author.name} · {formatDateTime(question.createdAt)}
      </p>
      {question.reply && !showEditor && (
        <div className={styles.answer}>
          <div className={styles.answerHead}>
            <Icon name="reply" />
            <span>관리자 답변</span>
            {isAdmin && (
              <>
                <span className={styles.spacer} />
                <button type="button" className={styles.answerEdit} onClick={startEdit}>
                  수정
                </button>
              </>
            )}
          </div>
          <p className={styles.answerContent}>{question.reply.content}</p>
        </div>
      )}
      {showEditor && (
        <div className={styles.replyEditor}>
          <div className={styles.answerHead}>
            <Icon name="reply" />
            <span>관리자 답변</span>
          </div>
          <textarea
            className={styles.replyInput}
            placeholder="답변을 입력하세요"
            value={draft}
            maxLength={2000}
            onChange={(e) => setDraft(e.target.value)}
          />
          <div className={styles.replyFoot}>
            {editing && (
              <Button variant="secondary" onClick={() => setEditing(false)} disabled={saving}>
                취소
              </Button>
            )}
            <Button onClick={submitReply} disabled={saving}>
              {saving ? '저장 중…' : question.reply ? '답변 수정' : '답변 등록'}
            </Button>
          </div>
        </div>
      )}
    </article>
  );
}
