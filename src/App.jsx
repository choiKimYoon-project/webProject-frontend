import { Route, Routes } from "react-router-dom";
import MainPage from "./pages/MainPage";
import LoginPage from "./pages/LoginPage";
import LectureViewerPage from "./pages/LectureViewer/LectureViewerPage";
import AdminQnaPage from "./pages/admin/AdminQnaPage";
import DocumentManagePage from "./pages/admin/DocumentManagePage";
import PopupManagePage from "./pages/admin/PopupManagePage";
import LectureDetailPage from "./pages/LectureDetailPage";
import AdminLectureDetailPage from "./pages/admin/AdminLectureDetailPage";
import AdminLectureFormPage from "./pages/admin/AdminLectureFormPage";

// 라우트 표
//  [윤나경]
//   /lectures/:lectureId/watch               강의 보기 (이어볼 동영상으로 이동)
//   /lectures/:lectureId/videos/:videoId     강의 보기 (동영상 + 커리큘럼 + Q&A)
//   /admin/lectures/:lectureId/qna           관리자 질의응답 관리
//   /admin/lectures/:lectureId/materials     관리자 강의 자료(파일) 관리
//   /admin/popups                            관리자 팝업 관리
//  [최현준 · 김성주] 메인(/), 로그인(/login), 강의 상세(/lectures/:id), 관리자 강의 상세·생성 등은 각자 추가
export default function App() {
  return (
    <Routes>
      {/* [최현준] 메인 화면 */}
      <Route path="/" element={<MainPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/lectures/:lectureId/watch"
        element={<LectureViewerPage />}
      />
      <Route
        path="/lectures/:lectureId/videos/:videoId"
        element={<LectureViewerPage />}
      />
      <Route path="/admin/lectures/:lectureId/qna" element={<AdminQnaPage />} />
      <Route
        path="/admin/lectures/:lectureId/materials"
        element={<DocumentManagePage />}
      />
      <Route path="/admin/popups" element={<PopupManagePage />} />
      <Route path="/lectures/:lectureId" element={<LectureDetailPage />} />

      <Route
        path="/admin/lectures/:lectureId"
        element={<AdminLectureDetailPage />}
      />
      <Route
        path="/admin/lectures/:lectureId/edit"
        element={<AdminLectureFormPage />}
      />
      <Route path="/admin/lectures/new" element={<AdminLectureFormPage />} />
      <Route
        path="/admin/lectures/:lectureId/reviews"
        element={<AdminLectureDetailPage mode="reviews" />}
      />
    </Routes>
  );
}
