import { track } from "@vercel/analytics";

/**
 * Vercel Web Analytics 커스텀 이벤트.
 * - 사용자가 입력한 네 글자·일기 내용 등 개인 텍스트는 절대 보내지 않는다.
 * - Vercel Pro 플랜 기준 이벤트당 속성은 최대 2개까지만 사용한다.
 */
type EventMap = {
  /** 세션 첫 진입. 재방문 여부로 리텐션을 근사 */
  visit: { type: "new" | "returning"; days_since_first: string };

  mix_roulette_spin: undefined;
  mix_direct_write: undefined;
  mix_invalid_text: undefined;
  mix_text_submit: { mode: "roulette" | "direct" };
  mix_artwork_pick: { artwork_id: number };
  mix_create: { artwork_id: number };
  mix_create_fail: { artwork_id: number };
  mix_save: { format: "card" | "instagram"; result: "native" | "shared" | "downloaded" | "guide" | "cancelled" | "failed" };
  mix_instagram_open: { artwork_id: number };
  mix_guestbook_send: { artwork_id: number };
  /** 앱 공유 버튼: 누름 / 공유 시트 열림 여부 */
  app_share_click: undefined;
  app_share: { result: "opened" | "failed" };
  mix_guestbook_send_fail: { artwork_id: number; reason: "rate_limited" | "error" };

  diary_release: undefined;
  bucket_add: { type: string };
  bucket_complete: undefined;
};

export function trackEvent<K extends keyof EventMap>(
  name: K,
  ...props: EventMap[K] extends undefined ? [] : [EventMap[K]]
) {
  try {
    track(name, props[0]);
  } catch {
    // 분석 실패가 서비스 동작을 막지 않도록 무시
  }
}

const FIRST_VISIT_KEY = "adoor_first_visit";
const SESSION_FLAG_KEY = "adoor_visit_tracked";

function bucketDays(days: number) {
  if (days <= 0) return "0";
  if (days <= 1) return "1";
  if (days <= 7) return "2-7";
  if (days <= 30) return "8-30";
  return "31+";
}

/** 브라우저 세션당 한 번 visit 이벤트를 보낸다. */
export function trackVisitOnce() {
  if (typeof window === "undefined") return;
  try {
    if (sessionStorage.getItem(SESSION_FLAG_KEY)) return;
    sessionStorage.setItem(SESSION_FLAG_KEY, "1");

    const now = Date.now();
    const first = Number(localStorage.getItem(FIRST_VISIT_KEY));
    if (!first) {
      localStorage.setItem(FIRST_VISIT_KEY, String(now));
      trackEvent("visit", { type: "new", days_since_first: "0" });
      return;
    }

    const days = Math.floor((now - first) / 86_400_000);
    trackEvent("visit", { type: "returning", days_since_first: bucketDays(days) });
  } catch {
    // storage 차단 환경(일부 인앱/시크릿 모드)은 무시
  }
}
