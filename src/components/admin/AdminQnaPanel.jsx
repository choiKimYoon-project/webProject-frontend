// =====================================================================
//  [윤나경] A7 강의 상세 · 질의응답 관리 (관리자) - 탭 본문
//  관리자용 강의 상세(김성주)의 [질의응답] 탭에 그대로 넣어 쓸 수 있도록 분리:
//    <AdminQnaPanel lectureId={id} sections={summary.sections} onAnswered={...} />
//  좌측: 챕터 → 동영상별 질문 수 / 우측: 질문 목록(제목·수강생·등록일·응답 여부) → 펼쳐서 답변
// =====================================================================
import { useEffect, useMemo, useState } from 'react';
import { getQuestions, saveReply } from '../../api/lecture';
import Badge from '../common/Badge';
import Button from '../common/Button';
import Icon from '../common/Icon';
import { useToast } from '../common/Toast';
import { formatDate } from '../../utils/format';
import styles from './AdminQnaPanel.module.css';

const FILTERS = [
  ['all', '전체'],
  ['pending', '답변 대기'],
  ['answered', '답변 완료'],
];

/** 처음 열 때 보여줄 동영상: 답변 대기 → 질문 있음 → 첫 동영상 */
function pickInitialVideo(sections) {
  const all = sections.flatMap((s) => s.videos);
  return (all.find((v) => v.pending > 0) || all.find((v) => v.total > 0) || all[0])?._id ?? null;
}

