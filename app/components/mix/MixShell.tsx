"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { platform } from "@platform";

const TOAST_DURATION_MS = 3000;

const MixToastContext = createContext<{ showToast: (msg: string | null) => void }>({
  showToast: () => {},
});

export function useMixToast() {
  return useContext(MixToastContext);
}

export default function MixShell({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string | null) => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setToast(msg);
    if (msg) {
      timerRef.current = setTimeout(() => {
        setToast(null);
        timerRef.current = null;
      }, TOAST_DURATION_MS);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <MixToastContext.Provider value={{ showToast }}>
      <div className="flex-1 min-h-0 w-full bg-[var(--bg-container)] flex flex-col relative overflow-hidden transition-all duration-300">
        <div className="shrink-0 px-5 pt-6 pb-3 flex items-center justify-between border-b border-[var(--border-color)] bg-[var(--bg-container)]/80 backdrop-blur-md z-10">
          <Link
            href="/mix/edit"
            aria-label="나만의 네 글자 아트웍"
            className="flex items-center gap-1.5 group touch-manipulation [-webkit-tap-highlight-color:transparent]"
          >
            {platform.name === "toss" ? (
              <span className="flex items-baseline gap-2">
                <span className="text-[26px] font-black tracking-tight text-[#175138] leading-none">마음써방</span>
                <span className="text-[13px] font-medium text-[#175138] leading-none">MAEUMSSIBANG</span>
              </span>
            ) : (
            <>
            <svg viewBox="0 0 478.89 112.08" fill="#175138" role="img" aria-label="마음써방" className="h-[26px] w-auto shrink-0">
              <path d="M67.59,2.35H22.89s-14.9,0-14.9,0c-2.52,0-5.49-.07-7.97.03v102.78s67.61,0,67.61,0V37.25c-.01-11.48.18-23.5-.03-34.9ZM26.39,84.89V22.61s15,0,15,0v62.28s-15,0-15,0Z" />
              <path d="M124.52,69.06c-.07,14.13-.18,28.91.03,43.02h99.17s.26-.17.26-.17c.18-14.07.05-28.76,0-42.86h-99.47ZM197.99,94.33c-5.31.09-10.82.01-16.14.01h-31.16c0-2.75,0-5.49.03-8.23h47.31c-.07,2.68-.02,5.53-.03,8.22Z" />
              <path d="M129.56,36.13c6.55,5.67,14.37,5.65,22.38,5.65h11.07s40.12,0,40.12,0c6.53-.46,13.36-2.11,17.88-7.45,6.41-7.56,6.09-21.31-1.42-27.98C212.34-.15,203.11.44,194.19.45h-15.77s-21.07,0-21.07,0c-3.79,0-7.78-.05-11.59.05-.02,0-.04,0-.06,0-6.68.5-13.59,2.06-18.16,7.63-6.47,7.88-5.74,21.29,2.02,28ZM150.58,19.13c.99-1.32,1.62-1.48,3.18-1.84,2.55-.1,5.45-.03,8.02-.03h14.98s11.25,0,11.25,0c2.49,0,6.64-.37,8.9.68,1.7.78,2.29,3.54,1.3,5.1-.76,1.2-2.12,1.55-3.41,1.78-6.74.25-15.01.03-21.84.03h-11.74c-2.36,0-6.79.29-8.98-.51-1.97-.72-3.04-3.36-1.66-5.21Z" />
              <path d="M104.28,40.31c0-13.2.21-27.16-.02-40.3h-26.5s.08,112.06.08,112.06h26.46s0-13.49,0-13.49v-37.96s13.14,0,13.14,0c0-6.58.13-13.77-.03-20.31h-13.13Z" />
              <path d="M229.44,57.96v-11.65s-69.14.03-69.14.03h-26.04c-4.97,0-10.18.08-15.13-.05-.17,1.14-.11,5.42-.09,6.84.07,3.49-.08,7.29.03,10.75h73.16c12.14,0,25.02-.23,37.12,0,.17-1.25.09-4.49.09-5.92Z" />
              <path d="M302.18,25.64c.09-7.92-.15-16.53.03-24.45l-23.2-.02v26.03c-.02,15.14.43,31.14-5.33,45.34-1.03-2.79-2.12-5.7-2.81-8.61-2.81-11.99-2.56-24.74-2.56-36.97V1.17h-23.1c-.1,8.49.02,17-.02,25.5-.06,14.59.64,29.94-4.73,43.74-1.4,3.6-3.51,7.35-6.83,9.34v26c7.81-1.62,14.19-7.01,18.55-13.78,1.8-2.84,3.32-5.86,4.54-9.01,3.79,9.98,7.99,17,16.96,22.87,9.25-6.1,12.93-12.62,16.94-22.84,3.9,9.3,9.3,17.56,18.78,21.46,1.4.58,2.86,1.01,4.34,1.28v-14.7s.02-11.31.02-11.31c-12.69-8-11.75-40.41-11.59-54.08Z" />
              <path d="M449.09,63.45c-4.56-.66-8.93-.47-13.52-.47h-19.38s-20.14,0-20.14,0c-3.18,0-7.58-.24-10.64.09-7.23.88-12.78,2.26-17.6,8.5-4.33,5.56-4.99,13.42-4.32,20.32.55,5.68,3.26,11.51,7.7,15,7.07,5.56,14.41,5.14,22.75,5.14h38.77c4.03,0,9.16.15,13.13-.09,15.49-1.43,23.16-11.3,22.03-27.34-.83-11.67-7.63-19.54-18.8-21.16ZM436.8,93.28c-1.11.13-4.14.06-5.38.06h-10.85s-16.15,0-16.15,0c-2.89,0-5.77.02-8.67-.03-2.28,0-4.74-1.08-5.28-3.66-.84-4.05,0-6.77,4.02-7.86,1.51-.16,4.29-.08,5.87-.08h10.35s15.96,0,15.96,0c2.89,0,5.76-.02,8.67.03,2.3-.01,4.83.88,5.37,3.56.8,3.92.04,6.88-3.92,7.98Z" />
              <path d="M368.47,56.23c.45.15.87.48,1.32.61,2.16.18,4.38.36,6.54.37h52.31s0-9.85,0-9.85v-30.62c0-4.66.2-10.99-.02-15.53h-25.01c0,3.52-.03,7.1.01,10.6h-17.58c-.02-3.54-.02-7.06.01-10.58h-25.39s0,29.45,0,29.45c0,1.8,0,3.57,0,5.43-.03,7.8-1.08,17.12,7.81,20.11ZM386.11,29.02c5.43-.17,11.87-.01,17.37-.01.07,3.15.16,7.46,0,10.55-.64.24-16.32.23-17.17-.04-.47-1.41-.25-8.7-.21-10.5Z" />
              <path d="M321.13,0v36.67s-14.18,0-14.18,0v20.42s14.17,0,14.17,0v54.91s10.87,0,10.87,0h13.18s-.02-111.98-.02-111.98c-7.98-.03-16.07.09-24.03-.03Z" />
              <path d="M478.78,18.49c-.77-.64-11.42-.31-13.3-.36V.01s-26.33,0-26.33,0c-.18,19.36.21,38.94-.07,58.29h26.38s0-14.6,0-14.6v-5.36s13.41.04,13.41.04v-13.36c0-1.44.11-5.35-.08-6.52Z" />
            </svg>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/mix/puppy-head.png"
              alt="약사 팍맹수"
              className="h-[44.2px] -ml-[5px] w-auto object-contain object-center mix-blend-multiply select-none shrink-0 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 group-active:scale-110 group-active:rotate-6"
            />
            </>
            )}
          </Link>
        </div>

        <div className="flex-1 min-h-0 basis-0 overflow-y-auto overflow-x-hidden overscroll-y-contain touch-pan-y relative [-webkit-overflow-scrolling:touch]">
          {children}
        </div>

        {toast && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 px-4 py-2.5 bg-black/85 text-white rounded-full text-[12px] font-medium z-50 shadow-md animate-pop flex items-center gap-1.5 whitespace-nowrap">
            <span>✨</span> {toast}
          </div>
        )}
      </div>
    </MixToastContext.Provider>
  );
}
