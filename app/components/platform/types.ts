/**
 * 웹(Next.js)과 토스 미니앱(toss/, Vite)이 Mix 코드를 같이 쓰면서
 * 달라지는 부분만 모아둔 인터페이스. 구현은 `@platform` 별칭으로 연결된다.
 *   - 웹: app/components/platform/web.ts  (tsconfig.json paths)
 *   - 토스: toss/src/platform.ts           (toss/vite.config.ts alias)
 */
export interface Platform {
  name: "web" | "toss";
  /** MixPageIntro 상단 문구 */
  brand: { eyebrow: string; title: string };
  features: {
    /** 갤러리 전시(방명록) 전송·보기 */
    guestbook: boolean;
    /** /api/roulette-words 에서 단어 목록을 받아올지 (아니면 번들에 든 목록 사용) */
    wordsApi: boolean;
  };
  /** 카드 합성용 Ria 폰트 위치 */
  artworkFontUrl: string;
  /**
   * 플랫폼 고유 방식으로 이미지를 저장. 처리했으면 true,
   * 이 플랫폼에서 쓸 수 없으면 false(웹 방식으로 계속), 저장 실패는 throw.
   */
  saveImage(dataUrl: string, filename: string): Promise<boolean>;
  /** 앱 자체를 친구에게 공유할 수 있는 환경인지 (토스 앱 안) */
  canShareApp(): boolean;
  /** 앱 공유 링크(OG 이미지 포함)를 만들어 공유 시트를 연다. 시트를 열면 true */
  shareApp(): Promise<boolean>;
}
