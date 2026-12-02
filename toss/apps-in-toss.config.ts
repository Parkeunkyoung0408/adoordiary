import { defineConfig } from "@apps-in-toss/web-framework/config";

// 기존 출시 번들(2dayin4.ait, SDK 3.7.0)의 설정을 그대로 옮김
export default defineConfig({
  appName: "2dayin4",
  brand: { primaryColor: "#175138" },
  permissions: [],
  webBundleDir: "dist",
  navigationBar: {
    withBackButton: true,
    withHomeButton: false,
    withTitle: true,
    transparentBackground: false,
  },
  webView: {
    mediaPlaybackRequiresUserAction: false,
    allowsInlineMediaPlayback: true,
    bounces: true,
    allowsBackForwardNavigationGestures: true,
    pullToRefreshEnabled: false,
    overScrollMode: "always",
  },
});
