import type { MetadataRoute } from "next";
import { ENV_CONSTANTS } from "@/shared/constants/env.constants";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: `${ENV_CONSTANTS.SITE_URL}/sitemap.xml`,
  };
}
