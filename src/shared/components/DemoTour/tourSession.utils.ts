export const DEMO_TOUR_SESSION_KEY = "paliwanag.tour";

export interface DemoTourSessionState {
  readonly active: boolean;
  readonly step: number;
}

const isSessionStorageAvailable = (): boolean =>
  typeof window !== "undefined" && typeof window.sessionStorage !== "undefined";

export const readDemoTourSession = (): DemoTourSessionState | null => {
  if (!isSessionStorageAvailable()) {
    return null;
  }

  try {
    const raw = window.sessionStorage.getItem(DEMO_TOUR_SESSION_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<DemoTourSessionState>;
    if (typeof parsed.active !== "boolean") {
      return null;
    }
    return {
      active: parsed.active,
      step: typeof parsed.step === "number" && parsed.step >= 0 ? parsed.step : 0,
    };
  } catch {
    return null;
  }
};

export const startDemoTourSession = (step = 0): void => {
  if (!isSessionStorageAvailable()) {
    return;
  }
  try {
    window.sessionStorage.setItem(
      DEMO_TOUR_SESSION_KEY,
      JSON.stringify({ active: true, step }),
    );
  } catch {
    // Ignore storage quota errors
  }
};

export const updateDemoTourStep = (step: number): void => {
  if (!isSessionStorageAvailable()) {
    return;
  }
  const current = readDemoTourSession();
  if (!current?.active) {
    return;
  }
  try {
    window.sessionStorage.setItem(
      DEMO_TOUR_SESSION_KEY,
      JSON.stringify({ active: true, step }),
    );
  } catch {
    // Ignore storage quota errors
  }
};

export const clearDemoTourSession = (): void => {
  if (!isSessionStorageAvailable()) {
    return;
  }
  try {
    window.sessionStorage.removeItem(DEMO_TOUR_SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
};
