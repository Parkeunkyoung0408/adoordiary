import { File as TossFile, Share, getPlatformOS } from "@apps-in-toss/web-framework";
import type { Platform } from "@/app/components/platform/types";
import { APP_DEEP_LINK, OG_IMAGE_URL, SHARE_MESSAGE } from "./share-config";

// 토스 앱 안인지: 기존 출시 번들의 도메인 판별(*.tossmini.com) + 브리지의 OS 응답.
// 브라우저 미리보기에는 브리지가 없어 getPlatformOS 가 실패한다.
function isTossWebView() {
  if (typeof window === "undefined") return false;
  if (/(?:^|\.)tossmini\.com$/.test(window.location.hostname)) return true;
  try {
    const os = getPlatformOS();
    return os === "ios" || os === "android";
  } catch {
    return false;
  }
}

export const platform: Platform = {
  name: "toss",
  brand: { eyebrow: "MAEUMSSIBANG", title: "마음써방" },
  // 1단계: 기존 토스 앱과 동일하게 갤러리 없음, 단어는 번들 사용
  features: { guestbook: false, wordsApi: false },
  artworkFontUrl: "/assets/fonts/RiaSans-ExtraBold.woff2",
  async saveImage(dataUrl, filename) {
    if (!isTossWebView()) return false;
    const comma = dataUrl.indexOf(",");
    if (comma < 0) throw new Error("Invalid image");
    const mimeType = dataUrl.slice(5, dataUrl.indexOf(";")) || "image/png";
    await TossFile.saveBase64({ data: dataUrl.slice(comma + 1), fileName: filename, mimeType });
    return true;
  },
  canShareApp: () => isTossWebView(),
  async shareApp() {
    try {
      const link = await Share.createLink({ path: APP_DEEP_LINK, ogImageUrl: OG_IMAGE_URL });
      await Share.sendMessage({ message: `${SHARE_MESSAGE}\n${link}` });
      return true;
    } catch {
      return false;
    }
  },
};
