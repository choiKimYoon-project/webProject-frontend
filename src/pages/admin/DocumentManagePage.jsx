// =====================================================================
//  [윤나경] 파일 관리 - 챕터별 자료 항목 관리  /admin/lectures/:lectureId/materials
//  ※ 최종적으로는 관리자 커리큘럼 관리(김성주) 화면에서 DocumentItemModal 을 열어 쓰면 되고,
//    이 페이지는 파일 관리 기능을 단독으로 확인·시연하기 위한 화면입니다.
// =====================================================================
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { deleteDocument, getAdminDocuments } from '../../api/lecture';
import AdminGate from '../../components/common/AdminGate';
import Button from '../../components/common/Button';
import Header from '../../components/common/Header';
import Icon from '../../components/common/Icon';
import { useToast } from '../../components/common/Toast';
import DocumentItemModal from '../../components/admin/DocumentItemModal';
import { formatBytes, formatDate } from '../../utils/format';
import styles from './DocumentManagePage.module.css';

export default function DocumentManagePage() {
  return (
    <div className={styles.page}>
      <Header />
      <AdminGate>
        <DocumentManager />
      </AdminGate>
    </div>
  );
}

function DocumentManager() {
  const { lectureId } = useParams();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null); // { section, document }

  const load = useCallback(() => {
    getAdminDocuments(lectureId)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [lectureId]);
  useEffect(load, [load]);

  const remove = async (doc) => {
    if (!window.confirm(`'${doc.title}' 자료 항목을 삭제할까요? 업로드한 파일도 함께 삭제됩니다.`)) return;
    try {
      await deleteDocument(doc._id);
      toast.show('자료 항목을 삭제했습니다.');
      load();
    } catch (e) {
      toast.show(e.message, 'error');
    }
  };

  if (error) return <p className={styles.message}>{error}</p>;
  if (!data) return null;

  return (
    <main className={styles.main}>
      <div className={styles.container}>
        <div className={styles.titleBlock}>
          <p className={styles.breadcrumb}>
            관리 대시보드{'  /  '}
            <Link to={`/admin/lectures/${lectureId}`}>{data.lecture.title}</Link>
            {'  /  '}강의 자료
          </p>
          <h1 className={styles.title}>강의 자료 관리</h1>
          <p className={styles.desc}>챕터마다 ZIP 압축파일 1개를 자료 항목으로 등록할 수 있어요. 등록한 자료는 수정·교체할 수 있습니다.</p>
        </div>

        {data.sections.length === 0 && <p className={styles.message}>먼저 커리큘럼에 챕터를 추가해 주세요.</p>}

        {data.sections.map((section) => {
          const doc = section.documents[0];
          return (
            <section key={section._id} className={styles.card}>
              <div className={styles.chapter}>
                <Icon name="chevron-down" />
                <span>{section.title}</span>
              </div>
              {doc ? (
                <div className={styles.row}>
                  <span className={styles.fileIcon}>
                    <Icon name="file-info" />
                  </span>
                  <div className={styles.text}>
                    <p className={styles.docTitle}>{doc.title}</p>
                    <p className={styles.docMeta}>
                      {doc.fileName} · {formatBytes(doc.sizeBytes)} · {formatDate(doc.uploadedAt)} 업로드됨
                    </p>
                  </div>
                  <span className={styles.spacer} />
                  <a className={styles.download} href={doc.downloadUrl} download={doc.fileName}>
                    다운로드
                  </a>
                  <Button variant="secondary" onClick={() => setModal({ section, document: doc })}>
                    수정
                  </Button>
                  <Button variant="danger" onClick={() => remove(doc)}>
                    삭제
                  </Button>
                </div>
              ) : (
                <div className={styles.row}>
                  <p className={styles.noDoc}>등록된 자료가 없습니다.</p>
                  <span className={styles.spacer} />
                  <Button variant="secondary" onClick={() => setModal({ section, document: null })}>
                    + 자료 항목 추가
                  </Button>
                </div>
              )}
            </section>
          );
        })}
      </div>

      {modal && (
        <DocumentItemModal
          lectureId={lectureId}
          section={modal.section}
          document={modal.document}
          onClose={() => setModal(null)}
          onSaved={load}
        />
      )}
    </main>
  );
}
