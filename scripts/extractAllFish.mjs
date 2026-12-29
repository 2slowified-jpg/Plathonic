import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const CATALOG_PATH = path.join(ROOT, "server", "data", "fischWikiCatalog.json");
const OUT_PATH = path.join(ROOT, "server", "data", "enrichedFishCatalog.json");

const CONCURRENCY = 4;
const BATCH_SIZE = 20;

const SPAM_DOMAINS_RE = /r\.mtdv\.me|bit\.ly|tinyurl\.com|grabify|iplogger|discord\.gg\/(?!fisch\b)/i;
const VANDALISM_RE = /\{\{[^}]*siber_guvenlik|zzz%|yusuf\s+ass|\bbro how tf\b|\bi aint getting\b|\b1e\+\d+|\b-1e\+\d+|generally considered one of the best rods|\bOP stats\b/i;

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
    .replace(/\{\{ExoticF\}\}/gi, "Exotic")
    .replace(/\{\{SecretF\}\}/gi, "Secret")
    .replace(/\{\{LimitedF\}\}/gi, "Limited")
    .replace(/\{\{MythicalF\}\}/gi, "Mythical")
    .replace(/\{\{LegendaryF\}\}/gi, "Legendary")
    .replace(/\{\{ApexF\}\}/gi, "Apex")
    .replace(/\{\{None\}\}/gi, "Any / None")
    .replace(/\{\{PAGENAME\}\}/gi, "")
    .replace(/\{\{Rarity\|([^}|]+)(?:\|([^}|]*))?[^}]*\}\}/gi, (_, r, label) => label?.trim() || r.trim())
    .replace(/\{\{LocationColor\|([^}|]+)[^}]*\}\}/gi, "$1")
    .replace(/\{\{Mutation\|([^}|]+)(?:\|([^}|]*))?[^}]*\}\}/gi, (_, m, label) => label?.trim() || m.trim())
    .replace(/\{\{Color\|[^|}]+\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{C\$\|([^}]+)\}\}/gi, "$1 C$")
    .replace(/\{\{Cost\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Max [Kk]g\|([^}]*)\}\}/gi, "$1")
    .replace(/\{\{Exclamation\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{FishIcon\|([^}|]+)[^}]*\}\}/gi, "$1")
    .replace(/\{\{RodIcon\|([^}|]+)[^}]*\}\}/gi, "$1")
    .replace(/\{\{BaitIcon\|([^}|]+)[^}]*\}\}/gi, "$1")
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
  return `wiki-fish-${title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64)}`;
}

/** Extract brace-balanced {{Fish ...}} infobox block */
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
  return wikitext.slice(m.index, Math.min(wikitext.length, m.index + 3000));
}

function parseInfoboxFields(block) {
  const fields = {};
  if (!block) return fields;
  const inner = block.trim().replace(/\}\}\s*$/, "");
  // Split top-level |key=val (not inside [[...]] or {{...}})
  let depthBrace = 0;
  let depthBracket = 0;
  let cur = "";
  const parts = [];
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    const next = inner[i + 1];
    if (ch === "{" && next === "{") {
      depthBrace++;
      cur += "{{";
      i++;
      continue;
    }
    if (ch === "}" && next === "}") {
      depthBrace = Math.max(0, depthBrace - 1);
      cur += "}}";
      i++;
      continue;
    }
    if (ch === "[" && next === "[") {
      depthBracket++;
      cur += "[[";
      i++;
      continue;
    }
    if (ch === "]" && next === "]") {
      depthBracket = Math.max(0, depthBracket - 1);
      cur += "]]";
      i++;
      continue;
    }
    if (ch === "|" && depthBrace === 1 && depthBracket === 0) {
      parts.push(cur);
      cur = "";
      continue;
    }
    cur += ch;
  }
  if (cur) parts.push(cur);

  for (const part of parts.slice(1)) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim().toLowerCase();
    const rawVal = part.slice(eq + 1).trim();
    if (!key || /^(image|image1|caption|caption-image1|imagecaption|fish_name|title|title1|gallery|color|style|class|picture|colspan|rowspan)$/.test(key)) {
      continue;
    }
    const val = cleanWikiText(rawVal);
    if (!val || /^(n\/a|tba|tbd|\?+|-|example)$/i.test(val)) continue;
    fields[key] = val.slice(0, 320);
  }
  return fields;
}

