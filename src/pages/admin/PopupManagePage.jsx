// =====================================================================
//  [윤나경] A6 팝업 관리 (관리자)  /admin/popups
//   - 현재 등록된 팝업: 미리보기 이미지, 등록일, 메인 화면 표시 on/off, 미리보기, 삭제
//   - 새 팝업 이미지 등록: 드래그&드롭/클릭 선택(JPG·PNG·GIF, 5MB) → 등록 시 기존 팝업 교체
// =====================================================================
import { useEffect, useRef, useState } from 'react';
import { createPopup, deletePopup, getAdminPopup, setPopupActive } from '../../api/lecture';
import AdminGate from '../../components/common/AdminGate';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Header from '../../components/common/Header';
import Icon from '../../components/common/Icon';
import { useToast } from '../../components/common/Toast';
import MainPopup from '../../components/popup/MainPopup';
import { formatBytes, formatDateTime } from '../../utils/format';
import styles from './PopupManagePage.module.css';

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPT = ['image/jpeg', 'image/png', 'image/gif'];

export default function PopupManagePage() {
  return (
    <div className={styles.page}>
      <Header />
      <AdminGate>
        <PopupManager />
      </AdminGate>
    </div>
  );
}

function PopupManager() {
  const toast = useToast();
  const inputRef = useRef(null);
  const [popup, setPopup] = useState(undefined); // undefined: 로딩 중
  const [file, setFile] = useState(null);
  const [fileUrl, setFileUrl] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    getAdminPopup()
      .then((d) => setPopup(d.popup))
      .catch((e) => {
        setPopup(null);
        toast.show(e.message, 'error');
      });
  }, [toast]);

  useEffect(() => {
    if (!file) return undefined;
    const url = URL.createObjectURL(file);
    setFileUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const pick = (f) => {
    if (!f) return;
    if (!ACCEPT.includes(f.type)) return toast.show('JPG · PNG · GIF 이미지만 등록할 수 있습니다.', 'error');
    if (f.size > MAX_BYTES) return toast.show('이미지는 최대 5MB까지 등록할 수 있습니다.', 'error');
    setFile(f);
  };
  const clearFile = () => {
    setFile(null);
    setFileUrl('');
    if (inputRef.current) inputRef.current.value = '';
  };

  const register = async () => {
    if (!file) return;
    setBusy(true);
    try {
      const { popup: created } = await createPopup(file);
      setPopup(created);
      clearFile();
      toast.show('팝업이 저장되었습니다.');
    } catch (e) {
      toast.show(e.status === 413 ? '이미지는 최대 5MB까지 등록할 수 있습니다.' : '저장에 실패했습니다. 다시 시도해 주세요.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async () => {
    if (!popup) return;
    setBusy(true);
    try {
      const { popup: updated } = await setPopupActive(popup._id, !popup.isActive);
      setPopup(updated);
      toast.show(updated.isActive ? '메인 화면에 팝업을 표시합니다.' : '메인 화면에서 팝업을 숨겼습니다.');
    } catch {
      toast.show('저장에 실패했습니다. 다시 시도해 주세요.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!popup || !window.confirm('현재 팝업을 삭제할까요? 삭제하면 메인 화면에 팝업이 표시되지 않습니다.')) return;
    setBusy(true);
    try {
      await deletePopup(popup._id);
      setPopup(null);
      toast.show('팝업을 삭제했습니다.');
    } catch {
      toast.show('삭제에 실패했습니다. 다시 시도해 주세요.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className={styles.main}>
      <div className={styles.container}>
        <div className={styles.titleBlock}>
          <p className={styles.breadcrumb}>관리 대시보드{'  /  '}팝업 관리</p>
          <h1 className={styles.title}>팝업 관리</h1>
          <p className={styles.desc}>메인 화면에는 한 번에 하나의 팝업만 표시됩니다. 새 이미지를 등록하면 기존 팝업이 교체돼요.</p>
        </div>

        {/* 현재 등록된 팝업 */}
        <section className={styles.card}>
          {popup === undefined ? (
            <p className={styles.empty}>불러오는 중…</p>
          ) : popup === null ? (
            <div className={styles.emptyCurrent}>
              <p className={styles.cardTitle}>현재 등록된 팝업</p>
              <p className={styles.empty}>등록된 팝업이 없습니다. 아래에서 새 팝업 이미지를 등록해 주세요.</p>
            </div>
          ) : (
            <div className={styles.current}>
              <div className={styles.previewBox}>
                <img src={popup.url} alt="현재 팝업 이미지" />
              </div>
              <div className={styles.currentInfo}>
                <div className={styles.cardTitleRow}>
                  <h2 className={styles.cardTitle}>현재 등록된 팝업</h2>
                  {popup.isActive ? <Badge>메인에 표시 중</Badge> : <Badge tone="neutral">숨김</Badge>}
                </div>
                <div className={styles.infoRow}>
                  <span className={styles.infoLabel}>등록일</span>
                  <span className={styles.infoValue}>{formatDateTime(popup.createdAt)}</span>
                </div>
                <div className={styles.switchRow}>
                  <span id="popup-switch-label">메인 화면에 팝업 표시</span>
                  <span className={styles.spacer} />
                  <button
                    type="button"
                    role="switch"
                    aria-checked={popup.isActive}
                    aria-labelledby="popup-switch-label"
                    className={`${styles.switch} ${popup.isActive ? styles.switchOn : ''}`}
                    onClick={toggleActive}
                    disabled={busy}
                  />
                </div>
                <div className={styles.actions}>
                  <Button variant="secondary" onClick={() => setPreview(popup)}>
                    미리보기
                  </Button>
                  <Button variant="danger" onClick={remove} disabled={busy}>
                    삭제
                  </Button>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* 새 팝업 이미지 등록 */}
        <section className={`${styles.card} ${styles.newCard}`}>
          <h2 className={styles.cardTitle}>새 팝업 이미지 등록</h2>
          <div
            className={`${styles.dropzone} ${dragOver ? styles.dropzoneOver : ''}`}
            role="button"
            tabIndex={0}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              pick(e.dataTransfer.files?.[0]);
            }}
          >
            <span className={styles.dropIcon}>
              <Icon name="image-brand" />
            </span>
            <p className={styles.dropText}>이미지 파일을 끌어다 놓거나 클릭해서 선택</p>
            <p className={styles.dropHint}>JPG · PNG · GIF{'  |  '}최대 5MB</p>
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPT.join(',')}
              hidden
              onChange={(e) => pick(e.target.files?.[0])}
            />
          </div>

          {file && (
            <div className={styles.fileRow}>
              <span className={styles.fileIcon}>
                <Icon name="image-info" />
              </span>
              <div className={styles.fileText}>
                <p className={styles.fileName}>{file.name}</p>
                <p className={styles.fileMeta}>{formatBytes(file.size)} · 선택됨</p>
              </div>
              <span className={styles.spacer} />
              <button type="button" className={styles.linkBtn} onClick={() => setPreview({ _id: 'new', url: fileUrl })}>
                미리보기
              </button>
              <button type="button" className={styles.iconBtn} onClick={clearFile} aria-label="선택 취소">
                <Icon name="x-file" />
              </button>
            </div>
          )}

          <div className={styles.footer}>
            <p className={styles.footHint}>등록하면 현재 팝업이 이 이미지로 교체됩니다.</p>
            <span className={styles.spacer} />
            <Button variant="secondary" onClick={clearFile} disabled={!file || busy}>
              취소
            </Button>
            <Button onClick={register} disabled={!file || busy}>
              {busy && file ? '등록 중…' : '등록'}
            </Button>
          </div>
        </section>
      </div>

      {preview && <MainPopup preview={preview} onClose={() => setPreview(null)} />}
    </main>
  );
}
