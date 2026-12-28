export const MOTION_CONSTANTS = {
  EASE: [0.22, 1, 0.36, 1] as const,
  DURATION: {
    FAST: 0.25,
    BASE: 0.5,
    SLOW: 0.8,
  },
  REVEAL: {
    OFFSET_Y: 10,
    VIEWPORT_AMOUNT: 0.15,
  },
  LENIS: {
    LERP: 0.08,
    WHEEL_MULTIPLIER: 0.85,
    ANCHOR_DURATION: 1.2,
    HEADER_OFFSET: -72,
  },
} as const;
