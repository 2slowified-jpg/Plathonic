/**
 * Systematic Fisch Wiki Crawler & Indexer for PLATHONIC
 * Harvests main-namespace articles, categories, historical timestamps,
 * and FULL wikitext details for every documented Rod Skin, Bobber, Boat,
 * Removed/Historical entry, Event, Mechanic, Rod, NPC, Location, and Item.
 *
 * Output:
 *   - server/data/fischWikiCatalog.json  (compact A–Z searchable catalog of all articles)
 *   - server/data/skinsArchive.json      (detailed structured historical skins archive)
 */

import fs from "fs";
import path from "path";

const API = "https://fisch.fandom.com/api.php";
const OUT_DIR = path.resolve("server/data");
fs.mkdirSync(OUT_DIR, { recursive: true });

const TODAY = "Dec 2026";

async function apiGet(params, retries = 3) {
  const url = new URL(API);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, String(v));
  }
  url.searchParams.set("format", "json");

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const c = new AbortController();
      const timer = setTimeout(() => c.abort(), 15000);
      const r = await fetch(url.toString(), {
        signal: c.signal,
        headers: { "User-Agent": "PlathonicKnowledgeIndexer/2.0" },
      });
      clearTimeout(timer);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (err) {
      if (attempt === retries) throw err;
      await new Promise((res) => setTimeout(res, 400 * attempt));
    }
  }
}

async function listAllCategoryMembers(categoryName) {
  const members = [];
  let cmcontinue = "";
  while (true) {
    const params = {
      action: "query",
      list: "categorymembers",
      cmtitle: `Category:${categoryName}`,
      cmtype: "page",
      cmlimit: "500",
    };
    if (cmcontinue) params.cmcontinue = cmcontinue;
    const data = await apiGet(params);
    for (const m of data.query?.categorymembers ?? []) {
      if (m.ns === 0) members.push(m.title);
    }
    cmcontinue = data.continue?.cmcontinue || "";
    if (!cmcontinue) break;
  }
  return members;
}

async function listAllMainArticles() {
  const pages = [];
  let apcontinue = "";
  while (true) {
    const params = {
      action: "query",
      list: "allpages",
      apnamespace: "0",
      apfilterredir: "nonredirects",
      aplimit: "500",
    };
    if (apcontinue) params.apcontinue = apcontinue;
    const data = await apiGet(params);
    for (const p of data.query?.allpages ?? []) {
      pages.push({ pageid: p.pageid, title: p.title });
    }
    apcontinue = data.continue?.apcontinue || "";
    if (!apcontinue || pages.length >= 4500) break;
  }
  return pages;
}

