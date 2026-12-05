// 좌측 커리큘럼: 진도(완료/전체), 챕터 토글, 동영상(완료 아이콘 구분)·자료(다운로드)
import { useState } from 'react';
import Icon from '../../components/common/Icon';
import styles from './LectureViewer.module.css';

export default function CurriculumSidebar({ sections, items, progress, currentId, onSelect }) {
  const [collapsed, setCollapsed] = useState(() => new Set());
  const numberOf = new Map(items.map((i) => [String(i._id), i.number]));

  const toggle = (id) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  return (
    <aside className={styles.sidebar} aria-label="커리큘럼">
      <div className={styles.sidebarHead}>
        <p className={styles.sidebarTitle}>커리큘럼</p>
        <p className={styles.sidebarProgress}>
          진도 {progress.completedVideos} / {progress.totalVideos}강
        </p>
      </div>

      {sections.map((section) => {
        const isCollapsed = collapsed.has(String(section._id));
        return (
          <div key={section._id}>
            <button
              type="button"
              className={styles.chapter}
              onClick={() => toggle(String(section._id))}
              aria-expanded={!isCollapsed}
            >
              <Icon name="chevron-down" className={isCollapsed ? styles.chevronClosed : undefined} />
              <span>{section.title}</span>
            </button>

            {!isCollapsed &&
              section.items.map((item) => {
                const label = `${numberOf.get(String(item._id))}. ${item.title}`;
                if (item.type === 'document') {
                  return (
                    <a key={item._id} className={styles.item} href={item.downloadUrl} download={item.fileName} title={`${item.fileName} 다운로드`}>
                      <Icon name="file-dark" />
                      <span className={styles.itemTitle}>{label}</span>
                      <span className={styles.downloadBtn} aria-hidden="true">
                        <Icon name="download" />
                      </span>
                    </a>
                  );
                }
                const isCurrent = String(item._id) === String(currentId);
                const icon = isCurrent ? 'play-circle-active' : item.completed ? 'check-circle-done' : 'play-circle-dim';
                return (
                  <button
                    key={item._id}
                    type="button"
                    className={`${styles.item} ${isCurrent ? styles.itemCurrent : ''}`}
                    onClick={() => !isCurrent && onSelect(item)}
                    aria-current={isCurrent ? 'true' : undefined}
                  >
                    <Icon name={icon} />
                    <span className={styles.itemTitle}>{label}</span>
                    {item.completed && !isCurrent && <span className="sr-only">(시청 완료)</span>}
                  </button>
                );
              })}
          </div>
        );
      })}
    </aside>
  );
}
