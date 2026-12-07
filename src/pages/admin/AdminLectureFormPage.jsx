// [김성주] TASK 4 - 피그마 새 강의 만들기 / 강의 정보 수정
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getLectureForEdit, saveLecture } from '../../api/adminLectureForm';
import Header from '../../components/common/Header';
import AdminGate from '../../components/common/AdminGate';
import Button from '../../components/common/Button';
import Icon from '../../components/common/Icon';
import { useToast } from '../../components/common/Toast';
import styles from './AdminLectureFormPage.module.css';

const MAX_BYTES = 5 * 1024 * 1024;
const blank = { title: '', instructorName: '', description: '' };
const inputs = [
  { key: 'title', label: '강의 제목', max: 100, placeholder: '강의 제목을 입력하세요' },
  { key: 'instructorName', label: '강의자명', max: 50, placeholder: '강의자명을 입력하세요' },
  { key: 'description', label: '강좌 소개', max: 5000, placeholder: '강의에서 다룰 내용을 입력하세요' },
];

export default function AdminLectureFormPage() {
  const { lectureId } = useParams();
  return <div className={styles.page}><Header /><AdminGate><LectureForm key={lectureId || 'new'} lectureId={lectureId} /></AdminGate></div>;
}

function LectureForm({ lectureId }) {
  const edit = Boolean(lectureId);
  const navigate = useNavigate();
  const toast = useToast();
  const picker = useRef(null);
  const pending = useRef(false);
  const alive = useRef(true);
  const [values, setValues] = useState(blank);
  const [existing, setExisting] = useState(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [errors, setErrors] = useState({});
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(edit);
  const [busy, setBusy] = useState(false);
  const [percent, setPercent] = useState(0);
  const [drag, setDrag] = useState(false);
  const [broken, setBroken] = useState(false);
  const back = edit ? `/admin/lectures/${lectureId}` : '/';
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => {
    if (!edit) return;
    const controller = new AbortController();
    getLectureForEdit(lectureId, controller.signal).then(({ lecture }) => {
      if (controller.signal.aborted) return;
      setExisting(lecture);
      setValues({ title: lecture.title, instructorName: lecture.instructorName, description: lecture.description ?? '' });
    }).catch(e => { if (!controller.signal.aborted) setLoadError(e.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [lectureId, edit]);
  useEffect(() => {
    setBroken(false);
    if (!file) { setPreview(''); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file, existing]);
  const change = (key, value) => { setValues(v => ({ ...v, [key]: value })); setErrors(e => ({ ...e, [key]: '' })); };
  const choose = next => {
    if (!next || busy) return;
    if (!/\.(jpe?g|png)$/i.test(next.name) || (next.type && !['image/jpeg','image/png'].includes(next.type))) {
      setErrors(e => ({ ...e, image: 'JPG 또는 PNG 이미지만 등록할 수 있습니다.' })); return;
    }
    if (!next.size || next.size > MAX_BYTES) { setErrors(e => ({ ...e, image: '이미지는 5MB 이하의 비어 있지 않은 파일이어야 합니다.' })); return; }
    setErrors(e => ({ ...e, image: '' })); setFile(next);
  };
  const shown = file ? preview : existing?.thumbnailUrl;
  const submit = async event => {
    event.preventDefault();
    if (pending.current) return;
    const next = {};
    for (const { key, label, max } of inputs) {
      if (!values[key].trim()) next[key] = `${label}은(는) 필수 입력 항목입니다.`;
      else if (values[key].trim().length > max) next[key] = `${max}자 이하로 입력해 주세요.`;
    }
    if ((!file && !existing?.thumbnailUrl) || (file && broken)) next.image = '정상적인 썸네일 이미지를 선택해 주세요.';
    setErrors(next);
    if (Object.keys(next).length) return;
    pending.current = true; setBusy(true); setPercent(0);
    try {
      const { promise } = saveLecture(lectureId, values, file, (loaded,total) => { if (alive.current && total) setPercent(Math.min(100, Math.round(loaded / total * 100))); });
      const { lecture } = await promise;
      if (alive.current) { toast.show(edit ? '강의 정보를 수정했습니다.' : '강의를 생성했습니다.'); navigate(`/admin/lectures/${lecture._id}`, { replace: true }); }
    } catch (e) { if (alive.current) toast.show(e.message || '저장에 실패했습니다. 잠시 후 다시 시도해 주세요.', 'error'); }
    finally { pending.current = false; if (alive.current) setBusy(false); }
  };
  if (loading || loadError) return <main className={styles.container}><div className={styles.card}><p role="status">{loadError || '강의 정보를 불러오는 중입니다.'}</p>{loadError && <Link className={styles.back} to={back}>돌아가기</Link>}</div></main>;
  return <main className={styles.container}>
    <p className={styles.breadcrumb}><Link to="/">관리 대시보드</Link> / {edit ? '강의 정보 수정' : '강의 생성'}</p>
    <h1>{edit ? '강의 정보 수정' : '새 강의 만들기'}</h1>
    <p className={styles.subtitle}>{edit ? '강의 기본 정보와 썸네일을 수정할 수 있어요.' : '강의를 만든 뒤 강의 상세에서 챕터와 동영상·자료 항목을 추가할 수 있어요.'}</p>
    <form className={styles.card} onSubmit={submit} noValidate>
      {inputs.map(({key,label,max,placeholder}) => <div className={styles.field} key={key}>
        <label htmlFor={`lecture-${key}`}>{label} *</label>
        {key === 'description' ? <textarea id={`lecture-${key}`} value={values[key]} maxLength={max} placeholder={placeholder} onChange={e=>change(key,e.target.value)} aria-invalid={!!errors[key]} aria-describedby={errors[key] ? `error-${key}` : undefined} disabled={busy} required /> : <input id={`lecture-${key}`} value={values[key]} maxLength={max} placeholder={placeholder} onChange={e=>change(key,e.target.value)} aria-invalid={!!errors[key]} aria-describedby={errors[key] ? `error-${key}` : undefined} disabled={busy} required />}
        {errors[key] && <p id={`error-${key}`} className={styles.error}>{errors[key]}</p>}
      </div>)}
      <div className={styles.field}>
        <label htmlFor="thumbnail-picker">썸네일 이미지 *</label>
        <input ref={picker} id="thumbnail-picker" type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" hidden disabled={busy} onChange={e=>{choose(e.target.files?.[0]); e.target.value='';}} />
        <div className={styles.imageRow}>
          <button type="button" className={`${styles.drop} ${drag ? styles.drag : ''} ${errors.image ? styles.invalid : ''}`} disabled={busy} onClick={()=>picker.current?.click()} onDragOver={e=>{e.preventDefault();if(!busy)setDrag(true);}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);choose(e.dataTransfer.files?.[0]);}} aria-label="썸네일 이미지 선택 또는 교체">
            {shown && !broken ? <><img className={styles.preview} src={shown} alt="썸네일 미리보기" onError={()=>setBroken(true)} /><span className={styles.replace}>다른 이미지 선택</span></> : <><span className={styles.uploadIcon}><Icon name="upload" /></span><strong>이미지를 끌어다 놓거나 클릭해서 업로드</strong><small>JPG · PNG | 16:9 권장 | 최대 5MB</small></>}
          </button>
          <div className={styles.previewText}><strong>미리보기</strong><p>업로드하면 메인 강의 카드와<br/>강의 상세 상단에 표시됩니다.</p>{(file?.name || existing?.thumbnailName) && <p className={styles.fileName}>{file?.name || existing?.thumbnailName}</p>}{file && <Button variant="secondary" disabled={busy} onClick={()=>{setFile(null);setErrors(e=>({...e,image:''}));}}>선택 취소</Button>}{broken && <p className={styles.error}>이미지를 불러올 수 없습니다. 다른 이미지를 선택해 주세요.</p>}</div>
        </div>
        {errors.image && <p className={styles.error} role="alert">{errors.image}</p>}
      </div>
      {busy && <div className={styles.progress} role="status"><span>{percent < 100 ? `업로드 중 ${percent}%` : '저장 중…'}</span><progress max={100} value={percent}/></div>}
      <div className={styles.footer}><p>* 표시는 필수 입력 항목입니다.</p><div><Button variant="secondary" disabled={busy} onClick={()=>navigate(back)}>취소</Button><Button type="submit" disabled={busy}>{busy ? '저장 중…' : edit ? '저장' : '강의 생성'}</Button></div></div>
    </form>
  </main>;
}
