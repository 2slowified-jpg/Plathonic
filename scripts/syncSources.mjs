import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const DATA_DIR = path.join(ROOT, "server", "data");
const STATE_PATH = path.join(DATA_DIR, "sourceSyncState.json");
const DELTA_PATH = path.join(DATA_DIR, "fandomDeltaCatalog.json");
const BASE_CATALOG_PATH = path.join(DATA_DIR, "fischWikiCatalog.json");

// Strict allowlist of public read-only API endpoints (no arbitrary URL fetching)
const ALLOWED_ENDPOINTS = {
  fandomStats:
    "https://fisch.fandom.com/api.php?action=query&meta=siteinfo&siprop=statistics&format=json",
  fandomRecentChanges:
    "https://fisch.fandom.com/api.php?action=query&list=recentchanges&rclimit=50&rcnamespace=0&rcprop=title|timestamp|type|comment&format=json",
  robloxGame: "https://games.roblox.com/v1/games?universeIds=5750914919",
  robloxGroup: "https://groups.roblox.com/v1/groups/7381705",
  trelloMeta:
    "https://trello.com/b/k8WMQFb3.json?fields=name,dateLastActivity,url&lists=open&list_fields=name&cards=none",
  discordMain:
    "https://discord.com/api/v9/invites/fisch?with_counts=true",
};

function readJson(filePath, fallback) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

