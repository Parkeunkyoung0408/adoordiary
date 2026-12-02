import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// 기존 토스 앱과 같은 본문 폰트. 토스는 번들을 통째로 내려받으므로 조각(3.0MB)보다 단일 파일(2.0MB)이 작다
import "pretendard/dist/web/variable/pretendardvariable.css";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
