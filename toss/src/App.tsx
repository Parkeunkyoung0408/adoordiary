import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import MixArtworkScreen from "@/app/components/mix/MixArtworkScreen";
import MixEditScreen from "@/app/components/mix/MixEditScreen";
import MixShell from "@/app/components/mix/MixShell";
import { trackVisitOnce } from "@/lib/analytics";

export default function App() {
  useEffect(() => {
    trackVisitOnce();
  }, []);

  return (
    <BrowserRouter>
      {/* 웹 app/layout.tsx 의 앱 컨테이너와 같은 구조 (데스크톱 기기 프레임은 제외) */}
      <div className="h-dvh w-full flex flex-col bg-[var(--bg-app)] overflow-hidden">
        <div className="w-full h-dvh bg-[var(--bg-container)] relative overflow-hidden flex flex-col">
          <div className="flex-1 min-h-0 w-full flex flex-col overflow-hidden">
            <MixShell>
              <Routes>
                <Route path="/mix/edit" element={<MixEditScreen />} />
                <Route path="/mix/artwork" element={<MixArtworkScreen />} />
                <Route path="*" element={<Navigate to="/mix/edit" replace />} />
              </Routes>
            </MixShell>
          </div>
        </div>
      </div>
    </BrowserRouter>
  );
}