async function fetchJsonSafe(url, timeoutMs = 8000) {
  const res = await fetch(url, {
    headers: { "User-Agent": "PLATHONIC-IncrementalSync/1.0" },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return res.json();
}

function detectWikiVandalism(wikitext = "") {
  return /\{\{[^}]*siber_guvenlik|lure_speed\s*=\s*[^|]*zzz%|luck\s*=\s*[^|]*zzz%|yusuf\s+ass/i.test(
    wikitext
  );
}

async function runSync() {
  const prevState = readJson(STATE_PATH, {
    lastRunAt: null,
    sources: {},
    flaggedVandalism: [],
  });
  const baseCatalog = readJson(BASE_CATALOG_PATH, { articles: [] });
  const existingTitles = new Set((baseCatalog.articles || []).map((a) => a.t.toLowerCase()));
  const deltaCatalog = readJson(DELTA_PATH, {
    updatedAt: null,
    articles: [],
    modifiedHistory: [],
  });
  const deltaMap = new Map((deltaCatalog.articles || []).map((a) => [a.t.toLowerCase(), a]));

  const nowIso = new Date().toISOString();
  const nextState = {
    lastRunAt: nowIso,
    mode: "on-demand (no hidden background daemon)",
    sources: { ...prevState.sources },
    flaggedVandalism: [],
    summary: {
      newArticlesFound: 0,
      modifiedTracked: 0,
      unchangedSkipped: 0,
      sourcesSucceeded: 0,
      sourcesFailed: 0,
    },
  };

  // 1. Fisch Wiki stats & incremental recentchanges diff
  try {
    const [statsData, rcData] = await Promise.all([
      fetchJsonSafe(ALLOWED_ENDPOINTS.fandomStats),
      fetchJsonSafe(ALLOWED_ENDPOINTS.fandomRecentChanges),
    ]);
    const stats = statsData?.query?.statistics || {};
    const changes = rcData?.query?.recentchanges || [];
    const lastRcTs = prevState.sources?.fischFandom?.lastRecentChangeTs || "";
    const newestTs = changes[0]?.timestamp || lastRcTs;

    const freshChanges = lastRcTs
      ? changes.filter((c) => c.timestamp > lastRcTs)
      : changes;

    const newTitles = [];
    const modTitles = [];
    for (const ch of freshChanges) {
      if (!ch?.title) continue;
      const key = ch.title.toLowerCase();
      if (!existingTitles.has(key) && !deltaMap.has(key) && ch.type === "new") {
        newTitles.push(ch.title);
        deltaMap.set(key, {
          t: ch.title,
          y: "article",
          c: ["Recent Wiki Addition"],
          u: `https://fisch.fandom.com/wiki/${encodeURIComponent(ch.title.replace(/\s+/g, "_"))}`,
          d: (ch.timestamp || nowIso).slice(0, 10),
          s: "Live (Unverified Delta)",
        });
        nextState.summary.newArticlesFound++;
      } else if (ch.type === "edit") {
        modTitles.push({ title: ch.title, ts: ch.timestamp, comment: ch.comment || "" });
        nextState.summary.modifiedTracked++;
      }
    }

    // Spot-check up to 5 modified titles for infobox vandalism
    const checkTitles = [...new Set(modTitles.slice(0, 5).map((m) => m.title))];
    if (checkTitles.length > 0) {
      try {
        const revUrl =
          "https://fisch.fandom.com/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&format=json&titles=" +
          encodeURIComponent(checkTitles.join("|"));
        const revData = await fetchJsonSafe(revUrl, 8000);
        for (const p of Object.values(revData?.query?.pages || {})) {
          const text = p?.revisions?.[0]?.slots?.main?.["*"] || "";
          if (detectWikiVandalism(text)) {
            nextState.flaggedVandalism.push({
              title: p.title,
              detectedAt: nowIso,
              reason: "Corrupted/placeholder infobox pattern detected",
            });
          }
        }
      } catch {
        // Non-fatal check
      }
    }

    nextState.sources.fischFandom = {
      status: "ok",
      articlesCount: stats.articles || null,
      pagesCount: stats.pages || null,
      lastRecentChangeTs: newestTs,
      newArticlesBatch: newTitles,
      checkedAt: nowIso,
    };
    deltaCatalog.updatedAt = nowIso;
    deltaCatalog.articles = [...deltaMap.values()];
    deltaCatalog.modifiedHistory = [
      ...modTitles.slice(0, 30),
      ...(deltaCatalog.modifiedHistory || []),
    ].slice(0, 120);
    nextState.summary.sourcesSucceeded++;
  } catch (err) {
    nextState.sources.fischFandom = { status: "error", error: err.message, checkedAt: nowIso };
    nextState.summary.sourcesFailed++;
  }

  // 2. Official Roblox Game API (skip unchanged metadata)
  try {
    const gameJson = await fetchJsonSafe(ALLOWED_ENDPOINTS.robloxGame);
    const g = gameJson?.data?.[0];
    const prevUpd = prevState.sources?.robloxGame?.updated;
    if (g && g.updated === prevUpd) nextState.summary.unchangedSkipped++;
    nextState.sources.robloxGame = {
      status: "ok",
      name: g?.name,
      updated: g?.updated,
      playing: g?.playing,
      visits: g?.visits,
      changed: Boolean(prevUpd && g?.updated !== prevUpd),
      checkedAt: nowIso,
    };
    nextState.summary.sourcesSucceeded++;
  } catch (err) {
    nextState.sources.robloxGame = { status: "error", error: err.message, checkedAt: nowIso };
    nextState.summary.sourcesFailed++;
  }

  // 3. Official Roblox Community Group
  try {
    const grp = await fetchJsonSafe(ALLOWED_ENDPOINTS.robloxGroup);
    nextState.sources.robloxGroup = {
      status: "ok",
      name: grp?.name,
      memberCount: grp?.memberCount,
      checkedAt: nowIso,
    };
    nextState.summary.sourcesSucceeded++;
  } catch (err) {
    nextState.sources.robloxGroup = { status: "error", error: err.message, checkedAt: nowIso };
    nextState.summary.sourcesFailed++;
  }

  // 4. Trello Legacy Board metadata (detect if ever reactivated)
  try {
    const tr = await fetchJsonSafe(ALLOWED_ENDPOINTS.trelloMeta);
    const prevAct = prevState.sources?.trelloLegacy?.dateLastActivity;
    if (prevAct && tr?.dateLastActivity === prevAct) nextState.summary.unchangedSkipped++;
    nextState.sources.trelloLegacy = {
      status: "ok",
      name: tr?.name,
      dateLastActivity: tr?.dateLastActivity,
      outdated: tr?.dateLastActivity < "2026-01-01",
      checkedAt: nowIso,
    };
    nextState.summary.sourcesSucceeded++;
  } catch (err) {
    nextState.sources.trelloLegacy = { status: "error", error: err.message, checkedAt: nowIso };
    nextState.summary.sourcesFailed++;
  }

  // 5. Official Discord invite metadata
  try {
    const dc = await fetchJsonSafe(ALLOWED_ENDPOINTS.discordMain);
    nextState.sources.discordMain = {
      status: "ok",
      guildName: dc?.guild?.name,
      members: dc?.approximate_member_count,
      online: dc?.approximate_presence_count,
      checkedAt: nowIso,
    };
    nextState.summary.sourcesSucceeded++;
  } catch (err) {
    nextState.sources.discordMain = { status: "error", error: err.message, checkedAt: nowIso };
    nextState.summary.sourcesFailed++;
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(STATE_PATH, JSON.stringify(nextState, null, 2));
  fs.writeFileSync(DELTA_PATH, JSON.stringify(deltaCatalog, null, 2));

  console.log(JSON.stringify(nextState, null, 2));
}

runSync().catch((err) => {
  console.error("Source sync failed:", err);
  process.exit(1);
});
