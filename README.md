# 동영상 강의 시스템 - 프론트엔드 (React + Vite)

## 실행

```bash
npm install
npm run dev        # http://localhost:5173
```

개발 서버는 `/api`, `/media` 요청을 Nginx(docker compose, `http://localhost`)로 넘깁니다.
백엔드 레포에서 `docker compose up -d --build` 로 컨테이너를 먼저 띄워 주세요.
Nginx 포트를 바꿨다면 `VITE_BACKEND_ORIGIN=http://localhost:8080 npm run dev`.

배포(시연)용 빌드: `npm run build` → `dist/` 를 Nginx 의 `/usr/share/nginx/html` 로 복사.

## 폴더 구조

```
src/
  api/          client.js(fetch/업로드 진행률/sendBeacon), lecture.js(윤나경 API)
  auth/         AuthContext (/api/auth/me, 로그아웃)
  styles/       global.css (Figma 디자인 토큰: 색상, 폰트)
  assets/icons/ Figma 아이콘 SVG
  components/
    common/     Icon, Button, Badge, Toast, Modal, UploadStatus, Header, AdminGate
    admin/      AdminQnaPanel, DocumentItemModal, LectureAdminHeader
    popup/      MainPopup
  pages/
    LectureViewer/   강의 보기 (커리큘럼 · 플레이어 · Q&A)
    admin/           AdminQnaPage, DocumentManagePage, PopupManagePage
    MainPage.jsx     메인 화면 (강의 목록 · 검색/정렬 · 페이지네이션 · 팝업)
    LoginPage.jsx    로그인
```

## [윤나경] 담당 화면

| 화면 (Figma) | 경로 | 파일 |
|---|---|---|
| 09 강의 보기 · 새 탭 | `/lectures/:lectureId/watch` (이어볼 동영상으로 이동)<br>`/lectures/:lectureId/videos/:videoId` | `pages/LectureViewer/*` |
| 03 메인 · 팝업 노출 | 메인 화면에 `<MainPopup />` | `components/popup/MainPopup.jsx` |
| A5 자료 항목 등록/수정 모달 + A4-1 업로드 상태 | `/admin/lectures/:lectureId/materials` (단독 확인용) | `components/admin/DocumentItemModal.jsx`, `components/common/UploadStatus.jsx` |
| A6 팝업 관리 | `/admin/popups` | `pages/admin/PopupManagePage.jsx` |
| A7 질의응답 관리 | `/admin/lectures/:lectureId/qna` | `components/admin/AdminQnaPanel.jsx`, `pages/admin/AdminQnaPage.jsx` |

### 강의 보기 기능
- 좌측 커리큘럼: `진도 n / 전체강`, 챕터 토글, 시청한 동영상은 체크 아이콘, 자료는 다운로드 버튼
- 가운데 플레이어(hls.js): 재생/일시정지, 소리(클릭 음소거 · 호버 시 볼륨), 배속, 전체화면, 탐색바, 키보드(Space, ←/→, F, M)
- 이전 시청 위치: 해당 강의에서 가장 최근에 본 동영상을 다시 열면 그 위치로 이동 + "처음부터 보기" 버튼
  (10초마다 · 일시정지 · 다른 동영상으로 이동 · 탭 닫기 시 위치 저장)
- 우측 Q&A: 질문 제목/내용 작성 → 등록, 최신순 목록, 답변 대기/완료, 관리자 답변. 상단 `Q&A n` 버튼으로 패널 열고 닫기
- 이전 항목 / 다음 항목: 동영상끼리 이동

## 다른 팀원 화면과 연결

- **강의 상세(김성주)**: 동영상 항목 클릭 → `window.open('/lectures/<lectureId>/videos/<videoId>')` (새 탭).
  [학습하기] 버튼은 `/lectures/<lectureId>/watch` 로 열면 마지막으로 본 동영상부터 이어집니다.
- **관리자 강의 상세(김성주)**
  - [질의응답] 탭 본문: `<AdminQnaPanel sections={summary.sections} />` (`getAdminQnaSummary(lectureId)` 결과 사용)
  - 커리큘럼 관리의 [항목 추가 → 자료] / 자료 [수정]:
    `<DocumentItemModal lectureId={id} section={section} document={doc 또는 null} onClose={...} onSaved={reload} />`
  - `LectureAdminHeader` 는 임시로 만든 상단 요약/탭입니다. 김성주 님 컴포넌트가 있으면 그걸 쓰면 됩니다.
- **메인(최현준)**: `MainPage.jsx` 에 `<MainPopup />` 연결 완료. 임시 홈 `DevHome.jsx` 는 삭제함.
- **공통 헤더**: `components/common/Header.jsx` 는 Figma Header 를 옮긴 것으로, 다른 화면에서도 써도 되고 교체해도 됩니다.
- **동영상 업로드(최현준)**: `components/common/UploadStatus.jsx` 를 같이 쓰면 업로드 상태 UI 가 통일됩니다.
