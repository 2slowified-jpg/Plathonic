import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const CATALOG_PATH = path.join(ROOT, "server", "data", "fischWikiCatalog.json");
const OUT_PATH = path.join(ROOT, "server", "data", "enrichedRodsCatalog.json");

const CONCURRENCY = 4;
const BATCH_SIZE = 20;

const SPAM_DOMAINS_RE = /r\.mtdv\.me|bit\.ly|tinyurl\.com|grabify|iplogger|discord\.gg\/(?!fisch\b)/i;
const VANDALISM_TEXT_RE = /\{\{[^}]*siber_guvenlik|zzz%|yusuf\s+ass|\bbro how tf\b|\bi aint getting\b|generally considered one of the best rods|\bOP stats\b|\bno obvious drawbacks\b/i;
const IMPOSSIBLE_STAT_RE = /\b-?\d*\.?\d+e[+-]?\d+\b|\binf(?:inity)?%?\b|\bnan\b|9{6,}|\bzzz%?\b|miyamura/i;

function cleanWikiText(raw = "") {
  return String(raw)
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, " ")
    .replace(/<ref[^>]*\/>/gi, " ")
    .replace(/<gallery[\s\S]*?<\/gallery>/gi, " ")
    .replace(/\[\[File:[^\]]+\]\]/gi, " ")
    .replace(/\[\[Image:[^\]]+\]\]/gi, " ")
    .replace(/\[\[Category:[^\]]+\]\]/gi, " ")
    .replace(/\[https?:\/\/[^\s\]]+\s+([^\]]+)\]/gi, "$1")
    .replace(/\[https?:\/\/[^\]]+\]/gi, " ")
    .replace(/\{\{None\}\}/gi, "None")
    .replace(/\{\{PAGENAME\}\}/gi, "")
    .replace(/\{\{C\$\|([^}]+)\}\}/gi, (_, v) => /C\$/i.test(v) ? v.trim() : `${v.trim()} C$`)
    .replace(/\{\{Cost\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Lure\s*Speed\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Luck\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Control\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Resilience\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Max\s*[Kk]g\|([^}]*)\}\}/gi, "$1")
    .replace(/\{\{Disturbance\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Progress\s*Speed\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Durability\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Hunt\s*Focus\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{LocationColor\|([^}|]+)[^}]*\}\}/gi, "$1")
    .replace(/\{\{Rarity\|([^}|]+)(?:\|([^}|]*))?[^}]*\}\}/gi, (_, r, label) => label?.trim() || r.trim())
    .replace(/\{\{Mutation\|([^}|]+)(?:\|([^}|]*))?[^}]*\}\}/gi, (_, m, label) => label?.trim() || m.trim())
    .replace(/\{\{RodIcon\|([^}|]+)[^}]*\}\}/gi, "$1")
    .replace(/\{\{Enchant(?:ment)?(?:Icon)?\|([^}|]+)[^}]*\}\}/gi, "$1")
    .replace(/\{\{Relic(?:Icon)?\|([^}|]+)[^}]*\}\}/gi, "$1")
    .replace(/\{\{BaitIcon\|([^}|]+)[^}]*\}\}/gi, "$1")
    .replace(/\{\{FishIcon\|([^}|]+)[^}]*\}\}/gi, "$1")
    .replace(/\{\{Color\|[^|}]+\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{E\|([^}|]+)[^}]*\}\}/gi, "$1")
    .replace(/\{\{[^}]*\}\}/g, " ")
    .replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, "$1")
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/'''?/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function slugId(title) {
  return `wiki-rod-${title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64)}`;
}

function extractInfoboxBlock(wikitext, templateRegex) {
  const m = wikitext.match(templateRegex);
  if (!m) return "";
  let i = m.index;
  let depth = 0;
  for (; i < wikitext.length - 1; i++) {
    if (wikitext[i] === "{" && wikitext[i + 1] === "{") {
      depth++;
      i++;
    } else if (wikitext[i] === "}" && wikitext[i + 1] === "}") {
      depth--;
      i++;
      if (depth === 0) return wikitext.slice(m.index, i + 1);
    }
  }
  return wikitext.slice(m.index, Math.min(wikitext.length, m.index + 3200));
}

function parseInfoboxFields(block) {
  const fields = {};
  if (!block) return fields;
  const inner = block.trim().replace(/\}\}\s*$/, "");
  let depthBrace = 0;
  let depthBracket = 0;
  let cur = "";
  const parts = [];
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    const next = inner[i + 1];
    if (ch === "{" && next === "{") { depthBrace++; cur += "{{"; i++; continue; }
    if (ch === "}" && next === "}") { depthBrace = Math.max(0, depthBrace - 1); cur += "}}"; i++; continue; }
    if (ch === "[" && next === "[") { depthBracket++; cur += "[["; i++; continue; }
    if (ch === "]" && next === "]") { depthBracket = Math.max(0, depthBracket - 1); cur += "]]"; i++; continue; }
    if (ch === "|" && depthBrace === 1 && depthBracket === 0) { parts.push(cur); cur = ""; continue; }
    cur += ch;
  }
  if (cur) parts.push(cur);

  for (const part of parts.slice(1)) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim().toLowerCase();
    const rawVal = part.slice(eq + 1).trim();
    if (!key || /^(image|image1|caption|caption-image1|imagecaption|title|title1|gallery|color|style|class|picture|colspan|rowspan)$/.test(key)) continue;
    const val = cleanWikiText(rawVal);
    if (!val || /^(n\/a|tba|tbd|\?+|-|example)$/i.test(val)) continue;
    fields[key] = val.slice(0, 320);
  }
  return fields;
}

function extractSection(wikitext, headingPattern, maxLen = 600) {
  const re = new RegExp(`={2,3}\\s*(?:'{2,3})?(?:${headingPattern})(?:'{2,3})?\\s*={2,3}([\\s\\S]{0,2000}?)(?:\\n={2,3}\\s|\\[\\[Category:|$)`, "i");
  const m = wikitext.match(re);
  if (!m) return "";
  const cleaned = cleanWikiText(m[1]);
  if (cleaned.length < 15) return "";
  return cleaned.slice(0, maxLen);
}

async function fetchBatch(titles) {
  const params = new URLSearchParams({
    action: "query",
    redirects: "1",
    prop: "revisions|info",
    inprop: "url",
    rvprop: "content|timestamp",
    rvslots: "main",
    format: "json",
    titles: titles.join("|"),
  });
  const res = await fetch(`https://fisch.fandom.com/api.php?${params}`, {
    headers: { "User-Agent": "PLATHONIC-DeepRodExtractor/1.0" },
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function fetchCategoriesBatch(titles) {
  const catMap = new Map();
  let clcontinue = undefined;
  let guard = 0;
  do {
    const params = new URLSearchParams({
      action: "query",
      redirects: "1",
      prop: "categories",
      cllimit: "max",
      format: "json",
      titles: titles.join("|"),
    });
    if (clcontinue) params.set("clcontinue", clcontinue);
    const res = await fetch(`https://fisch.fandom.com/api.php?${params}`, {
      headers: { "User-Agent": "PLATHONIC-DeepRodExtractor/1.0" },
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) break;
    const json = await res.json();
    for (const p of Object.values(json?.query?.pages || {})) {
      if (!p?.title) continue;
      const key = p.title.toLowerCase();
      const arr = catMap.get(key) || [];
      for (const c of p.categories || []) {
        if (c?.title) arr.push(c.title.replace(/^Category:/i, ""));
      }
      catMap.set(key, arr);
    }
    clcontinue = json?.continue?.clcontinue;
    guard++;
  } while (clcontinue && guard < 6);
  return catMap;
}

async function runPool(items, concurrency, fn) {
  let idx = 0;
  const workers = Array.from({ length: concurrency }, async () => {
    while (idx < items.length) {
      const i = idx++;
      await fn(items[i], i);
    }
  });
  await Promise.all(workers);
}

async function main() {
  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, "utf8"));
  const SKIP_META = /^(Fishing Rods|Rods|Rod Skins|Rod List|Mastery|Craftable Rods|Enchantments)$/i;
  const targets = (catalog.articles || []).filter((a) => a.y === "rod" && !SKIP_META.test(a.t));

  const batches = [];
  for (let i = 0; i < targets.length; i += BATCH_SIZE) {
    batches.push(targets.slice(i, i + BATCH_SIZE));
  }

  console.log(`Extracting ${targets.length} rods across ${batches.length} batches...`);
  const rods = [];
  const skipped = { missing: 0, redirect: 0, emptyOrTiny: 0, deletionCandidate: 0, failedBatch: 0 };
  const byVerificationStatus = {};
  let withStats = 0;
  let withPassive = 0;
  let withObtainment = 0;
  let withEnchantRecs = 0;
  let vandalizedCount = 0;

  await runPool(batches, CONCURRENCY, async (slice, batchIdx) => {
    try {
      const titles = slice.map((t) => t.t);
      const [json, catMap] = await Promise.all([fetchBatch(titles), fetchCategoriesBatch(titles)]);
      const normMap = new Map((json?.query?.normalized || []).map((n) => [n.from.toLowerCase(), n.to.toLowerCase()]));
      const redirMap = new Map((json?.query?.redirects || []).map((r) => [r.from.toLowerCase(), r.to.toLowerCase()]));
      const pageMap = new Map();
      for (const p of Object.values(json?.query?.pages || {})) {
        if (p?.title) pageMap.set(p.title.toLowerCase(), p);
      }

      for (const orig of slice) {
        let key = orig.t.toLowerCase();
        key = normMap.get(key) || key;
        if (redirMap.has(key)) key = redirMap.get(key);
        const p = pageMap.get(key);
        if (!p || p.missing !== undefined) { skipped.missing++; continue; }

        const raw = p.revisions?.[0]?.slots?.main?.["*"] || "";
        if (/^#redirect/i.test(raw.trim())) { skipped.redirect++; continue; }
        if (/\{\{\s*delete\s*\}\}/i.test(raw)) { skipped.deletionCandidate++; continue; }

        const block = extractInfoboxBlock(raw, /\{\{\s*(?:Fishing[_\s]Rod|Harpoon[_\s]Gun|Rod[_\s]Infobox|Infobox[_\s]rod)/i);
        const fields = parseInfoboxFields(block);

        // Guard against vandalized numeric stats (e.g., Flimsy Rod Inf% / -1e+21%, Olympian Godbreaker zzz%)
        const statValues = [fields.lure_speed, fields.luck, fields.control, fields.resilience, fields.max_kg, fields.disturbance, fields.progress_speed, fields.durability].filter(Boolean);
        const hasImpossibleStats = statValues.some((v) => IMPOSSIBLE_STAT_RE.test(v)) && !/max_kg/i.test("") ;
        const nonMaxImpossible = [fields.lure_speed, fields.luck, fields.control, fields.resilience, fields.disturbance, fields.progress_speed, fields.durability].filter(Boolean).some((v) => IMPOSSIBLE_STAT_RE.test(v));
        const hasVandalText = VANDALISM_TEXT_RE.test(raw) || SPAM_DOMAINS_RE.test(raw);
        const isVandalized = nonMaxImpossible || hasVandalText;
        if (isVandalized) vandalizedCount++;

        // Keep clean stats only (withhold obviously corrupted fields like Inf% luck or -1e+21% resilience)
        const safeStat = (val, allowInf = false) => {
          if (!val) return undefined;
          if (/zzz%?|miyamura|lab_1|siber_guvenlik|yusuf\s+ass|-?1e\+/i.test(val)) return undefined;
          if (!allowInf && /\binf(?:inity)?%?\b/i.test(val)) return undefined;
          return val;
        };

        const safeLocation = fields.location && !/yusuf\s+ass|siber_guvenlik|zzz/i.test(fields.location) ? fields.location : undefined;
        const safeCost = fields.cost && !/yusuf\s+ass|siber_guvenlik|zzz/i.test(fields.cost) ? fields.cost : undefined;

        const stats = {
          lureSpeed: safeStat(fields.lure_speed),
          luck: safeStat(fields.luck),
          control: safeStat(fields.control),
          resilience: safeStat(fields.resilience),
          maxKg: safeStat(fields.max_kg, true), // Note: legitimate endgame rods like Seraphic/Ethereal/No-Life can have Inf max kg
          progressSpeed: safeStat(fields.progress_speed),
          disturbance: safeStat(fields.disturbance),
          durability: safeStat(fields.durability),
          huntFocus: safeStat(fields.hunt_focus),
        };
        const statCount = Object.values(stats).filter(Boolean).length;

        const overview = isVandalized ? "" : extractSection(raw, "Overview|Description|About", 500);
        const obtainment = extractSection(raw, "Obtainment|How to Get|How to Unlock|Requirements|Acquisition|Unlock", 600);
        const passives = extractSection(raw, "Passives?|Abilities?|Special Mechanics?|Mechanics?", 600);
        const enchantRecs = isVandalized ? "" : extractSection(raw, "Enchantments?|Recommended Enchantments?|Best Enchants?", 500);
        const notes = isVandalized ? "" : extractSection(raw, "Notes|Tips|Strategy", 400);
        const changes = extractSection(raw, "Change History|Changes|History|Patch Notes|Balance Changes", 400);

        if (statCount === 0 && !overview && !obtainment && !passives && !fields.location) {
          skipped.emptyOrTiny++;
          continue;
        }
        if (statCount >= 2) withStats++;
        if (passives) withPassive++;
        if (obtainment) withObtainment++;
        if (enchantRecs) withEnchantRecs++;

        const cats = Array.from(new Set([...(orig.c || []), ...(catMap.get(key) || [])]));
        const isStub = /\{\{\s*stub\s*\}\}/i.test(raw) || cats.some((c) => /^Stub/i.test(c));
        const isOutdated = /\{\{\s*outdated\s*\}\}/i.test(raw) || cats.some((c) => /^Outdated/i.test(c));
        const isUnobtainable = /\{\{\s*(?:unobtainable|removed)\s*\}\}/i.test(raw) || /Removed|Unobtainable/i.test(orig.s) || cats.some((c) => /^(Unobtainable|Removed|Unobtainable\s+Rods)$/i.test(c));
        const hasMastery = cats.some((c) => /with masteries/i.test(c));
        const hasPassiveCat = cats.some((c) => /with passives/i.test(c));
        const isCraftable = cats.some((c) => /craftable/i.test(c));
        const isSecondSea = cats.some((c) => /second sea/i.test(c));

        let verificationStatus = "Verified";
        const warnings = [];
        if (isVandalized) {
          verificationStatus = "Conflicting information";
          warnings.push("Live Fisch Wiki revision contained vandalized or impossible stats/claims — corrupted values were withheld; cross-check against verified in-game stats.");
        } else if (isOutdated) {
          verificationStatus = "Conflicting information";
          warnings.push("Marked {{Outdated}} on Fisch Wiki — stats or passive mechanics may have changed in a newer patch.");
        } else if (isUnobtainable) {
          verificationStatus = "Historical or unavailable";
        } else if (isStub || statCount < 3) {
          verificationStatus = "Partially verified";
        }

        const lastEdited = (p.revisions?.[0]?.timestamp || orig.d || "").slice(0, 10) || "unknown";
        const statLine = [
          stats.lureSpeed ? `Lure Speed: ${stats.lureSpeed}` : "",
          stats.luck ? `Luck: ${stats.luck}` : "",
          stats.control ? `Control: ${stats.control}` : "",
          stats.resilience ? `Resilience: ${stats.resilience}` : "",
          stats.maxKg ? `Max Kg: ${stats.maxKg}` : "",
          stats.progressSpeed ? `Progress Speed: ${stats.progressSpeed}` : "",
          stats.disturbance ? `Disturbance: ${stats.disturbance}` : "",
          stats.durability ? `Durability: ${stats.durability}` : "",
          stats.huntFocus ? `Hunt Focus: ${stats.huntFocus}` : "",
        ].filter(Boolean).join(" | ");

        const lines = [
          `${orig.t} [FISHING ROD · Verification: ${verificationStatus}]`,
          statLine ? `Stats: ${statLine}` : "",
          safeCost ? `Cost: ${safeCost}` : "",
          safeLocation ? `Location: ${safeLocation}` : "",
          (hasMastery || hasPassiveCat || isCraftable || isSecondSea || isUnobtainable) ? `Tags: ${[hasMastery ? "Has Mastery" : "", hasPassiveCat ? "Has Passive" : "", isCraftable ? "Craftable" : "", isSecondSea ? "Second Sea" : "", isUnobtainable ? "Unobtainable / Historical" : ""].filter(Boolean).join(", ")}` : "",
          passives ? `Passive / Special Mechanics: ${passives}` : "",
          obtainment ? `Obtainment: ${obtainment}` : "",
          overview ? `Overview: ${overview}` : "",
          enchantRecs ? `Community Enchant Recommendations (recommendations, not hard compatibility rules): ${enchantRecs}` : "",
          notes ? `Notes: ${notes}` : "",
          changes ? `Historical Changes: ${changes}` : "",
          warnings.length ? `Verification Warning: ${warnings.join(" ")}` : "",
          isStub ? "Quality Note: Marked {{Stub}} on Fisch Wiki — some stats or passives may be incomplete." : "",
          `Source: Fisch Wiki (${p.fullurl || orig.u}, last edited ${lastEdited})`,
        ].filter(Boolean);

        const summaryBits = [
          safeCost ? `Cost: ${safeCost}` : "",
          safeLocation ? `at ${safeLocation}` : "",
          stats.luck ? `Luck ${stats.luck}` : "",
          stats.lureSpeed ? `Lure ${stats.lureSpeed}` : "",
          isUnobtainable ? "(Unobtainable/Historical)" : "",
        ].filter(Boolean);

        rods.push({
          id: slugId(orig.t),
          entityType: "rod",
          name: orig.t,
          aliases: [orig.t, orig.t.replace(/\s*\([^)]+\)\s*/g, "").trim()].filter((v, idx, arr) => v && arr.indexOf(v) === idx),
          stats,
          cost: safeCost,
          location: safeLocation,
          hasMastery,
          hasPassive: hasPassiveCat || Boolean(passives),
          isCraftable,
          isSecondSea,
          isHistorical: isUnobtainable,
          isStub,
          isOutdated,
          isVandalized,
          passiveText: passives || undefined,
          obtainmentText: obtainment || undefined,
          recommendedEnchantsNote: enchantRecs || undefined,
          historyNotes: changes || undefined,
          keywords: Array.from(new Set([
            ...orig.t.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length >= 2),
            "rod",
            "fishing",
            ...(hasMastery ? ["mastery"] : []),
            ...(isCraftable ? ["craft", "craftable"] : []),
            ...(safeLocation ? cleanWikiText(safeLocation).toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length >= 3) : []),
          ])).slice(0, 22),
          summary: summaryBits.join(" · ").slice(0, 220) || `${orig.t} fishing rod`,
          structuredText: lines.join("\n"),
          url: p.fullurl || orig.u,
          sourceLabel: `Fisch Wiki Rod DB (${verificationStatus})`,
          lastEdited,
          verificationStatus,
        });

        byVerificationStatus[verificationStatus] = (byVerificationStatus[verificationStatus] || 0) + 1;
      }
    } catch (err) {
      skipped.failedBatch++;
      console.error(`Rod batch ${batchIdx} failed:`, err.message);
    }
  });

  rods.sort((a, b) => a.name.localeCompare(b.name));

  const payload = {
    extractedAt: new Date().toISOString(),
    source: "fisch.fandom.com/api.php",
    totalRodTargets: targets.length,
    totalExtracted: rods.length,
    coverage: { withStats, withPassive, withObtainment, withEnchantRecs, vandalizedCount },
    byVerificationStatus,
    skipped,
    rods,
  };

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(payload, null, 2));
  console.log("DONE RODS:", JSON.stringify({
    totalRodTargets: payload.totalRodTargets,
    totalExtracted: payload.totalExtracted,
    coverage: payload.coverage,
    byVerificationStatus,
    skipped,
  }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
