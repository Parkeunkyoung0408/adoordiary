import type { Platform } from "./types";

export const platform: Platform = {
  name: "web",
  brand: { eyebrow: "adoor gyumdang", title: "나만의 네 글자 아트웍" },
  features: { guestbook: true, wordsApi: true },
  artworkFontUrl: "/assets/fonts/RiaSans-ExtraBold.woff2",
  saveImage: async () => false,
  canShareApp: () => false,
  shareApp: async () => false,
};
