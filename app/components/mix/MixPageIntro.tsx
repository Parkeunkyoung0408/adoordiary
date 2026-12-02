import type { ReactNode } from "react";
import { platform } from "@platform";

export default function MixPageIntro({
  step,
  stepAction,
}: {
  step?: string;
  stepAction?: ReactNode;
}) {
  return (
    <div className="text-center pt-1 pb-2">
      <p className="text-[10px] tracking-[0.18em] text-[var(--text-muted)] uppercase">{platform.brand.eyebrow}</p>
      <h1 className="text-[20px] font-extrabold mt-1 leading-snug text-[var(--text-main)]">{platform.brand.title}</h1>
      {step &&
        (stepAction ? (
          <div className="flex items-center justify-center gap-2 mt-1">
            <p className="text-[11px] font-bold text-[var(--text-muted)]">{step}</p>
            {stepAction}
          </div>
        ) : (
          <p className="text-[11px] font-bold text-[var(--text-muted)] mt-1">{step}</p>
        ))}
    </div>
  );
}