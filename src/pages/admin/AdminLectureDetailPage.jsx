// [김성주] TASK 3 - 관리자 강의 상세 / 커리큘럼 관리
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getAdminCurriculum, createSection, updateSection, deleteSection } from '../../api/adminCurriculum';
import { deleteDocument } from '../../api/lecture';
import Header from '../../components/common/Header';
import AdminGate from '../../components/common/AdminGate';
import Button from '../../components/common/Button';
import Icon from '../../components/common/Icon';
import { useToast } from '../../components/common/Toast';
import LectureAdminHeader from '../../components/admin/LectureAdminHeader';
import DocumentItemModal from '../../components/admin/DocumentItemModal';
// [최현준] 동영상 업로드 연결
import VideoItemModal from '../../components/admin/VideoItemModal';
import VideoStatusBadge from '../../components/admin/VideoStatusBadge';
import { deleteVideo, getVideoDeleteImpact } from '../../api/videos';
import styles from './AdminLectureDetailPage.module.css';

export default function AdminLectureDetailPage({ mode = 'curriculum' }) {
  const { lectureId } = useParams();
  return <div className={styles.page}>
    <Header />
    <AdminGate><Curriculum key={lectureId} lectureId={lectureId} mode={mode} /></AdminGate>
  </div>;
}

