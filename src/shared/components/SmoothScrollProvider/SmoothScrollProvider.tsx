"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import type { ReactNode } from "react";
import Lenis from "lenis";
import { MotionConfig, motion } from "motion/react";
import { usePathname } from "next/navigation";
import { MOTION_CONSTANTS } from "@/shared/constants/motion.constants";

export interface SmoothScrollContextValue {
  readonly scrollToTop: (options?: { readonly immediate?: boolean }) => void;
  readonly stopScroll: () => void;
  readonly startScroll: () => void;
}

const SmoothScrollContext = createContext<SmoothScrollContextValue>({
  scrollToTop: () => {
    if (typeof window !== "undefined" && typeof window.scrollTo === "function") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  },
  stopScroll: () => {},
  startScroll: () => {},
});

export const useSmoothScroll = (): SmoothScrollContextValue =>
  useContext(SmoothScrollContext);

export interface SmoothScrollProviderProps {
  children: ReactNode;
}

const shouldEnableDesktopLenis = (): boolean => {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const isTouchPointer = window.matchMedia("(pointer: coarse)").matches;

  return !prefersReducedMotion && !isTouchPointer;
};

export function SmoothScrollProvider({ children }: SmoothScrollProviderProps) {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (!shouldEnableDesktopLenis()) {
      return undefined;
    }

    const lenis = new Lenis({
      lerp: MOTION_CONSTANTS.LENIS.LERP,
      wheelMultiplier: MOTION_CONSTANTS.LENIS.WHEEL_MULTIPLIER,
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    let rafId = 0;
    const onRaf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(onRaf);
    };
    rafId = window.requestAnimationFrame(onRaf);

    const handleAnchorClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!anchor) {
        return;
      }

      const href = anchor.getAttribute("href");
      if (!href || href.length <= 1) {
        return;
      }

      const destination = document.getElementById(href.slice(1));
      if (!destination) {
        return;
      }

      event.preventDefault();
      lenis.scrollTo(destination, {
        duration: MOTION_CONSTANTS.LENIS.ANCHOR_DURATION,
        offset: MOTION_CONSTANTS.LENIS.HEADER_OFFSET,
      });
    };

    document.addEventListener("click", handleAnchorClick);

    return () => {
      document.removeEventListener("click", handleAnchorClick);
      window.cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else if (
      typeof window !== "undefined" &&
      typeof window.scrollTo === "function"
    ) {
      window.scrollTo(0, 0);
    }
  }, [pathname]);

  const scrollToTop = useCallback(
    (options?: { readonly immediate?: boolean }) => {
      if (lenisRef.current) {
        lenisRef.current.scrollTo(0, {
          duration: options?.immediate
            ? 0
            : MOTION_CONSTANTS.LENIS.ANCHOR_DURATION,
          immediate: options?.immediate ?? false,
        });
        return;
      }

      if (
        typeof window !== "undefined" &&
        typeof window.scrollTo === "function"
      ) {
        window.scrollTo({
          top: 0,
          behavior: options?.immediate ? "auto" : "smooth",
        });
      }
    },
    [],
  );

  const stopScroll = useCallback(() => {
    lenisRef.current?.stop();
  }, []);

  const startScroll = useCallback(() => {
    lenisRef.current?.start();
  }, []);

  const contextValue = useMemo<SmoothScrollContextValue>(
    () => ({ scrollToTop, stopScroll, startScroll }),
    [scrollToTop, stopScroll, startScroll],
  );

  return (
    <SmoothScrollContext.Provider value={contextValue}>
      <MotionConfig reducedMotion="user">
        <motion.div
          key={pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{
            duration: MOTION_CONSTANTS.DURATION.FAST,
            ease: MOTION_CONSTANTS.EASE,
          }}
          className="flex flex-1 flex-col"
        >
          {children}
        </motion.div>
      </MotionConfig>
    </SmoothScrollContext.Provider>
  );
}
