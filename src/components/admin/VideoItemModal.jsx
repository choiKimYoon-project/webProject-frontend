// =====================================================================
//  [최현준] A4 동영상 항목 등록/수정 모달
//  관리자 커리큘럼 관리 화면의 [항목 추가 → 동영상] / 동영상 항목 [수정] 에서 열림:
//    <VideoItemModal lectureId={id} section={section} chapterNo={n} video={video 또는 null}
//                    onClose={...} onSaved={(video) => ...} />
//  - 항목 제목 + 목록 순서(챕터 안 위치) + MP4 파일 선택 → 업로드 (진행률 · 취소)
//  - 업로드 중 · 완료 · 실패 상태는 공통 UploadStatus(A4-1)로 모달 안에서 표시
//  - 업로드가 끝나면 서버가 HLS 로 변환 (목록에 '변환 중' 표시 → 완료되면 재생 가능)
// =====================================================================
import { useRef, useState } from 'react';
import { createVideo, updateVideo } from '../../api/videos';
import Button from '../common/Button';
import Icon from '../common/Icon';
import Modal from '../common/Modal';
import UploadStatus from '../common/UploadStatus';
import { useToast } from '../common/Toast';
import { formatBytes, formatDate } from '../../utils/format';
import styles from './DocumentItemModal.module.css';
import own from './VideoItemModal.module.css';

const MAX_BYTES = 2 * 1024 * 1024 * 1024; // 2GB

export default function VideoItemModal({ lectureId, section, chapterNo, video, onClose, onSaved }) {
  const isEdit = !!video;
  const toast = useToast();
  const inputRef = useRef(null);
  const abortRef = useRef(null);
  const [title, setTitle] = useState(video?.title || '');
  const [file, setFile] = useState(null);
  const [titleError, setTitleError] = useState('');
  const [upload, setUpload] = useState(null); // { status, loaded, total, error }

  // 목록 순서: 챕터 안 다른 항목(동영상·자료) '앞에' 넣거나 맨 뒤. 값 = 1부터 시작하는 위치
  const others = (section.items || []).filter((it) => !(isEdit && it.type === 'video' && it._id === video._id));
  const initialPosition = isEdit
    ? Math.max(1, (section.items || []).findIndex((it) => it.type === 'video' && it._id === video._id) + 1)
    : others.length + 1;
  const [position, setPosition] = useState(initialPosition);
  const positionChanged = position !== initialPosition;

  const uploading = upload?.status === 'uploading';
  const done = upload?.status === 'done';

  const pick = (f) => {
    if (!f) return;
    if (!/\.mp4$/i.test(f.name)) return toast.show('MP4 동영상 파일만 올릴 수 있습니다.', 'error');
    if (f.size > MAX_BYTES) return toast.show('동영상 파일은 최대 2GB까지 올릴 수 있습니다.', 'error');
    setFile(f);
    setUpload(null);
  };

  const save = async () => {
    const trimmed = title.trim();
    if (!trimmed) return setTitleError('항목 제목을 입력해 주세요.');
    if (!isEdit && !file) return toast.show('동영상 파일(MP4)을 선택해 주세요.', 'error');
    if (isEdit && !file && trimmed === video.title && !positionChanged) return onClose();

    setTitleError('');
    const total = file?.size || 0;
    setUpload({ status: 'uploading', loaded: 0, total });
    const onProgress = (loaded, t) => setUpload({ status: 'uploading', loaded, total: t });
    const req = isEdit
      ? updateVideo(video._id, { title: trimmed, file, position: positionChanged ? position : null }, onProgress)
      : createVideo(lectureId, section._id, { title: trimmed, file, position: positionChanged ? position : null }, onProgress);
    abortRef.current = req.abort;

    try {
      const { video: saved } = await req.promise;
      setUpload({ status: 'done', loaded: total, total });
      toast.show(isEdit ? '동영상 항목을 수정했습니다.' : '동영상 항목을 추가했습니다.');
      onSaved?.(saved);
      setTimeout(onClose, 1200);
    } catch (e) {
      if (e.status === -1) return setUpload(null); // 사용자가 취소
      setUpload((u) => ({ ...u, status: 'failed', error: e.status === 413 ? '파일 용량이 너무 큽니다.' : e.message }));
    } finally {
      abortRef.current = null;
    }
  };

  const shownFile = file
    ? { name: file.name, meta: `${formatBytes(file.size)} · MP4 · 새 파일 선택됨` }
    : video
      ? {
          name: video.fileName,
          // 커리큘럼 목록에는 크기·업로드일이 없을 수 있음
          meta: [video.sizeBytes && formatBytes(video.sizeBytes), 'MP4', video.uploadedAt && `${formatDate(video.uploadedAt)} 업로드됨`]
            .filter(Boolean)
            .join(' · '),
        }
      : null;

  const chapter = chapterNo ? `챕터 ${chapterNo}. ${section.title}` : section.title;

  return (
    <Modal
      title={isEdit ? '동영상 항목 수정' : '동영상 항목 추가'}
      subtitle={isEdit ? chapter : `${chapter}에 추가합니다`}
      onClose={onClose}
      closeDisabled={uploading}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={uploading}>
            {done ? '닫기' : '취소'}
          </Button>
          <Button onClick={save} disabled={uploading || done}>
            {isEdit ? '저장' : '업로드'}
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
          placeholder="예) 미들웨어 이해하기 (번호는 자동으로 붙어요)"
          onChange={(e) => setTitle(e.target.value)}
          disabled={uploading || done}
          autoFocus
        />
        {titleError && <span className={styles.error}>{titleError}</span>}
      </label>

      <label className={styles.field}>
        <span className={styles.label}>목록 순서</span>
        <select
          className={styles.input}
          value={position}
          onChange={(e) => setPosition(Number(e.target.value))}
          disabled={uploading || done || others.length === 0}
        >
          {others.map((it, i) => (
            <option key={`${it.type}:${it._id}`} value={i + 1}>
              {i + 1}번째 · '{it.title}' {it.type === 'video' ? '(동영상)' : '(자료)'} 앞에
            </option>
          ))}
          <option value={others.length + 1}>
            {others.length + 1}번째 · 맨 뒤{others.length === 0 ? ' (챕터의 첫 항목)' : ''}
          </option>
        </select>
      </label>

      <div className={styles.field}>
        <span className={styles.label}>동영상 파일 (MP4)</span>
        <div className={styles.fileRow}>
          <span className={`${styles.fileIcon} ${own.videoIcon}`}>
            <Icon name="play-circle-brand" />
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
          <Button variant="secondary" onClick={() => inputRef.current?.click()} disabled={uploading || done}>
            {shownFile ? '파일 변경' : '파일 선택'}
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept=".mp4,video/mp4"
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
          doneMessage={
            file
              ? '업로드 완료 · 재생용(HLS) 변환이 진행됩니다. 목록에서 상태를 확인하세요.'
              : '동영상 항목이 수정되었습니다.'
          }
          onCancel={file ? () => abortRef.current?.() : undefined}
          onRetry={save}
        />
      ) : (
        <div className={styles.note}>
          <Icon name="alert-note" />
          <span>
            {isEdit
              ? '새 파일을 선택하면 저장 시 기존 동영상이 교체되고 다시 변환됩니다.'
              : 'MP4 파일(최대 2GB)을 올리면 서버에서 스트리밍용(HLS)으로 자동 변환합니다.'}
          </span>
        </div>
      )}
    </Modal>
  );
}
