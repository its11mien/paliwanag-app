const RAW_SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://paliwanag.dev";

export const ENV_CONSTANTS = {
  SITE_URL: RAW_SITE_URL.replace(/\/+$/, ""),
} as const;
