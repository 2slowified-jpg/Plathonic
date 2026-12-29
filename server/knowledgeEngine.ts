import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
  BAITS_DATA,
  ENCHANTMENTS_DATA,
  FARMING_SPOTS_DATA,
  FISH_DATA,
  LAST_VERIFIED_DATE,
  LOCATIONS_DATA,
  MUTATIONS_DATA,
  QUESTS_DATA,
  RODS_DATA,
  TOTEMS_DATA,
} from "../src/data/fischData.ts";
import {
  ENCHANTMENT_SYSTEM_RULES,
  FULL_ENCHANTMENTS_DATA,
  RELICS_ECOSYSTEM_DATA,
} from "../src/data/enchantmentsData.ts";
import {
  FRAGMENTS_AND_TRIALS_DATA,
  MASTERY_SYSTEM_OVERVIEW,
  ROD_MASTERIES_DATA,
} from "../src/data/masteryData.ts";
import {
  ACCESSORIES_AND_EQUIPMENT_DATA,
  COMPANIONS_DATA,
  FISCH_SYSTEMS_OVERVIEW,
  SHELLS_DATA,
} from "../src/data/accessoriesShellsData.ts";
import { EXPANDED_DEC2026_DATA } from "../src/data/expandedDec2026Data.ts";
import { FISCH_SOURCE_REGISTRY, SOURCE_PRIORITY_ORDER } from "../src/data/sourceRegistryData.ts";
import type { PlayerContext, RodEntry, SourceCitation } from "../src/types.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export type KnowledgeEntityType =
  | "rod"
  | "fish"
  | "bait"
  | "mutation"
  | "totem"
  | "enchant"
  | "relic"
  | "location"
  | "quest"
  | "mastery"
  | "challenge"
  | "accessory"
  | "shell"
  | "companion"
  | "system"
  | "event"
  | "lantern"
  | "codes"
  | "npc"
  | "farming"
  | "item"
  | "mechanic"
  | "guide"
  | "skin"
  | "skin_crate"
  | "boat"
  | "boat_skin"
  | "history";

export interface KnowledgeRecord {
  id: string;
  entityType: KnowledgeEntityType;
  name: string;
  aliases: string[];
  keywords: string[];
  summary: string;
  structuredText: string;
  relatedIds: string[];
  url: string;
  sourceLabel: string;
  domain: string;
  authority: "Official / Wiki" | "Guide Database" | "Community Source";
  lastVerified: string;
  verificationStatus?:
    | "Verified"
    | "Partially verified"
    | "Conflicting information"
    | "Unverified"
    | "Historical or unavailable";
  disagreementNote?: string;
  priority: number;
}

export interface WikiCatalogArticle {
  t: string; // Title
  y: string; // Primary type (rod, fish, bait, npc, location, rod_skin, bobber, boat, event, item, mechanic, removed, article)
  c: string[]; // Categories
  u: string; // URL
  d: string; // Last edited date (YYYY-MM-DD)
  s: string; // Status (Live, Limited / Event, Removed, Unobtainable / Retired)
}

export interface SkinArchiveRecord {
  id: string;
  name: string;
  category: "Rod Skin" | "Harpoon Gun Skin" | "Companion Skin" | "Bobber" | "Boat";
  associatedItem: string;
  rarity: string;
  availability: string;
  obtainment: string;
  releaseOrEvent: string;
  appearance: string;
  returnedLater?: string;
  sourceUrl: string;
  sourceLabel: string;
  verification: "Verified" | "Partial";
  lastVerified: string;
  categories?: string[];
}

export interface SkinCrateRecord {
  id: string;
  name: string;
  cost: string;
  source: string;
  availability: string;
  contents: string[];
  url: string;
}

export type RetrievalStatus =
  | "ok"
  | "ok_cached"
  | "greeting"
  | "off_topic"
  | "not_found"
  | "partial_network_error";

export type VerificationClass =
  | "verified"
  | "disputed"
  | "outdated"
  | "unverified"
  | "non_existent_confirmed"
  | "temporary_error"
  | "greeting"
  | "off_topic";

export type QueryMode = "fast" | "research" | "deep";
export type RoutingPath = "fast" | "research" | "conflict" | "complex";

export interface RetrievalResult {
  contextBlock: string;
  sources: SourceCitation[];
  matchedRecordIds: string[];
  matchedRecordNames: string[];
  matchedSkinNames: string[];
  matchedCatalogTitles: string[];
  livePagesFetched: string[];
  retrievalStatus: RetrievalStatus;
  verificationClass: VerificationClass;
  queryMode: QueryMode;
  routingPath: RoutingPath;
  retrievalMs: number;
  fastPathUsed: boolean;
  cacheHit: boolean;
  effectiveQuery: string;
  followUpExpanded: boolean;
  disagreementNotes: string[];
}

// ---------- Normalizers & Similarity ----------

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function singularize(word: string): string {
  if (word.length <= 3) return word;
  if (word.endsWith("ies") && word.length > 4) return `${word.slice(0, -3)}y`;
  if (word.endsWith("es") && (word.endsWith("shes") || word.endsWith("ches") || word.endsWith("xes"))) {
    return word.slice(0, -2);
  }
  if (word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

function bigrams(str: string): string[] {
  const s = ` ${str} `;
  const out: string[] = [];
  for (let i = 0; i < s.length - 1; i++) out.push(s.slice(i, i + 2));
  return out;
}

function diceSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) return 0;
  const bgA = bigrams(a);
  const bgB = bigrams(b);
  const counts = new Map<string, number>();
  for (const g of bgA) counts.set(g, (counts.get(g) ?? 0) + 1);
  let overlap = 0;
  for (const g of bgB) {
    const c = counts.get(g) ?? 0;
    if (c > 0) {
      overlap++;
      counts.set(g, c - 1);
    }
  }
  return (2 * overlap) / (bgA.length + bgB.length);
}

function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 3) return 99;
  const dp: number[] = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[b.length];
}

function getDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "fischipedia.org";
  }
}

