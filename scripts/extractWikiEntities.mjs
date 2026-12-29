import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const CATALOG_PATH = path.join(ROOT, "server", "data", "fischWikiCatalog.json");
const OUT_PATH = path.join(ROOT, "server", "data", "enrichedWikiEntities.json");

function cleanWikiText(raw = "") {
  return raw
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/\[\[File:[^\]]+\]\]/gi, " ")
    .replace(/\[\[Image:[^\]]+\]\]/gi, " ")
    .replace(/\bFile:[^\n|]+\|[^\n]+/gi, " ")
    .replace(/\bFile:[^\n]+\.(?:png|jpe?g|webp|gif)\b/gi, " ")
    .replace(/\[\[Category:[^\]]+\]\]/gi, " ")
    .replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, "$1")
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .replace(/\{\{C\$\|([^}]+)\}\}/gi, "$1 C$")
    .replace(/\{\{Cost\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Rarity\|([^}|]+)(?:\|[^}]*)?\}\}/gi, "$1")
    .replace(/\{\{LocationColor\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Lure Speed\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Luck\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Control\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Resilience\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Mutation\|([^}|]+)(?:\|[^}]*)?\}\}/gi, "$1")
    .replace(/\{\{[^}]*\}\}/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/'''?/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function slugId(prefix, title) {
  return `${prefix}-${title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)}`;
}

function extractInfoboxFields(wikitext) {
  const fields = {};
  const lines = wikitext.split(/\r?\n/);
  for (const line of lines) {
    const m = line.match(/^\s*\|\s*([a-zA-Z0-9_]+)\s*=\s*(.+)$/);
    if (!m) continue;
    const key = m[1].toLowerCase();
    if (/^(image|caption|image1|caption-image1|imagecaption|gallery|color|style|title|title1|picture|colspan|rowspan|class)$/.test(key)) continue;
    const val = cleanWikiText(m[2]);
    if (val && !/^(n\/a|tba|tbd|none|unknown|\?+|-|example)$/i.test(val) && !/text-align:|border:|background:/i.test(val) && !/\.(png|jpe?g|webp|gif)$/i.test(val) && val.length <= 220) {
      fields[key] = val;
    }
    if (Object.keys(fields).length >= 12) break;
  }
  return fields;
}

function extractOverview(wikitext) {
  const candidates = [
    wikitext.match(/={2,3}\s*(?:'{2,3})?(?:Overview|Description|About)(?:'{2,3})?\s*={2,3}([\s\S]{0,1100}?)(?:={2,3}|$)/i),
    wikitext.match(/\}\}\s*([A-Z][\s\S]{25,650}?)(?:={2,3}|\[\[Category:|$)/),
    wikitext.match(/'''[^']+'''\s+(?:is|was|are)\s+[\s\S]{20,550}?(?:={2,3}|\[\[Category:|$)/i),
  ];
  for (const m of candidates) {
    if (!m) continue;
    const cleaned = cleanWikiText(m[1] || m[0]);
    if (cleaned.length >= 25 && !/^File:/i.test(cleaned)) {
      return cleaned.slice(0, 380);
    }
  }
  return "";
}

