// =====================================================================
//  [윤나경] A5 자료 항목 등록/수정 모달 (파일 관리)
//  관리자 커리큘럼 관리(김성주) 화면의 [항목 추가 → 자료] / 자료 항목 [수정] 에서 열면 됨:
//    <DocumentItemModal lectureId={id} section={section} document={doc 또는 null}
//                       onClose={...} onSaved={(doc) => ...} />
//  - 자료는 ZIP 압축파일 1개. 수정 시 기존 파일명을 보여주고 다른 파일로 교체 가능
//  - 업로드 진행률/완료/실패는 공통 UploadStatus(A4-1) 사용
// =====================================================================
import { useRef, useState } from 'react';
import { createDocument, updateDocument } from '../../api/lecture';
import Button from '../common/Button';
import Icon from '../common/Icon';
import Modal from '../common/Modal';
import UploadStatus from '../common/UploadStatus';
import { useToast } from '../common/Toast';
import { formatBytes, formatDate } from '../../utils/format';
import styles from './DocumentItemModal.module.css';

const MAX_BYTES = 500 * 1024 * 1024;

export default function DocumentItemModal({ lectureId, section, document: doc, onClose, onSaved }) {
  const isEdit = !!doc;
  const toast = useToast();
  const inputRef = useRef(null);
  const abortRef = useRef(null);
  const [title, setTitle] = useState(doc?.title || '');
  const [file, setFile] = useState(null);
  const [titleError, setTitleError] = useState('');
  const [upload, setUpload] = useState(null); // { status, loaded, total, error }

  const uploading = upload?.status === 'uploading';

  const pick = (f) => {
    if (!f) return;
    if (!/\.zip$/i.test(f.name)) return toast.show('ZIP 압축파일만 올릴 수 있습니다.', 'error');
    if (f.size > MAX_BYTES) return toast.show('자료 파일은 최대 500MB까지 올릴 수 있습니다.', 'error');
    setFile(f);
    setUpload(null);
  };

  const save = async () => {
    const trimmed = title.trim();
    if (!trimmed) return setTitleError('항목 제목을 입력해 주세요.');
    if (!isEdit && !file) return toast.show('자료 파일(ZIP)을 선택해 주세요.', 'error');
    if (isEdit && !file && trimmed === doc.title) return onClose();

    setTitleError('');
    const total = file?.size || 0;
    setUpload({ status: 'uploading', loaded: 0, total });
    const onProgress = (loaded, t) => setUpload({ status: 'uploading', loaded, total: t });
    const req = isEdit
      ? updateDocument(doc._id, { title: trimmed, file }, onProgress)
      : createDocument(lectureId, section._id, { title: trimmed, file }, onProgress);
    abortRef.current = req.abort;

    try {
      const { document: saved } = await req.promise;
      setUpload({ status: 'done', loaded: total, total });
      toast.show(isEdit ? '자료 항목을 수정했습니다.' : '자료 항목을 추가했습니다.');
      onSaved?.(saved);
      setTimeout(onClose, 600);
    } catch (e) {
      if (e.status === -1) return setUpload(null); // 사용자가 취소
      setUpload((u) => ({ ...u, status: 'failed', error: e.status === 413 ? '파일 용량이 너무 큽니다.' : e.message }));
    } finally {
      abortRef.current = null;
    }
  };

  const shownFile = file
    ? { name: file.name, meta: `${formatBytes(file.size)} · 새 파일 선택됨` }
    : doc
      ? { name: doc.fileName, meta: `${formatBytes(doc.sizeBytes)} · ${formatDate(doc.uploadedAt)} 업로드됨` }
      : null;

  return (
    <Modal
      title={isEdit ? '자료 항목 수정' : '자료 항목 추가'}
      subtitle={section.title}
      onClose={onClose}
      closeDisabled={uploading}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={uploading}>
            취소
          </Button>
          <Button onClick={save} disabled={uploading}>
            저장
          </Button>
        </>
      }
    >
      <label className={styles.field}>
        <span className={styles.label}>항목 제목</span>
        <input
          className={`${styles.input} ${titleError ? styles.inputError : ''}`}
          value={title}
          maxLength={100}
          placeholder="예) 2. 수업 자료 (실습 코드 · 슬라이드)"
          onChange={(e) => setTitle(e.target.value)}
          disabled={uploading}
        />
        {titleError && <span className={styles.error}>{titleError}</span>}
      </label>

      <div className={styles.field}>
        <span className={styles.label}>자료 파일 (ZIP 압축파일 1개)</span>
        <div className={styles.fileRow}>
          <span className={styles.fileIcon}>
            <Icon name="file-info" />
          </span>
          <div className={styles.fileText}>
            {shownFile ? (
              <>
                <p className={styles.fileName}>{shownFile.name}</p>
                <p className={styles.fileMeta}>{shownFile.meta}</p>
              </>
            ) : (
              <p className={styles.fileMeta}>선택된 파일이 없습니다.</p>
            )}
          </div>
          <span className={styles.spacer} />
          <Button variant="secondary" onClick={() => inputRef.current?.click()} disabled={uploading}>
            {shownFile ? '다른 파일로 교체' : '파일 선택'}
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept=".zip,application/zip,application/x-zip-compressed"
            hidden
            onChange={(e) => {
              pick(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      {upload ? (
        <UploadStatus
          status={upload.status}
          loaded={upload.loaded}
          total={upload.total}
          errorMessage={upload.error}
          doneMessage={isEdit ? '자료 항목이 수정되었습니다.' : '항목이 커리큘럼에 추가되었습니다.'}
          onCancel={file ? () => abortRef.current?.() : undefined}
          onRetry={save}
        />
      ) : (
        <div className={styles.note}>
          <Icon name="alert-note" />
          <span>
            {isEdit ? '새 파일을 선택하면 저장 시 기존 파일이 교체됩니다.' : '한 챕터에는 자료 항목 1개(ZIP, 최대 500MB)를 등록할 수 있어요.'}
          </span>
        </div>
      )}
    </Modal>
  );
}