export default function AdminQnaPanel({ sections, onAnswered }) {
  const toast = useToast();
  const [tree, setTree] = useState(sections);
  const [videoId, setVideoId] = useState(() => pickInitialVideo(sections));
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState('all');
  const [openId, setOpenId] = useState(null);
  const [drafts, setDrafts] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => setTree(sections), [sections]);

  useEffect(() => {
    if (!videoId) return undefined;
    let alive = true;
    setLoading(true);
    setOpenId(null);
    getQuestions(videoId)
      .then((d) => {
        if (!alive) return;
        setQuestions(d.questions);
        // 답변 대기 중인 첫 질문을 펼쳐 둠
        setOpenId(d.questions.find((q) => !q.answered)?._id ?? null);
      })
      .catch((e) => alive && toast.show(e.message, 'error'))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [videoId, toast]);

  const video = useMemo(() => tree.flatMap((s) => s.videos).find((v) => v._id === videoId), [tree, videoId]);
  const counts = {
    all: questions.length,
    pending: questions.filter((q) => !q.answered).length,
    answered: questions.filter((q) => q.answered).length,
  };
  const visible = questions.filter((q) => filter === 'all' || (filter === 'pending' ? !q.answered : q.answered));

  const toggle = (q) => {
    setOpenId((id) => (id === q._id ? null : q._id));
    setDrafts((d) => (q._id in d ? d : { ...d, [q._id]: q.reply?.content || '' }));
  };

  const submitReply = async (q) => {
    const content = (drafts[q._id] ?? q.reply?.content ?? '').trim();
    if (!content) return toast.show('답변 내용을 입력해 주세요.', 'error');
    setSaving(true);
    try {
      const { question } = await saveReply(q._id, content);
      setQuestions((list) => list.map((item) => (item._id === q._id ? { ...item, ...question, author: item.author } : item)));
      if (!q.answered) {
        setTree((t) =>
          t.map((s) => ({ ...s, videos: s.videos.map((v) => (v._id === videoId ? { ...v, pending: Math.max(0, v.pending - 1) } : v)) }))
        );
        onAnswered?.();
      }
      toast.show(q.answered ? '답변을 수정했습니다.' : '답변을 등록했습니다.');
    } catch (e) {
      toast.show(e.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!tree.some((s) => s.videos.length)) {
    return <div className={styles.emptyAll}>아직 등록된 동영상이 없습니다.</div>;
  }

  return (
    <div className={styles.body}>
      {/* 좌측: 챕터 → 동영상 */}
      <nav className={styles.tree} aria-label="동영상 목록">
        {tree.map((s) => (
          <div key={s._id}>
            <div className={styles.chapter}>
              <Icon name="chevron-down" />
              <span>{s.title}</span>
            </div>
            {s.videos.map((v) => {
              const active = v._id === videoId;
              return (
                <button
                  key={v._id}
                  type="button"
                  className={`${styles.videoRow} ${active ? styles.videoRowActive : ''}`}
                  onClick={() => {
                    setVideoId(v._id);
                    setFilter('all');
                  }}
                  aria-current={active ? 'true' : undefined}
                >
                  <Icon name={active ? 'play-circle-brand' : 'play-circle'} />
                  <span className={styles.videoTitle}>
                    {v.number}. {v.title}
                  </span>
                  {v.total > 0 && (
                    <Badge tone={active ? 'brand' : v.pending > 0 ? 'warning' : 'neutral'}>{v.total}</Badge>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* 우측: 질문 목록 */}
      <section className={styles.list}>
        <div className={styles.listHead}>
          <h2 className={styles.listTitle}>{video ? `${video.number}. ${video.title}` : ''}</h2>
          <span className={styles.listCount}>질문 {questions.length}</span>
          <span className={styles.spacer} />
          <div className={styles.segment} role="tablist">
            {FILTERS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={filter === key}
                className={`${styles.segmentBtn} ${filter === key ? styles.segmentOn : ''}`}
                onClick={() => setFilter(key)}
              >
                {label} {counts[key]}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.tableHead}>
          <span className={styles.colTitle}>질문 제목</span>
          <span className={styles.colUser}>수강생</span>
          <span className={styles.colDate}>등록일</span>
          <span className={styles.colStatus}>응답 여부</span>
        </div>

        {loading && <p className={styles.empty}>불러오는 중…</p>}
        {!loading && visible.length === 0 && (
          <p className={styles.empty}>{filter === 'all' ? '이 동영상에는 아직 질문이 없습니다.' : '해당하는 질문이 없습니다.'}</p>
        )}

        {!loading &&
          visible.map((q) => {
            const open = openId === q._id;
            return (
              <div key={q._id}>
                <button
                  type="button"
                  className={`${styles.row} ${open ? styles.rowOpen : ''}`}
                  onClick={() => toggle(q)}
                  aria-expanded={open}
                >
                  <span className={`${styles.colTitle} ${styles.qTitle}`}>{q.title}</span>
                  <span className={`${styles.colUser} ${styles.qUser}`}>{q.author.name}</span>
                  <span className={`${styles.colDate} ${styles.qDate}`}>{formatDate(q.createdAt)}</span>
                  <span className={styles.colStatus}>
                    {q.answered ? <Badge>답변 완료</Badge> : <Badge tone="warning">답변 대기</Badge>}
                  </span>
                </button>

                {open && (
                  <div className={styles.expanded}>
                    <div className={styles.questionBox}>
                      <p className={styles.boxLabel}>질문 내용</p>
                      <p className={styles.questionText}>{q.content}</p>
                    </div>
                    <div className={styles.answerArea}>
                      <div className={styles.answerHead}>
                        <Icon name="reply" />
                        <span>관리자 답변</span>
                      </div>
                      <textarea
                        className={styles.answerInput}
                        value={drafts[q._id] ?? q.reply?.content ?? ''}
                        placeholder="답변을 입력하세요"
                        maxLength={2000}
                        onChange={(e) => setDrafts((d) => ({ ...d, [q._id]: e.target.value }))}
                      />
                      <div className={styles.answerFoot}>
                        <span className={styles.answerHint}>답변은 질문당 1개 · 댓글/대댓글은 지원하지 않아요.</span>
                        <span className={styles.spacer} />
                        <Button onClick={() => submitReply(q)} disabled={saving}>
                          {saving ? '저장 중…' : q.answered ? '답변 수정' : '답변 등록'}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
      </section>
    </div>
  );
}
