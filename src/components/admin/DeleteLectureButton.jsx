// =====================================================================
//  [최현준] 강의 전체 삭제 버튼 (관리자 강의 상세 상단)
//   1) 함께 지워질 내용(챕터·동영상·자료·Q&A·수강생·수강평·시청 기록)을 조회해 확인창으로 한 번 안내
//   2) 확인하면 DB 와 디스크(media 볼륨)에서 모두 삭제 → 메인으로 이동
// =====================================================================
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { deleteLecture, getLectureDeleteImpact } from '../../api/lectureDelete';
import Button from '../common/Button';
import { useToast } from '../common/Toast';

export default function DeleteLectureButton({ lectureId }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const n = await getLectureDeleteImpact(lectureId);
      const lines = [
        `챕터 ${n.sections}개`,
        `동영상 ${n.videos}개 (원본 · 변환 파일 포함)`,
        `강의 자료 ${n.documents}개`,
        `Q&A 질문 ${n.questions}개 (답변 포함)`,
        `수강생 ${n.students}명의 수강 기록 · 수강평 ${n.reviews}개`,
        `시청 기록 ${n.watchRecords}건`,
        '썸네일 이미지',
      ];
      const ok = window.confirm(
        `'${n.title}' 강의를 삭제할까요?\n\n아래 내용이 DB와 서버 파일에서 모두 삭제되며 되돌릴 수 없습니다.\n\n· ${lines.join('\n· ')}`
      );
      if (!ok) return;
      await deleteLecture(lectureId);
      toast.show(`'${n.title}' 강의를 삭제했습니다.`);
      navigate('/', { replace: true });
    } catch (e) {
      toast.show(e.message || '강의를 삭제하지 못했습니다.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button variant="danger" onClick={remove} disabled={busy}>
      {busy ? '삭제 중…' : '강의 삭제'}
    </Button>
  );
}
