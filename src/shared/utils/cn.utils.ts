export type ClassValue = string | false | null | undefined;

export const cn = (...classes: ClassValue[]): string =>
  classes
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    .map((value) => value.trim())
    .join(" ");
