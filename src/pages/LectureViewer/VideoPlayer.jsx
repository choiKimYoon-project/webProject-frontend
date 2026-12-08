// =====================================================================
//  동영상 플레이어 (HLS) + 이전 시청 위치 이어보기
//   - 열면: 이어보기 위치 조회 → 서버에 "열람" 기록(최근 시청 갱신)
//   - [최현준] 시청 완료는 끝까지 봤을 때 서버가 판정 → 응답 completed 가 true 면 onCompleted 호출
//   - 재생 중 10초마다 / 일시정지 / 탭 닫기·이동 시 위치 저장
//   - 컨트롤: 재생·일시정지, 소리, 배속, 전체화면, 탐색바, [처음부터 보기]
// =====================================================================
import { useCallback, useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { getProgress, saveProgress, saveProgressOnLeave } from '../../api/lecture';
import { useAuth } from '../../auth/AuthContext';
import Icon from '../../components/common/Icon';
import { formatTime } from '../../utils/format';
import styles from './LectureViewer.module.css';

const RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];
const SAVE_INTERVAL_MS = 10_000;
const RESUME_TOAST_MS = 8_000;
const rateLabel = (r) => `${Number.isInteger(r * 10) ? r.toFixed(1) : r}x`;

export default function VideoPlayer({ video, onCompleted }) {
  const { user, isAdmin, loading: authLoading } = useAuth();
  const wrapRef = useRef(null);
  const videoRef = useRef(null);
  const lastTimeRef = useRef(null);
  const deltaRef = useRef(0);
  const appliedRef = useRef(false);

  const [startPos, setStartPos] = useState(null); // 이어보기 위치 확정 전에는 null
  const [metaLoaded, setMetaLoaded] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(video.durationSec || 0);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [rate, setRate] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);
  const [resumeAt, setResumeAt] = useState(null);
  const [error, setError] = useState('');

  const src = video.hlsUrl || video.originalUrl;
  const playable = !!src && !['UPLOADING', 'FAILED'].includes(video.uploadStatus);
  const canSave = !!user && !isAdmin; // 관리자는 진도를 남기지 않음

  // ---------- 1) 이어보기 위치 조회 + 열람 기록 ----------
  useEffect(() => {
    if (authLoading) return undefined;
    let alive = true;
    (async () => {
      let pos = 0;
      let resume = false;
      if (user && !isAdmin) {
        try {
          const p = await getProgress(video._id);
          pos = p.positionSec;
          resume = p.resume;
        } catch {
          /* 조회 실패 시 처음부터 */
        }
        try {
          const r = await saveProgress(video._id, { positionSec: pos, watchedDeltaSec: 0 });
          if (r?.completed) onCompleted?.(video._id);
        } catch {
          /* 저장 실패는 재생에 영향 없음 */
        }
      }
      if (!alive) return;
      setStartPos(pos);
      if (resume) setResumeAt(pos);
    })();
    return () => {
      alive = false;
    };
  }, [video._id, authLoading, user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- 2) 소스 연결 (hls.js, Safari 는 네이티브 HLS) ----------
  useEffect(() => {
    const el = videoRef.current;
    if (!el || !playable) return undefined;
    let hls;
    const isHls = /\.m3u8(\?|$)/.test(src);
    if (isHls && Hls.isSupported()) {
      hls = new Hls();
      hls.on(Hls.Events.ERROR, (_, data) => data.fatal && setError('동영상을 불러오지 못했습니다.'));
      hls.loadSource(src);
      hls.attachMedia(el);
    } else {
      el.src = src;
    }
    return () => {
      hls?.destroy();
      el.removeAttribute('src');
      el.load();
    };
  }, [src, playable]);

  // ---------- 3) 메타데이터 + 이어보기 위치 둘 다 준비되면 이동 후 재생 ----------
  useEffect(() => {
    const el = videoRef.current;
    if (!el || !metaLoaded || startPos === null || appliedRef.current) return;
    appliedRef.current = true;
    if (startPos > 0) el.currentTime = startPos;
    el.play().catch(() => {}); // 자동재생이 막히면 사용자가 재생 버튼을 누름
  }, [metaLoaded, startPos]);

  // 이어보기 안내는 잠시 후 자동으로 사라짐
  useEffect(() => {
    if (resumeAt === null) return undefined;
    const t = setTimeout(() => setResumeAt(null), RESUME_TOAST_MS);
    return () => clearTimeout(t);
  }, [resumeAt]);

  // ---------- 4) 위치 저장 ----------
  const save = useCallback(
    (onLeave = false) => {
      const el = videoRef.current;
      if (!canSave || !el || startPos === null) return; // 위치 확정 전에는 저장하지 않음(0으로 덮어쓰기 방지)
      const data = { positionSec: Math.round(el.currentTime * 10) / 10, watchedDeltaSec: Math.round(deltaRef.current * 10) / 10 };
      if (Number.isFinite(el.duration) && el.duration > 0) data.durationSec = Math.round(el.duration * 10) / 10; // 서버에 길이가 없을 때 사용
      deltaRef.current = 0;
      if (onLeave) saveProgressOnLeave(video._id, data);
      else saveProgress(video._id, data).then((r) => r?.completed && onCompleted?.(video._id)).catch(() => {});
    },
    [canSave, startPos, video._id, onCompleted]
  );

  useEffect(() => {
    if (!playing) return undefined;
    const t = setInterval(() => save(), SAVE_INTERVAL_MS);
    return () => clearInterval(t);
  }, [playing, save]);

  useEffect(() => {
    const onHide = () => document.visibilityState === 'hidden' && save(true);
    const onPageHide = () => save(true);
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [save]);

  // 다른 동영상으로 이동(언마운트)할 때 마지막 위치 저장
  const saveRef = useRef(save);
  saveRef.current = save;
  useEffect(() => () => saveRef.current(true), []);

  // ---------- 5) 전체화면 상태 ----------
  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === wrapRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  // ---------- 컨트롤 ----------
  const el = () => videoRef.current;
  const togglePlay = () => {
    const v = el();
    if (!v || !playable) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };
  const seekTo = (sec) => {
    const v = el();
    if (!v || !duration) return;
    v.currentTime = Math.max(0, Math.min(duration, sec));
    setTime(v.currentTime);
  };
  const restart = () => {
    seekTo(0);
    setResumeAt(null);
    el()?.play().catch(() => {});
  };
  const toggleMute = () => {
    const v = el();
    if (!v) return;
    v.muted = !v.muted;
    if (!v.muted && v.volume === 0) v.volume = 0.5;
  };
  const cycleRate = () => {
    const nextRate = RATES[(RATES.indexOf(rate) + 1) % RATES.length];
    if (el()) el().playbackRate = nextRate;
    setRate(nextRate);
  };
  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else wrapRef.current?.requestFullscreen?.();
  };

  const onKeyDown = (e) => {
    if (e.target.closest('input, textarea')) return;
    if (e.key === ' ' || e.key === 'k') {
      e.preventDefault();
      togglePlay();
    } else if (e.key === 'ArrowRight') seekTo(time + 5);
    else if (e.key === 'ArrowLeft') seekTo(time - 5);
    else if (e.key === 'f') toggleFullscreen();
    else if (e.key === 'm') toggleMute();
  };

  // 탐색바 드래그
  const seekbarRef = useRef(null);
  const seekFromPointer = (clientX) => {
    const rect = seekbarRef.current.getBoundingClientRect();
    seekTo(((clientX - rect.left) / rect.width) * duration);
  };
  const onSeekPointerDown = (e) => {
    if (!duration) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    seekFromPointer(e.clientX);
  };
  const onSeekPointerMove = (e) => e.currentTarget.hasPointerCapture(e.pointerId) && seekFromPointer(e.clientX);

  const ratio = duration ? Math.min(1, time / duration) : 0;

  return (
    <div
      ref={wrapRef}
      className={`${styles.playerWrap} ${fullscreen ? styles.playerFullscreen : ''}`}
      tabIndex={0}
      onKeyDown={onKeyDown}
      aria-label="동영상 플레이어"
    >
      <div className={styles.videoBox}>
        {playable && !error ? (
          <video
            ref={videoRef}
            className={styles.video}
            playsInline
            preload="metadata"
            onClick={togglePlay}
            onLoadedMetadata={(e) => {
              setDuration(e.currentTarget.duration || video.durationSec || 0);
              setMetaLoaded(true);
            }}
            onDurationChange={(e) => Number.isFinite(e.currentTarget.duration) && setDuration(e.currentTarget.duration)}
            onTimeUpdate={(e) => {
              const now = e.currentTarget.currentTime;
              setTime(now);
              const last = lastTimeRef.current;
              if (!e.currentTarget.paused && last !== null && now > last && now - last < 2) deltaRef.current += now - last;
              lastTimeRef.current = now;
            }}
            onSeeking={() => {
              lastTimeRef.current = null;
            }}
            onPlay={() => setPlaying(true)}
            onPause={() => {
              setPlaying(false);
              save();
            }}
            onEnded={() => {
              setPlaying(false);
              save();
            }}
            onVolumeChange={(e) => {
              setMuted(e.currentTarget.muted);
              setVolume(e.currentTarget.volume);
            }}
            onError={() => setError('동영상을 재생할 수 없습니다.')}
          />
        ) : (
          <div className={styles.placeholder}>
            <p className={styles.placeholderTitle}>{video.title}</p>
            <p className={styles.placeholderSub}>
              {error ||
                (video.uploadStatus === 'FAILED'
                  ? '동영상 변환에 실패했습니다. 관리자에게 문의해 주세요.'
                  : '동영상을 준비 중입니다. 잠시 후 다시 시도해 주세요.')}
            </p>
          </div>
        )}

        {resumeAt !== null && (
          <div className={styles.resumeToast} role="status">
            <Icon name="clock" />
            <span>이전 시청 위치 {formatTime(resumeAt)}부터 이어서 재생합니다</span>
            <button type="button" className={styles.resumeRestart} onClick={restart}>
              처음부터 보기
            </button>
          </div>
        )}
      </div>

      <div className={styles.controls}>
        <div
          ref={seekbarRef}
          className={styles.seekbar}
          role="slider"
          aria-label="재생 위치"
          aria-valuemin={0}
          aria-valuemax={Math.floor(duration)}
          aria-valuenow={Math.floor(time)}
          aria-valuetext={formatTime(time)}
          onPointerDown={onSeekPointerDown}
          onPointerMove={onSeekPointerMove}
        >
          <div className={styles.seekTrack}>
            <div className={styles.seekFill} style={{ width: `${ratio * 100}%` }} />
            <div className={styles.seekThumb} style={{ left: `calc(${ratio * 100}% - 6px)` }} />
          </div>
        </div>
        <div className={styles.controlRow}>
          <button type="button" className={styles.ctrlBtn} onClick={togglePlay} aria-label={playing ? '일시정지' : '재생'}>
            {playing ? <PauseIcon /> : <Icon name="play" />}
          </button>
          <div className={styles.volume}>
            <button type="button" className={styles.ctrlBtn} onClick={toggleMute} aria-label={muted ? '소리 켜기' : '음소거'}>
              <Icon name="volume" style={{ opacity: muted || volume === 0 ? 0.4 : 1 }} />
            </button>
            <input
              className={styles.volumeSlider}
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              aria-label="볼륨"
              onChange={(e) => {
                const v = el();
                if (!v) return;
                v.volume = Number(e.target.value);
                v.muted = v.volume === 0;
              }}
            />
          </div>
          <span className={styles.timeText}>
            {formatTime(time)} / {formatTime(duration)}
          </span>
          <span className={styles.spacer} />
          <button type="button" className={styles.rateBtn} onClick={cycleRate} aria-label={`재생 속도 ${rateLabel(rate)}`}>
            {rateLabel(rate)}
          </button>
          <button type="button" className={styles.ctrlBtn} onClick={toggleFullscreen} aria-label={fullscreen ? '전체화면 종료' : '전체화면'}>
            <Icon name="maximize" />
          </button>
        </div>
      </div>
    </div>
  );
}

/** 일시정지 아이콘 (Figma 재생 아이콘과 같은 18px 프레임/흰색) */
function PauseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" style={{ display: 'block' }}>
      <rect x="4" y="2.25" width="3.5" height="13.5" rx="1" fill="white" />
      <rect x="10.5" y="2.25" width="3.5" height="13.5" rx="1" fill="white" />
    </svg>
  );
}
