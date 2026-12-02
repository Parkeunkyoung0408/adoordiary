// 공유 링크가 여는 미니앱 주소 (콘솔 appName 과 같아야 한다)
export const APP_DEEP_LINK = "intoss://2dayin4";

// 공유 미리보기(OG) 이미지: 1200×600, 누구나 열 수 있는 https:// 절대 주소.
// 원본은 저장소 public/og/maeumssibang.png 이고 Vercel(웹)에서 호스팅된다.
// 주소는 그대로 두고 파일만 바꿔 웹을 배포하면, 토스 번들 재배포 없이 이미지가 바뀐다.
// (토스앱 Android 5.240.0 / iOS 5.239.0 미만에서는 이미지 없이 링크만 공유된다)
export const OG_IMAGE_URL = "https://adoordiary.vercel.app/og/maeumssibang.png";

export const SHARE_MESSAGE =
  "오늘 내 마음을 네 글자로 남겨봤어요 🌿\n마음써방에서 나만의 아트웍 카드를 만들어 보세요!";