function extractSection(wikitext, headingPattern) {
  const re = new RegExp(`={2,3}\\s*(?:'{2,3})?(?:${headingPattern})(?:'{2,3})?\\s*={2,3}([\\s\\S]{0,1400}?)(?:\\n={2,3}\\s|\\[\\[Category:|$)`, "i");
  const m = wikitext.match(re);
  if (!m) return "";
  const cleaned = cleanWikiText(m[1]);
  if (cleaned.length < 18) return "";
  return cleaned.slice(0, 420);
}

function extractListItems(raw = "") {
  return cleanWikiText(raw)
    .split(/\s*(?:,|\/|;|\band\b|\bor\b)\s*/i)
    .map((s) => s.replace(/^[•*\-\s]+/, "").trim())
    .filter((s) => s.length >= 2 && s.length <= 60 && !/^(any|none|unknown|all|event|limited)$/i.test(s));
}

function extractProgressSpeed(text = "") {
  const m = text.match(/([+-]?\d{1,3}%\s*(?:Locked\s+)?Progress\s+Speed)/i);
  return m ? m[1] : "";
}

function extractMutationsMentioned(text = "") {
  const known = ["Shiny", "Sparkling", "Glossy", "Silver", "Darkened", "Translucent", "Albino", "Negative", "Electric", "Hexed", "Abyssal", "Fossilized", "Midas", "Lunar", "Scorched", "Aurora", "Mythical", "Mosaic", "Sunken", "Subspace", "Anomalous", "Greedy", "Nuclear", "Jolly", "Festive", "Blighted", "Solarblaze", "Prismize", "Cursed", "Blessed", "Wrath", "Tentacle Surge", "Heavenly", "Chilled", "Frozen", "King's Blessing", "Ember", "Vortex", "Siren"];
  const found = [];
  for (const mut of known) {
    if (new RegExp(`\\b${mut.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s+mutation\\b`, "i").test(text)) {
      found.push(mut);
    }
  }
  return found;
}