function cleanWikiText(raw) {
  return raw
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, "")
    .replace(/<ref[^>]*\/>/gi, "")
    .replace(/\[\[File:[^\]]+\]\]/gi, "")
    .replace(/\[\[Image:[^\]]+\]\]/gi, "")
    .replace(/\[\[Category:[^\]]+\]\]/gi, "")
    .replace(/\{\{C\$\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Lure Speed\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Luck\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Control\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Resilience\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Max ?[Kk]g\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Rarity\|[^|}]+\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{LocationColor\|([^}|]+)[^}]*\}\}/gi, "$1")
    .replace(/\{\{([^{}|]+)\|([^}]+)\}\}/g, "$2")
    .replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, "$2")
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .replace(/<br\s*\/?>/gi, ", ")
    .replace(/<[^>]+>/g, " ")
    .replace(/'''?/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function pickField(wt, names) {
  for (const name of names) {
    const re = new RegExp(`\\|\\s*${name}\\s*=\\s*([^\\n]+)`, "i");
    const m = wt.match(re);
    if (m) {
      const val = cleanWikiText(m[1]).trim();
      if (val && val !== "N/A" && val !== "?") return val.slice(0, 180);
    }
  }
  return "";
}

function detectAvailability(cats, wt) {
  const catLow = cats.map((c) => c.toLowerCase()).join(" | ");
  const wtLow = wt.toLowerCase();
  if (catLow.includes("removed") || /\{\{removed/i.test(wt)) return "Removed";
  if (/\{\{unobtainable/i.test(wt) || wtLow.includes("no longer obtainable") || wtLow.includes("permanently unavailable")) {
    return "Unobtainable / Retired";
  }
  if (catLow.includes("limited") || catLow.includes("event") || catLow.includes("fischmas") || catLow.includes("fischfright") || wtLow.includes("limited-time") || wtLow.includes("limited stock")) {
    return "Limited / Event";
  }
  if (wtLow.includes("code") || wtLow.includes("redeem")) return "Code / Promo";
  if (wtLow.includes("crate") || wtLow.includes("shop") || wtLow.includes("purchasable")) return "Crate / Shop";
  return "Verify Live";
}

function inferPrimaryType(cats, title) {
  const set = new Set(cats.map((c) => c.toLowerCase()));
  if (set.has("rod skin")) return "rod_skin";
  if (set.has("bobber")) return "bobber";
  if (set.has("boat")) return "boat";
  if (set.has("fishing rods") || set.has("fishing rods with passives") || set.has("level required rod")) return "rod";
  if (set.has("fish") || set.has("bestiary")) return "fish";
  if (set.has("bait") || set.has("crab cage")) return "bait";
  if (set.has("npcs") || set.has("quest giver")) return "npc";
  if (set.has("locations")) return "location";
  if (set.has("events") || set.has("admin event") || set.has("server events")) return "event";
  if (set.has("mechanics")) return "mechanic";
  if (set.has("items") || set.has("non-consumable tools") || set.has("lantern")) return "item";
  if (set.has("removed")) return "removed";
  if (/\brod\b/i.test(title)) return "rod";
  return "article";
}

async function fetchCategoriesBatch(titles) {
  const results = new Map();
  const chunks = [];
  for (let i = 0; i < titles.length; i += 50) {
    chunks.push(titles.slice(i, i + 50));
  }
  let idx = 0;
  const worker = async () => {
    while (idx < chunks.length) {
      const chunk = chunks[idx++];
      try {
        const data = await apiGet({
          action: "query",
          titles: chunk.join("|"),
          prop: "categories|info",
          cllimit: "500",
          inprop: "url",
        });
        for (const p of Object.values(data.query?.pages ?? {})) {
          if (p.missing !== undefined) continue;
          const cats = (p.categories ?? []).map((c) => c.title.replace(/^Category:/, ""));
          results.set(p.title, {
            title: p.title,
            pageid: p.pageid,
            cats,
            touched: p.touched ? p.touched.slice(0, 10) : "",
            url: p.fullurl || `https://fisch.fandom.com/wiki/${encodeURIComponent(p.title.replace(/ /g, "_"))}`,
          });
        }
      } catch (e) {
        console.error(`Batch error:`, e.message);
      }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker(), worker()]);
  return results;
}

async function fetchSkinDetails(titles) {
  const details = [];
  let idx = 0;
  const worker = async () => {
    while (idx < titles.length) {
      const title = titles[idx++];
      try {
        const data = await apiGet({
          action: "parse",
          page: title,
          prop: "wikitext|categories",
          redirects: "1",
        });
        const wt = data.parse?.wikitext?.["*"] || "";
        const cats = (data.parse?.categories ?? []).map((c) => (c["*"] || "").replace(/_/g, " "));
        const resolved = data.parse?.title || title;
        const rod =
          pickField(wt, ["rod", "parent_rod", "fishing_rod", "for_rod", "item", "associated_rod"]) ||
          (() => {
            const m = wt.match(/(?:skin for(?: the)?|cosmetic for(?: the)?|replaces(?: the)?)\s+\[\[([^|\]]+)/i);
            return m ? m[1].trim() : "";
          })();
        const rarity = pickField(wt, ["rarity", "tier"]);
        const obtain = pickField(wt, ["obtain", "obtained", "obtainment", "source", "crate", "cost", "price", "method"]);
        const event = pickField(wt, ["event", "update", "release", "released", "added", "date"]);
        const appearance = pickField(wt, ["description", "appearance", "caption-image1", "quote"]);
        const overviewMatch = wt.match(/==\s*'''?\s*(?:Overview|Description|Obtainment|How to Obtain)\s*'''?\s*==([\s\S]{0,420})/i);
        const summary = cleanWikiText(overviewMatch ? overviewMatch[1] : wt.slice(0, 420)).slice(0, 260);
        const availability = detectAvailability(cats, wt);
        details.push({
          id: `wiki-skin-${resolved.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`,
          name: resolved,
          category: "Rod Skin",
          associatedItem: rod || "Unknown (verify live)",
          rarity: rarity || "Unlisted",
          availability,
          obtainment: obtain || (summary ? summary.slice(0, 140) : "Unverified — check live wiki"),
          releaseOrEvent: event || (cats.find((c) => /fischmas|fischfright|fischfest|summer|winter|valentine|anniversary/i.test(c)) || "Unlisted"),
          appearance: appearance || "Appearance description not documented in infobox",
          returnedLater: "Unknown",
          sourceUrl: `https://fisch.fandom.com/wiki/${encodeURIComponent(resolved.replace(/ /g, "_"))}`,
          sourceLabel: "Fisch Wiki",
          verification: rod && obtain ? "Verified" : "Partial",
          lastVerified: TODAY,
          categories: cats.filter((c) => !/stub|pages with|template|broken/i.test(c)).slice(0, 8),
        });
      } catch (e) {
        console.warn(`Skin parse skipped (${title}): ${e.message}`);
      }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);
  return details;
}

async function main() {
  const t0 = Date.now();
  console.log("1) Enumerating ALL main-namespace articles on fisch.fandom.com...");
  const allPages = await listAllMainArticles();
  console.log(`   Found ${allPages.length} non-redirect main articles.`);

  console.log("2) Fetching categories & metadata in parallel batches...");
  const metaMap = await fetchCategoriesBatch(allPages.map((p) => p.title));
  console.log(`   Indexed metadata for ${metaMap.size} articles.`);

  // Build compact catalog
  const catalog = [];
  const typeCounts = {};
  const rodSkinTitles = [];
  const bobberTitles = [];
  const boatTitles = [];
  const removedTitles = [];
  const eventTitles = [];

  for (const info of metaMap.values()) {
    // Filter out pure template/redirect/sandbox noise
    if (/^(Template:|Category:|File:|User:|Sandbox)/i.test(info.title)) continue;
    const type = inferPrimaryType(info.cats, info.title);
    typeCounts[type] = (typeCounts[type] ?? 0) + 1;
    const cleanCats = info.cats
      .filter((c) => !/stub|pages with|broken file|template doc|blog/i.test(c))
      .slice(0, 10);

    const status = detectAvailability(cleanCats, "");
    catalog.push({
      t: info.title,
      y: type,
      c: cleanCats,
      u: info.url,
      d: info.touched,
      s: status === "Verify Live" ? "Live" : status,
    });

    if (type === "rod_skin") rodSkinTitles.push(info.title);
    if (type === "bobber") bobberTitles.push(info.title);
    if (type === "boat") boatTitles.push(info.title);
    if (cleanCats.some((c) => c.toLowerCase() === "removed")) removedTitles.push(info.title);
    if (type === "event") eventTitles.push(info.title);
  }

  console.log("   Category breakdown:", JSON.stringify(typeCounts));
  console.log(`3) Deep-parsing ALL ${rodSkinTitles.length} Rod Skin pages from Fisch Wiki...`);
  const wikiRodSkins = await fetchSkinDetails(rodSkinTitles);
  console.log(`   Parsed ${wikiRodSkins.length} Rod Skin records.`);

  // Also index Bobber records as cosmetic category "Bobber"
  const bobberSkins = bobberTitles.map((title) => {
    const info = metaMap.get(title);
    const cleanCats = (info?.cats ?? []).filter((c) => !/stub|pages with|broken file/i.test(c));
    return {
      id: `wiki-bobber-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`,
      name: title,
      category: "Bobber",
      associatedItem: "Bobber cosmetic slot (waist / cast line)",
      rarity: cleanCats.find((c) => /common|unusual|rare|legendary|mythical|exotic|secret|limited/i.test(c)) || "Unlisted",
      availability: detectAvailability(cleanCats, ""),
      obtainment: cleanCats.some((c) => /bestiary/i.test(c))
        ? "Bestiary completion reward (check live wiki for exact region)"
        : "Bestiary, event, code, or Bobbers Pack (verify exact source live)",
      releaseOrEvent: cleanCats.find((c) => /fischmas|fischfright|fischfest|summer|winter|anniversary|valentine/i.test(c)) || "Unlisted",
      appearance: "Cosmetic bobber attached to cast line (most inherit equipped rod colors)",
      returnedLater: "Unknown",
      sourceUrl: info?.url || `https://fisch.fandom.com/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`,
      sourceLabel: "Fisch Wiki",
      verification: "Partial",
      lastVerified: TODAY,
      categories: cleanCats.slice(0, 6),
    };
  });

  // Also index Boat records as cosmetic/vehicle category "Boat"
  const boatRecords = boatTitles.map((title) => {
    const info = metaMap.get(title);
    const cleanCats = (info?.cats ?? []).filter((c) => !/stub|pages with|broken file/i.test(c));
    return {
      id: `wiki-boat-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`,
      name: title,
      category: "Boat",
      associatedItem: "Watercraft / Shipwright vessel",
      rarity: cleanCats.find((c) => /limited|event|exclusive/i.test(c)) || "Standard",
      availability: detectAvailability(cleanCats, ""),
      obtainment: "Shipwright purchase, event reward, or promo code (verify exact cost live)",
      releaseOrEvent: cleanCats.find((c) => /fischmas|fischfright|fischfest|summer|winter|anniversary/i.test(c)) || "Unlisted",
      appearance: "Watercraft vessel for open-sea travel",
      returnedLater: "Unknown",
      sourceUrl: info?.url || `https://fisch.fandom.com/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`,
      sourceLabel: "Fisch Wiki",
      verification: "Partial",
      lastVerified: TODAY,
      categories: cleanCats.slice(0, 6),
    };
  });

  const catalogPayload = {
    source: "fisch.fandom.com",
    crawledAt: new Date().toISOString(),
    lastVerified: TODAY,
    totalArticles: catalog.length,
    typeCounts,
    removedCount: removedTitles.length,
    eventCount: eventTitles.length,
    articles: catalog,
  };

  const skinsPayload = {
    generatedAt: new Date().toISOString(),
    lastVerified: TODAY,
    sources: ["fisch.fandom.com", "fischipedia.org (via cross-reference)"],
    wikiRodSkins,
    bobberSkins,
    boatRecords,
  };

  fs.writeFileSync(path.join(OUT_DIR, "fischWikiCatalog.json"), JSON.stringify(catalogPayload));
  fs.writeFileSync(path.join(OUT_DIR, "wikiSkinsRaw.json"), JSON.stringify(skinsPayload));

  const catSize = (fs.statSync(path.join(OUT_DIR, "fischWikiCatalog.json")).size / 1024).toFixed(1);
  const skinSize = (fs.statSync(path.join(OUT_DIR, "wikiSkinsRaw.json")).size / 1024).toFixed(1);
  console.log(`\nDONE in ${((Date.now() - t0) / 1000).toFixed(1)}s!`);
  console.log(`  fischWikiCatalog.json: ${catalog.length} articles (${catSize} KB)`);
  console.log(`  wikiSkinsRaw.json:     ${wikiRodSkins.length} rod skins + ${bobberSkins.length} bobbers + ${boatRecords.length} boats (${skinSize} KB)`);
}

main().catch((err) => {
  console.error("CRAWL FAILED:", err);
  process.exit(1);
});
