import type { MetadataRoute } from "next";
import { ENV_CONSTANTS } from "@/shared/constants/env.constants";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    {
      url: `${ENV_CONSTANTS.SITE_URL}/`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${ENV_CONSTANTS.SITE_URL}/files`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${ENV_CONSTANTS.SITE_URL}/key`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${ENV_CONSTANTS.SITE_URL}/notes`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    },
  ];
}
