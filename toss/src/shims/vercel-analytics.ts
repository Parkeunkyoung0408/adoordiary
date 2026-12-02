// @vercel/analytics → 앱인토스 Analytics (lib/analytics.ts 의 이벤트가 토스 콘솔로 간다)
import { Analytics } from "@apps-in-toss/web-framework";

type Value = string | number | boolean | null | undefined;

export function track(name: string, properties?: Record<string, Value>) {
  const params: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(properties ?? {})) {
    if (value !== undefined && value !== null) params[key] = value;
  }
  try {
    void Analytics.log({ log_type: "event", log_name: name, params }).catch(() => {});
  } catch {
    // 토스 밖(브라우저 미리보기)에서는 브리지가 없다
  }
}
