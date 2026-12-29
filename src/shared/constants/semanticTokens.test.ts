import { describe, expect, it } from "vitest";

const hexToRgb = (hex: string): [number, number, number] => {
  const clean = hex.replace("#", "");
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
};

const blendRgbaOver = (
  fgHex: string,
  alpha: number,
  bgHex: string,
): [number, number, number] => {
  const fg = hexToRgb(fgHex);
  const bg = hexToRgb(bgHex);
  return [
    Math.round(fg[0] * alpha + bg[0] * (1 - alpha)),
    Math.round(fg[1] * alpha + bg[1] * (1 - alpha)),
    Math.round(fg[2] * alpha + bg[2] * (1 - alpha)),
  ];
};

const relativeLuminance = ([r, g, b]: [number, number, number]): number => {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
};

const contrastRatio = (
  fg: [number, number, number],
  bg: [number, number, number],
): number => {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
};

describe("semantic color token WCAG contrast", () => {
  it("meets >= 4.5:1 for dark neutrals and semantic labels, and >= 3:1 for icons/rules", () => {
    const darkSurface1 = "#131918";
    const darkSurface2 = "#1A2220";

    // Dark neutrals on panel surface
    expect(contrastRatio(hexToRgb("#E7ECEA"), hexToRgb(darkSurface1))).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(hexToRgb("#A8B3AF"), hexToRgb(darkSurface1))).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(hexToRgb("#8A9692"), hexToRgb(darkSurface1))).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(hexToRgb("#E7ECEA"), hexToRgb(darkSurface2))).toBeGreaterThanOrEqual(4.5);

    const darkRoles = [
      { name: "blue", rule: "#60A5FA", label: "#93C5FD", tintAlpha: 0.08 },
      { name: "emerald", rule: "#34D399", label: "#6EE7B7", tintAlpha: 0.08 },
      { name: "amber", rule: "#FBBF24", label: "#FCD34D", tintAlpha: 0.08 },
      { name: "red", rule: "#F87171", label: "#FCA5A5", tintAlpha: 0.1 },
      { name: "violet", rule: "#A78BFA", label: "#C4B5FD", tintAlpha: 0.08 },
    ];

    for (const role of darkRoles) {
      const tintedBg = blendRgbaOver(role.rule, role.tintAlpha, darkSurface1);
      expect(
        contrastRatio(hexToRgb(role.label), tintedBg),
        `dark ${role.name} label on tint`,
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(hexToRgb(role.rule), hexToRgb(darkSurface1)),
        `dark ${role.name} rule/icon on surface`,
      ).toBeGreaterThanOrEqual(3.0);
    }
  });

  it("meets >= 4.5:1 for light semantic labels on tinted paper and >= 3:1 for icons/rules", () => {
    const lightPanel = "#FBFAF6";

    const lightRoles = [
      { name: "blue", text: "#1D4ED8", tintHex: "#2563EB", tintAlpha: 0.08 },
      { name: "emerald", text: "#065F46", tintHex: "#047857", tintAlpha: 0.08 },
      { name: "amber", text: "#92400E", tintHex: "#B45309", tintAlpha: 0.1 },
      { name: "red", text: "#B91C1C", tintHex: "#B91C1C", tintAlpha: 0.08 },
      { name: "violet", text: "#6D28D9", tintHex: "#6D28D9", tintAlpha: 0.08 },
    ];

    for (const role of lightRoles) {
      const tintedBg = blendRgbaOver(role.tintHex, role.tintAlpha, lightPanel);
      expect(
        contrastRatio(hexToRgb(role.text), tintedBg),
        `light ${role.name} label on tint`,
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(hexToRgb(role.text), hexToRgb(lightPanel)),
        `light ${role.name} rule/icon on panel`,
      ).toBeGreaterThanOrEqual(3.0);
    }
  });
});