function Curriculum({ lectureId, mode }) {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [editor, setEditor] = useState(null); // { id: null | sectionId, title }
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState(null);
  const [modal, setModal] = useState(null);
  const requestRef = useRef(null);
  const lock = useRef(false);
  const load = useCallback(async () => {
    requestRef.current?.abort();
    const ctrl = new AbortController();
    requestRef.current = ctrl;
    try {
      const next = await getAdminCurriculum(lectureId, ctrl.signal);
      if (!ctrl.signal.aborted) { setData(next); setError(''); }
    } catch (e) {
      if (!ctrl.signal.aborted) setError(e.message || '강의 정보를 불러오지 못했습니다.');
    }
  }, [lectureId]);
  useEffect(() => { load(); return () => requestRef.current?.abort(); }, [load]);
  // [최현준] 변환 중(PROCESSING)인 동영상이 있으면 3초마다 상태 갱신
  const converting = !!data?.sections.some(s => s.items.some(i => i.type === 'video' && i.uploadStatus === 'PROCESSING'));
  useEffect(() => {
    if (!converting) return undefined;
    const timer = setInterval(load, 3000);
    return () => clearInterval(timer);
  }, [converting, load]);
  useEffect(() => {
    if (!menu) return;
    const close = (e) => { if (!e.target.closest?.('[data-curriculum-menu]')) setMenu(null); };
    const escape = (e) => { if (e.key === 'Escape') setMenu(null); };
    document.addEventListener('click', close);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('click', close); document.removeEventListener('keydown', escape); };
  }, [menu]);

  const mutate = async (action, message, after) => {
    if (lock.current) return;
    lock.current = true; setBusy(true);
    try {
      await action();
      after?.();
      toast.show(message);
      await load();
    } catch (e) { toast.show(e.message || '처리하지 못했습니다.', 'error'); if (e.status === 409) await load(); }
    finally { lock.current = false; setBusy(false); }
  };
  const save = (e) => {
    e.preventDefault();
    const title = editor?.title.trim();
    if (!title) return toast.show('챕터 제목을 입력해 주세요.', 'error');
    const id = editor.id;
    mutate(() => id ? updateSection(lectureId, id, title) : createSection(lectureId, title), id ? '챕터를 수정했습니다.' : '챕터를 추가했습니다.', () => setEditor(null));
  };
  const removeSection = (section) => {
    if (section.items.length) return toast.show('챕터 안의 동영상과 자료를 먼저 삭제해 주세요.', 'error');
    if (!window.confirm(`'${section.title}' 챕터를 삭제할까요?`)) return;
    mutate(() => deleteSection(lectureId, section._id), '챕터를 삭제했습니다.', () => { if (editor?.id === section._id) setEditor(null); });
  };
  // [최현준] 동영상 삭제: 함께 지워질 시청 기록·질문 수를 한 번 안내하고 삭제
  const removeVideo = async (video) => {
    if (lock.current) return;
    let impact;
    try { impact = await getVideoDeleteImpact(video._id); }
    catch (e) { return toast.show(e.message || '삭제 정보를 불러오지 못했습니다.', 'error'); }
    const extra = impact.questions || impact.watchRecords
      ? `\n\n이 동영상의 Q&A 질문 ${impact.questions}개와 수강생 시청 기록 ${impact.watchRecords}건도 함께 삭제되고, 수강생 진도가 다시 계산됩니다.`
      : '';
    if (!window.confirm(`'${video.title}' 동영상을 삭제할까요? 업로드 파일도 삭제됩니다.${extra}`)) return;
    mutate(() => deleteVideo(video._id), '동영상 항목을 삭제했습니다.');
  };
  const removeDoc = (doc) => {
    if (!window.confirm(`'${doc.title}' 자료를 삭제할까요? 업로드 파일도 삭제됩니다.`)) return;
    mutate(() => deleteDocument(doc._id), '자료 항목을 삭제했습니다.');
  };

  if (!data) return <main className={styles.container}><p className={styles.message}>{error || '강의 정보를 불러오는 중입니다.'}</p>{error && <Button onClick={load}>다시 시도</Button>}</main>;
  const { lecture, sections, qnaCount } = data;
  const itemCount = sections.reduce((n,s) => n + s.items.length, 0);
  const numberOf = new Map(sections.flatMap(s => s.items).map((item,index) => [String(item._id), index+1]));
  const sectionForm = (label) => <form className={styles.sectionForm} onSubmit={save}>
    <span className={styles.newLabel}>{label}</span>
    <input autoFocus value={editor.title} maxLength={100} aria-label="챕터 제목" placeholder="챕터 제목을 입력하세요" onChange={e => setEditor(prev => ({ ...prev, title: e.target.value }))} disabled={busy} required />
    <Button variant="secondary" onClick={() => setEditor(null)} disabled={busy}>취소</Button>
    <Button type="submit" disabled={busy}>저장</Button>
  </form>;

  return <>
    {/* 나경이의 상단 요약/탭을 그대로 재사용: 기존 Q&A 페이지와 동일한 디자인 */}
    <LectureAdminHeader lecture={lecture} qnaCount={qnaCount} />
    <main className={styles.container}>
      {error && <div className={styles.error} role="alert">{error} <Button variant="secondary" onClick={load}>다시 시도</Button></div>}
      {mode !== 'curriculum' ? <section className={styles.message}>
        <h2>{mode === 'edit' ? '강의 정보 수정' : '수강평 관리'}</h2>
        <p>{mode === 'edit' ? '강의 정보 수정은 강의 생성 작업과 함께 연결할 예정입니다.' : '수강평 조회는 TASK 5에서 연결 여부를 결정합니다. 별도의 삭제·관리 기능은 현재 제공하지 않습니다.'}</p>
        <Link className={styles.backLink} to={`/admin/lectures/${lectureId}`}>커리큘럼 관리로 돌아가기</Link>
      </section> : <>
        <div className={styles.heading}>
          <div className={styles.headingText}><h2>커리큘럼</h2><span>{sections.length}개 챕터 · 항목 {itemCount}개</span></div>
          <Button disabled={busy || !!editor || !!modal} onClick={() => { setMenu(null); setEditor({ id: null, title: '' }); }}>+ 챕터 추가</Button>
        </div>
        {!sections.length && !editor && <p className={styles.message}>등록된 챕터가 없습니다. 챕터를 추가해 주세요.</p>}
        {sections.map((section,index) => {
          const hasDoc = section.items.some(i => i.type === 'document');
          return <section className={styles.section} key={section._id}>
            {editor?.id === section._id ? sectionForm(`챕터 ${index+1}`) : <div className={styles.sectionHead}>
              <span className={styles.sectionNumber}>챕터 {index+1}</span><h3>{section.title}</h3>
              <div className={styles.actions}>
                <Action type="edit" label="챕터 수정" disabled={busy || !!editor || !!modal} onClick={() => { setMenu(null); setEditor({ id: section._id, title: section.title }); }} />
                <Action type="delete" label="챕터 삭제" disabled={busy || !!editor || !!modal} onClick={() => removeSection(section)} />
              </div>
            </div>}
            {section.items.map(item => {
              const video = item.type === 'video';
              const playable = video && (item.originalUrl || item.hlsUrl) && !['UPLOADING','FAILED'].includes(item.uploadStatus);
              return <div className={styles.item} key={`${item.type}:${item._id}`}>
                <Icon name={video ? 'play-circle-brand' : 'file-info'} />
                <span className={video ? styles.videoTag : styles.docTag}>{video ? '동영상' : '자료'}</span>
                {playable ? <a className={styles.itemTitle} href={`/lectures/${lectureId}/videos/${item._id}`} target="_blank" rel="noopener noreferrer" title="새 탭에서 동영상 미리보기">{numberOf.get(String(item._id))}. {item.title}</a> : <span className={styles.itemTitle}>{numberOf.get(String(item._id))}. {item.title}</span>}
                {video && <VideoStatusBadge status={item.uploadStatus} />}
                <span className={styles.filename} title={item.fileName}>{item.fileName || '파일 없음'}</span>
                <div className={styles.actions}>
                  <Action type="edit" label={video ? '동영상 수정' : '자료 수정'} disabled={busy || !!editor || !!modal} onClick={() => { setMenu(null); setModal(video ? { kind: 'video', section, chapterNo: index + 1, video: item } : { section, document: item }); }} />
                  <Action type="delete" label={video ? '동영상 삭제' : '자료 삭제'} disabled={busy || !!editor || !!modal} onClick={() => video ? removeVideo(item) : removeDoc(item)} />
                </div>
              </div>;
            })}
            <div className={styles.addRow} data-curriculum-menu>
              <button type="button" className={styles.addButton} disabled={busy || !!editor || !!modal} aria-expanded={menu === section._id} onClick={() => setMenu(prev => prev === section._id ? null : section._id)}>+ 항목 추가 <Icon name="chevron-down" /></button>
              {menu === section._id && <div className={styles.menu}>
                <button type="button" onClick={() => { setMenu(null); setModal({ kind: 'video', section, chapterNo: index + 1, video: null }); }}><Icon name="play-circle-brand" /><span>동영상 항목<small>MP4 파일 업로드</small></span></button>
                <button type="button" disabled={hasDoc} onClick={() => { setMenu(null); setModal({ section, document: null }); }}><Icon name="file-info" /><span>자료 항목<small>{hasDoc ? '이미 자료가 등록되어 있습니다' : 'ZIP 압축파일 1개 업로드'}</small></span></button>
              </div>}
            </div>
          </section>;
        })}
        {editor && !editor.id && sectionForm(`챕터 ${sections.length+1}`)}
      </>}
    </main>
    {modal?.kind === 'video' && <VideoItemModal lectureId={lectureId} section={modal.section} chapterNo={modal.chapterNo} video={modal.video} onClose={() => setModal(null)} onSaved={load} />}
    {modal && modal.kind !== 'video' && <DocumentItemModal lectureId={lectureId} section={modal.section} document={modal.document} onClose={() => setModal(null)} onSaved={load} />}
  </>;
}

function Action({ type, label, ...props }) {
  return <button type="button" className={`${styles.iconButton} ${type === 'delete' ? styles.danger : ''}`} aria-label={label} title={label} {...props}>
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {type === 'edit' ? <><path d="m16 4 4 4M4 20l4-1 12-12a2.8 2.8 0 0 0-4-4L4 15z"/><path d="M12 20h8"/></> : <><path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/></>}
    </svg>
  </button>;
}