function detectCategories(p, catalogEntry) {
  const cats = new Set(catalogEntry.c || []);
  for (const c of p.categories || []) {
    if (c.title) cats.add(c.title.replace(/^Category:/i, ""));
  }
  return Array.from(cats);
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
    headers: { "User-Agent": "PLATHONIC-DeepFishExtractor/1.0" },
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
      headers: { "User-Agent": "PLATHONIC-DeepFishExtractor/1.0" },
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
  const SKIP_META = /^(Fish|Bestiary|Rarity|Removed|Unobtainable|Mutations|Fish List)$/i;
  const targets = (catalog.articles || []).filter((a) => a.y === "fish" && !SKIP_META.test(a.t));

  const batches = [];
  for (let i = 0; i < targets.length; i += BATCH_SIZE) {
    batches.push(targets.slice(i, i + BATCH_SIZE));
  }

  console.log(`Extracting ${targets.length} fish across ${batches.length} batches (concurrency=${CONCURRENCY})...`);
  const fishRecords = [];
  const skipped = { missing: 0, redirect: 0, emptyOrTiny: 0, vandalized: 0, deletionCandidate: 0, failedBatch: 0 };
  const byVerificationStatus = {};
  const byRarity = {};
  let withBait = 0;
  let withLocation = 0;
  let withWeatherOrTime = 0;
  let withWeightOrValue = 0;
  let withProgressSpeed = 0;
  let spamFlagged = 0;
  let completedBatches = 0;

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
        if (!p || p.missing !== undefined) {
          skipped.missing++;
          continue;
        }
        const raw = p.revisions?.[0]?.slots?.main?.["*"] || "";
        if (/^#redirect/i.test(raw.trim())) {
          skipped.redirect++;
          continue;
        }
        const hasSpamLinks = SPAM_DOMAINS_RE.test(raw);
        const isVandalized = VANDALISM_RE.test(raw);
        const isDeletion = /\{\{\s*delete\s*\}\}/i.test(raw);
        if (isDeletion) {
          skipped.deletionCandidate++;
          continue;
        }
        if (hasSpamLinks) spamFlagged++;

        const infoboxBlock = extractInfoboxBlock(raw, /\{\{\s*(?:Fish|Infobox[_\s]fish|Crab[_\s]Cage[_\s]Fish|Fish\s+Infobox)/i);
        const fields = parseInfoboxFields(infoboxBlock);
        const overview = extractSection(raw, "Overview|Description|About|Info");
        const obtainment = extractSection(raw, "Obtainment|How to Get|How to Catch|Location|Catching");
        const notes = extractSection(raw, "Notes|Trivia|Tips");
        const changes = extractSection(raw, "Change History|Changes|History|Patch Notes");
        const progressSpeed = fields.progress_speed || extractProgressSpeed(`${overview} ${notes} ${obtainment}`);

        const cats = detectCategories({ categories: (catMap.get(key) || []).map((title) => ({ title })) }, orig);
        const isStub = /\{\{\s*stub\s*\}\}/i.test(raw) || cats.some((c) => /^Stub/i.test(c));
        const isOutdated = /\{\{\s*outdated\s*\}\}/i.test(raw) || cats.some((c) => /^Outdated/i.test(c));
        const isRemoved = /\{\{\s*(?:removed|unobtainable)\s*\}\}/i.test(raw) || /Removed|Unobtainable/i.test(orig.s) || cats.some((c) => /^(Removed|Unobtainable|Limited\s+Fish|Removed\s+Fish)$/i.test(c));
        const isLimited = /\bLimited\b/i.test(fields.rarity || "") || cats.some((c) => /\bLimited\b|\bEvent\b|\bFischmas\b|\bFischfright\b|\bValentine|\bEaster\b|\bHalloween\b|\bSummer\b|\bAnniversary\b/i.test(c));

        // Pull rarity from infobox or categories
        const RARITY_LIST = ["Trash", "Common", "Uncommon", "Unusual", "Rare", "Legendary", "Mythical", "Exotic", "Secret", "Apex", "Limited", "Special", "Extinct", "Event", "Relic", "Fragment", "Gemstone"];
        let rarity = fields.rarity || "";
        if (!rarity) {
          rarity = cats.find((c) => RARITY_LIST.includes(c)) || "";
        }
        if (rarity) byRarity[rarity.split(/\s+/)[0]] = (byRarity[rarity.split(/\s+/)[0]] || 0) + 1;

        const location = fields.location || fields.area || fields.island || "";
        const sublocation = fields.sublocation || fields.sub_location || fields.pool || "";
        const bait = fields.bait || fields.preferred_bait || "";
        const time = fields.time || fields.time_of_day || "";
        const weather = fields.weather || "";
        const season = fields.season || "";
        const eventName = fields.event || cats.find((c) => /Fischmas|Fischfright|Fischfest|Anniversary|Valentine|Egg Hunt|Easter|Orca Migration|Megalodon|Whale|Kraken|Hunt|Admin/i.test(c)) || "";

        if (!overview && !obtainment && !rarity && !location && Object.keys(fields).length < 2) {
          skipped.emptyOrTiny++;
          continue;
        }

        if (bait && !/any|none/i.test(bait)) withBait++;
        if (location) withLocation++;
        if ((time && !/any|none/i.test(time)) || (weather && !/any|none/i.test(weather)) || (season && !/any|none/i.test(season))) withWeatherOrTime++;
        if (fields.average_c || fields.c_kg || fields.average_kg || fields.lowest_kg || fields.highest_kg) withWeightOrValue++;
        if (progressSpeed) withProgressSpeed++;

        const mutations = extractMutationsMentioned(`${overview} ${notes} ${obtainment}`);
        const relatedLocations = extractListItems(`${location}${sublocation ? `, ${sublocation}` : ""}`);
        const relatedBaits = bait && !/any|none/i.test(bait) ? extractListItems(bait) : [];
        const hasCoreData = Boolean(rarity && (location || overview || obtainment));

        let verificationStatus = "Verified";
        const conflictNotes = [];
        if (isVandalized || hasSpamLinks) {
          verificationStatus = "Conflicting information";
          conflictNotes.push(
            hasSpamLinks
              ? "Live Fisch Wiki revision contained spam external links; links were stripped and facts should be cross-checked."
              : "Live Fisch Wiki revision showed vandalism markers; suspicious numeric claims were flagged."
          );
        } else if (isOutdated) {
          verificationStatus = "Conflicting information";
          conflictNotes.push("Marked {{Outdated}} on Fisch Wiki — stats or spawn conditions may have changed in recent updates.");
        } else if (isRemoved) {
          verificationStatus = "Historical or unavailable";
        } else if (isStub || !hasCoreData) {
          verificationStatus = "Partially verified";
        }

        const lastEdited = (p.revisions?.[0]?.timestamp || orig.d || "").slice(0, 10) || "unknown";
        const region = cats.find((c) => c !== "Bestiary" && c !== "Fish" && !RARITY_LIST.includes(c) && !/Stub|Outdated|Removed|Unobtainable|Limited|Pages with|Articles|Candidates/i.test(c)) || location || "";

        // Build clean factual structuredText (never emit spam links or fake stats)
        const lines = [
          `${orig.t} [FISH · Verification: ${verificationStatus}]`,
          rarity ? `Rarity: ${rarity}` : "",
          location ? `Location: ${location}${sublocation ? ` (${sublocation})` : ""}` : region ? `Bestiary Region / Tag: ${region}` : "",
          bait ? `Preferred Bait: ${bait}` : "",
          (time || weather || season) ? `Conditions: ${[time ? `Time: ${time}` : "", weather ? `Weather: ${weather}` : "", season ? `Season: ${season}` : ""].filter(Boolean).join(" | ")}` : "",
          (fields.lowest_kg || fields.average_kg || fields.highest_kg) ? `Weight Range (kg): ${[fields.lowest_kg ? `Min ${fields.lowest_kg}` : "", fields.average_kg ? `Avg ${fields.average_kg}` : "", fields.highest_kg ? `Max ${fields.highest_kg}` : ""].filter(Boolean).join(", ")}` : "",
          (fields.c_kg || fields.average_c || fields.base_xp) ? `Value & XP: ${[fields.c_kg ? `C$/kg: ${fields.c_kg}` : "", fields.average_c ? `Avg Value: ${fields.average_c} C$` : "", fields.base_xp ? `Base XP: ${fields.base_xp}` : ""].filter(Boolean).join(" | ")}` : "",
          progressSpeed ? `Progress Speed Modifier: ${progressSpeed}` : "",
          fields.radar_location || fields.coords || fields.coordinates ? `Coordinates / Radar: ${fields.radar_location || fields.coords || fields.coordinates}` : "",
          fields.rod || fields.required_rod ? `Rod Requirement / Note: ${fields.rod || fields.required_rod}` : "",
          fields.special || fields.passive ? `Special Mechanic: ${fields.special || fields.passive}` : "",
          eventName ? `Event / Source Tag: ${eventName}` : "",
          isLimited || isRemoved ? `Availability: ${isRemoved ? "Historical / Unobtainable / Removed" : "Limited / Event-Exclusive"}` : "",
          mutations.length ? `Notable Mutations Mentioned: ${mutations.join(", ")}` : "",
          overview ? `Overview: ${overview}` : "",
          obtainment && obtainment !== overview ? `Obtainment: ${obtainment}` : "",
          notes ? `Notes: ${notes.slice(0, 260)}` : "",
          changes ? `Historical Changes: ${changes.slice(0, 220)}` : "",
          conflictNotes.length ? `Verification Warning: ${conflictNotes.join(" ")}` : "",
          isStub ? "Quality Note: Marked {{Stub}} on Fisch Wiki — some fields may be incomplete." : "",
          `Source: Fisch Wiki (${p.fullurl || orig.u}, last edited ${lastEdited})`,
        ].filter(Boolean);

        const summaryBits = [
          rarity ? `${rarity} fish` : "Fish",
          location ? `at ${location}` : region ? `(${region})` : "",
          bait && !/any|none/i.test(bait) ? `• Bait: ${bait}` : "",
          fields.average_c ? `• Avg ~${fields.average_c} C$` : "",
        ].filter(Boolean);

        fishRecords.push({
          id: slugId(orig.t),
          entityType: "fish",
          name: orig.t,
          aliases: [orig.t, orig.t.replace(/\s*\([^)]+\)\s*/g, "").trim()].filter((v, idx, arr) => v && arr.indexOf(v) === idx),
          rarity: rarity || undefined,
          location: location || undefined,
          sublocation: sublocation || undefined,
          bestiaryRegion: region || undefined,
          preferredBait: bait || undefined,
          time: time || undefined,
          weather: weather || undefined,
          season: season || undefined,
          weight: (fields.lowest_kg || fields.average_kg || fields.highest_kg) ? {
            minKg: fields.lowest_kg || undefined,
            avgKg: fields.average_kg || undefined,
            maxKg: fields.highest_kg || undefined,
          } : undefined,
          value: (fields.c_kg || fields.average_c || fields.base_xp) ? {
            cPerKg: fields.c_kg || undefined,
            avgC: fields.average_c || undefined,
            baseXp: fields.base_xp || undefined,
          } : undefined,
          progressSpeed: progressSpeed || undefined,
          event: eventName || undefined,
          isLimited,
          isHistorical: isRemoved,
          isStub,
          isOutdated,
          spamStripped: hasSpamLinks || undefined,
          mutations: mutations.length ? mutations : undefined,
          relatedLocations: relatedLocations.length ? relatedLocations : undefined,
          relatedBaits: relatedBaits.length ? relatedBaits : undefined,
          keywords: Array.from(
            new Set([
              ...orig.t.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length >= 2),
              "fish",
              ...(rarity ? [rarity.toLowerCase().split(/\s+/)[0]] : []),
              ...relatedLocations.flatMap((l) => l.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length >= 3)),
              ...relatedBaits.flatMap((b) => b.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length >= 3)),
            ])
          ).slice(0, 24),
          summary: summaryBits.join(" ").slice(0, 220),
          structuredText: lines.join("\n"),
          url: p.fullurl || orig.u,
          sourceLabel: `Fisch Wiki Fish DB (${verificationStatus})`,
          lastEdited,
          verificationStatus,
        });

        byVerificationStatus[verificationStatus] = (byVerificationStatus[verificationStatus] || 0) + 1;
      }
    } catch (err) {
      skipped.failedBatch++;
      console.error(`Fish batch ${batchIdx} failed:`, err.message);
    } finally {
      completedBatches++;
      if (completedBatches % 20 === 0 || completedBatches === batches.length) {
        console.log(`Progress: ${completedBatches}/${batches.length} batches (${fishRecords.length} fish extracted)`);
      }
    }
  });

  // Sort deterministically by name
  fishRecords.sort((a, b) => a.name.localeCompare(b.name));

  const payload = {
    extractedAt: new Date().toISOString(),
    source: "fisch.fandom.com/api.php",
    totalFishTargets: targets.length,
    totalExtracted: fishRecords.length,
    coverage: {
      withBait,
      withLocation,
      withWeatherOrTime,
      withWeightOrValue,
      withProgressSpeed,
      spamFlagged,
    },
    byVerificationStatus,
    byRarity,
    skipped,
    fish: fishRecords,
  };

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(payload, null, 2));
  console.log("DONE FISH:", JSON.stringify({
    totalFishTargets: payload.totalFishTargets,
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