function isVandalizedOrGarbage(wikitext) {
  return /\{\{[^}]*siber_guvenlik|zzz%|yusuf\s+ass|\bbro how tf\b|\bi aint getting\b/i.test(wikitext);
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
    headers: { "User-Agent": "PLATHONIC-DeepExtractor/1.0" },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function main() {
  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, "utf8"));
  const articles = catalog.articles || [];

  // Select broad, non-duplicate, high-value targets across thin categories
  const select = (type, limit, filter = () => true) =>
    articles
      .filter((a) => a.y === type && filter(a))
      .slice(0, limit)
      .map((a) => ({ title: a.t, type, status: a.s, url: a.u }));

  const SKIP_META = /^(Baits|Fish|Fishing Rods|Locations|NPCs|Mechanics|Mastery|Companions|Skins|Bobbers|Boats|Mutations|Enchantments|Relics|Events|Items|Removed)$/i;

  const targets = [
    // Baits (all non-index entries up to 94)
    ...select("bait", 94, (a) => !SKIP_META.test(a.t) && a.t !== "Crab Cages"),
    // Events (all 24)
    ...select("event", 24, (a) => !SKIP_META.test(a.t)),
    // Mechanics (core non-index)
    ...select("mechanic", 16, (a) => !SKIP_META.test(a.t)),
    // Key NPCs & Merchants
    ...select("npc", 45, (a) => !SKIP_META.test(a.t) && !/^\?+/.test(a.t) && a.t !== "BasePart"),
    // Key Items, Totems, Crates & Materials
    ...select("item", 55, (a) => /totem|crate|geode|nuke|thread|relic|key|scroll|potion|pearl|crystal|whistle|lantern|glider|spear|wood|handle|wheel|crown|skull|bait|radar|conch/i.test(a.t)),
    // Major Locations & Sub-Areas
    ...select("location", 45, (a) => !SKIP_META.test(a.t) && !/auto fishing|afk mine|animal event|amulet|craftable rods|anti debuff/i.test(a.t)),
  ];

  // Add well-known bait crates explicitly if not already present
  for (const extra of [
    { title: "Bait Crate", type: "item", status: "Live" },
    { title: "Quality Bait Crate", type: "item", status: "Live" },
    { title: "Volcanic Geode", type: "item", status: "Live" },
    { title: "Coral Geode", type: "item", status: "Live" },
    { title: "Common Crate", type: "item", status: "Live" },
    { title: "Carbon Crate", type: "item", status: "Live" },
    { title: "Fish Barrel", type: "item", status: "Live" },
  ]) {
    if (!targets.some((t) => t.title.toLowerCase() === extra.title.toLowerCase())) {
      targets.push({ ...extra, url: `https://fisch.fandom.com/wiki/${encodeURIComponent(extra.title.replace(/\s+/g, "_"))}` });
    }
  }

  // Dedupe targets
  const deduped = Array.from(new Map(targets.map((t) => [t.title.toLowerCase(), t])).values());

  const extracted = [];
  const skipped = { missing: 0, redirect: 0, emptyOrTiny: 0, vandalized: 0, deletionCandidate: 0 };
  const byTypeCounts = {};
  const byVerificationStatus = {};

  for (let i = 0; i < deduped.length; i += 15) {
    const slice = deduped.slice(i, i + 15);
    const titleLookup = new Map(slice.map((t) => [t.title.toLowerCase(), t]));
    try {
      const json = await fetchBatch(slice.map((t) => t.title));
      const normMap = new Map((json?.query?.normalized || []).map((n) => [n.from.toLowerCase(), n.to.toLowerCase()]));
      const redirMap = new Map((json?.query?.redirects || []).map((r) => [r.from.toLowerCase(), r.to.toLowerCase()]));
      const pageMap = new Map();
      for (const p of Object.values(json?.query?.pages || {})) {
        if (p?.title) pageMap.set(p.title.toLowerCase(), p);
      }

      for (const orig of slice) {
        let key = orig.title.toLowerCase();
        key = normMap.get(key) || key;
        if (redirMap.has(key)) {
          key = redirMap.get(key);
        }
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
        if (isVandalizedOrGarbage(raw)) {
          skipped.vandalized++;
          continue;
        }
        if (/\{\{\s*delete\s*\}\}/i.test(raw)) {
          skipped.deletionCandidate++;
          continue;
        }

        const fields = extractInfoboxFields(raw);
        const overview = extractOverview(raw);
        const isStub = /\{\{\s*stub\s*\}\}/i.test(raw);
        const isOutdated = /\{\{\s*outdated\s*\}\}/i.test(raw);
        const isUnobtainable = /\{\{\s*(unobtainable|removed)\s*\}\}/i.test(raw) || /Removed|Unobtainable/i.test(orig.status);

        if (!overview && Object.keys(fields).length < 2) {
          skipped.emptyOrTiny++;
          continue;
        }

        const fieldLines = Object.entries(fields).map(([k, v]) => {
          const label = k.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
          return `${label}: ${v}`;
        });

        let verificationStatus = "Verified";
        if (isUnobtainable) verificationStatus = "Historical or unavailable";
        else if (isOutdated) verificationStatus = "Conflicting information";
        else if (isStub || (!overview && fieldLines.length < 3)) verificationStatus = "Partially verified";

        const lastEdited = (p.revisions?.[0]?.timestamp || "").slice(0, 10) || "unknown";
        const entityType = orig.type === "npc" ? "npc" : orig.type;
        const summaryParts = [];
        if (overview) summaryParts.push(overview.slice(0, 180));
        else if (fieldLines.length > 0) summaryParts.push(fieldLines.slice(0, 3).join(" | "));

        const statusNote = isUnobtainable
          ? "Status: Historical / Unobtainable / Removed."
          : isOutdated
          ? "Quality Note: Marked {{Outdated}} on Fisch Wiki — verify live."
          : isStub
          ? "Quality Note: Marked {{Stub}} on Fisch Wiki — some fields may be incomplete."
          : "";

        const structuredText = [
          `${orig.title} [${entityType.toUpperCase()} · Verification: ${verificationStatus}]`,
          ...fieldLines,
          overview ? `Overview: ${overview}` : "",
          statusNote,
          `Source: Fisch Wiki (${p.fullurl || orig.url}, last edited ${lastEdited})`,
        ]
          .filter(Boolean)
          .join("\n");

        const entry = {
          id: slugId(`wiki-${entityType}`, orig.title),
          entityType,
          name: orig.title,
          aliases: [orig.title, orig.title.replace(/\s*\([^)]+\)\s*/g, "").trim()].filter(
            (v, idx, arr) => v && arr.indexOf(v) === idx
          ),
          keywords: orig.title
            .toLowerCase()
            .replace(/[^a-z0-9\s]/g, " ")
            .split(/\s+/)
            .filter((w) => w.length >= 2)
            .concat([entityType]),
          summary: summaryParts.join(" ").slice(0, 220),
          structuredText,
          url: p.fullurl || orig.url,
          sourceLabel: `Fisch Wiki (${isStub ? "Stub" : isOutdated ? "Outdated" : "Verified"})`,
          lastEdited,
          verificationStatus,
          isStub,
          isOutdated,
          isHistorical: isUnobtainable,
        };

        extracted.push(entry);
        byTypeCounts[entityType] = (byTypeCounts[entityType] || 0) + 1;
        byVerificationStatus[verificationStatus] = (byVerificationStatus[verificationStatus] || 0) + 1;
      }
    } catch (err) {
      console.error(`Batch ${i / 15} failed:`, err.message);
    }
  }

  const payload = {
    extractedAt: new Date().toISOString(),
    source: "fisch.fandom.com/api.php",
    totalTargets: deduped.length,
    totalExtracted: extracted.length,
    byTypeCounts,
    byVerificationStatus,
    skipped,
    entities: extracted,
  };

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(payload, null, 2));
  console.log(JSON.stringify({
    totalTargets: payload.totalTargets,
    totalExtracted: payload.totalExtracted,
    byTypeCounts,
    byVerificationStatus,
    skipped,
  }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
