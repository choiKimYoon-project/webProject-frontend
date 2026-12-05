// Figma 아이콘(icon/*) 그대로 사용.
// Figma 구조: [아이콘 프레임 size] > [Group: inset] > [img: 선 두께만큼 음수 inset]
import arrowLeft from '../../assets/icons/arrow-left.svg';
import book from '../../assets/icons/book.svg';
import chevronDown from '../../assets/icons/chevron-down.svg';
import checkCircleDone from '../../assets/icons/check-circle-done.svg';
import checkCircleOk from '../../assets/icons/check-circle-ok.svg';
import checkCircleToast from '../../assets/icons/check-circle-toast.svg';
import clock from '../../assets/icons/clock.svg';
import download from '../../assets/icons/download.svg';
import fileDark from '../../assets/icons/file-dark.svg';
import fileInfo from '../../assets/icons/file-info.svg';
import imageBrand from '../../assets/icons/image-brand.svg';
import imageInfo from '../../assets/icons/image-info.svg';
import maximize from '../../assets/icons/maximize.svg';
import msg from '../../assets/icons/msg.svg';
import play from '../../assets/icons/play.svg';
import playCircle from '../../assets/icons/play-circle.svg';
import playCircleActive from '../../assets/icons/play-circle-active.svg';
import playCircleBrand from '../../assets/icons/play-circle-brand.svg';
import playCircleDim from '../../assets/icons/play-circle-dim.svg';
import reply from '../../assets/icons/reply.svg';
import star from '../../assets/icons/star.svg';
import upload from '../../assets/icons/upload.svg';
import volume from '../../assets/icons/volume.svg';
import xFile from '../../assets/icons/x-file.svg';
import xModal from '../../assets/icons/x-modal.svg';
import xPopup from '../../assets/icons/x-popup.svg';
import xQna from '../../assets/icons/x-qna.svg';
import xToast from '../../assets/icons/x-toast.svg';
import alertFail from '../../assets/icons/alert-fail.svg';
import alertNote from '../../assets/icons/alert-note.svg';
import alertToast from '../../assets/icons/alert-toast.svg';

// [src, 프레임 크기(px), Group inset, img inset]
const ICONS = {
  'arrow-left': [arrowLeft, 16, '20.83%', '-10.71%'],
  book: [book, 18, '12.5% 8.33%', '-7.41% -6.67%'],
  'chevron-down': [chevronDown, 14, '37.5% 25%', '-28.57% -14.29%'],
  'check-circle-done': [checkCircleDone, 16, '8.33%', '-7.5%'],
  'check-circle-ok': [checkCircleOk, 16, '8.33%', '-7.5%'],
  'check-circle-toast': [checkCircleToast, 18, '8.33%', '-6.67%'],
  clock: [clock, 16, '8.33%', '-7.5%'],
  download: [download, 14, '12.5%', '-9.52%'],
  'file-dark': [fileDark, 16, '8.33% 16.67%', '-7.5% -9.37%'],
  'file-info': [fileInfo, 20, '8.33% 16.67%', '-6% -7.5%'],
  'image-brand': [imageBrand, 22, '12.5%', '-6.06%'],
  'image-info': [imageInfo, 18, '12.5%', '-7.41%'],
  maximize: [maximize, 18, '12.5%', '-7.41%'],
  msg: [msg, 14, '12.5%', '-9.52%'],
  play: [play, 18, '12.5% 16.67% 12.5% 25%', '0'],
  'play-circle': [playCircle, 14, '8.33%', '-8.57%'],
  'play-circle-active': [playCircleActive, 16, '8.33%', '-7.5%'],
  'play-circle-brand': [playCircleBrand, 14, '8.33%', '-8.57%'],
  'play-circle-dim': [playCircleDim, 16, '8.33%', '-7.5%'],
  reply: [reply, 14, '16.67%', '-10.71%'],
  star: [star, 14, '8.33% 8.33% 12.42% 8.33%', '0'],
  upload: [upload, 16, '12.5%', '-8.33%'],
  volume: [volume, 18, '20.83% 29.46% 20.83% 8.33%', '-9.52% -8.93%'],
  'x-file': [xFile, 16, '25%', '-12.5%'],
  'x-modal': [xModal, 20, '25%', '-10%'],
  'x-popup': [xPopup, 16, '25%', '-12.5%'],
  'x-qna': [xQna, 18, '25%', '-11.11%'],
  'x-toast': [xToast, 14, '25%', '-14.29%'],
  'alert-fail': [alertFail, 16, '8.33%', '-7.5%'],
  'alert-note': [alertNote, 14, '8.33%', '-8.57%'],
  'alert-toast': [alertToast, 18, '8.33%', '-6.67%'],
};

export default function Icon({ name, className, style }) {
  const [src, size, groupInset, imgInset] = ICONS[name];
  return (
    <span
      className={className}
      aria-hidden="true"
      style={{ position: 'relative', display: 'inline-block', flexShrink: 0, width: size, height: size, overflow: 'hidden', ...style }}
    >
      <span style={{ position: 'absolute', inset: groupInset }}>
        <span style={{ position: 'absolute', inset: imgInset }}>
          <img src={src} alt="" style={{ display: 'block', width: '100%', height: '100%', maxWidth: 'none' }} />
        </span>
      </span>
    </span>
  );
}