function toWikiTitleCase(phrase: string): string {
  const minor = new Set(["of", "the", "in", "and", "to", "for", "a"]);
  return phrase
    .trim()
    .split(/\s+/)
    .map((w, idx) => {
      const low = w.toLowerCase();
      if (idx > 0 && minor.has(low)) return low;
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(" ");
}

// ---------- Load Persistent Crawled Archives (3,042 Articles + 343 Skins) ----------

interface CatalogFile {
  source: string;
  crawledAt: string;
  lastVerified: string;
  totalArticles: number;
  typeCounts: Record<string, number>;
  removedCount: number;
  eventCount: number;
  articles: WikiCatalogArticle[];
}

interface SkinsArchiveFile {
  generatedAt: string;
  lastVerified: string;
  totalSkinsAndCosmetics: number;
  countsByCategory: Record<string, number>;
  countsByAvailability: Record<string, number>;
  countsByVerification: Record<string, number>;
  skinCrates: SkinCrateRecord[];
  skins: SkinArchiveRecord[];
}

const DATA_DIR = path.resolve(__dirname, "./data");

let WIKI_CATALOG: CatalogFile = {
  source: "fisch.fandom.com",
  crawledAt: "",
  lastVerified: LAST_VERIFIED_DATE,
  totalArticles: 0,
  typeCounts: {},
  removedCount: 0,
  eventCount: 0,
  articles: [],
};

let SKINS_ARCHIVE: SkinsArchiveFile = {
  generatedAt: "",
  lastVerified: LAST_VERIFIED_DATE,
  totalSkinsAndCosmetics: 0,
  countsByCategory: {},
  countsByAvailability: {},
  countsByVerification: {},
  skinCrates: [],
  skins: [],
};

try {
  const catPath = path.join(DATA_DIR, "fischWikiCatalog.json");
  if (fs.existsSync(catPath)) {
    WIKI_CATALOG = JSON.parse(fs.readFileSync(catPath, "utf8")) as CatalogFile;
  }
} catch (err) {
  console.warn("Could not load fischWikiCatalog.json:", err);
}

// Merge incrementally discovered wiki delta articles without overwriting base history
let DELTA_ARTICLES_COUNT = 0;
try {
  const deltaPath = path.join(DATA_DIR, "fandomDeltaCatalog.json");
  if (fs.existsSync(deltaPath)) {
    const delta = JSON.parse(fs.readFileSync(deltaPath, "utf8")) as {
      articles?: WikiCatalogArticle[];
    };
    const seenTitles = new Set(WIKI_CATALOG.articles.map((a) => a.t.toLowerCase()));
    for (const art of delta.articles ?? []) {
      if (!art?.t || seenTitles.has(art.t.toLowerCase())) continue;
      seenTitles.add(art.t.toLowerCase());
      WIKI_CATALOG.articles.push(art);
      DELTA_ARTICLES_COUNT++;
    }
    WIKI_CATALOG.totalArticles = WIKI_CATALOG.articles.length;
  }
} catch (err) {
  console.warn("Could not load fandomDeltaCatalog.json:", err);
}

try {
  const skinPath = path.join(DATA_DIR, "skinsArchive.json");
  if (fs.existsSync(skinPath)) {
    SKINS_ARCHIVE = JSON.parse(fs.readFileSync(skinPath, "utf8")) as SkinsArchiveFile;
  }
} catch (err) {
  console.warn("Could not load skinsArchive.json:", err);
}

// Fast lookup maps for catalog & skins
const CATALOG_NORMALIZED = WIKI_CATALOG.articles.map((a) => ({
  article: a,
  normTitle: normalizeText(a.t),
  tokens: normalizeText(a.t)
    .split(" ")
    .filter((w) => w.length >= 2),
}));

const SKINS_BY_ROD = new Map<string, SkinArchiveRecord[]>();
for (const s of SKINS_ARCHIVE.skins) {
  if (s.associatedItem && !s.associatedItem.startsWith("Unknown")) {
    const key = normalizeText(s.associatedItem);
    let arr = SKINS_BY_ROD.get(key);
    if (!arr) {
      arr = [];
      SKINS_BY_ROD.set(key, arr);
    }
    arr.push(s);
  }
}

const REMOVED_ARTICLES = WIKI_CATALOG.articles.filter((a) =>
  a.c.some((c) => c.toLowerCase() === "removed")
);

export function searchSkinsArchive(opts: {
  q?: string;
  category?: string;
  availability?: string;
  limit?: number;
}) {
  const qNorm = normalizeText(opts.q || "");
  const catLow = (opts.category || "").toLowerCase();
  const availLow = (opts.availability || "").toLowerCase();
  const limit = Math.min(Math.max(opts.limit || 50, 1), 400);

  const filtered = SKINS_ARCHIVE.skins.filter((s) => {
    if (catLow && catLow !== "all" && s.category.toLowerCase() !== catLow) return false;
    if (availLow && availLow !== "all" && !s.availability.toLowerCase().includes(availLow)) return false;
    if (!qNorm) return true;
    const hay = normalizeText(
      `${s.name} ${s.associatedItem} ${s.category} ${s.rarity} ${s.obtainment} ${s.releaseOrEvent}`
    );
    return hay.includes(qNorm) || qNorm.split(" ").every((t) => hay.includes(t));
  });

  return {
    total: filtered.length,
    items: filtered.slice(0, limit),
    crates: !qNorm || qNorm.includes("crate") || qNorm.includes("case")
      ? SKINS_ARCHIVE.skinCrates
      : SKINS_ARCHIVE.skinCrates.filter((c) =>
          normalizeText(`${c.name} ${c.contents.join(" ")}`).includes(qNorm)
        ),
    meta: {
      totalSkinsAndCosmetics: SKINS_ARCHIVE.totalSkinsAndCosmetics,
      countsByCategory: SKINS_ARCHIVE.countsByCategory,
      countsByAvailability: SKINS_ARCHIVE.countsByAvailability,
      countsByVerification: SKINS_ARCHIVE.countsByVerification,
      lastVerified: SKINS_ARCHIVE.lastVerified,
    },
  };
}

export function searchWikiCatalog(query: string, typeFilter?: string, limit = 25) {
  const qNorm = normalizeText(query);
  const typeLow = (typeFilter || "").toLowerCase();
  const qTokens = qNorm.split(" ").filter((t) => t.length >= 2);
  if (!qNorm) {
    const base = typeLow && typeLow !== "all"
      ? typeLow === "removed"
        ? WIKI_CATALOG.articles.filter((a) =>
            a.c.some((c) => c.toLowerCase() === "removed")
          )
        : WIKI_CATALOG.articles.filter((a) => a.y === typeLow)
      : WIKI_CATALOG.articles;
    return { total: base.length, articles: base.slice(0, limit) };
  }

  const hits: Array<{ article: WikiCatalogArticle; score: number }> = [];
  for (const item of CATALOG_NORMALIZED) {
    if (typeLow && typeLow !== "all") {
      if (typeLow === "removed") {
        if (!item.article.c.some((c) => c.toLowerCase() === "removed")) continue;
      } else if (item.article.y !== typeLow) {
        continue;
      }
    }
    let score = 0;
    if (item.normTitle === qNorm) score += 200;
    else if (item.normTitle.startsWith(qNorm)) score += 120;
    else if (item.normTitle.includes(qNorm)) score += 80;
    const tokenHits = qTokens.filter((t) =>
      item.tokens.some((it) => it === t || singularize(it) === singularize(t))
    ).length;
    if (tokenHits > 0) score += tokenHits * 25;
    if (score === 0 && qNorm.length >= 4) {
      const sim = diceSimilarity(qNorm, item.normTitle);
      if (sim >= 0.72) score += Math.round(sim * 60);
    }
    if (score > 0) hits.push({ article: item.article, score });
  }
  hits.sort((a, b) => b.score - a.score);
  return {
    total: hits.length,
    articles: hits.slice(0, limit).map((h) => h.article),
  };
}

// ---------- Aliases & Disagreement Registry ----------

const EXTRA_ALIASES: Record<string, string[]> = {
  "halibut-harpoon": ["halibut", "harpoon", "hh", "dr monty", "monty", "restricted halibut", "halibut harpon"],
  "rod-of-the-depths": ["rotd", "depths rod", "depths maze"],
  "rod-of-the-forgotten-fang": ["rotff", "forgotten fang", "fang rod"],
  "rod-of-the-zenith": ["rotz", "rooz", "zenith rod", "zenith"],
  "great-rod-of-oscar": ["gros", "groo", "oscar rod", "oscar", "dead man joe"],
  "ethereal-prism": ["ethereal prism rod", "prism rod", "epr", "calm zone rod"],
  "black-fairy": ["black fairy rod", "bfr", "bf", "draven", "soul judgement"],
  "no-life-rod": ["nlr", "no life", "level 500 rod", "lvl 500 rod"],
  "heavens-rod": ["heaven rod", "heavens rod", "glacial grotto rod"],
  "challengers-rod": ["challenger rod", "challengers rod"],
  "leviathans-fang-rod": ["lfr", "leviathan fang", "leviathans fang", "scylla rod"],
  "seraphic-rod": ["seraphic", "level 1000 rod", "lvl 1000 rod", "divine judgement"],
  "pinions-aria": ["pinion", "pinions aria", "songstress", "mysterious songstress"],
  "polaris-serenade": ["polaris", "serenade"],
  "onirifalx": ["oni", "nick quest", "onirfalx", "onirifax"],
  "tryhard-rod": ["tryhard"],
  "abyssal-specter-rod": ["abyssal specter", "specter rod"],
  "poseidon-rod": ["poseidon"],
  "kraken-rod": ["kraken rod"],
  "zeus-rod": ["zeus"],
  "volcanic-rod": ["volcanic"],
  "sunken-rod": ["sunken"],
  "crystalized-rod": ["crystalized", "crystallized", "crystallized rod"],
  "arctic-rod": ["arctic"],
  "anglers-lantern": ["angler lantern", "anglers lantern", "anglerfish", "glimmerfin suit"],
  "abyssal-gauntlets": ["abyssal gauntlet", "gauntlet", "gauntlets", "mutation reveal", "gloves"],
  "wyvern-bait-guide": ["wyvern bait", "wyvern", "starlight worm", "above the clouds"],
  "montys-lab": ["montys lab", "monty lab", "dr monty", "the deep"],
  "underground-music-venue": ["music venue", "underground music", "draven", "songstress"],
  "atlantis": ["atlantis", "sunken trial", "poseidon trial", "zeus room", "kraken pool"],
  "fisch-history-timeline": ["history", "timeline", "updates", "patch history", "version history", "2024", "2025", "2026", "v2.14", "v2.15", "v2.16", "release date", "woozynate"],
  "skins-overview-guide": ["skins", "rod skins", "all skins", "rarest skin", "discontinued skins", "retired skins", "skin crates", "companion skins", "harpoon gun skins", "bobbers", "cosmetics", "skin history"],
};

const KNOWN_DISAGREEMENTS: Record<string, string> = {
  "rod-of-the-zenith":
    "Price disagreement: current Fischipedia lists 700,000 C$ post-rebalance, while older guides list up to 10,000,000 C$.",
  "tempest-rod":
    "Balance-update disagreement: guides list Tempest Rod between 100,000 C$ and 500,000 C$, and Max Weight at 150,000 kg (older pages show 80,000 kg).",
  "mythical-mut":
    "Multiplier disagreement: Fischipedia lists Mythical mutation at 5.5× sell value; older guides cite 4.5× / 450%.",
  "mythical-rod":
    "Mutation multiplier disagreement: Fischipedia lists Mythical at 5.5×; older guides cite 4.5× / 450%.",
  "anglers-lantern":
    "Feed count nuance: Fischipedia lists 1 Kraken/Orca for the prompt, while Fisch Wiki notes Ancient Orca option and 3 anglers/lamps in the pool.",
  "squid":
    "Preferred luck revision: newer references list +105% Preferred Luck; older revisions list +55%.",
  "crate-desolate":
    "Price disagreement: Desolate Skin Crate is listed at 75,000 C$ in some guides and 125,000 C$ in others after balance adjustments.",
};

// ---------- Build Unified Relational Knowledge Graph ----------

function buildKnowledgeGraph(): KnowledgeRecord[] {
  const records: KnowledgeRecord[] = [];
  const enchantIdByName = new Map<string, string>();
  for (const e of FULL_ENCHANTMENTS_DATA) enchantIdByName.set(e.name.toLowerCase(), e.id);
  for (const e of ENCHANTMENTS_DATA) {
    if (!enchantIdByName.has(e.name.toLowerCase())) enchantIdByName.set(e.name.toLowerCase(), e.id);
  }
  const rodNameById = new Map<string, string>();
  for (const r of RODS_DATA) rodNameById.set(r.id, r.name);
  const locationIdByKeyword = new Map<string, string>();
  for (const l of LOCATIONS_DATA) {
    locationIdByKeyword.set(normalizeText(l.name), l.id);
    if (l.name.includes("(")) locationIdByKeyword.set(normalizeText(l.name.split("(")[0]), l.id);
  }

  // 1. RODS (Single source of truth + linked Skins!)
  for (const r of RODS_DATA) {
    const relatedIds: string[] = [];
    if (r.nextUpgradeId) relatedIds.push(r.nextUpgradeId);
    for (const en of r.recommendedEnchants) {
      const eid = enchantIdByName.get(en.toLowerCase());
      if (eid) relatedIds.push(eid);
    }
    const locNorm = normalizeText(r.location);
    for (const [k, lid] of locationIdByKeyword.entries()) {
      if (k && locNorm.includes(k)) relatedIds.push(lid);
    }
    const passiveLow = r.passive.toLowerCase();
    for (const m of MUTATIONS_DATA) {
      if (passiveLow.includes(m.name.toLowerCase())) relatedIds.push(m.id);
    }
    const rodNameLow = r.name.toLowerCase();
    for (const q of QUESTS_DATA) {
      if (q.title.toLowerCase().includes(rodNameLow) || q.rewards.toLowerCase().includes(rodNameLow)) {
        relatedIds.push(q.id);
      }
    }

    // Link documented skins belonging to this rod!
    const rodSkins = [
      ...(SKINS_BY_ROD.get(normalizeText(r.name)) ?? []),
      ...(SKINS_BY_ROD.get(normalizeText(r.name.replace(/\s+rod$/i, ""))) ?? []),
    ];
    const uniqueRodSkins = Array.from(new Map(rodSkins.map((s) => [s.id, s])).values());
    const skinSummaryLine = uniqueRodSkins.length > 0
      ? `Documented Skins (${uniqueRodSkins.length}): ${uniqueRodSkins
          .slice(0, 8)
          .map((s) => `${s.name} [${s.rarity}, ${s.availability}]`)
          .join(", ")}`
      : "";

    const nextName = r.nextUpgradeId ? rodNameById.get(r.nextUpgradeId) : undefined;
    const disagreementNote = KNOWN_DISAGREEMENTS[r.id];
    const structuredText = [
      `Entity: ${r.name} (Fishing Rod — ${r.stage})`,
      `Price: ${r.priceLabel} | Level Requirement: ${r.levelReq}`,
      `Requirement: ${r.requirement}`,
      `Location: ${r.location}${r.pools ? ` | Special Pools: ${r.pools}` : ""}`,
      `Stats: Lure Speed ${r.lureSpeedLabel}, Luck ${r.luckLabel}, Control ${r.control}, Resilience ${r.resilience === -Infinity ? "-inf" : `${r.resilience}%`}, Max Weight ${r.maxWeight}`,
      `Passive: ${r.passive}`,
      `How to Obtain:\n${r.obtaining.map((s, i) => `  ${i + 1}. ${s}`).join("\n")}`,
      `Best For: ${r.bestFor.join(", ")}`,
      `Recommended Enchants: ${r.recommendedEnchants.join(", ")}`,
      `Strengths: ${r.pros.join("; ")}`,
      `Weaknesses / Trade-offs: ${r.cons.join("; ")}`,
      skinSummaryLine,
      nextName ? `Typical Next Upgrade: ${nextName}` : "",
      r.note ? `Status Note: ${r.note}` : "",
      disagreementNote ? `SOURCE DISAGREEMENT: ${disagreementNote}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    records.push({
      id: r.id,
      entityType: "rod",
      name: r.name,
      aliases: [
        r.name.toLowerCase(),
        r.name.toLowerCase().replace(/\s+rod$/, ""),
        ...(EXTRA_ALIASES[r.id] ?? []),
      ],
      keywords: [r.name, r.stage, r.location, r.requirement, ...r.bestFor, ...r.recommendedEnchants],
      summary: `${r.name} (${r.stage}): ${r.priceLabel}, Lure ${r.lureSpeedLabel}, Luck ${r.luckLabel}, Control ${r.control}, Res ${r.resilience === -Infinity ? "-inf" : `${r.resilience}%`}, Max Kg ${r.maxWeight}.`,
      structuredText,
      relatedIds: Array.from(new Set(relatedIds)),
      url: r.sourceUrl,
      sourceLabel: r.sourceLabel,
      domain: getDomain(r.sourceUrl),
      authority: "Official / Wiki",
      lastVerified: r.lastVerified,
      disagreementNote,
      priority: 10,
    });
  }

  // 2. FISH
  for (const f of FISH_DATA) {
    const relatedIds: string[] = [];
    for (const b of BAITS_DATA) {
      if (f.preferredBait.toLowerCase().includes(b.name.toLowerCase())) relatedIds.push(b.id);
    }
    if (f.name.toLowerCase().includes("scylla")) relatedIds.push("leviathans-fang-rod", "scylla-boss-prep");
    if (f.name.toLowerCase().includes("wyvern")) relatedIds.push("wyvern-bait-guide", "wyvern-hunt-prep", "tempest-totem");
    if (f.name.toLowerCase().includes("kraken")) relatedIds.push("anglers-lantern");

    records.push({
      id: f.id,
      entityType: "fish",
      name: f.name,
      aliases: [f.name.toLowerCase()],
      keywords: [f.name, f.rarity, f.location, f.eventCondition, f.preferredBait, f.weather],
      summary: `${f.name} (${f.rarity}) at ${f.location}. Preferred Bait: ${f.preferredBait}.`,
      structuredText: [
        `Entity: ${f.name} (${f.rarity} Fish / Encounter)`,
        `Location: ${f.location}`,
        `Condition / Event: ${f.eventCondition}`,
        `Preferred Bait: ${f.preferredBait}`,
        `Weather: ${f.weather} | Time: ${f.time} | Season: ${f.season}`,
        `Mechanics: ${f.mechanicNote}`,
      ].join("\n"),
      relatedIds: Array.from(new Set(relatedIds)),
      url: f.sourceUrl,
      sourceLabel: f.sourceLabel,
      domain: getDomain(f.sourceUrl),
      authority: "Official / Wiki",
      lastVerified: f.lastVerified,
      priority: 9,
    });
  }

  // 3. BAITS
  for (const b of BAITS_DATA) {
    const disagreementNote = KNOWN_DISAGREEMENTS[b.id];
    records.push({
      id: b.id,
      entityType: "bait",
      name: b.name,
      aliases: [b.name.toLowerCase(), `${b.name.toLowerCase()} bait`],
      keywords: [b.name, b.rarity, b.bestFor, b.obtaining, "bait"],
      summary: `${b.name} (${b.rarity}): Pref Luck ${b.preferredLuck}, Univ Luck ${b.universalLuck}, Res ${b.resilience}, Lure ${b.lureSpeed}.`,
      structuredText: [
        `Entity: ${b.name} (${b.rarity} Bait)`,
        `Stats: Preferred Luck ${b.preferredLuck}, Universal Luck ${b.universalLuck}, Resilience ${b.resilience}, Lure Speed ${b.lureSpeed}`,
        `How to Obtain: ${b.obtaining}`,
        `Best For: ${b.bestFor}`,
        disagreementNote ? `SOURCE DISAGREEMENT: ${disagreementNote}` : "",
      ].filter(Boolean).join("\n"),
      relatedIds: b.id === "truffle-worm" ? ["wyvern", "ancient-depth-serpent"] : b.id === "shark-head" ? ["scylla", "ancient-megalodon", "the-kraken"] : [],
      url: b.sourceUrl,
      sourceLabel: b.sourceLabel,
      domain: getDomain(b.sourceUrl),
      authority: "Official / Wiki",
      lastVerified: b.lastVerified,
      disagreementNote,
      priority: 8,
    });
  }

  // 4. MUTATIONS
  for (const m of MUTATIONS_DATA) {
    const disagreementNote = KNOWN_DISAGREEMENTS[m.id];
    records.push({
      id: m.id,
      entityType: "mutation",
      name: m.name,
      aliases: [m.name.toLowerCase(), `${m.name.toLowerCase()} mutation`],
      keywords: [m.name, m.category, m.multiplier, m.source, "mutation"],
      summary: `${m.name} (${m.category}): ${m.multiplier} value — ${m.source}.`,
      structuredText: [
        `Entity: ${m.name} (${m.category})`,
        `Value Multiplier: ${m.multiplier}`,
        `Source: ${m.source}`,
        `Note: ${m.note}`,
        disagreementNote ? `SOURCE DISAGREEMENT: ${disagreementNote}` : "",
      ].filter(Boolean).join("\n"),
      relatedIds: [],
      url: m.sourceUrl,
      sourceLabel: m.sourceLabel,
      domain: getDomain(m.sourceUrl),
      authority: "Official / Wiki",
      lastVerified: m.lastVerified,
      disagreementNote,
      priority: 8,
    });
  }

  // 5. TOTEMS
  for (const t of TOTEMS_DATA) {
    records.push({
      id: t.id,
      entityType: "totem",
      name: t.name,
      aliases: [t.name.toLowerCase(), t.name.toLowerCase().replace(/\s+totem$/, "")],
      keywords: [t.name, t.effect, t.bestUse, "totem", "weather"],
      summary: `${t.name}: ${t.effect}`,
      structuredText: `Entity: ${t.name} (Totem)\nEffect: ${t.effect}\nBest Use: ${t.bestUse}`,
      relatedIds: t.id === "tempest-totem" ? ["wyvern"] : t.id === "aurora-totem" ? ["aurora-rod"] : [],
      url: t.sourceUrl,
      sourceLabel: t.sourceLabel,
      domain: getDomain(t.sourceUrl),
      authority: "Official / Wiki",
      lastVerified: t.lastVerified,
      priority: 8,
    });
  }

  // 6. COMPLETE ENCHANTMENT ECOSYSTEM (ALL 9 SYSTEMS + 11 CORE RELICS + COEXISTENCE RULES)
  const relicIdByName = new Map<string, string>();
  for (const rel of RELICS_ECOSYSTEM_DATA) relicIdByName.set(rel.name.toLowerCase(), rel.id);

  records.push({
    id: "enchantment-systems-overview",
    entityType: "guide",
    name: "Complete Enchantment Ecosystem & Coexistence Rules",
    aliases: [
      "all enchantments",
      "enchantment systems",
      "primary vs secondary",
      "secondary enchantments",
      "cosmic enchantments",
      "exalted enchantments",
      "sovereign enchantments",
      "twisted enchantments",
      "affix enchantments",
      "affixes",
      "enchant stacking",
      "forced progress speed",
      "true progress speed",
    ],
    keywords: [
      "enchant", "enchantment", "enchantments", "relic", "relics",
      "primary", "secondary", "dual-slot", "affix", "sovereign", "power burst",
      "cosmic", "exalted", "empyrean", "twisted", "quest relic", "keeper level",
      "stack", "coexist", "forced progress speed", "true progress speed",
    ],
    summary: "Complete overview of Standard, Exalted, Cosmic (Secondary), Empyrean, Twisted, Sovereign (Dual-Slot + Affixes), Quest, Utility, and Event enchantment coexistence.",
    structuredText: ENCHANTMENT_SYSTEM_RULES.summary.map((s) => `- ${s}`).join("\n"),
    relatedIds: ["relic-cosmic", "relic-empyrean", "relic-exalted", "relic-sovereign", "relic-twisted"],
    url: ENCHANTMENT_SYSTEM_RULES.sourceUrl,
    sourceLabel: "Fisch Wiki + Fischipedia",
    domain: "fisch.fandom.com",
    authority: "Official / Wiki",
    lastVerified: ENCHANTMENT_SYSTEM_RULES.lastVerified,
    priority: 10,
  });

  for (const e of FULL_ENCHANTMENTS_DATA) {
    const relatedIds: string[] = [];
    const relKey = e.relicName.toLowerCase().split(" (")[0].split(" +")[0].trim();
    const relId = relicIdByName.get(relKey);
    if (relId) relatedIds.push(relId);
    for (const rn of e.idealRods) {
      const hit = RODS_DATA.find((r) => r.name.toLowerCase() === rn.toLowerCase());
      if (hit) relatedIds.push(hit.id);
    }

    records.push({
      id: e.id,
      entityType: "enchant",
      name: e.name,
      aliases: [
        e.name.toLowerCase(),
        `${e.name.toLowerCase()} enchant`,
        `${e.name.toLowerCase()} enchantment`,
        ...(e.aliases ?? []),
      ],
      keywords: [
        e.name, e.category, e.slot, e.relicName, e.effect,
        ...e.bestUseCases, ...e.idealRods, "enchant", "enchantment", "relic",
      ],
      summary: `${e.name} (${e.category} · ${e.slot} · ${e.relicName}): ${e.effect}`,
      structuredText: [
        `Entity: ${e.name} (${e.category} Enchantment — ${e.slot} Slot)`,
        `Relic / Source: ${e.relicName}`,
        `Acquisition: ${e.acquisition}`,
        `Effect: ${e.effect}`,
        `Stacking & Coexistence: ${e.stackingAndCompatibility}`,
        e.passiveInteraction ? `Passive Interaction: ${e.passiveInteraction}` : "",
        e.restrictions ? `Restrictions: ${e.restrictions}` : "",
        `Best Use Cases: ${e.bestUseCases.join(", ")}`,
        `Ideal Rods: ${e.idealRods.join(", ")}`,
        `Availability: ${e.availability}`,
        e.disagreementNote ? `SOURCE DISAGREEMENT: ${e.disagreementNote}` : "",
      ].filter(Boolean).join("\n"),
      relatedIds: Array.from(new Set(relatedIds)),
      url: e.sourceUrl,
      sourceLabel: e.sourceLabel,
      domain: getDomain(e.sourceUrl),
      authority: "Official / Wiki",
      lastVerified: e.lastVerified,
      disagreementNote: e.disagreementNote,
      priority: 10,
    });
  }

  for (const rel of RELICS_ECOSYSTEM_DATA) {
    records.push({
      id: rel.id,
      entityType: "relic",
      name: rel.name,
      aliases: [rel.name.toLowerCase(), ...(rel.aliases ?? [])],
      keywords: [rel.name, rel.relicType, rel.slotApplied, ...rel.possibleEnchants, "relic", "enchant"],
      summary: `${rel.name} (${rel.relicType} · ${rel.slotApplied}): ${rel.possibleEnchants.slice(0, 4).join(", ")}.`,
      structuredText: [
        `Entity: ${rel.name} (${rel.relicType} Relic)`,
        `Slot Applied: ${rel.slotApplied}`,
        `Obtainment: ${rel.obtainment}`,
        `Possible Enchants: ${rel.possibleEnchants.join(", ")}`,
        rel.pillarRole ? `Sovereign Pillar Role: ${rel.pillarRole}` : "",
        `Availability: ${rel.availability}`,
        `Notes: ${rel.notes}`,
      ].filter(Boolean).join("\n"),
      relatedIds: ["enchantment-systems-overview"],
      url: rel.sourceUrl,
      sourceLabel: rel.sourceLabel,
      domain: getDomain(rel.sourceUrl),
      authority: "Official / Wiki",
      lastVerified: rel.lastVerified,
      priority: 10,
    });
  }

  // 7. LOCATIONS
  for (const l of LOCATIONS_DATA) {
    records.push({
      id: l.id,
      entityType: "location",
      name: l.name,
      aliases: [l.name.toLowerCase(), ...(EXTRA_ALIASES[l.id] ?? [])],
      keywords: [l.name, l.region, l.access, ...l.npcs, ...l.notableItems, ...l.landmarks],
      summary: `${l.name} (${l.region}): ${l.access}`,
      structuredText: [
        `Entity: ${l.name} (Location — ${l.region})`,
        `Access: ${l.access}`,
        `Landmarks: ${l.landmarks.join(" | ")}`,
        `NPCs: ${l.npcs.join(", ")}`,
        `Notable Items / Rods: ${l.notableItems.join(", ")}`,
      ].join("\n"),
      relatedIds: [],
      url: l.sourceUrl,
      sourceLabel: l.sourceLabel,
      domain: getDomain(l.sourceUrl),
      authority: "Official / Wiki",
      lastVerified: l.lastVerified,
      priority: 8,
    });
  }

  // 8. QUESTS
  for (const q of QUESTS_DATA) {
    const disagreementNote = KNOWN_DISAGREEMENTS[q.id];
    const relatedIds: string[] = [];
    if (q.id === "halibut-harpoon-quest") relatedIds.push("halibut-harpoon", "montys-lab", "hadal-mut", "thalassic-mut", "bathyal-mut");
    if (q.id === "onirifalx-quest") relatedIds.push("onirifalx", "the-depths");
    if (q.id === "black-fairy-quest") relatedIds.push("black-fairy", "underground-music-venue", "abyssal-gauntlets");
    if (q.id === "anglers-lantern") relatedIds.push("abyssal-zenith", "rod-of-the-zenith", "the-kraken");
    if (q.id === "wyvern-hunt-prep") relatedIds.push("wyvern", "above-the-clouds", "truffle-worm", "tempest-totem");
    if (q.id === "scylla-boss-prep") relatedIds.push("scylla", "leviathans-fang-rod", "shark-head");

    records.push({
      id: q.id,
      entityType: "quest",
      name: q.title,
      aliases: [q.title.toLowerCase(), q.npc.toLowerCase()],
      keywords: [q.title, q.category, q.location, q.npc, ...q.prerequisites],
      summary: `${q.title} (${q.location}, NPC: ${q.npc}).`,
      structuredText: [
        `Entity: ${q.title} (${q.category})`,
        `Location: ${q.location} | NPC: ${q.npc}`,
        `Prerequisites: ${q.prerequisites.join("; ")}`,
        `Steps:\n${q.steps.map((s, i) => `  ${i + 1}. ${s}`).join("\n")}`,
        `Rewards: ${q.rewards}`,
        `Troubleshooting: ${q.troubleshooting}`,
        disagreementNote ? `SOURCE DISAGREEMENT: ${disagreementNote}` : "",
      ].filter(Boolean).join("\n"),
      relatedIds,
      url: q.sourceUrl,
      sourceLabel: q.sourceLabel,
      domain: getDomain(q.sourceUrl),
      authority: "Official / Wiki",
      lastVerified: q.lastVerified,
      disagreementNote,
      priority: 10,
    });
  }

  // 9. FARMING SPOTS
  for (const s of FARMING_SPOTS_DATA) {
    records.push({
      id: s.id,
      entityType: "farming",
      name: `${s.stage} ${s.focus} — ${s.location}`,
      aliases: [s.location.toLowerCase(), `${s.focus.toLowerCase()} spot`],
      keywords: [s.stage, s.focus, s.location, s.target, s.recommendedSetup, "money", "xp", "farm", "grind"],
      summary: `${s.stage} ${s.focus}: ${s.location} (${s.target}).`,
      structuredText: [
        `Entity: ${s.stage} ${s.focus} Farming Spot`,
        `Location: ${s.location}`,
        `Target: ${s.target}`,
        `Requirements: ${s.requirements}`,
        `Limitations: ${s.limitations}`,
        `Recommended Setup: ${s.recommendedSetup}`,
        `Note: Never invent exact C$/hr or XP/hr rates.`,
      ].join("\n"),
      relatedIds: [],
      url: s.sourceUrl,
      sourceLabel: s.sourceLabel,
      domain: getDomain(s.sourceUrl),
      authority: "Official / Wiki",
      lastVerified: s.lastVerified,
      priority: 7,
    });
  }

  // 10. ALL 16 SKIN CRATES
  for (const c of SKINS_ARCHIVE.skinCrates) {
    const disagreementNote = KNOWN_DISAGREEMENTS[c.id];
    records.push({
      id: c.id,
      entityType: "skin_crate",
      name: c.name,
      aliases: [c.name.toLowerCase(), c.name.toLowerCase().replace(/\s+skin crate$/, "")],
      keywords: [c.name, c.source, c.availability, "skin crate", "skins", ...c.contents],
      summary: `${c.name}: ${c.cost} (${c.availability})`,
      structuredText: [
        `Entity: ${c.name} (Skin Crate / Cosmetic Case)`,
        `Cost / Drop Rate: ${c.cost}`,
        `Source: ${c.source}`,
        `Availability: ${c.availability}`,
        `Documented Contents:\n${c.contents.map((x) => `  - ${x}`).join("\n")}`,
        `Duplicate Refund Rule: 25% C$ Common, 33% Rare, 50% Legendary.`,
        disagreementNote ? `SOURCE DISAGREEMENT: ${disagreementNote}` : "",
      ].filter(Boolean).join("\n"),
      relatedIds: ["skins-overview-guide"],
      url: c.url,
      sourceLabel: "Fischipedia",
      domain: getDomain(c.url),
      authority: "Official / Wiki",
      lastVerified: LAST_VERIFIED_DATE,
      disagreementNote,
      priority: 9,
    });
  }

  // 11. CURATED ITEMS, MECHANICS, HISTORICAL TIMELINE & SKINS OVERVIEW
  records.push(
    {
      id: "wyvern-bait-guide",
      entityType: "mechanic",
      name: "Wyvern Bait Clarification & Hunt Guide",
      aliases: ["wyvern bait", "wyvern", "starlight worm"],
      keywords: ["wyvern", "wyvern bait", "above the clouds", "starlight worm", "truffle worm", "pinion"],
      summary: "No item is literally named 'Wyvern Bait' — Wyvern prefers Truffle Worm and Starlight Worm.",
      structuredText: `IMPORTANT CLARIFICATION: There is NO bait item literally named "Wyvern Bait" in Roblox Fisch.\n- Wyvern is an Exotic fish caught Above The Clouds ONLY during a "Wyvern Hunt" event.\n- Preferred Baits: Truffle Worm (Legendary, +300% Preferred Luck, -10% Lure Speed; from Coral Geodes in Desolate Deep or Volcanic Geodes in Roslit Volcano / Traveling Merchant) and Starlight Worm (Secret).\n- Reaching Above The Clouds: Peak of Castaway Cliffs via Hang Glider or Traveler's Whistle.\n- Rain boosts Wyvern chances (Tempest Totem). Difficulty: -90% locked progress speed.`,
      relatedIds: ["wyvern", "above-the-clouds", "truffle-worm", "tempest-totem", "pinions-aria"],
      url: "https://fischipedia.org/wiki/Wyvern",
      sourceLabel: "Fischipedia",
      domain: "fischipedia.org",
      authority: "Official / Wiki",
      lastVerified: LAST_VERIFIED_DATE,
      priority: 11,
    },
    {
      id: "abyssal-gauntlets",
      entityType: "item",
      name: "Abyssal Gauntlets",
      aliases: ["abyssal gauntlet", "abyssal gauntlets", "gauntlets", "mutation reveal gloves"],
      keywords: ["abyssal gauntlet", "abyssal gauntlets", "gauntlet", "glove", "gloves", "mutation reveal"],
      summary: "Gloves equipment revealing hooked fish mutations on bite + +10% Universal Mutation Chance.",
      structuredText: `Entity: Abyssal Gauntlets (Gloves Equipment)\n- Verified Effect: Instantly reveals a hooked fish's mutation the moment it bites, plus +10% Universal Mutation Chance.\n- Synergy: Essential for hunting rare specific mutations (e.g., Purgatorial on Wyvern for Black Fairy mastery).\n- Verification Limit: Exact vendor/recipe/location unlock steps could NOT be verified from currently retrieved wiki snapshots. State this honestly instead of guessing.`,
      relatedIds: ["black-fairy", "wyvern"],
      url: "https://fischipedia.org/wiki/Abyssal_Gauntlets",
      sourceLabel: "Fischipedia",
      domain: "fischipedia.org",
      authority: "Official / Wiki",
      lastVerified: LAST_VERIFIED_DATE,
      priority: 11,
    },
    {
      id: "crafting-ancient-archives",
      entityType: "mechanic",
      name: "Crafting & Ancient Archives",
      aliases: ["crafting", "crafting altar", "ancient archives", "spears", "harpoon guns"],
      keywords: ["craft", "crafting", "ancient archives", "ancient isle", "materials", "altar", "harpoon gun"],
      summary: "Crafting Altar beneath Ancient Isle for craftable rods, spears, and harpoon guns.",
      structuredText: `Entity: Crafting System (Ancient Archives / Ancient Isle)\n- Centered around the Crafting Altar inside Ancient Archives beneath Ancient Isle.\n- Forges craftable rods (e.g. Rod of the Forgotten Fang at Level 700), spears, and harpoon guns from gathered materials.`,
      relatedIds: ["ancient-archives", "rod-of-the-forgotten-fang"],
      url: "https://fischipedia.org/wiki/Crafting",
      sourceLabel: "Fischipedia",
      domain: "fischipedia.org",
      authority: "Official / Wiki",
      lastVerified: LAST_VERIFIED_DATE,
      priority: 8,
    },
    {
      id: "progression-after-500",
      entityType: "guide",
      name: "Progression After Level 500 & Endgame Goals",
      aliases: ["after level 500", "endgame progression", "level 500", "level 1000", "what to do after 500"],
      keywords: ["after level 500", "level 500", "level 1000", "endgame", "progression", "olympian godbreaker", "halibut harpoon"],
      summary: "Post-Level 500 roadmap: No-Life Rod → Forgotten Fang/Prism/Oscar → Level 1,000 Seraphic/Onirifalx/Halibut Harpoon & Black Fairy.",
      structuredText: `Post-Level 500 Roadmap:\n- Level 500: Claim free No-Life Rod (100% Lure, 105% Luck, 0.28 Control, Infinite Max Kg).\n- Next Tier: Rod of the Forgotten Fang (Lvl 700, Ancient Archives), Ethereal Prism Rod (Calm Zone), Great Rod of Oscar (XP + 6.4× Oscar mutation).\n- Level 1,000 Endgame: Seraphic Rod (free), Onirifalx (Nick's questline), Black Fairy (Draven's 5 quests), Pinion's Aria (Mysterious Songstress), Halibut Harpoon (Dr. Monty's 6-part questline + 50M C$).`,
      relatedIds: ["no-life-rod", "rod-of-the-forgotten-fang", "seraphic-rod", "onirifalx", "halibut-harpoon", "black-fairy"],
      url: "https://fischipedia.org/wiki/Olympian_Godbreaker",
      sourceLabel: "Fischipedia",
      domain: "fischipedia.org",
      authority: "Official / Wiki",
      lastVerified: LAST_VERIFIED_DATE,
      priority: 9,
    },
    {
      id: "skins-overview-guide",
      entityType: "skin",
      name: "PLATHONIC Complete Skins & Cosmetics Archive Overview",
      aliases: ["all skins", "rod skins", "skins history", "rarest skin", "discontinued skins", "retired skins", "cosmetics", "skin archive"],
      keywords: ["skin", "skins", "rod skin", "harpoon gun skin", "companion skin", "bobber", "limited stock", "retired", "discontinued", "unobtainable", "crate", "fischmas", "fischfright"],
      summary: `Unified archive of ${SKINS_ARCHIVE.totalSkinsAndCosmetics} documented skins & cosmetics across 5 categories (${SKINS_ARCHIVE.countsByCategory["Rod Skin"] ?? 0} Rod Skins, ${SKINS_ARCHIVE.countsByCategory["Companion Skin"] ?? 0} Companion Skins, ${SKINS_ARCHIVE.countsByCategory["Harpoon Gun Skin"] ?? 0} Harpoon Gun Skins, ${SKINS_ARCHIVE.countsByCategory["Bobber"] ?? 0} Bobbers, ${SKINS_ARCHIVE.countsByCategory["Boat"] ?? 0} Boats) + ${SKINS_ARCHIVE.skinCrates.length} Skin Crates.`,
      structuredText: `PLATHONIC Historical Skins & Cosmetics Archive (${LAST_VERIFIED_DATE}):
- Total Documented Entries: ${SKINS_ARCHIVE.totalSkinsAndCosmetics} unique entries (${JSON.stringify(SKINS_ARCHIVE.countsByCategory)}).
- Availability Breakdown: ${JSON.stringify(SKINS_ARCHIVE.countsByAvailability)}.
- Verification Breakdown: ${JSON.stringify(SKINS_ARCHIVE.countsByVerification)} (never confuse Rod Skins with Rods, Mutations, Enchantments, Bobbers, Companion Skins, Harpoon Gun Skins, or Boats!).
- Mechanics: Rod Skins change model, VFX, animations, and minigame UI ONLY — they do NOT change base stats.
- Duplicate Crate Refund: 25% C$ (Common), 33% (Rare), 50% (Legendary).
- All 16 Documented Skin Crates / Cases: ${SKINS_ARCHIVE.skinCrates.map((c) => `${c.name} (${c.cost})`).join("; ")}.
- Retired / Hard-Capped Limited Stock / Expired Code Examples: Pancaked Flimsy (expired code VroomVroom), Pengwimpy, Final Census, Starcrusher, Abyssal Sovereign, Arcane Elegance, Dutchman's Penance, Skeletal Death.
- Recent Code/Event Highlights: Scarlet (Nate's Blade, code: scarlet), Chroma MiguRod & Baguette (code: SLOPSKINSFORMIGUROD), Bassanjo (Duskwire, code: nickandsnothegoat), Spectral Nevermoor (code: ImSoGreen), Fire Nevermoor (code: ImSoRed), XMAS Astraeus (Dec 2026 v2.16), Santa companion skin (code: MerryChristmas).
- Note on Rareness: There is no single officially published ownership-count leaderboard for the "rarest" skin — explain that honestly, and highlight hard-capped Limited Stock skins, expired promo codes, and early seasonal event exclusives.`,
      relatedIds: ["crate-moosewood", "crate-desolate", "crate-ancient", "crate-atlantis", "crate-marianas"],
      url: "https://fischipedia.org/wiki/Skins",
      sourceLabel: "Fischipedia + Fisch Wiki",
      domain: "fischipedia.org",
      authority: "Official / Wiki",
      lastVerified: LAST_VERIFIED_DATE,
      priority: 10,
    },
    {
      id: "fisch-history-timeline",
      entityType: "history",
      name: "Fisch Historical Update Timeline (2024–2026)",
      aliases: ["fisch history", "update history", "version history", "timeline", "removed features"],
      keywords: ["history", "timeline", "version", "update", "patch", "2024", "2025", "2026", "v1.0", "v2.14", "v2.15", "v2.16", "removed", "legacy"],
      summary: "Chronology from Oct 5, 2024 launch (v1.0) through 2025 expansions to Dec 2026 v2.14–v2.16 updates + 47 removed/historical wiki entries.",
      structuredText: `Roblox Fisch Historical Timeline (created by WoozyNate):
- Oct 5, 2024 (v1.0 Launch): Initial release with starter islands (Moosewood, Roslit Bay, etc.) and original Level 100 cap. Early patches included Lucky Event (v1.24).
- 2025 Era (mid-1.x to early-2.x): Rapid map/mechanics expansion (Northern Summit, Atlantis, Mariana's Veil, Second Sea, dynamic weather, admin/seasonal events like Mega Mayhem, Pure Chaos, Divine Dream, FischFright 2025). Level cap revised repeatedly upward past 1,000 → 2,000+.
- Late 2026 Era (v2.10–v2.16):
  - v2.14: Fischmas seasonal content drop (holiday fish like Candy Cane Cocoa, Christmas Tree Trout).
  - v2.15: Northern Expedition expansions, seasonal returns, new rods/fish/balances.
  - v2.16 (Dec 2026): New Affix Enchantments (Doomed, Eldritch, Grim, Holiday, Northstar), shop-limited skins (e.g., XMAS Astraeus, Northern Truth), warm-categorized rod adjustments, and Soul-Scythe mechanics.
- Indexed Historical/Removed Pages on Fisch Wiki: ${REMOVED_ARTICLES.length} articles tagged Removed (e.g., ${REMOVED_ARTICLES.slice(0, 12).map((a) => a.t).join(", ")}).`,
      relatedIds: ["skins-overview-guide", "progression-after-500"],
      url: "https://fischipedia.org/wiki/Category:Versions",
      sourceLabel: "Fischipedia + Fisch Wiki",
      domain: "fischipedia.org",
      authority: "Official / Wiki",
      lastVerified: LAST_VERIFIED_DATE,
      priority: 9,
    },
    {
      id: "mastery-system-overview",
      entityType: "mastery",
      name: "Rod Mastery, Challenges & Fragments Overview",
      aliases: ["rod mastery", "mastery quests", "mastery system", "special challenges", "fragments"],
      keywords: ["mastery", "masteries", "challenge", "challenges", "trial", "trials", "fragment", "fragments", "merge", "merging", "streak", "companions", "gloves", "golden skin"],
      summary: `Covers ${ROD_MASTERIES_DATA.length} rod masteries (31 wiki rods + Halibut Harpoon Mastery / Terminus Challenge) and ${FRAGMENTS_AND_TRIALS_DATA.length} major fragment, trial, and unlock sequences.`,
      structuredText: `Roblox Fisch Mastery, Special Challenges & Fragments System (${MASTERY_SYSTEM_OVERVIEW.lastVerified}):\n${MASTERY_SYSTEM_OVERVIEW.summary.map((line) => `- ${line}`).join("\n")}`,
      relatedIds: ["terminus-challenge", "mastery-halibut-harpoon", "ancient-archives-fragments", "keepers-altar-sovereign-trial"],
      url: MASTERY_SYSTEM_OVERVIEW.sourceUrl,
      sourceLabel: "Fisch Wiki (Mastery) + Multi-Source",
      domain: "fisch.fandom.com",
      authority: "Official / Wiki",
      lastVerified: MASTERY_SYSTEM_OVERVIEW.lastVerified,
      priority: 12,
    }
  );

  for (const ch of FRAGMENTS_AND_TRIALS_DATA) {
    const related: string[] = ["mastery-system-overview"];
    if (ch.id === "terminus-challenge") related.push("mastery-halibut-harpoon", "halibut-harpoon");
    if (ch.id === "halibut-harpoon-unlock-questline") related.push("halibut-harpoon", "mastery-halibut-harpoon");
    records.push({
      id: ch.id,
      entityType: "challenge",
      name: ch.name,
      aliases: ch.aliases,
      keywords: [
        ...ch.name.toLowerCase().split(/\s+/),
        ...ch.aliases.flatMap((a) => a.toLowerCase().split(/\s+/)),
        "mastery",
        "challenge",
        "trial",
        "fragment",
        "fragments",
        "merge",
        "merging",
        "companions",
        "gloves",
        "hunt",
        "streak",
      ],
      summary: `${ch.name} (${ch.type} — ${ch.associatedRodOrArea}). Verification: ${ch.verification}.`,
      structuredText: [
        `${ch.name} [${ch.type}] — ${ch.associatedRodOrArea}`,
        `Verification Status: ${ch.verification} (${ch.sourceLabel})`,
        `Core Requirements:\n${ch.coreRequirements.map((r) => `- ${r}`).join("\n")}`,
        `Restrictions:\n${ch.restrictions.map((r) => `- ${r}`).join("\n")}`,
        `Exact Entry / Unlock Sequence:\n${ch.exactEntrySequence.map((s, i) => `${i + 1}. ${s}`).join("\n")}`,
        ch.userSuppliedFacts?.length
          ? `User-Provided Correction Facts:\n${ch.userSuppliedFacts.map((u) => `- ${u}`).join("\n")}`
          : "",
        ch.externalContext?.length
          ? `External Multi-Source Corroboration:\n${ch.externalContext.map((e) => `- ${e}`).join("\n")}`
          : "",
        ch.rewards?.length ? `Rewards: ${ch.rewards.join("; ")}` : "",
        ch.discrepancyNote ? `DISCREPANCY / SEQUENCE NOTE: ${ch.discrepancyNote}` : "",
      ]
        .filter(Boolean)
        .join("\n"),
      relatedIds: related,
      url: ch.sourceUrl,
      sourceLabel: ch.sourceLabel,
      domain: getDomain(ch.sourceUrl),
      authority: ch.verification === "Wiki Verified" ? "Official / Wiki" : "Guide Database",
      lastVerified: ch.lastVerified,
      disagreementNote: ch.discrepancyNote,
      priority: ch.id === "terminus-challenge" ? 28 : 16,
    });
  }

  for (const m of ROD_MASTERIES_DATA) {
    const rodSlug = normalizeText(m.rodName).replace(/\s+/g, "-");
    const related = ["mastery-system-overview"];
    if (m.id === "mastery-halibut-harpoon") related.push("terminus-challenge", "halibut-harpoon");
    if (records.some((r) => r.id === rodSlug)) related.push(rodSlug);
    records.push({
      id: m.id,
      entityType: "mastery",
      name: `${m.rodName} Mastery`,
      aliases: [
        `${m.rodName.toLowerCase()} mastery`,
        `mastery ${m.rodName.toLowerCase()}`,
        ...(m.aliases ?? []),
      ],
      keywords: [
        "mastery",
        "mastery quest",
        "golden skin",
        m.rodName.toLowerCase(),
        ...(m.restrictions ? ["restriction", "without", "no", "streak"] : []),
        ...(m.fragmentOrKeyItem ? ["fragment", "merge", "terminus"] : []),
      ],
      summary: `${m.rodName} Mastery (${m.difficulty}) — ${m.tasks.length} requirement(s). Rewards: ${m.rewards.slice(0, 2).join(", ")}.`,
      structuredText: [
        `${m.rodName} Mastery [${m.difficulty}] — Verification: ${m.verification}`,
        m.fragmentOrKeyItem ? `Key Item / Fragment: ${m.fragmentOrKeyItem}` : "",
        `Tasks / Requirements:\n${m.tasks.map((t, i) => `${i + 1}. ${t}`).join("\n")}`,
        m.restrictions?.length ? `Restrictions:\n${m.restrictions.map((r) => `- ${r}`).join("\n")}` : "",
        `Rewards:\n${m.rewards.map((r) => `- ${r}`).join("\n")}`,
        m.discrepancyNote ? `DISCREPANCY NOTE: ${m.discrepancyNote}` : "",
      ]
        .filter(Boolean)
        .join("\n"),
      relatedIds: related,
      url: m.sourceUrl,
      sourceLabel: m.sourceLabel,
      domain: getDomain(m.sourceUrl),
      authority: m.verification === "Wiki Verified" ? "Official / Wiki" : "Guide Database",
      lastVerified: m.lastVerified,
      disagreementNote: m.discrepancyNote,
      priority: m.id === "mastery-halibut-harpoon" ? 24 : 11,
    });
  }

  // Core Fisch Systems (Shells/Calyra, Companions, Harpoon Guns, Spear Fishing, Lanterns, Gamepasses, Currencies)
  for (const sys of FISCH_SYSTEMS_OVERVIEW) {
    records.push({
      id: sys.id,
      entityType: "system",
      name: sys.name,
      aliases: sys.aliases,
      keywords: [sys.category.toLowerCase(), ...sys.aliases, "fisch", "system", "overview"],
      summary: sys.summary,
      structuredText: [
        `${sys.name} [${sys.category}]`,
        sys.summary,
        `Key Facts:\n${sys.keyFacts.map((f) => `- ${f}`).join("\n")}`,
        sys.restrictions?.length ? `Restrictions:\n${sys.restrictions.map((r) => `- ${r}`).join("\n")}` : "",
      ]
        .filter(Boolean)
        .join("\n"),
      relatedIds:
        sys.id === "sys-companions"
          ? ["terminus-challenge"]
          : sys.id === "sys-shells-calyra"
          ? ["shell-of-fortune", "shell-corrupt"]
          : [],
      url: sys.sourceUrl,
      sourceLabel: sys.sourceLabel,
      domain: getDomain(sys.sourceUrl),
      authority: "Official / Wiki",
      lastVerified: sys.lastVerified,
      priority: 18,
    });
  }

  // Accessories, Gloves / Gauntlets, Diving Gear, Oxygen Tanks & Utility Equipment
  for (const acc of ACCESSORIES_AND_EQUIPMENT_DATA) {
    records.push({
      id: acc.id,
      entityType: "accessory",
      name: acc.name,
      aliases: acc.aliases ?? [],
      keywords: [acc.category.toLowerCase(), acc.rarity.toLowerCase(), "accessory", "equipment", "gear", ...(acc.category === "Gloves / Gauntlets" ? ["glove", "gloves", "gauntlet", "gauntlets", "terminus"] : [])],
      summary: `${acc.name} (${acc.category}, ${acc.rarity}) — ${acc.effect}`,
      structuredText: [
        `${acc.name} [${acc.category} · ${acc.rarity}] — Verification: ${acc.verification}`,
        `Cost / Source: ${acc.costOrSource}`,
        `NPC / Location: ${acc.npcOrLocation}`,
        `Effect: ${acc.effect}`,
        acc.restrictions ? `Restrictions: ${acc.restrictions}` : "",
        acc.disagreementNote ? `DISCREPANCY NOTE: ${acc.disagreementNote}` : "",
      ]
        .filter(Boolean)
        .join("\n"),
      relatedIds: acc.category === "Gloves / Gauntlets" ? ["terminus-challenge"] : [],
      url: acc.sourceUrl,
      sourceLabel: acc.sourceLabel,
      domain: getDomain(acc.sourceUrl),
      authority: acc.verification === "Wiki Verified" ? "Official / Wiki" : "Guide Database",
      lastVerified: acc.lastVerified,
      disagreementNote: acc.disagreementNote,
      priority: acc.category === "Gloves / Gauntlets" ? 16 : 14,
    });
  }

  // Shells & Calyra's Altar
  for (const sh of SHELLS_DATA) {
    records.push({
      id: sh.id,
      entityType: "shell",
      name: sh.name,
      aliases: sh.aliases ?? [],
      keywords: ["shell", "shells", "calyra", "mermaid cove", "blessing", "buff", sh.category.toLowerCase()],
      summary: `${sh.name} (${sh.dropChance}, ${sh.duration}) — ${sh.buffs.join("; ")}.`,
      structuredText: [
        `${sh.name} [${sh.category}] — Verification: ${sh.verification}`,
        `Drop Chance / Type: ${sh.dropChance}`,
        `Duration: ${sh.duration}`,
        `Buffs / Effects:\n${sh.buffs.map((b) => `- ${b}`).join("\n")}`,
        `Obtainment: ${sh.obtainment}`,
      ].join("\n"),
      relatedIds: ["sys-shells-calyra"],
      url: sh.sourceUrl,
      sourceLabel: sh.sourceLabel,
      domain: getDomain(sh.sourceUrl),
      authority: sh.verification === "Wiki Verified" ? "Official / Wiki" : "Guide Database",
      lastVerified: sh.lastVerified,
      priority: 17,
    });
  }

  // Companions
  for (const comp of COMPANIONS_DATA) {
    records.push({
      id: comp.id,
      entityType: "companion",
      name: comp.name,
      aliases: [`${comp.name} companion`],
      keywords: ["companion", "companions", "pet", "satchel", comp.location.toLowerCase(), "terminus"],
      summary: `${comp.name} Companion (${comp.location}) — ${comp.passive}`,
      structuredText: [
        `${comp.name} [Companion · ${comp.availability}]`,
        `Location: ${comp.location}`,
        `Obtainment: ${comp.obtainment}`,
        `Passive / Ability: ${comp.passive}`,
        `Restriction: Companions must be unequipped during the Terminus Challenge (Halibut Harpoon mastery).`,
      ].join("\n"),
      relatedIds: ["sys-companions", "terminus-challenge"],
      url: comp.sourceUrl,
      sourceLabel: comp.sourceLabel,
      domain: getDomain(comp.sourceUrl),
      authority: "Guide Database",
      lastVerified: comp.lastVerified,
      priority: 15,
    });
  }

  // Newly extracted & cross-referenced Dec 2026 events, locations, endgame fish/rods, lanterns, codes & legacy Trello snapshot
  for (const item of EXPANDED_DEC2026_DATA) {
    if (records.some((r) => r.id === item.id)) continue;
    records.push({
      id: item.id,
      entityType: item.entityType,
      name: item.name,
      aliases: item.aliases,
      keywords: item.keywords,
      summary: item.summary,
      structuredText: item.structuredText,
      relatedIds: item.relatedIds,
      url: item.url,
      sourceLabel: item.sourceLabel,
      domain: item.domain,
      authority: item.authority,
      lastVerified: item.lastVerified,
      verificationStatus: item.disagreementNote ? "Conflicting information" : "Verified",
      disagreementNote: item.disagreementNote,
      priority: item.priority,
    });
  }

  // Enriched live Fisch Wiki API entities (baits, crates, geodes, events, mechanics, NPCs, items, locations)
  // Curated records ALWAYS win on duplicate name+entityType so no curated detail is ever overwritten.
  try {
    const enrichedPath = path.join(DATA_DIR, "enrichedWikiEntities.json");
    if (fs.existsSync(enrichedPath)) {
      const enriched = JSON.parse(fs.readFileSync(enrichedPath, "utf8")) as {
        entities?: Array<{
          id: string;
          entityType: KnowledgeEntityType;
          name: string;
          aliases: string[];
          keywords: string[];
          summary: string;
          structuredText: string;
          url: string;
          sourceLabel: string;
          lastEdited: string;
          verificationStatus?:
            | "Verified"
            | "Partially verified"
            | "Conflicting information"
            | "Unverified"
            | "Historical or unavailable";
          isOutdated?: boolean;
          isHistorical?: boolean;
        }>;
      };
      const existingNameType = new Set(
        records.map((r) => `${normalizeText(r.name)}::${r.entityType}`)
      );
      const existingIds = new Set(records.map((r) => r.id));
      for (const e of enriched.entities ?? []) {
        const key = `${normalizeText(e.name)}::${e.entityType}`;
        if (existingIds.has(e.id) || existingNameType.has(key)) continue;
        existingIds.add(e.id);
        existingNameType.add(key);
        records.push({
          id: e.id,
          entityType: e.entityType,
          name: e.name,
          aliases: e.aliases,
          keywords: e.keywords,
          summary: e.summary,
          structuredText: e.structuredText,
          relatedIds: [],
          url: e.url,
          sourceLabel: e.sourceLabel,
          domain: "fisch.fandom.com",
          authority: "Official / Wiki",
          lastVerified: e.lastEdited || "Dec 2026",
          verificationStatus: e.verificationStatus || "Partially verified",
          disagreementNote: e.isOutdated
            ? "Marked {{Outdated}} on Fisch Wiki — verify current values live in-game."
            : undefined,
          priority: e.verificationStatus === "Verified" ? 8 : 6,
        });
      }
    }
  } catch (err) {
    console.warn("Could not load enrichedWikiEntities.json:", err);
  }

  // Load enriched live Fisch Wiki FISH catalog (1,463 individually structured fish)
  // Curated fish records ALWAYS win on duplicate name::fish so curated notes are never overwritten.
  try {
    const fishPath = path.join(DATA_DIR, "enrichedFishCatalog.json");
    if (fs.existsSync(fishPath)) {
      const fishFile = JSON.parse(fs.readFileSync(fishPath, "utf8")) as {
        fish?: Array<{
          id: string;
          name: string;
          aliases?: string[];
          keywords?: string[];
          summary: string;
          structuredText: string;
          url: string;
          sourceLabel: string;
          lastEdited: string;
          verificationStatus?: KnowledgeRecord["verificationStatus"];
          isOutdated?: boolean;
          spamStripped?: boolean;
          relatedLocations?: string[];
          relatedBaits?: string[];
        }>;
      };
      const existingNameType = new Set(
        records.map((r) => `${normalizeText(r.name)}::${r.entityType}`)
      );
      const existingIds = new Set(records.map((r) => r.id));
      for (const f of fishFile.fish ?? []) {
        const key = `${normalizeText(f.name)}::fish`;
        if (existingIds.has(f.id) || existingNameType.has(key)) continue;
        existingIds.add(f.id);
        existingNameType.add(key);
        const relIds: string[] = [];
        for (const loc of f.relatedLocations ?? []) {
          const slug = normalizeText(loc).replace(/\s+/g, "-");
          if (records.some((r) => r.id === slug)) relIds.push(slug);
        }
        for (const b of f.relatedBaits ?? []) {
          const slug = normalizeText(b).replace(/\s+/g, "-");
          if (records.some((r) => r.id === slug)) relIds.push(slug);
        }
        records.push({
          id: f.id,
          entityType: "fish",
          name: f.name,
          aliases: f.aliases ?? [f.name],
          keywords: f.keywords ?? [f.name, "fish"],
          summary: f.summary,
          structuredText: f.structuredText,
          relatedIds: Array.from(new Set(relIds)).slice(0, 4),
          url: f.url,
          sourceLabel: f.sourceLabel,
          domain: "fisch.fandom.com",
          authority: "Official / Wiki",
          lastVerified: f.lastEdited || "Dec 2026",
          verificationStatus: f.verificationStatus || "Partially verified",
          disagreementNote: f.spamStripped
            ? "Live Fisch Wiki revision contained spam external links; stripped and flagged for cross-check."
            : f.isOutdated
            ? "Marked {{Outdated}} on Fisch Wiki — spawn conditions or value may have changed."
            : undefined,
          priority: f.verificationStatus === "Verified" ? 8 : 6,
        });
      }
    }
  } catch (err) {
    console.warn("Could not load enrichedFishCatalog.json:", err);
  }

  // Load enriched live Fisch Wiki RODS catalog (268 individually structured rods)
  // Curated RODS_DATA records ALWAYS win on duplicate name::rod so curated/vandalism-free stats dominate.
  try {
    const rodsPath = path.join(DATA_DIR, "enrichedRodsCatalog.json");
    if (fs.existsSync(rodsPath)) {
      const rodsFile = JSON.parse(fs.readFileSync(rodsPath, "utf8")) as {
        rods?: Array<{
          id: string;
          name: string;
          aliases?: string[];
          keywords?: string[];
          summary: string;
          structuredText: string;
          url: string;
          sourceLabel: string;
          lastEdited: string;
          verificationStatus?: KnowledgeRecord["verificationStatus"];
          isOutdated?: boolean;
          isVandalized?: boolean;
        }>;
      };
      const existingNameType = new Set(
        records.map((r) => `${normalizeText(r.name)}::${r.entityType}`)
      );
      const existingIds = new Set(records.map((r) => r.id));
      for (const r of rodsFile.rods ?? []) {
        const key = `${normalizeText(r.name)}::rod`;
        if (existingIds.has(r.id) || existingNameType.has(key)) continue;
        existingIds.add(r.id);
        existingNameType.add(key);
        records.push({
          id: r.id,
          entityType: "rod",
          name: r.name,
          aliases: r.aliases ?? [r.name],
          keywords: r.keywords ?? [r.name, "rod"],
          summary: r.summary,
          structuredText: r.structuredText,
          relatedIds: [],
          url: r.url,
          sourceLabel: r.sourceLabel,
          domain: "fisch.fandom.com",
          authority: "Official / Wiki",
          lastVerified: r.lastEdited || "Dec 2026",
          verificationStatus: r.verificationStatus || "Partially verified",
          disagreementNote: r.isVandalized
            ? "Live Fisch Wiki revision contained vandalized or impossible stats — corrupted values were withheld; cross-check against verified in-game stats."
            : r.isOutdated
            ? "Marked {{Outdated}} on Fisch Wiki — stats or passive mechanics may have changed."
            : undefined,
          priority: r.verificationStatus === "Verified" ? 9 : 6,
        });
      }
    }
  } catch (err) {
    console.warn("Could not load enrichedRodsCatalog.json:", err);
  }

  // Load complete Boat & Boat-Variant Database (196 entries; clearly distinguishes standalone/event boats from interchangeable skins)
  try {
    const boatsPath = path.join(DATA_DIR, "boatSkinsDatabase.json");
    if (fs.existsSync(boatsPath)) {
      const boatsFile = JSON.parse(fs.readFileSync(boatsPath, "utf8")) as {
        boats?: Array<{
          id: string;
          name: string;
          itemKind: string;
          associatedBoat: string;
          tab: string;
          sourceType: string;
          availability: string;
          isVariant?: boolean;
          releaseOrEvent?: string;
          summary: string;
          structuredText: string;
          sourceUrl: string;
          lastEdited: string;
          verificationStatus?: KnowledgeRecord["verificationStatus"];
          warnings?: string[];
        }>;
      };
      // Add canonical overview record distinguishing Boat Skins vs Standalone Boats
      records.push({
        id: "boat-skins-overview-guide",
        entityType: "boat_skin",
        name: "Fisch Boats & Boat Skins Clarification Database",
        aliases: [
          "boat skins",
          "boat skin",
          "all boat skins",
          "what boat skins exist",
          "limited boat skins",
          "boat variants",
          "skins for boats",
          "boats list",
        ],
        keywords: ["boat", "boats", "boat skin", "boat skins", "watercraft", "jetski", "speedboat", "rowboat", "shipwright", "advent calendar", "fischmas", "robux", "code boats", "rod mastery boats"],
        summary: `Complete database of ${boatsFile.boats?.length ?? 0} documented Fisch boats & variant boats. Clarifies that Fisch has NO separate interchangeable "Boat Skin" equip category like Rod Skins — alternative designs are standalone/event/code/Robux boats.`,
        structuredText: [
          `Fisch Boats & Boat Skins Overview (${boatsFile.boats?.length ?? 0} catalogued entries):`,
          `- CRITICAL DISTINCTION: Neither Fischipedia nor Fisch Wiki defines an interchangeable "Boat Skin" equip slot comparable to Rod Skins, Companion Skins, or Harpoon Gun Skins.`,
          `- What players commonly call "boat skins" are actually standalone/event/variant boat items spawned from the Shipwright (e.g., Festive/Holiday boats, Code boats, Robux bundle boats, Rod Mastery boats, and Advent Calendar boats).`,
          `- Breakdown by tab: Regular Boats (16), Utility Boats (4), Rod Mastery Boats (5), Limited-Time Boats (36), Available Robux Boats (3), Unavailable/Retired Robux Boats (90), Miscellaneous Boats (16), Code Boats (3: Crimson Jetski, Atlantean Quacker, Scarlet Pirate Ship), Exclusive/Creator Boats (3: Chair, Camera Boat, Head Of Cthulu), plus individual wiki pages & Advent Calendar entries (incl. Northstar-Ski).`,
          `- Note on crates: Skin Crates contain Rod Skins (plus duplicate C$ refunds), NOT confirmed boat skins.`,
        ].join("\n"),
        relatedIds: ["skins-overview-guide"],
        url: "https://fisch.fandom.com/wiki/Boats",
        sourceLabel: "Fisch Wiki + Fischipedia (search-indexed)",
        domain: "fisch.fandom.com",
        authority: "Official / Wiki",
        lastVerified: "Dec 2026",
        verificationStatus: "Verified",
        priority: 15,
      });

      const existingIds = new Set(records.map((r) => r.id));
      for (const b of boatsFile.boats ?? []) {
        if (existingIds.has(b.id)) continue;
        existingIds.add(b.id);
        records.push({
          id: b.id,
          entityType: "boat",
          name: b.name,
          aliases: [
            b.name,
            b.name.replace(/\s*\(Boat\)\s*$/i, "").trim(),
            `${b.name} boat`,
            ...(b.isVariant ? [`${b.name} boat skin`] : []),
          ].filter((v, idx, arr) => v && arr.indexOf(v) === idx),
          keywords: Array.from(
            new Set([
              ...normalizeText(b.name).split(" ").filter((w) => w.length >= 2),
              "boat",
              "shipwright",
              ...(b.isVariant ? ["skin", "variant"] : []),
              ...normalizeText(b.sourceType).split(" ").filter((w) => w.length >= 3),
              ...(b.releaseOrEvent ? normalizeText(b.releaseOrEvent).split(" ").filter((w) => w.length >= 3) : []),
            ])
          ).slice(0, 18),
          summary: b.summary,
          structuredText: b.structuredText,
          relatedIds: ["boat-skins-overview-guide"],
          url: b.sourceUrl,
          sourceLabel: `Fisch Boat DB (${b.verificationStatus || "Partially verified"})`,
          domain: getDomain(b.sourceUrl),
          authority: "Official / Wiki",
          lastVerified: b.lastEdited || "Dec 2026",
          verificationStatus: b.verificationStatus || "Partially verified",
          disagreementNote: b.warnings?.length ? b.warnings.join(" ") : undefined,
          priority: b.verificationStatus === "Verified" ? 9 : 7,
        });
      }
    }
  } catch (err) {
    console.warn("Could not load boatSkinsDatabase.json:", err);
  }

  return records;
}

interface BoatDatabaseFile {
  generatedAt: string;
  domainNote: string;
  sources: string[];
  totalDiscoveredTableRows: number;
  totalIndividualPagesFetched: number;
  totalEntries: number;
  skinsArchiveBoatsEnriched: number;
  tabCounts: Record<string, number>;
  byVerificationStatus: Record<string, number>;
  bySourceType: Record<string, number>;
  boats: Array<{
    id: string;
    name: string;
    itemKind: string;
    isInterchangeableSkin: boolean;
    associatedBoat: string;
    tab: string;
    sourceType: string;
    availability: string;
    isVariant: boolean;
    isHistorical: boolean;
    releaseOrEvent?: string;
    requirements?: string;
    obtainment?: string;
    stats: Record<string, string | undefined>;
    verificationStatus: string;
    sourceUrl: string;
    lastEdited: string;
    summary: string;
  }>;
}

const BOAT_DATABASE: BoatDatabaseFile = (() => {
  try {
    const p = path.join(DATA_DIR, "boatSkinsDatabase.json");
    if (fs.existsSync(p)) {
      return JSON.parse(fs.readFileSync(p, "utf8")) as BoatDatabaseFile;
    }
  } catch {
    // ignore
  }
  return {
    generatedAt: "",
    domainNote: "",
    sources: [],
    totalDiscoveredTableRows: 0,
    totalIndividualPagesFetched: 0,
    totalEntries: 0,
    skinsArchiveBoatsEnriched: 0,
    tabCounts: {},
    byVerificationStatus: {},
    bySourceType: {},
    boats: [],
  };
})();

export function searchBoatsDatabase(q = "", tab = "", availability = "", limit = 40) {
  const qNorm = normalizeText(q);
  const tabNorm = normalizeText(tab);
  const availNorm = normalizeText(availability);
  const filtered = BOAT_DATABASE.boats.filter((b) => {
    if (tabNorm && !normalizeText(b.tab).includes(tabNorm) && !normalizeText(b.sourceType).includes(tabNorm)) {
      return false;
    }
    if (availNorm && !normalizeText(b.availability).includes(availNorm)) {
      return false;
    }
    if (!qNorm) return true;
    const hay = normalizeText(`${b.name} ${b.associatedBoat} ${b.tab} ${b.sourceType} ${b.releaseOrEvent || ""} ${b.obtainment || ""}`);
    return hay.includes(qNorm);
  });
  return {
    domainNote: BOAT_DATABASE.domainNote,
    totalEntries: BOAT_DATABASE.totalEntries,
    tabCounts: BOAT_DATABASE.tabCounts,
    byVerificationStatus: BOAT_DATABASE.byVerificationStatus,
    bySourceType: BOAT_DATABASE.bySourceType,
    count: filtered.length,
    boats: filtered.slice(0, limit),
  };
}

const KNOWLEDGE_RECORDS: KnowledgeRecord[] = buildKnowledgeGraph();
const RECORD_BY_ID = new Map<string, KnowledgeRecord>(KNOWLEDGE_RECORDS.map((r) => [r.id, r]));

// Pre-computed fast scoring index across 2,400+ records (eliminates per-query RegExp compilation & full-table scans!)
interface PrecomputedRecord {
  record: KnowledgeRecord;
  nameNorm: string;
  nameWords4: string[];
  nameRe: RegExp | null;
  aliasesNorm: string[];
  aliasRes: Array<{ alias: string; re: RegExp }>;
  kwTokens: Set<string>;
  bodyTokens: Set<string>;
}

const escapeReStatic = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function collapseDottedAcronym(input: string): string | null {
  if (!/(?:[A-Za-z]\.){2,}/.test(input)) return null;
  const collapsed = input.replace(/[^A-Za-z0-9]/g, "").toLowerCase();
  return collapsed.length >= 2 ? collapsed : null;
}

const PRECOMPUTED_RECORDS: PrecomputedRecord[] = KNOWLEDGE_RECORDS.map((rec) => {
  const nameNorm = normalizeText(rec.name);
  const acronym = collapseDottedAcronym(rec.name);
  const aliasesNorm = Array.from(
    new Set([
      ...rec.aliases.map((a) => normalizeText(a)).filter((a) => a.length >= 2),
      ...(acronym ? [acronym] : []),
    ])
  );
  const kwTokens = new Set(
    normalizeText(`${rec.name} ${rec.aliases.join(" ")} ${rec.keywords.join(" ")}`).split(" ").filter(Boolean)
  );
  if (acronym) kwTokens.add(acronym);
  const bodyTokens = new Set(normalizeText(rec.summary).split(" ").filter(Boolean));
  return {
    record: rec,
    nameNorm,
    nameWords4: nameNorm.split(" ").filter((w) => w.length >= 4),
    nameRe: nameNorm.length >= 2 ? new RegExp(`\\b${escapeReStatic(nameNorm)}\\b`) : null,
    aliasesNorm,
    aliasRes: aliasesNorm.map((a) => ({ alias: a, re: new RegExp(`\\b${escapeReStatic(a)}\\b`) })),
    kwTokens,
    bodyTokens,
  };
});

// Direct Unicode/emoji lookup map for non-ASCII entity names (e.g., 🐋, 🦋, 🦑)
const EMOJI_RECORDS: Array<{ token: string; id: string }> = KNOWLEDGE_RECORDS.filter(
  (r) => normalizeText(r.name).length === 0 && r.name.trim().length > 0
).map((r) => ({ token: r.name.trim(), id: r.id }));

const PRECOMPUTED_BY_ID = new Map<string, PrecomputedRecord>(
  PRECOMPUTED_RECORDS.map((p) => [p.record.id, p])
);

// O(1) exact phrase map for normalized names & aliases (ensures multi-word names like "Enchant Relic"
// are never pruned even when all constituent words are high-frequency entity-type nouns)
const EXACT_NAME_MAP = new Map<string, string[]>();
for (const pre of PRECOMPUTED_RECORDS) {
  for (const phrase of [pre.nameNorm, ...pre.aliasesNorm]) {
    if (phrase.length < 3) continue;
    const list = EXACT_NAME_MAP.get(phrase);
    if (list) {
      if (!list.includes(pre.record.id)) list.push(pre.record.id);
    } else {
      EXACT_NAME_MAP.set(phrase, [pre.record.id]);
    }
  }
}

// Inverted full-text index across curated + extracted knowledge graph
const INVERTED_INDEX = new Map<string, Set<string>>();
// 3-char prefix index for fast typo candidate generation without scanning all 2,400+ records
const PREFIX_INDEX = new Map<string, Set<string>>();

for (const pre of PRECOMPUTED_RECORDS) {
  const rec = pre.record;
  const acronym = collapseDottedAcronym(rec.name);
  const bag = normalizeText(
    `${rec.name} ${rec.aliases.join(" ")} ${rec.keywords.join(" ")} ${rec.summary} ${rec.structuredText}`
  );
  const tokensToIndex = bag.split(" ");
  if (acronym) tokensToIndex.push(acronym);
  for (const t of tokensToIndex) {
    if (t.length < 2) continue;
    for (const key of [t, singularize(t)]) {
      let set = INVERTED_INDEX.get(key);
      if (!set) {
        set = new Set();
        INVERTED_INDEX.set(key, set);
      }
      set.add(rec.id);
    }
  }
  for (const nw of pre.nameWords4) {
    const pfx = nw.slice(0, 3);
    let pset = PREFIX_INDEX.get(pfx);
    if (!pset) {
      pset = new Set();
      PREFIX_INDEX.set(pfx, pset);
    }
    pset.add(rec.id);
  }
}

export function getKnowledgeStats() {
  const counts: Record<string, number> = {};
  const verificationStatusCounts: Record<string, number> = {};
  for (const r of KNOWLEDGE_RECORDS) {
    counts[r.entityType] = (counts[r.entityType] ?? 0) + 1;
    const vs =
      r.verificationStatus ??
      (r.disagreementNote ? "Conflicting information" : "Verified");
    verificationStatusCounts[vs] = (verificationStatusCounts[vs] ?? 0) + 1;
  }
  const skinsArchiveAny = SKINS_ARCHIVE as SkinsArchiveFile & {
    countsByVerificationStatus?: Record<string, number>;
  };
  return {
    totalRecords: KNOWLEDGE_RECORDS.length,
    enrichedWikiEntitiesCount: KNOWLEDGE_RECORDS.filter((r) => r.id.startsWith("wiki-")).length,
    verificationStatusCounts,
    totalWikiArticlesIndexed: WIKI_CATALOG.totalArticles,
    totalSkinsAndCosmetics: SKINS_ARCHIVE.totalSkinsAndCosmetics,
    skinCratesCount: SKINS_ARCHIVE.skinCrates.length,
    removedHistoricalCount: REMOVED_ARTICLES.length,
    rodsCount: RODS_DATA.length,
    structuredRodsCount: counts.rod ?? RODS_DATA.length,
    wikiRodsCount: WIKI_CATALOG.typeCounts.rod ?? 0,
    wikiFishCount: WIKI_CATALOG.typeCounts.fish ?? 0,
    wikiLocationsCount: WIKI_CATALOG.typeCounts.location ?? 0,
    wikiNpcsCount: WIKI_CATALOG.typeCounts.npc ?? 0,
    fishCount: FISH_DATA.length,
    structuredFishCount: counts.fish ?? FISH_DATA.length,
    boatDatabaseCount: BOAT_DATABASE.totalEntries,
    boatDatabaseStats: {
      totalEntries: BOAT_DATABASE.totalEntries,
      totalDiscoveredTableRows: BOAT_DATABASE.totalDiscoveredTableRows,
      totalIndividualPagesFetched: BOAT_DATABASE.totalIndividualPagesFetched,
      tabCounts: BOAT_DATABASE.tabCounts,
      byVerificationStatus: BOAT_DATABASE.byVerificationStatus,
      bySourceType: BOAT_DATABASE.bySourceType,
      skinsArchiveBoatsEnriched: BOAT_DATABASE.skinsArchiveBoatsEnriched,
    },
    baitsCount: counts.bait ?? BAITS_DATA.length,
    mutationsCount: MUTATIONS_DATA.length,
    totemsCount: TOTEMS_DATA.length,
    enchantsCount: FULL_ENCHANTMENTS_DATA.length,
    relicsCount: RELICS_ECOSYSTEM_DATA.length,
    locationsCount: counts.location ?? LOCATIONS_DATA.length,
    npcsCount: counts.npc ?? 0,
    eventsCount: counts.event ?? 0,
    itemsCount: counts.item ?? 0,
    mechanicsCount: counts.mechanic ?? 0,
    questsCount: QUESTS_DATA.length,
    masteriesCount: ROD_MASTERIES_DATA.length,
    challengesCount: FRAGMENTS_AND_TRIALS_DATA.length,
    accessoriesCount: ACCESSORIES_AND_EQUIPMENT_DATA.length,
    shellsCount: SHELLS_DATA.length,
    companionsCount: COMPANIONS_DATA.length + EXPANDED_DEC2026_DATA.filter((e) => e.entityType === "companion").length,
    systemsCount: FISCH_SYSTEMS_OVERVIEW.length,
    expandedDec2026Count: EXPANDED_DEC2026_DATA.length,
    deltaWikiArticlesCount: DELTA_ARTICLES_COUNT,
    sourceRegistryCount: FISCH_SOURCE_REGISTRY.length,
    accessibleSourcesCount: FISCH_SOURCE_REGISTRY.filter((s) =>
      s.accessStatus === "Accessible (API)" || s.accessStatus === "Accessible (HTML)"
    ).length,
    farmingSpotsCount: FARMING_SPOTS_DATA.length,
    skinsByCategory: SKINS_ARCHIVE.countsByCategory,
    skinsByAvailability: SKINS_ARCHIVE.countsByAvailability,
    skinsByVerification: SKINS_ARCHIVE.countsByVerification,
    skinsByVerificationStatus: skinsArchiveAny.countsByVerificationStatus ?? {},
    wikiTypeCounts: WIKI_CATALOG.typeCounts,
    lastVerified: "Dec 29, 2026",
    sourcesIndexed: [
      `fisch.fandom.com (${WIKI_CATALOG.totalArticles.toLocaleString()} articles indexed, live API + ${KNOWLEDGE_RECORDS.filter((r) => r.id.startsWith("wiki-")).length} full entity records)`,
      "fischipedia.org (cross-referenced via search index; HTTP 403 direct fetch)",
      "games.roblox.com & groups.roblox.com (official live game & community)",
      "discord.gg/fisch (official server metadata)",
      "robloxden.com (Dec 2026 codes HTML verified)",
      "game.guide (Dec 2026 value list HTML verified)",
      "trello.com/b/k8WMQFb3 (legacy Jan 2025 snapshot — 355 cards)",
    ],
    counts,
  };
}

export function getSourceRegistryPayload() {
  let syncState: Record<string, unknown> | null = null;
  try {
    const statePath = path.join(DATA_DIR, "sourceSyncState.json");
    if (fs.existsSync(statePath)) {
      syncState = JSON.parse(fs.readFileSync(statePath, "utf8")) as Record<string, unknown>;
    }
  } catch {
    syncState = null;
  }
  return {
    totalSources: FISCH_SOURCE_REGISTRY.length,
    requestedSourcesCount: FISCH_SOURCE_REGISTRY.filter((s) => s.requestedInBrief).length,
    additionalDiscoveredCount: FISCH_SOURCE_REGISTRY.filter((s) => !s.requestedInBrief).length,
    priorityOrder: SOURCE_PRIORITY_ORDER,
    sources: FISCH_SOURCE_REGISTRY,
    lastSyncState: syncState,
    deltaWikiArticlesCount: DELTA_ARTICLES_COUNT,
  };
}

// ---------- Live Fandom Wiki Layer (No Poisoned Error Caching) ----------

interface CacheItem<T> {
  value: T;
  expiresAt: number;
}
interface WikiPage {
  title: string;
  url: string;
  content: string;
  rawCleaned: string;
}

const WIKI_CACHE_TTL_MS = 12 * 60 * 1000;
const NOT_FOUND_TTL_MS = 3 * 60 * 1000;
const MAX_CACHE_ENTRIES = 300;

const wikiSearchCache = new Map<string, CacheItem<WikiPage[]>>();
const wikiPageCache = new Map<string, CacheItem<WikiPage | null>>();
const inFlightPage = new Map<string, Promise<{ page: WikiPage | null; hadError: boolean }>>();
const inFlightSearch = new Map<string, Promise<{ pages: WikiPage[]; hadError: boolean }>>();

function getCached<T>(map: Map<string, CacheItem<T>>, key: string): T | undefined {
  const hit = map.get(key);
  if (!hit) return undefined;
  if (Date.now() > hit.expiresAt) {
    map.delete(key);
    return undefined;
  }
  map.delete(key);
  map.set(key, hit);
  return hit.value;
}

function setCached<T>(map: Map<string, CacheItem<T>>, key: string, value: T, ttlMs = WIKI_CACHE_TTL_MS) {
  if (map.size >= MAX_CACHE_ENTRIES) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined) map.delete(oldest);
  }
  map.set(key, { value, expiresAt: Date.now() + ttlMs });
}

