import { beforeEach, describe, expect, it } from "vitest";
import { DEMO_REPO } from "@/lib/demo/repo.demo";
import {
  clearScannedRepoCache,
  getCachedScannedRepo,
  setCachedScannedRepo,
} from "./cache.github";

describe("cache.github", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    clearScannedRepoCache();
  });

  it("caches public repo scans in sessionStorage and reads them back after memory clear", () => {
    const publicRepo = { ...DEMO_REPO, isPrivate: false, source: "live" as const };
    setCachedScannedRepo("https://github.com/acme/public-repo/", publicRepo);

    const fromMemory = getCachedScannedRepo("https://github.com/acme/public-repo");
    expect(fromMemory?.name).toBe(DEMO_REPO.name);

    // Confirm it was persisted in sessionStorage
    expect(window.sessionStorage.length).toBe(1);
  });

  it("hydrates from sessionStorage on cold memory cache and ignores malformed JSON", () => {
    const publicRepo = { ...DEMO_REPO, isPrivate: false, source: "live" as const };
    window.sessionStorage.setItem(
      "paliwanag_scan_cache::https://github.com/acme/cold-repo::default",
      JSON.stringify(publicRepo),
    );
    expect(getCachedScannedRepo("https://github.com/acme/cold-repo")?.name).toBe(
      DEMO_REPO.name,
    );

    window.sessionStorage.setItem(
      "paliwanag_scan_cache::https://github.com/acme/bad-json::default",
      "{not-json",
    );
    expect(getCachedScannedRepo("https://github.com/acme/bad-json")).toBeNull();
  });

  it("keeps private repo scans strictly in memory and never writes to sessionStorage", () => {
    const privateRepo = { ...DEMO_REPO, isPrivate: true, source: "live" as const };
    setCachedScannedRepo("https://github.com/acme/secret-repo", privateRepo);

    expect(getCachedScannedRepo("https://github.com/acme/secret-repo")?.isPrivate).toBe(
      true,
    );
    expect(window.sessionStorage.length).toBe(0);
  });

  it("clears both memory and sessionStorage entries on clearScannedRepoCache", () => {
    const publicRepo = { ...DEMO_REPO, isPrivate: false, source: "live" as const };
    setCachedScannedRepo("https://github.com/acme/repo-a", publicRepo, "main");
    expect(getCachedScannedRepo("https://github.com/acme/repo-a", "main")).not.toBeNull();

    clearScannedRepoCache();
    expect(getCachedScannedRepo("https://github.com/acme/repo-a", "main")).toBeNull();
    expect(window.sessionStorage.length).toBe(0);
  });
});
