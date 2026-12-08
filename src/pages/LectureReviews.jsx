// [김성주] TASK 5 - 수강평 탭 (피그마 6페이지)
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { getReviews, saveMyReview } from "../api/reviews";
import { useAuth } from "../auth/AuthContext";
import Button from "../components/common/Button";
import { useToast } from "../components/common/Toast";
import { formatDate } from "../utils/format";
import layout from "./LectureDetailPage.module.css";
import styles from "./LectureReviews.module.css";

const MAX_CONTENT = 2000;
const labels = ["", "아쉬워요", "보통이에요", "괜찮아요", "좋아요", "최고예요"];

function Stars({ score }) {
  const value = Math.min(5, Math.max(0, Number(score) || 0));
  return (
    <span
      className={styles.stars}
      role="img"
      aria-label={score == null ? "평점 없음" : `${value.toFixed(1)}점 / 5점`}
    >
      <span aria-hidden="true">★★★★★</span>
      <span
        className={styles.filled}
        style={{ width: `${value * 20}%` }}
        aria-hidden="true"
      >
        ★★★★★
      </span>
    </span>
  );
}

export default function LectureReviews({ lectureId, onSummary }) {
  const { user, loading: authLoading } = useAuth();
  const canWrite = user?.role === "STUDENT";
  const toast = useToast();
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [mine, setMine] = useState(null);
  const [score, setScore] = useState(0);
  const [content, setContent] = useState("");
  const [editing, setEditing] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const initialized = useRef(false);
  const savingRef = useRef(false);
  const requestRef = useRef(null);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    if (authLoading) return;
    const ctrl = new AbortController();
    requestRef.current = ctrl;
    setLoading(true);
    setError("");
    getReviews(lectureId, page, ctrl.signal, canWrite ? user.id : undefined)
      .then((next) => {
        if (ctrl.signal.aborted) return;
        setData(next);
        onSummary(next.summary);
        if (!initialized.current) {
          const saved = next.myReview;
          setMine(saved);
          setScore(saved?.score ?? 0);
          setContent(saved?.content ?? "");
          setEditing(!saved);
          initialized.current = true;
        }
      })
      .catch((e) => {
        if (!ctrl.signal.aborted)
          setError(e.message || "수강평을 불러오지 못했습니다.");
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
  }, [lectureId, authLoading, page, reload, onSummary]);

  const reset = () => {
    setScore(mine?.score ?? 0);
    setContent(mine?.content ?? "");
    setEditing(!mine);
    setFormError("");
  };
  const submit = async (e) => {
    e.preventDefault();
    if (!canWrite || savingRef.current || !initialized.current) return;
    if (!score) return setFormError("별점을 선택해 주세요.");
    if (!content.trim() || content.trim().length > MAX_CONTENT)
      return setFormError(`수강평을 1~${MAX_CONTENT}자로 입력해 주세요.`);
    savingRef.current = true;
    setSaving(true);
    setFormError("");
    requestRef.current?.abort();
    try {
      const result = await saveMyReview(
        lectureId,
        score,
        content.trim(),
        user.id,
      );
      if (!mounted.current) return;
      setMine(result.myReview);
      setScore(result.myReview.score);
      setContent(result.myReview.content);
      setEditing(false);
      setData((old) => (old ? { ...old, summary: result.summary } : old));
      onSummary(result.summary);
      toast.show(mine ? "수강평을 수정했습니다." : "수강평을 등록했습니다.");
      setPage(1);
      setReload((n) => n + 1);
    } catch (e) {
      if (mounted.current) {
        setFormError(e.message || "수강평을 저장하지 못했습니다.");
        setLoading(false);
      }
    } finally {
      savingRef.current = false;
      if (mounted.current) setSaving(false);
    }
  };

  if (!data)
    return (
      <section className={layout.panel}>
        <p className={layout.note} role={error ? "alert" : "status"}>
          {error || "수강평을 불러오는 중입니다."}
        </p>
        {error && (
          <Button variant="secondary" onClick={() => setReload((n) => n + 1)}>
            다시 시도
          </Button>
        )}
      </section>
    );

  const { summary, reviews, totalPages } = data;
  const currentPage = data.page;
  const first = Math.floor((currentPage - 1) / 5) * 5 + 1;
  const pages = Array.from(
    { length: Math.min(5, totalPages - first + 1) },
    (_, i) => first + i,
  );
  const go = (n) => {
    if (!saving && !loading) setPage(Math.max(1, Math.min(totalPages, n)));
  };

  return (
    <>
      <section
        className={`${layout.panel} ${styles.summary}`}
        aria-label="수강평 요약"
      >
        <div className={styles.average}>
          <strong>
            {summary.avgScore == null ? "-" : summary.avgScore.toFixed(1)}
          </strong>
          <Stars score={summary.avgScore} />
          <span className={layout.muted}>
            {summary.reviewCount.toLocaleString()}개의 수강평
          </span>
        </div>
        <div className={styles.distribution}>
          {summary.distribution.map(({ score: value, count }) => (
            <div className={styles.distributionRow} key={value}>
              <span>{value}점</span>
              <div className={styles.track} aria-hidden="true">
                <div
                  style={{
                    width: `${summary.reviewCount ? (count / summary.reviewCount) * 100 : 0}%`,
                  }}
                />
              </div>
              <span>{count.toLocaleString()}</span>
            </div>
          ))}
        </div>
      </section>

      <section className={layout.panel} aria-label="내 수강평">
        <div className={layout.headingGroup}>
          <h2>내 수강평</h2>
          {canWrite && mine && (
            <span className={styles.savedBadge}>
              {editing ? "작성 완료 · 수정 중" : "작성 완료"}
            </span>
          )}
        </div>
        {!canWrite ? (
          <p className={layout.note}>
            {user ? (
              "수강자만 수강평을 작성할 수 있습니다."
            ) : (
              <>
                수강평을 작성하려면{" "}
                <Link className={styles.login} to="/login" state={{ from: `${window.location.pathname}${window.location.search}` }}>
                  로그인
                </Link>
                해 주세요.
              </>
            )}
          </p>
        ) : editing ? (
          <form className={styles.form} onSubmit={submit}>
            <div className={styles.ratingRow}>
              <span>평점</span>
              <div
                className={styles.ratingButtons}
                role="group"
                aria-label="평점 선택"
              >
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    type="button"
                    key={value}
                    className={value <= score ? styles.selected : ""}
                    aria-label={`${value}점`}
                    aria-pressed={score === value}
                    disabled={saving}
                    onClick={() => {
                      setScore(value);
                      setFormError("");
                    }}
                  >
                    ★
                  </button>
                ))}
              </div>
              <span className={styles.ratingLabel}>
                {score
                  ? `${score}점 · ${labels[score]}`
                  : "별점을 선택해 주세요."}
              </span>
            </div>
            <textarea
              aria-label="수강평 내용"
              value={content}
              maxLength={MAX_CONTENT}
              disabled={saving}
              placeholder="강의에 대한 수강평을 남겨 주세요."
              onChange={(e) => {
                setContent(e.target.value);
                setFormError("");
              }}
            />
            {formError && (
              <p className={styles.error} role="alert">
                {formError}
              </p>
            )}
            <div className={styles.formFoot}>
              <span className={layout.muted}>
                수강평과 평점은 언제든 수정할 수 있어요. ({content.length}/
                {MAX_CONTENT})
              </span>
              <div className={styles.actions}>
                <Button variant="secondary" disabled={saving} onClick={reset}>
                  취소
                </Button>
                <Button type="submit" disabled={saving || loading}>
                  {saving ? "저장 중…" : mine ? "수정 완료" : "등록하기"}
                </Button>
              </div>
            </div>
          </form>
        ) : (
          <div className={styles.savedReview}>
            <div className={styles.ratingRow}>
              <span>평점</span>
              <Stars score={mine.score} />
              <span className={styles.ratingLabel}>
                {mine.score}점 · {labels[mine.score]}
              </span>
            </div>
            <p className={styles.reviewContent}>{mine.content}</p>
            <div className={styles.formFoot}>
              <span className={layout.muted}>
                수강평과 평점은 언제든 수정할 수 있어요.
              </span>
              <Button variant="secondary" onClick={() => setEditing(true)}>
                수정하기
              </Button>
            </div>
          </div>
        )}
      </section>

      <section className={layout.panel} aria-label="전체 수강평">
        <div className={layout.headingGroup}>
          <h2>전체 수강평</h2>
          <span className={layout.muted}>
            {summary.reviewCount.toLocaleString()}
          </span>
        </div>
        {error && (
          <p className={styles.error} role="alert">
            {error}{" "}
            <Button variant="secondary" onClick={() => setReload((n) => n + 1)}>
              다시 시도
            </Button>
          </p>
        )}
        {loading && (
          <p className={layout.note} role="status">
            수강평을 불러오는 중입니다.
          </p>
        )}
        {!reviews.length && !loading && (
          <p className={layout.note}>아직 등록된 수강평이 없습니다.</p>
        )}
        <div className={styles.list} aria-busy={loading}>
          {reviews.map((review) => (
            <article className={styles.review} key={review._id}>
              <span className={styles.avatar} aria-hidden="true">
                {review.authorName?.[0] || "?"}
              </span>
              <div className={styles.reviewBody}>
                <div className={styles.reviewMeta}>
                  <strong>{review.authorName}</strong>
                  <Stars score={review.score} />
                  <time dateTime={review.createdAt}>
                    {formatDate(review.createdAt)}
                  </time>
                  {review.updatedAt && (
                    <span className={layout.muted}>수정됨</span>
                  )}
                </div>
                <p className={styles.reviewContent}>{review.content}</p>
              </div>
            </article>
          ))}
        </div>
        {summary.reviewCount > 0 && (
          <nav className={styles.pagination} aria-label="수강평 페이지">
            <button
              type="button"
              aria-label="이전 페이지"
              disabled={loading || saving || currentPage <= 1}
              onClick={() => go(currentPage - 1)}
            >
              ‹
            </button>
            {pages.map((n) => (
              <button
                type="button"
                key={n}
                aria-current={n === currentPage ? "page" : undefined}
                disabled={loading || saving}
                className={n === currentPage ? styles.current : ""}
                onClick={() => go(n)}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              aria-label="다음 페이지"
              disabled={loading || saving || currentPage >= totalPages}
              onClick={() => go(currentPage + 1)}
            >
              ›
            </button>
          </nav>
        )}
      </section>
    </>
  );
}