function cleanWikitextFull(raw: string): string {
  return raw
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, "")
    .replace(/<ref[^>]*\/>/gi, "")
    .replace(/\[\[File:[^\]]+\]\]/gi, "")
    .replace(/\[\[Image:[^\]]+\]\]/gi, "")
    .replace(/\[\[Category:[^\]]+\]\]/gi, "")
    .replace(/\{\{LocationColor\|([^}|]+)[^}]*\}\}/gi, "$1")
    .replace(/\{\{Rarity\|[^|}]+\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Enchantment\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Mutation\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{C\$\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Lure Speed\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Luck\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Control\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Resilience\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Max ?[Kk]g\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Progress Speed\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Disturbance\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Cost\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{([A-Za-z]+)F\}\}/g, "$1")
    .replace(/\{\{Unobtainable[^}]*\}\}/gi, "[STATUS: UNOBTAINABLE / LIMITED]")
    .replace(/\{\{Removed[^}]*\}\}/gi, "[STATUS: REMOVED]")
    .replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, "$2")
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .replace(/<br\s*\/?>/gi, ", ")
    .replace(/<[^>]+>/g, "")
    .replace(/'''?/g, "")
    .replace(/\{\|\s*class="[^"]*"/g, "[TABLE]")
    .replace(/\|\}/g, "[/TABLE]")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, 48000);
}

function sliceRelevantWikiContent(rawCleaned: string, queryTerms: string[]): string {
  if (rawCleaned.length <= 5000) return rawCleaned;
  const cleanTerms = queryTerms.map((t) => normalizeText(t)).filter((t) => t.length >= 3);
  if (cleanTerms.length === 0) {
    const head = rawCleaned.slice(0, 2600);
    const tail = rawCleaned.slice(2600);
    const keySectionIdx = tail.search(/==\s*(?:Obtainment|How to Obtain|Passive|Quest|Requirements|Possible Enchantments|Overview)/i);
    if (keySectionIdx >= 0) {
      return `${head}\n...\n${tail.slice(keySectionIdx, keySectionIdx + 2300)}`.slice(0, 5000);
    }
    return rawCleaned.slice(0, 5000);
  }

  // Split giant pages (e.g., Enchantments 37KB!) by table rows/sections so late entries NEVER get truncated!
  const chunks = rawCleaned.split(/\n(?=\|-\s*id="|==+|\*\s|\n)/);
  const scored: Array<{ text: string; score: number; idx: number }> = [];
  for (let i = 0; i < chunks.length; i++) {
    const c = chunks[i].trim();
    if (!c) continue;
    const low = c.toLowerCase();
    let score = 0;
    for (const term of cleanTerms) {
      if (low.includes(term)) score += term.length >= 6 ? 15 : 8;
    }
    if (score > 0) scored.push({ text: c.slice(0, 900), score, idx: i });
  }

  if (scored.length === 0) return rawCleaned.slice(0, 4800);
  scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
  const intro = rawCleaned.slice(0, 750);
  const picked: string[] = [intro];
  let total = intro.length;
  for (const item of scored) {
    if (total + item.text.length > 4850) break;
    picked.push(item.text);
    total += item.text.length;
  }
  return picked.join("\n...\n");
}

function fetchFandomPage(
  pageTitle: string,
  timeoutMs: number
): Promise<{ page: WikiPage | null; hadError: boolean }> {
  const key = normalizeText(pageTitle);
  const cached = getCached(wikiPageCache, key);
  if (cached !== undefined) return Promise.resolve({ page: cached, hadError: false });
  const existing = inFlightPage.get(key);
  if (existing) return existing;

  const task = (async (): Promise<{ page: WikiPage | null; hadError: boolean }> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const canonicalTitle = toWikiTitleCase(pageTitle);
      const url = new URL("https://fisch.fandom.com/api.php");
      url.searchParams.set("action", "parse");
      url.searchParams.set("page", canonicalTitle);
      url.searchParams.set("prop", "wikitext");
      url.searchParams.set("redirects", "1");
      url.searchParams.set("format", "json");

      const res = await fetch(url.toString(), {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });
      clearTimeout(timer);
      if (!res.ok) return { page: null, hadError: res.status >= 500 || res.status === 429 };
      const data = (await res.json()) as {
        error?: { code?: string };
        parse?: { title?: string; wikitext?: { "*"?: string } };
      };
      if (data.error?.code === "missingtitle" || !data.parse?.wikitext?.["*"]) {
        setCached(wikiPageCache, key, null, NOT_FOUND_TTL_MS);
        return { page: null, hadError: false };
      }

      const resolvedTitle = data.parse.title || canonicalTitle;
      const rawCleaned = cleanWikitextFull(data.parse.wikitext["*"]);
      if (rawCleaned.length < 25) {
        setCached(wikiPageCache, key, null, NOT_FOUND_TTL_MS);
        return { page: null, hadError: false };
      }

      const page: WikiPage = {
        title: `${resolvedTitle} — Fisch Wiki`,
        url: `https://fisch.fandom.com/wiki/${encodeURIComponent(resolvedTitle.replace(/ /g, "_"))}`,
        content: sliceRelevantWikiContent(rawCleaned, []),
        rawCleaned,
      };
      setCached(wikiPageCache, key, page);
      setCached(wikiPageCache, normalizeText(resolvedTitle), page);
      return { page, hadError: false };
    } catch {
      clearTimeout(timer);
      return { page: null, hadError: true };
    } finally {
      inFlightPage.delete(key);
    }
  })();

  inFlightPage.set(key, task);
  return task;
}

function searchFandomWiki(
  query: string,
  timeoutMs: number
): Promise<{ pages: WikiPage[]; hadError: boolean }> {
  const key = normalizeText(query);
  if (!key) return Promise.resolve({ pages: [], hadError: false });
  const cached = getCached(wikiSearchCache, key);
  if (cached !== undefined) return Promise.resolve({ pages: cached, hadError: false });
  const existing = inFlightSearch.get(key);
  if (existing) return existing;

  const task = (async (): Promise<{ pages: WikiPage[]; hadError: boolean }> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const url = new URL("https://fisch.fandom.com/api.php");
      url.searchParams.set("action", "query");
      url.searchParams.set("list", "search");
      url.searchParams.set("srsearch", query);
      url.searchParams.set("format", "json");
      url.searchParams.set("srlimit", "6");

      const res = await fetch(url.toString(), {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });
      clearTimeout(timer);
      if (!res.ok) return { pages: [], hadError: true };

      const data = (await res.json()) as {
        query?: { search?: Array<{ title: string; size: number }> };
      };
      const rawHits = (data.query?.search ?? []).filter((h) => h.size > 150);
      if (rawHits.length === 0) {
        setCached(wikiSearchCache, key, [], NOT_FOUND_TTL_MS);
        return { pages: [], hadError: false };
      }

      const queryTokens = key.split(" ").filter((t) => t.length >= 3 && !FILLER_WORDS.has(t));
      const ranked = rawHits
        .map((h) => {
          const titleNorm = normalizeText(h.title);
          const titleTokens = titleNorm.split(" ").filter((t) => t.length >= 2);
          let score = 0;
          if (titleNorm === key) score += 200;
          else if (titleNorm.startsWith(key)) score += 110;
          else if (titleNorm.includes(key)) score += 70;
          const exactTokenHits = queryTokens.filter((t) => {
            const s = singularize(t);
            return titleTokens.some((tt) => tt === t || singularize(tt) === s);
          }).length;
          const partialRatio = queryTokens.length > 0 ? exactTokenHits / queryTokens.length : 0;
          score += exactTokenHits * 28;
          score += diceSimilarity(key, titleNorm) * 45;
          if (/^(fishing rods|rod skins|list of)/i.test(h.title)) score -= 30;
          return { hit: h, score, partialRatio, exactTokenHits, titleNorm };
        })
        .filter((item) => {
          if (item.titleNorm === key || item.titleNorm.includes(key)) return true;
          if (queryTokens.length >= 3) return item.partialRatio >= 0.6 && item.score >= 55;
          if (queryTokens.length === 2) return item.exactTokenHits >= 1 && item.score >= 42;
          return item.score >= 38;
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 2);

      if (ranked.length === 0) {
        setCached(wikiSearchCache, key, [], NOT_FOUND_TTL_MS);
        return { pages: [], hadError: false };
      }

      const results = await Promise.all(ranked.map(({ hit }) => fetchFandomPage(hit.title, timeoutMs)));
      const pages = results.map((r) => r.page).filter((p): p is WikiPage => p !== null);
      const hadError = results.some((r) => r.hadError);

      if (!hadError) {
        setCached(wikiSearchCache, key, pages, pages.length > 0 ? WIKI_CACHE_TTL_MS : NOT_FOUND_TTL_MS);
      }
      return { pages, hadError };
    } catch {
      clearTimeout(timer);
      return { pages: [], hadError: true };
    } finally {
      inFlightSearch.delete(key);
    }
  })();

  inFlightSearch.set(key, task);
  return task;
}

// ---------- Query Analysis & Matching ----------

const FILLER_WORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "what", "where", "when",
  "how", "why", "can", "does", "dont", "do", "is", "are", "was", "were", "have",
  "has", "need", "get", "obtain", "find", "best", "good", "should", "use", "using",
  "about", "roblox", "fisch", "help", "stuck", "next", "please", "tell", "me",
  "give", "make", "sure", "more", "some", "also", "like", "know", "really",
  "actually", "explain", "could", "would", "info", "information", "stats",
  "statistics", "passive", "passives", "worth", "compare", "between", "vs",
  "versus", "everything", "guide", "tutorial", "work", "works", "hi", "hello", "hey",
  "still", "obtainable", "skin", "skins", "difference", "introduced", "originally",
]);

const UPDATE_SENSITIVE_TERMS = [
  "new", "latest", "update", "updated", "patch", "nerf", "buff", "changed",
  "today", "recent", "2026", "limited", "rework", "still obtainable", "unobtainable",
];

const FOLLOW_UP_PATTERNS = [
  /\b(it|its|that|this|there|here|they|them|those|same|above)\b/i,
  /^(and|also|what about|how about|where do i go|which enchant|is it worth|why isn)/i,
  /\bi['’]?m standing next to\b/i,
  /\bdon['’]?t have a coordinate\b/i,
  /\bwithout a (?:coordinate )?map\b/i,
];

function extractCandidateEntityPhrases(text: string): string[] {
  const phrases: string[] = [];
  const norm = normalizeText(text);

  for (const m of text.matchAll(/["“']([^"”']{3,40})["”']/g)) {
    phrases.push(m[1].trim());
  }

  const cleaned = norm
    .replace(
      /^(?:how (?:do i|was|is)(?: the)?(?: get| obtain| find| unlock| craft| beat| catch| complete| originally obtained)?|what (?:is|are)(?: the)?(?: stats| passives?| best enchantments?| difference between)?(?: for| of| on)?|where (?:is|can i find|do i get|do i go for)|tell me about|explain|info on|give me details on|is|can i (?:still )?(?:get|obtain)|which event introduced)\s+/i,
      ""
    )
    .replace(/\b(?:in fisch|in roblox fisch|skin|originally obtained|still obtainable|right now|and what does it do|stats|passives?|worth it)\s*$/gi, "")
    .trim();

  if (cleaned.length >= 3 && cleaned.split(" ").length <= 5) phrases.push(cleaned);

  for (const m of text.matchAll(/\b([A-Z][a-zA-Z'’]+(?:\s+(?:of|the|in|[A-Z][a-zA-Z'’]+)){0,4})\b/g)) {
    const candidate = m[1].trim();
    if (candidate.length >= 4 && !/^(How|What|Where|When|Why|Compare|Tell|Explain|Give|Does|Can|Should|Roblox|Fisch|Which)$/i.test(candidate)) {
      phrases.push(candidate);
    }
  }

  const coreWords = norm.split(" ").filter((w) => w.length >= 3 && !FILLER_WORDS.has(w));
  if (coreWords.length > 0) phrases.push(coreWords.slice(0, 5).join(" "));

  const deduped: string[] = [];
  const seen = new Set<string>();
  for (const p of phrases) {
    const k = normalizeText(p);
    if (k.length >= 3 && !seen.has(k)) {
      seen.add(k);
      deduped.push(p);
    }
  }
  return deduped.slice(0, 4);
}

function matchSkinsInArchive(query: string): SkinArchiveRecord[] {
  const qNorm = normalizeText(query);
  if (!qNorm) return [];
  const qTokens = qNorm.split(" ").filter((t) => t.length >= 3 && !FILLER_WORDS.has(t));

  // Always check exact/specific skin name matches FIRST so "Sleepy companion skin" finds Sleepy!
  const scored: Array<{ skin: SkinArchiveRecord; score: number }> = [];
  for (const s of SKINS_ARCHIVE.skins) {
    const nameNorm = normalizeText(s.name);
    const rodNorm = normalizeText(s.associatedItem);
    let score = 0;

    const nameWordRe = nameNorm.length >= 4
      ? new RegExp(`\\b${nameNorm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`)
      : null;

    if (nameWordRe && nameWordRe.test(qNorm) && !["skin", "boat", "bobber", "companion"].includes(nameNorm)) {
      score += 180 + Math.min(nameNorm.length * 2, 40);
    } else if (qTokens.length > 0 && nameNorm === qTokens.join(" ")) {
      score += 160;
    } else if (qTokens.length >= 2) {
      const hits = qTokens.filter((t) =>
        !["companion", "harpoon", "skins", "skin", "nico", "for"].includes(t) &&
        (nameNorm.includes(t) || singularize(t) === singularize(nameNorm))
      ).length;
      if (hits >= 2) score += hits * 35;
      else if (hits === 1 && diceSimilarity(qTokens.join(" "), nameNorm) >= 0.65) score += 60;
    } else if (qTokens.length === 1 && qTokens[0].length >= 5) {
      if (nameNorm.includes(qTokens[0])) score += 55;
      else if (diceSimilarity(qTokens[0], nameNorm) >= 0.78) score += 45;
    }

    // Also pull skins when the user explicitly asks "skins for <rod>"
    if (/\bskins?\b/i.test(query) && rodNorm && !rodNorm.startsWith("unknown") && qNorm.includes(rodNorm)) {
      score += 75;
    }

    if (score >= 45) scored.push({ skin: s, score });
  }

  if (scored.length > 0) {
    return scored.sort((a, b) => b.score - a.score).slice(0, 8).map((x) => x.skin);
  }

  // Fallback to broad category queries only when no specific skin name matched
  if (/\b(harpoon gun skin|harpoon skin)s?\b/i.test(query)) {
    return SKINS_ARCHIVE.skins.filter((s) => s.category === "Harpoon Gun Skin").slice(0, 12);
  }
  if (/\b(companion skin|pet skin|satchel skin)s?\b/i.test(query)) {
    return SKINS_ARCHIVE.skins.filter((s) => s.category === "Companion Skin").slice(0, 15);
  }
  if (/\b(discontinued|retired|unobtainable|permanently unavailable).*skin/i.test(query) || /\bskin.*(discontinued|retired|unobtainable)/i.test(query)) {
    return SKINS_ARCHIVE.skins.filter((s) => /unobtainable|retired/i.test(s.availability)).slice(0, 15);
  }
  if (/\b(code|promo).*skin/i.test(query) || /\bskin.*code/i.test(query)) {
    return SKINS_ARCHIVE.skins.filter((s) => /code/i.test(s.availability)).slice(0, 15);
  }

  return [];
}

const GENERIC_CATALOG_WORDS = new Set([
  "stats", "stat", "guide", "quest", "quests", "items", "item", "skins", "skin",
  "rods", "rod", "fish", "bait", "baits", "event", "events", "price", "prices",
  "list", "level", "levels", "update", "updates", "patch", "value", "values",
  "money", "boats", "boat", "bobber", "bobbers", "codes", "code", "npc", "npcs",
]);

function matchCatalogArticles(query: string): WikiCatalogArticle[] {
  const qNorm = normalizeText(query);
  if (!qNorm) return [];
  const qTokens = qNorm
    .split(" ")
    .filter((t) => t.length >= 3 && !FILLER_WORDS.has(t) && !GENERIC_CATALOG_WORDS.has(t));
  if (qTokens.length === 0) return [];

  const qCore = qTokens.join(" ");
  const scored: Array<{ article: WikiCatalogArticle; score: number }> = [];
  for (const item of CATALOG_NORMALIZED) {
    if (GENERIC_CATALOG_WORDS.has(item.normTitle)) continue;
    let score = 0;
    const isMultiWordTitle = item.tokens.length >= 2;
    const titleWordCoverage = item.tokens.length / Math.max(qTokens.length, 1);

    if (item.normTitle === qCore) {
      score += 180;
    } else if (
      item.normTitle.length >= 5 &&
      qNorm.includes(item.normTitle) &&
      (isMultiWordTitle || titleWordCoverage >= 0.5)
    ) {
      // Require multi-word exact phrase OR >=50% query coverage so "Banana" never matches "Cosmic Banana Quantum Rod"
      score += 150;
    } else if (qCore.length >= 4 && item.normTitle.startsWith(qCore)) {
      score += 100;
    } else {
      const exactHits = qTokens.filter((t) => {
        const s = singularize(t);
        return item.tokens.some((it) => it === t || singularize(it) === s);
      }).length;
      if (exactHits === qTokens.length && exactHits >= 2) score += 95;
      else if (exactHits >= 2 && exactHits / qTokens.length >= 0.65) score += 65;
      else if (qTokens.length === 1 && exactHits === 1 && item.tokens.length <= 2) score += 55;
      else if (qTokens.length <= 3 && diceSimilarity(qCore, item.normTitle) >= 0.8) score += 70;
    }
    if (score >= 55) scored.push({ article: item.article, score });
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, 4).map((x) => x.article);
}

function scoreLocalRecords(query: string): Array<{ record: KnowledgeRecord; score: number }> {
  // Collapse dotted acronyms in the user query too (e.g., "D.R.E.D." -> "dred")
  const queryWithAcronyms = query.replace(/\b(?:[A-Za-z]\.){2,}[A-Za-z]?/g, (m) => `${m} ${m.replace(/\./g, "")}`);
  const qNorm = normalizeText(queryWithAcronyms);
  if (!qNorm && !EMOJI_RECORDS.some((e) => query.includes(e.token))) return [];
  const qTokens = qNorm.split(" ").filter((t) => t.length >= 2 && !FILLER_WORDS.has(t));
  const qCore = qTokens.join(" ");
  const candidateIds = new Set<string>();
  const evalIds = new Set<string>();

  for (const e of EMOJI_RECORDS) {
    if (query.includes(e.token)) {
      candidateIds.add(e.id);
      evalIds.add(e.id);
    }
  }

  // Common entity-type nouns hit 500–1,450 records in INVERTED_INDEX; track specific tokens separately
  const BROAD_TYPE_TOKENS = new Set([
    "fish", "rod", "rods", "boat", "boats", "bait", "baits", "enchant", "enchants",
    "enchantment", "relic", "relics", "npc", "item", "items", "event", "events",
    "location", "locations", "skin", "skins", "catch", "caught", "tell", "stat",
    "stats", "mastery", "quest", "quests", "mutation", "mutations", "totem",
  ]);
  const specificEvalIds = new Set<string>();
  const broadEvalIds = new Set<string>();

  for (const t of qTokens) {
    let exactFound = false;
    for (const key of [t, singularize(t)]) {
      const ids = INVERTED_INDEX.get(key);
      if (ids && ids.size > 0) {
        exactFound = true;
        for (const id of ids) {
          candidateIds.add(id);
          if (BROAD_TYPE_TOKENS.has(key) || ids.size > 220) broadEvalIds.add(id);
          else specificEvalIds.add(id);
        }
      }
    }
    // Only expand 3-char prefix index for typo tolerance on unknown/rare tokens (e.g. "halbut" -> "halibut")
    if (t.length >= 4 && !exactFound && !BROAD_TYPE_TOKENS.has(t)) {
      const pfxIds = PREFIX_INDEX.get(t.slice(0, 3));
      if (pfxIds) for (const id of pfxIds) specificEvalIds.add(id);
    }
  }

  // O(1) n-gram exact name/alias scan (1 to 5 word phrases) so common-word names like "Enchant Relic" ALWAYS enter evalIds
  const rawWords = qNorm.split(" ").filter(Boolean);
  for (let i = 0; i < rawWords.length; i++) {
    let phrase = "";
    for (let len = 1; len <= 5 && i + len <= rawWords.length; len++) {
      phrase = len === 1 ? rawWords[i] : `${phrase} ${rawWords[i + len - 1]}`;
      const hits = EXACT_NAME_MAP.get(phrase);
      if (hits) {
        for (const id of hits) {
          candidateIds.add(id);
          specificEvalIds.add(id);
        }
      }
    }
  }

  for (const id of specificEvalIds) evalIds.add(id);
  // Only include broad-only records if specific tokens found fewer than 3 matches
  if (specificEvalIds.size < 3) {
    for (const id of broadEvalIds) evalIds.add(id);
  }

  // Always include the skins overview rule record if rod skin + stat question
  const isRodSkinStatQuery =
    /\brod\s+skins?\b/i.test(query) &&
    /\b(luck|lure|control|resilience|stats?|buff|boost|increase)\b/i.test(query);
  if (isRodSkinStatQuery) evalIds.add("skins-overview-guide");

  const isBoatSkinQuery = /\bboat\s+skins?\b/i.test(query) || /\bwhat\s+boats?\b/i.test(query);
  if (isBoatSkinQuery) evalIds.add("boat-skins-overview-guide");

  const qWordSet = new Set(qNorm.split(" ").filter(Boolean));
  const scored: Array<{ record: KnowledgeRecord; score: number }> = [];
  const skipFuzzyBecauseHuge = evalIds.size > 250;

  for (const id of evalIds) {
    const pre = PRECOMPUTED_BY_ID.get(id);
    if (!pre) continue;
    const rec = pre.record;
    let score = 0;

    if (pre.nameNorm.length === 0 && rec.name.trim().length > 0 && query.includes(rec.name.trim())) {
      score += 180 + rec.priority;
    } else if ((pre.nameRe && pre.nameRe.test(qNorm)) || (qCore && qCore === pre.nameNorm)) {
      score += 120 + rec.priority;
    } else if (pre.aliasRes.some((a) => a.re.test(qNorm))) {
      score += 95 + rec.priority;
    } else if (
      qCore.length >= 3 &&
      !skipFuzzyBecauseHuge &&
      (evalIds.size <= 120 || pre.nameWords4.some((nw) => qTokens.some((qt) => qt.length >= 4 && qt.slice(0, 2) === nw.slice(0, 2))))
    ) {
      let bestFuzzy = diceSimilarity(qCore, pre.nameNorm);
      for (const a of pre.aliasesNorm) {
        if (a.length >= 4) bestFuzzy = Math.max(bestFuzzy, diceSimilarity(qCore, a));
      }
      let typoWordMatches = 0;
      for (const nw of pre.nameWords4) {
        const matchedTypo = qTokens.some((qt) => {
          if (qt.length < 4) return false;
          if (Math.abs(qt.length - nw.length) > 2) return false;
          const dist = editDistance(qt, nw);
          if (nw.length <= 5) return dist <= 1 && (qt[0] === nw[0] || diceSimilarity(qt, nw) >= 0.65);
          return dist <= 2;
        });
        if (matchedTypo) typoWordMatches++;
      }
      if (pre.nameWords4.length > 0 && typoWordMatches === pre.nameWords4.length) {
        score += 80 + typoWordMatches * 10;
      } else if (bestFuzzy >= 0.72) {
        score += Math.round(bestFuzzy * 90);
      }
    }

    if (candidateIds.has(rec.id) && qTokens.length > 0) {
      let tokenHits = 0;
      for (const t of qTokens) {
        const s = singularize(t);
        if (pre.kwTokens.has(t) || pre.kwTokens.has(s) || qWordSet.has(pre.nameNorm)) tokenHits += 2;
        else if (pre.bodyTokens.has(t) || pre.bodyTokens.has(s)) tokenHits += 1;
      }
      if (tokenHits > 0) score += Math.min(tokenHits * 8, 48);
    }

    // Cosmetic vs Stat integrity: ensure "rod skin + luck/lure/stats" pulls the skins overview rule record
    if (rec.entityType === "skin" && isRodSkinStatQuery) {
      score += 110;
    }
    if (rec.id === "boat-skins-overview-guide" && isBoatSkinQuery) {
      score += 120;
    }

    if (score >= 18) scored.push({ record: rec, score });
  }

  return scored.sort((a, b) => b.score - a.score);
}

// ---------- Shared Progression Brain ----------

export function buildProgressionBrief(rawCtx?: Partial<PlayerContext>): string {
  if (!rawCtx) return "";
  const level = Math.max(1, Number(String(rawCtx.level ?? "").replace(/[^0-9]/g, "")) || 1);
  const currency = Math.max(0, Number(String(rawCtx.currency ?? "").replace(/[^0-9]/g, "")) || 0);
  const goal = rawCtx.goal || "All-Round";
  const ownedSet = new Set(
    [...(Array.isArray(rawCtx.ownedRods) ? rawCtx.ownedRods : []), ...(rawCtx.rod ? [rawCtx.rod] : [])]
      .filter(Boolean)
      .map((s) => normalizeText(s))
  );

  if (!rawCtx.level && !rawCtx.currency && !rawCtx.rod && (!rawCtx.ownedRods || rawCtx.ownedRods.length === 0)) {
    return "";
  }

  const scoreRod = (rod: RodEntry) => {
    const lureBonus = Math.min(rod.lureSpeed, 100) * 0.8 + Math.max(rod.lureSpeed - 100, 0) * 0.1;
    const weightScore = rod.maxWeightNumeric === Infinity ? 120 : Math.min(Math.log10(rod.maxWeightNumeric + 1) * 18, 95);
    const goalBonus = rod.bestFor.includes(goal) ? 45 : 0;
    const clampedRes = rod.resilience === -Infinity ? -120 : Math.max(rod.resilience, -120);
    return lureBonus + rod.luck * 0.65 + rod.control * 140 + clampedRes * 0.9 + weightScore + goalBonus;
  };

  const allowedStages = new Set<string>(["Beginner", "Early-Game"]);
  if (currency >= 25000 || level >= 20) allowedStages.add("Mid-Game");
  if (currency >= 250000 || level >= 120) allowedStages.add("Late-Game");
  if (currency >= 2000000 || level >= 400) allowedStages.add("Endgame");

  const candidates = RODS_DATA.filter(
    (r) =>
      r.id !== "flimsy-rod" &&
      !ownedSet.has(normalizeText(r.name)) &&
      !/unobtainable/i.test(r.requirement) &&
      !/unobtainable/i.test(r.priceLabel)
  );

  const isRealisticallyAchievable = (r: RodEntry) => {
    if (!allowedStages.has(r.stage)) return false;
    if (level < r.levelReq) return false;
    if (r.priceNumeric > 0 && currency < r.priceNumeric) return false;
    if (r.stage === "Endgame" && r.priceNumeric === 0 && level < 500) return false;
    return true;
  };

  const achievable = candidates.filter(isRealisticallyAchievable).sort((a, b) => scoreRod(b) - scoreRod(a));
  const nextTargets = candidates
    .filter((r) => !achievable.includes(r) && (allowedStages.has(r.stage) || r.stage === "Mid-Game" || r.stage === "Late-Game"))
    .map((r) => ({
      rod: r,
      cashGap: Math.max(0, r.priceNumeric - currency),
      levelGap: Math.max(0, r.levelReq - level),
      score: scoreRod(r),
    }))
    .filter((t) => t.score > 120)
    .sort((a, b) => a.cashGap / 100000 + a.levelGap / 40 - (b.cashGap / 100000 + b.levelGap / 40));

  const lines = [`SHARED PROGRESSION ENGINE CALCULATION (Level ${level}, ${currency.toLocaleString()} C$, Goal: ${goal}):`];
  if (achievable.length > 0) {
    lines.push(
      `Top Achievable Now (exclude unobtainable): ${achievable
        .slice(0, 3)
        .map((r) => `${r.name} (${r.priceLabel}, Req: ${r.requirement}, Best for: ${r.bestFor.join("/")})`)
        .join(" | ")}`
    );
  }
  if (nextTargets.length > 0) {
    lines.push(
      `Closest Upgrade Targets: ${nextTargets
        .slice(0, 3)
        .map(
          (t) =>
            `${t.rod.name} (gap: ${t.cashGap > 0 ? `${t.cashGap.toLocaleString()} C$` : "0 C$"}${t.levelGap > 0 ? `, +${t.levelGap} levels` : ""}; req: ${t.rod.requirement})`
        )
        .join(" | ")}`
    );
  }
  return lines.join("\n");
}

const COMPOUND_ENTITY_NOUNS =
  "(?:Relic|Rod|Bait|Enchantment|Enchant|Skin|Fish|Quest|Mutation|Totem|Crate|Harpoon|Bobber|Lantern|Boat|Gauntlet|Gauntlets|Glove|Gloves|Shell|Companion|Gear|Tank|Glider|Flippers|Conch|Radar|Spear|Gamepass|Challenge|Trial|Fragment|Fragments|Mastery)";

// High-precision Fisch-exclusivity guard: ONLY fires when ZERO Fisch records/skins/catalog titles matched
// AND the prompt clearly belongs to a non-Fisch domain. Never blocks vague follow-ups or real Fisch questions.
const EXPLICIT_FISCH_HINT_RE =
  /\b(fisch|fischmas|fischgiving|fischfright|rod|fish|fishing|bait|bobber|enchant|relic|mutation|totem|bestiary|harpoon|spear|companion|gauntlet|glove|shell|calyra|moosewood|roslit|vertigo|atlantis|mariana|terminus|halibut|scylla|kraken|megalodon|angler|depths|obsidian|fragment|mastery|lantern|oxygen|diving|flipper|glider|radar|gps|conch|gamepass|skin|crate|c\$|e\$|shady scrip|quest|npc|aquarium|merrylight|merrylit|frozen furnace|olympian|charybdis|terrosunder|godbreaker|oppressor|black fairy|masterline|astraeus|fairylight|nessie|rudolph|gobbler|monty|barnacles|sunscale|glass diamond|lamplighter|northstar|peppermint|trello|traderie|value list|codes?|boats?|jetski|speedboat|rowboat|skiff|cruiser|yacht|submarine|shipwright|dutchman|raft|pontoon|hovercraft|airboat|sleigh)\b/i;

const CLEAR_OFF_TOPIC_PATTERNS: RegExp[] = [
  /\b(minecraft|fortnite|valorant|apex legends|blox fruits|adopt me|pet simulator|brookhaven|doors roblox|jailbreak|grow a garden|gta\s?6?|elden ring|pokemon|genshin|league of legends|call of duty|overwatch|csgo|cs2|terraria|stardew valley|animal crossing)\b/i,
  /\b(recipe|bake a cake|how to cook|pasta sauce|calories in|diet plan|workout routine|bench press|weight loss)\b/i,
  /\b(python script|javascript function|react component|sql query|css flexbox|html tag|fix my code|debug this code|git commit|docker container|kubernetes|algorithm complexity)\b/i,
  /\b(world war|roman empire|french revolution|president of the|capital of france|capital of japan|who won the (super bowl|world cup|nba|nfl)|stock market|cryptocurrency|bitcoin price|mortgage rate|tax return|legal advice|medical diagnosis|symptoms of)\b/i,
  /\b(solve for x|quadratic formula|derivative of|integral of|pythagorean theorem|what is \d+\s*[\+\-\*\/×÷]\s*\d+)\b/i,
  /\b(write (me )?(a |an )?(poem|essay|email|resume|cover letter|story about))\b/i,
  /\b(translate .+ into (spanish|french|german|japanese|chinese)|weather in (new york|london|tokyo|los angeles|chicago|paris))\b/i,
];

export function isClearlyOffTopicFischQuery(query: string): boolean {
  if (EXPLICIT_FISCH_HINT_RE.test(query)) return false;
  return CLEAR_OFF_TOPIC_PATTERNS.some((re) => re.test(query));
}

const KNOWN_CATALOG_TOKENS: Set<string> = (() => {
  const set = new Set<string>();
  for (const a of WIKI_CATALOG.articles) {
    for (const w of normalizeText(a.t).split(" ")) {
      if (w.length >= 3) set.add(w);
    }
  }
  for (const s of SKINS_ARCHIVE.skins) {
    for (const w of normalizeText(s.name).split(" ")) {
      if (w.length >= 3) set.add(w);
    }
  }
  return set;
})();

function detectSuspiciousCompoundEntity(query: string): string | null {
  const re = new RegExp(
    `\\b([A-Z][a-zA-Z'’-]+(?:\\s+(?:of|the|in|[A-Z][a-zA-Z'’-]+)){1,4}\\s+${COMPOUND_ENTITY_NOUNS})\\b`,
    "g"
  );
  for (const m of query.matchAll(re)) {
    const phrase = m[1].trim();
    const normPhrase = normalizeText(phrase);
    const words = normPhrase.split(" ").filter((w) => w.length >= 3 && !FILLER_WORDS.has(w));
    if (words.length < 3) continue;

    // If exact phrase already exists in records, skins, or wiki catalog, it's real.
    const existsInRecords = KNOWLEDGE_RECORDS.some((r) => {
      const rn = normalizeText(r.name);
      return rn === normPhrase || r.aliases.some((a) => normalizeText(a) === normPhrase);
    });
    if (existsInRecords) continue;
    const existsInSkins = SKINS_ARCHIVE.skins.some((s) => normalizeText(s.name) === normPhrase);
    if (existsInSkins) continue;
    const existsInCatalog = WIKI_CATALOG.articles.some((a) => normalizeText(a.t) === normPhrase);
    if (existsInCatalog) continue;

    // Check if the compound phrase contains any word completely unknown to our graph, skins, and 3,042-article catalog
    const hasUnknownWord = words.some((w) => {
      const s = singularize(w);
      return (
        !INVERTED_INDEX.has(w) &&
        !INVERTED_INDEX.has(s) &&
        !KNOWN_CATALOG_TOKENS.has(w) &&
        !KNOWN_CATALOG_TOKENS.has(s)
      );
    });
    if (hasUnknownWord) return phrase;
  }
  return null;
}

// ---------- Main Deterministic Multi-Layer Retrieval Pipeline ----------

export async function retrieveFischKnowledge(
  previousUserMessages: string[],
  latestQuery: string,
  playerContext?: Partial<PlayerContext>
): Promise<RetrievalResult> {
  const start = Date.now();
  const latestNorm = normalizeText(latestQuery);
  const wordCount = latestNorm.split(" ").filter(Boolean).length;

  // 1. Curated structured graph (strictly latest query first)
  const latestMatches = scoreLocalRecords(latestQuery);

  // 2. Historical skins archive match (343 skins/cosmetics)
  const matchedSkins = matchSkinsInArchive(latestQuery);

  // 3. Full 3,042-article Fisch Wiki catalog match
  const catalogHits = matchCatalogArticles(latestQuery);

  const needsFollowUpContext =
    previousUserMessages.length > 0 &&
    (FOLLOW_UP_PATTERNS.some((re) => re.test(latestQuery)) ||
      (latestMatches.length === 0 && matchedSkins.length === 0 && catalogHits.length === 0 && wordCount <= 7));

  const followUpText = needsFollowUpContext ? previousUserMessages.slice(-2).join(" ") : "";
  const effectiveQuery = needsFollowUpContext ? `${latestQuery} ${followUpText}`.trim() : latestQuery;

  const isGreetingOnly =
    wordCount <= 4 &&
    latestMatches.length === 0 &&
    matchedSkins.length === 0 &&
    /^(hi|hey|hello|yo|sup|help|what can you do|who are you|test)\b/i.test(latestNorm);

  if (isGreetingOnly) {
    return {
      contextBlock: `Player sent a greeting. Explain concisely that PLATHONIC specializes exclusively in Roblox Fisch and covers ${WIKI_CATALOG.totalArticles.toLocaleString()}+ indexed Fisch articles, ${RODS_DATA.length} deeply verified core rods, ${FULL_ENCHANTMENTS_DATA.length} enchantments across all 9 systems, ${RELICS_ECOSYSTEM_DATA.length} core relics, ${ROD_MASTERIES_DATA.length} rod masteries & trials, ${ACCESSORIES_AND_EQUIPMENT_DATA.length} accessories/equipment entries, ${SHELLS_DATA.length} shell entries, ${COMPANIONS_DATA.length} companions, ${SKINS_ARCHIVE.totalSkinsAndCosmetics} documented skins & cosmetics, historical updates (2024–2026), bestiary, baits, quests, and personalized progression.`,
      sources: [],
      matchedRecordIds: [],
      matchedRecordNames: [],
      matchedSkinNames: [],
      matchedCatalogTitles: [],
      livePagesFetched: [],
      retrievalStatus: "greeting",
      verificationClass: "greeting",
      queryMode: "fast",
      routingPath: "fast",
      retrievalMs: Date.now() - start,
      fastPathUsed: true,
      cacheHit: false,
      effectiveQuery: latestQuery,
      followUpExpanded: false,
      disagreementNotes: [],
    };
  }

  // Fisch-exclusivity guard: reject clearly non-Fisch domains even if generic words ("best", "iron", "list")
  // weakly hit a random record. Only allow through when an explicit Fisch term exists or an exact high-score entity matched.
  const hasHighConfidenceEntityMatch = latestMatches.some((m) => {
    const rn = normalizeText(m.record.name);
    if (m.score < 120 || rn.length < 3) return false;
    // Short 3-4 letter generic words (like "Ant", "Cole", "Boat") must not override clear off-topic domains
    if (rn.length <= 4 && m.record.id.startsWith("wiki-")) return false;
    return new RegExp(`\\b${rn.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(latestNorm);
  });
  if (
    !hasHighConfidenceEntityMatch &&
    !needsFollowUpContext &&
    isClearlyOffTopicFischQuery(latestQuery)
  ) {
    return {
      contextBlock:
        "OFF-TOPIC REQUEST: This question is unrelated to Roblox Fisch. Politely explain that PLATHONIC specializes exclusively in Roblox Fisch and cannot help with unrelated topics, then invite the user to ask a Fisch question instead. Do NOT fabricate any Fisch connection.",
      sources: [],
      matchedRecordIds: [],
      matchedRecordNames: [],
      matchedSkinNames: [],
      matchedCatalogTitles: [],
      livePagesFetched: [],
      retrievalStatus: "off_topic",
      verificationClass: "off_topic",
      queryMode: "fast",
      routingPath: "fast",
      retrievalMs: Date.now() - start,
      fastPathUsed: true,
      cacheHit: false,
      effectiveQuery: latestQuery,
      followUpExpanded: false,
      disagreementNotes: [],
    };
  }

  // Merge follow-up scores gently (latest always dominates!)
  const combinedScores = new Map<string, { record: KnowledgeRecord; score: number }>();
  for (const m of latestMatches) combinedScores.set(m.record.id, { record: m.record, score: m.score });
  if (needsFollowUpContext && followUpText) {
    for (const m of scoreLocalRecords(followUpText)) {
      const existing = combinedScores.get(m.record.id);
      if (existing) existing.score += Math.round(m.score * 0.35);
      else combinedScores.set(m.record.id, { record: m.record, score: Math.round(m.score * 0.65) });
    }
  }

  const primaryMatched = Array.from(combinedScores.values()).sort((a, b) => b.score - a.score).slice(0, 5);
  const primaryMatchedIds = new Set<string>(primaryMatched.map((x) => x.record.id));
  const topScore = primaryMatched[0]?.score ?? 0;

  // Detect query intent & classify adaptive retrieval mode: fast / research / deep (incl. complex mastery/challenges)
  const isEnchantOrRelicQuery = /\b(enchant|enchantment|enchants|relic|relics|sovereign|affix|affixes|cosmic|exalted|empyrean|overclocked|twisted|primary|secondary|power burst|keeper'?s altar|keeper level|song of the deep|blessed song|sanctified|crested|dune|sifting)\b/i.test(effectiveQuery);
  const isMasteryOrChallengeQuery = /\b(mastery|masteries|terminus|fragment|fragments|challenge|challenges|trial|trials|gauntlet|boss rush|merge|merging|in a row|without breaks|without companions|without gloves|no companions|no gloves|hunt fish|hunt fishes|golden skin|flak krakenling|ancient archives|dr\.?\s*monty|pufferfish quest)\b/i.test(effectiveQuery);
  const isChallengeOrCorrection = /\b(isn'?t|aren'?t|doesn'?t|don'?t|wrong|actually|thought|instead|better than|really|come from|comes from|exist|sure about|check again)\b/i.test(latestQuery);
  const isRecommendationOrCompare = /\b(best|top|compare|vs|versus|recommend|should i|worth it|tier|meta|loadout|combo|pairing|build)\b/i.test(latestQuery);
  const asksForUpdate = UPDATE_SENSITIVE_TERMS.some((t) => latestNorm.includes(t));

  // Graph expansion (up to 4 connected records — include enchant coexistence or mastery overview when relevant!)
  const selectedIds = new Set<string>(primaryMatched.map((x) => x.record.id));
  const relatedRecords: KnowledgeRecord[] = [];

  if (isEnchantOrRelicQuery && !selectedIds.has("enchantment-systems-overview")) {
    const sys = RECORD_BY_ID.get("enchantment-systems-overview");
    if (sys) {
      selectedIds.add(sys.id);
      relatedRecords.push(sys);
    }
  }
  if (isMasteryOrChallengeQuery && !selectedIds.has("mastery-system-overview")) {
    const ms = RECORD_BY_ID.get("mastery-system-overview");
    if (ms) {
      selectedIds.add(ms.id);
      relatedRecords.push(ms);
    }
  }

  for (const { record } of primaryMatched.slice(0, 3)) {
    for (const rid of record.relatedIds) {
      if (selectedIds.has(rid) || relatedRecords.length >= 4) continue;
      const rel = RECORD_BY_ID.get(rid);
      if (rel) {
        selectedIds.add(rid);
        relatedRecords.push(rel);
      }
    }
  }

  const allLocalRecords = [...primaryMatched.map((x) => x.record), ...relatedRecords];

  // Detect unknown compound entities (e.g., "Zlorp Quantum Banana Relic") so embedded 1-word matches never poison classification
  const suspiciousCompound = detectSuspiciousCompoundEntity(latestQuery);

  const hasDisagreement =
    !suspiciousCompound &&
    allLocalRecords.some((r) => {
      if (!r.disagreementNote) return false;
      // Do not pull a mastery/Terminus sequence discrepancy into a simple rod/accessory/companion/system lookup
      if (
        !isMasteryOrChallengeQuery &&
        (r.entityType === "mastery" || r.entityType === "challenge") &&
        primaryMatched[0]?.record.entityType !== "mastery" &&
        primaryMatched[0]?.record.entityType !== "challenge"
      ) {
        return false;
      }
      return true;
    });
  const hasStrongVerifiedLocal = !suspiciousCompound && (topScore >= 95 || matchedSkins.length >= 1);
  const isComplexSequenceQuery =
    isMasteryOrChallengeQuery &&
    !primaryMatched.some((m) => m.record.id === "terminus-challenge" || m.record.entityType === "mastery");
  const queryMode: QueryMode = suspiciousCompound
    ? "research"
    : isChallengeOrCorrection || hasDisagreement || (isRecommendationOrCompare && isEnchantOrRelicQuery)
    ? "deep"
    : !hasStrongVerifiedLocal || asksForUpdate || isComplexSequenceQuery || (isEnchantOrRelicQuery && !primaryMatched.some((m) => m.record.entityType === "enchant" || m.record.entityType === "relic"))
    ? "research"
    : "fast";

  // Explicit 4-path routing: fast / research / conflict / complex
  const routingPath: RoutingPath = suspiciousCompound
    ? "research"
    : hasDisagreement || isChallengeOrCorrection
    ? "conflict"
    : isComplexSequenceQuery || isMasteryOrChallengeQuery || (isRecommendationOrCompare && isEnchantOrRelicQuery)
    ? "complex"
    : queryMode === "research"
    ? "research"
    : "fast";

  // 4. Adaptive Live Wiki Lookup (Fast path skips blocking HTTP when local evidence is already complete & current!)
  const queryTerms = Array.from(
    new Set(
      normalizeText(effectiveQuery)
        .split(" ")
        .filter((w) => w.length >= 3 && !FILLER_WORDS.has(w))
    )
  ).slice(0, 8);

  let livePages: WikiPage[] = [];
  let hadNetworkError = false;
  let fastPathUsed = false;

  if (queryMode === "fast") {
    fastPathUsed = true;
    // Reuse any already-cached wiki page in 0ms without blocking!
    const fastCandidates = [...catalogHits.slice(0, 2).map((a) => a.t), ...primaryMatched.slice(0, 1).map((m) => m.record.name)];
    for (const cand of fastCandidates) {
      const hit = getCached(wikiPageCache, normalizeText(cand));
      if (hit) {
        livePages.push({ ...hit, content: sliceRelevantWikiContent(hit.rawCleaned, queryTerms) });
      }
    }
  } else {
    const candidatePhrases = suspiciousCompound
      ? [suspiciousCompound]
      : [
          ...catalogHits.slice(0, 2).map((a) => a.t),
          ...extractCandidateEntityPhrases(latestQuery),
        ];

    // Generic related-entity exploration for unfamiliar enchant/relic or mastery/challenge queries
    const extraProbes: string[] = [];
    if (isEnchantOrRelicQuery && !suspiciousCompound) {
      extraProbes.push("Enchantments");
      for (const word of latestQuery.match(/\b[A-Z][a-zA-Z'’-]{3,}\b/g) ?? []) {
        if (!/^(What|Which|Where|When|How|Does|Isn|Aren|Should|Best|Fisch|Roblox|Relic|Enchant|Primary|Secondary|Cosmic|Exalted)$/i.test(word)) {
          extraProbes.push(`${word} Relic`);
        }
      }
    }
    if (isMasteryOrChallengeQuery && !suspiciousCompound) {
      extraProbes.push("Mastery");
    }

    const dedupedPhrases = Array.from(
      new Map([...candidatePhrases, ...extraProbes].map((p) => [normalizeText(p), p])).values()
    ).slice(0, 5);

    if (dedupedPhrases.length === 0 && followUpText) {
      dedupedPhrases.push(...extractCandidateEntityPhrases(followUpText));
    }

    const timeoutMs = queryMode === "deep" ? 4500 : 3800;
    const primaryCandidate = dedupedPhrases[0];
    const secondaryCandidate = dedupedPhrases[1] || primaryCandidate;

    if (primaryCandidate) {
      const parallelFetches: Array<Promise<{ page: WikiPage | null; hadError: boolean }>> = [
        fetchFandomPage(primaryCandidate, timeoutMs),
      ];
      if (extraProbes.includes("Enchantments") && normalizeText(primaryCandidate) !== "enchantments") {
        parallelFetches.push(fetchFandomPage("Enchantments", timeoutMs));
      }
      if (extraProbes.includes("Mastery") && normalizeText(primaryCandidate) !== "mastery") {
        parallelFetches.push(fetchFandomPage("Mastery", timeoutMs));
      }
      for (const rp of extraProbes.filter((p) => p !== "Enchantments" && p !== "Mastery").slice(0, 2)) {
        if (normalizeText(rp) !== normalizeText(primaryCandidate)) {
          parallelFetches.push(fetchFandomPage(rp, timeoutMs));
        }
      }

      const [searchRes, ...pageResults] = await Promise.all([
        searchFandomWiki(secondaryCandidate, timeoutMs),
        ...parallelFetches,
      ]);

      const collected: WikiPage[] = [];
      const seenUrl = new Set<string>();
      const pushPage = (p: WikiPage | null) => {
        if (!p || seenUrl.has(p.url)) return;
        seenUrl.add(p.url);
        collected.push({ ...p, content: sliceRelevantWikiContent(p.rawCleaned, queryTerms) });
      };

      for (const pr of pageResults) {
        if (pr.hadError) hadNetworkError = true;
        pushPage(pr.page);
      }
      if (searchRes.hadError) hadNetworkError = true;
      for (const p of searchRes.pages) pushPage(p);

      // One fallback search round if zero live hits came back
      if (collected.length === 0) {
        const fallbackQueries = dedupedPhrases
          .slice(1)
          .concat([normalizeText(primaryCandidate).split(" ").map(singularize).join(" ")])
          .filter(
            (q) =>
              q &&
              normalizeText(q) !== normalizeText(primaryCandidate) &&
              normalizeText(q) !== normalizeText(secondaryCandidate)
          );
        for (const fq of fallbackQueries.slice(0, 2)) {
          const fbRes = await searchFandomWiki(fq, 3000);
          if (fbRes.hadError) hadNetworkError = true;
          for (const p of fbRes.pages) pushPage(p);
          if (collected.length > 0) break;
        }
      }

      livePages = collected.slice(0, 4);
    }
  }

  // 5. Claim-Relevant Citations & Deterministic Context Assembly
  // Never emit unrelated secondary entity types as evidence for pure Enchantment/Relic or Mastery/Challenge questions!
  const isPureEnchantQuery =
    isEnchantOrRelicQuery &&
    !isMasteryOrChallengeQuery &&
    !primaryMatched.some((m) => m.record.entityType === "rod" || m.record.entityType === "mutation" || m.record.entityType === "fish");
  const isPureMasteryQuery =
    isMasteryOrChallengeQuery &&
    !isEnchantOrRelicQuery &&
    !primaryMatched.some((m) => m.record.entityType === "mutation" || m.record.entityType === "fish");

  const isPureShellQuery =
    /\b(shell|shells|calyra|mermaid cove|corrupt shell)\b/i.test(effectiveQuery) &&
    !/\b(companion|gary|comet|nico|seal|penguin|sharky|meg|smudge|rudolph|nessie|gobbler)\b/i.test(effectiveQuery);
  const isPureCodesQuery =
    /\b(code|codes|redeem)\b/i.test(effectiveQuery) &&
    !/\b(rod stats|enchant|relic|mastery|shell|boat|jetski|pirate ship|quacker)\b/i.test(effectiveQuery);
  const isPureBoatQuery =
    /\b(boat skins?|jetski|speedboat|rowboat|skiff|submarine|shipwright|cake cruiser|crimson jetski|northstar-ski|flying dutchman)\b/i.test(effectiveQuery) &&
    !/\b(enchant|relic|mastery|shell|bait)\b/i.test(effectiveQuery);

  const isClaimRelevantRecord = (rec: KnowledgeRecord): boolean => {
    const queryMentionsSkinOrCrate = /\b(skins?|crates?|cosmetics?)\b/i.test(effectiveQuery);
    if (
      isMasteryOrChallengeQuery &&
      !queryMentionsSkinOrCrate &&
      (rec.entityType === "skin_crate" || rec.entityType === "skin")
    ) {
      return false;
    }
    if (
      isPureMasteryQuery &&
      (rec.entityType === "mutation" ||
        rec.entityType === "bait" ||
        /skin\s*crate|rod\s*skins/i.test(rec.name))
    ) {
      return false;
    }
    if (
      isPureEnchantQuery &&
      (rec.entityType === "mutation" ||
        rec.entityType === "bait" ||
        rec.entityType === "npc" ||
        /skin\s*crate|rod\s*skins/i.test(rec.name))
    ) {
      return false;
    }
    if (isPureShellQuery && rec.entityType === "companion") {
      return false;
    }
    if (isPureBoatQuery && (rec.entityType === "fish" || rec.entityType === "bait" || rec.entityType === "companion")) {
      return false;
    }
    if (isPureCodesQuery && rec.entityType !== "codes" && rec.entityType !== "event") {
      return primaryMatchedIds.has(rec.id) && (rec.entityType === "mechanic" || rec.entityType === "boat");
    }
    if (primaryMatchedIds.has(rec.id)) return true;
    if (isPureEnchantQuery) {
      return rec.entityType === "enchant" || rec.entityType === "relic" || rec.id === "enchantment-systems-overview";
    }
    if (isPureMasteryQuery) {
      return rec.entityType === "mastery" || rec.entityType === "challenge" || rec.entityType === "rod";
    }
    return true;
  };

  const seenUrls = new Set<string>();
  const sources: SourceCitation[] = [];
  const contextParts: string[] = [];
  const disagreementNotes: string[] = [];

  for (const rec of allLocalRecords) {
    if (isClaimRelevantRecord(rec) && !seenUrls.has(rec.url)) {
      seenUrls.add(rec.url);
      sources.push({
        url: rec.url,
        title: `${rec.name} — ${rec.sourceLabel}`,
        domain: rec.domain,
        authority: rec.authority,
      });
    }
    if (rec.disagreementNote) disagreementNotes.push(`${rec.name}: ${rec.disagreementNote}`);
    contextParts.push(
      `[VERIFIED STRUCTURED RECORD (${rec.lastVerified}) · ${rec.entityType.toUpperCase()} — ${rec.name} (${rec.url})]\n${rec.structuredText}`
    );
  }

  if (matchedSkins.length > 0) {
    for (const s of matchedSkins.slice(0, 4)) {
      if (!seenUrls.has(s.sourceUrl)) {
        seenUrls.add(s.sourceUrl);
        sources.push({
          url: s.sourceUrl,
          title: `${s.name} (${s.category}) — ${s.sourceLabel}`,
          domain: getDomain(s.sourceUrl),
          authority: "Official / Wiki",
        });
      }
    }
    contextParts.push(
      `[HISTORICAL SKINS & COSMETICS ARCHIVE (${LAST_VERIFIED_DATE}) — ${matchedSkins.length} matching records]\n` +
        matchedSkins
          .map(
            (s) =>
              `- ${s.name} | Category: ${s.category} | Associated: ${s.associatedItem} | Rarity: ${s.rarity} | Availability: ${s.availability} | Event/Era: ${s.releaseOrEvent} | Obtain: ${s.obtainment} | Verification: ${s.verification} (${s.sourceLabel})`
          )
          .join("\n")
    );
  }

  if (catalogHits.length > 0) {
    const metaLines = catalogHits.map(
      (a) =>
        `- ${a.t} | Type: ${a.y} | Status: ${a.s} | Last wiki edit: ${a.d || "unknown"} | Categories: ${a.c.slice(0, 6).join(", ")} | URL: ${a.u}`
    );
    contextParts.push(
      `[A–Z FISCH WIKI CATALOG INDEX (${WIKI_CATALOG.totalArticles.toLocaleString()} articles indexed)]\n${metaLines.join("\n")}`
    );
    for (const a of catalogHits.slice(0, 3)) {
      if (
        isPureMasteryQuery &&
        /skin\s*crate|rod\s*skins|mutation|cosmetic|bobber|boat/i.test(a.t)
      ) {
        continue;
      }
      if (
        isPureEnchantQuery &&
        /mutation|skin\s*crate|rod\s*skins/i.test(a.t)
      ) {
        continue;
      }
      if (!seenUrls.has(a.u)) {
        seenUrls.add(a.u);
        sources.push({
          url: a.u,
          title: `${a.t} — Fisch Wiki`,
          domain: "fisch.fandom.com",
          authority: "Official / Wiki",
        });
      }
    }
  }

  for (const p of livePages) {
    if (!seenUrls.has(p.url)) {
      seenUrls.add(p.url);
      sources.push({
        url: p.url,
        title: p.title,
        domain: "fisch.fandom.com",
        authority: "Official / Wiki",
      });
    }
    contextParts.push(`[LIVE FISCH WIKI — ${p.title} (${p.url})]\n${p.content}`);
  }

  const progressionBrief = buildProgressionBrief(playerContext);
  if (progressionBrief) contextParts.push(progressionBrief);

  const hasAnyEvidence =
    allLocalRecords.length > 0 ||
    matchedSkins.length > 0 ||
    catalogHits.length > 0 ||
    livePages.length > 0;

  let retrievalStatus: RetrievalStatus = "ok";
  if (!hasAnyEvidence) {
    retrievalStatus = hadNetworkError ? "partial_network_error" : "not_found";
  } else if (hadNetworkError && livePages.length === 0) {
    retrievalStatus = "partial_network_error";
  }

  // Classify evidence honestly (NEVER convert missing retrieval into confirmed non-existence!)
  const hasPositiveNonExistenceProof = primaryMatched.some((m) => m.record.id === "wyvern-bait-guide");
  let verificationClass: VerificationClass = "verified";
  if (hasPositiveNonExistenceProof && /wyvern bait/i.test(latestQuery)) {
    verificationClass = "non_existent_confirmed";
  } else if (retrievalStatus === "partial_network_error" && !hasAnyEvidence) {
    verificationClass = "temporary_error";
  } else if (!hasAnyEvidence) {
    verificationClass = "unverified";
  } else if (disagreementNotes.length > 0) {
    verificationClass = "disputed";
  }

  let contextBlock: string;
  if (contextParts.length > 0) {
    contextBlock = contextParts.join("\n\n---\n\n");
    if (retrievalStatus === "partial_network_error") {
      contextBlock +=
        "\n\n---\n[SYSTEM NOTE: Live external wiki lookup timed out/failed temporarily. Answer from verified local records above and note the live cross-check was temporarily unavailable. NEVER claim missing items do not exist.]";
    }
  } else if (retrievalStatus === "partial_network_error") {
    contextBlock =
      "VERIFICATION CLASS: temporary_error. The live Fisch Wiki could not be reached right now. Do NOT claim the item doesn't exist — explain live lookup failed temporarily and ask the player to retry.";
  } else {
    contextBlock =
      `VERIFICATION CLASS: unverified. No matching entry was retrieved in this pass across PLATHONIC's structured database, ${FULL_ENCHANTMENTS_DATA.length}-enchantment & ${RELICS_ECOSYSTEM_DATA.length}-relic ecosystem, 343-item skins archive, 3,042-article wiki catalog, and live Fisch Wiki search. State honestly that this exact item/detail could NOT be verified right now — do NOT confidently claim it does not exist, and NEVER fabricate stats, NPCs, recipes, or relic effects.`;
  }

  // If query named an unknown compound entity, verify whether live wiki actually matched that entity (not an incidental word)
  if (suspiciousCompound) {
    const targetNorm = normalizeText(suspiciousCompound);
    const liveMatchedCompound = livePages.some((p) => {
      const titleNorm = normalizeText(p.title.replace(/\s*[—–-]\s*Fisch Wiki.*$/i, ""));
      return titleNorm.includes(targetNorm) || targetNorm.includes(titleNorm) || diceSimilarity(titleNorm, targetNorm) >= 0.65;
    });
    if (!liveMatchedCompound) {
      const vClass: VerificationClass = hadNetworkError ? "temporary_error" : "unverified";
      const msg = hadNetworkError
        ? `VERIFICATION CLASS: temporary_error. Live lookup for "${suspiciousCompound}" could not complete temporarily. Do NOT claim it doesn't exist — ask the player to retry.`
        : `VERIFICATION CLASS: unverified. No verified entry matching "${suspiciousCompound}" was found across PLATHONIC's structured database, ${FULL_ENCHANTMENTS_DATA.length}-enchantment & ${RELICS_ECOSYSTEM_DATA.length}-relic ecosystem, 343-item skins archive, 3,042-article wiki catalog, and live Fisch Wiki search. State honestly that "${suspiciousCompound}" could NOT be verified right now — do NOT confidently claim it does not exist, and NEVER fabricate stats, NPCs, recipes, or relic effects. (If related real terms exist, you may briefly note them as separate verified items while clearly stating they are NOT "${suspiciousCompound}".)`;
      return {
        contextBlock: msg,
        sources: [],
        matchedRecordIds: [],
        matchedRecordNames: [],
        matchedSkinNames: [],
        matchedCatalogTitles: [],
        livePagesFetched: livePages.map((p) => p.title),
        retrievalStatus: hadNetworkError ? "partial_network_error" : "not_found",
        verificationClass: vClass,
        queryMode,
        routingPath,
        retrievalMs: Date.now() - start,
        fastPathUsed: false,
        cacheHit: false,
        effectiveQuery,
        followUpExpanded: needsFollowUpContext,
        disagreementNotes: [],
      };
    }
  }

  return {
    contextBlock,
    sources: sources.slice(0, 6),
    matchedRecordIds: allLocalRecords.map((r) => r.id),
    matchedRecordNames: allLocalRecords.map((r) => r.name),
    matchedSkinNames: matchedSkins.map((s) => s.name),
    matchedCatalogTitles: catalogHits.map((a) => a.t),
    livePagesFetched: livePages.map((p) => p.title),
    retrievalStatus,
    verificationClass,
    queryMode,
    routingPath,
    retrievalMs: Date.now() - start,
    fastPathUsed,
    cacheHit: false,
    effectiveQuery,
    followUpExpanded: needsFollowUpContext,
    disagreementNotes,
  };
}
