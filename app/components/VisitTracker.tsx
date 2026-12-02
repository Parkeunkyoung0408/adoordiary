"use client";

import { useEffect } from "react";
import { trackVisitOnce } from "@/lib/analytics";

export default function VisitTracker() {
  useEffect(() => {
    trackVisitOnce();
  }, []);
  return null;
}
