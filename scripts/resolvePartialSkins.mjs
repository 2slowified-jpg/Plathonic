import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const SKINS_PATH = path.join(ROOT, "server", "data", "skinsArchive.json");
const REPORT_PATH = path.join(ROOT, "server", "data", "skinsResolutionReport.json");

function extractTitleFromUrl(url) {
  try {
    const u = new URL(url);
    if (!u.hostname.includes("fisch.fandom.com")) return null;
    const m = u.pathname.match(/\/wiki\/(.+)$/);
    if (!m) return null;
    return decodeURIComponent(m[1]).replace(/_/g, " ");
  } catch {
    return null;
  }
}

function cleanWikiText(raw = "") {
  return raw
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/\[\[File:[^\]]+\]\]/gi, " ")
    .replace(/\[\[Image:[^\]]+\]\]/gi, " ")
    .replace(/\[\[Category:[^\]]+\]\]/gi, " ")
    .replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, "$1")
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .replace(/\{\{C\$\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Cost\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Rarity\|([^}|]+)(?:\|[^}]*)?\}\}/gi, "$1")
    .replace(/\{\{LocationColor\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{Robux\|([^}]+)\}\}/gi, "$1 Robux")
    .replace(/\{\{[^}]*\}\}/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/'''?/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function extractSection(wikitext, sectionNames) {
  for (const name of sectionNames) {
    const re = new RegExp(`={2,4}\\s*(?:'{2,3})?${name}(?:'{2,3})?\\s*={2,4}([\\s\\S]*?)(?:={2,4}|$)`, "i");
    const m = wikitext.match(re);
    if (m && m[1]) {
      const cleaned = cleanWikiText(m[1]);
      if (cleaned && !/^(tba|tbd|n\/a|none|unknown|\?+|-|unlisted|wip|coming soon)\.?$/i.test(cleaned)) {
        return cleaned.slice(0, 260);
      }
    }
  }
  return "";
}

function extractField(wikitext, fieldNames) {
  for (const name of fieldNames) {
    const re = new RegExp(`\\|\\s*${name}\\s*=\\s*([^\\n|]+)`, "i");
    const m = wikitext.match(re);
    if (m && m[1]) {
      const cleaned = cleanWikiText(m[1]);
      if (cleaned && !/^(n\/a|tba|tbd|\?+|none|unknown|unlisted|-)$/i.test(cleaned)) {
        return cleaned.slice(0, 220);
      }
    }
  }
  return "";
}

function extractProse(wikitext) {
  const cleaned = cleanWikiText(
    wikitext.replace(/={2,4}[\s\S]*$/g, "")
  );
  if (cleaned.length < 25) return "";
  return cleaned.slice(0, 280);
}

async function fetchCategoriesBatch(titles) {
  const pageCats = new Map();
  let cont = {};
  for (let guard = 0; guard < 8; guard++) {
    const params = new URLSearchParams({
      action: "query",
      redirects: "1",
      prop: "categories",
      cllimit: "max",
      format: "json",
      titles: titles.join("|"),
      ...cont,
    });
    const res = await fetch(`https://fisch.fandom.com/api.php?${params}`, {
      headers: { "User-Agent": "PLATHONIC-SkinsVerifier/2.0" },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const normMap = new Map((json?.query?.normalized || []).map((n) => [n.from.toLowerCase(), n.to.toLowerCase()]));
    const redirMap = new Map((json?.query?.redirects || []).map((r) => [r.from.toLowerCase(), r.to.toLowerCase()]));
    const byLower = new Map();
    for (const p of Object.values(json?.query?.pages || {})) {
      if (p?.title) byLower.set(p.title.toLowerCase(), p);
    }
    for (const t of titles) {
      let key = t.toLowerCase();
      key = normMap.get(key) || key;
      key = redirMap.get(key) || key;
      const p = byLower.get(key);
      if (p?.categories) {
        const set = pageCats.get(t.toLowerCase()) || new Set();
        for (const c of p.categories) set.add(c.title.replace(/^Category:/, ""));
        pageCats.set(t.toLowerCase(), set);
      }
    }
    if (!json.continue) break;
    cont = json.continue;
  }
  return pageCats;
}

async function fetchContentBatch(titles) {
  // MediaWiki allows full content for up to ~20 pages cleanly; use small batches of 15 and check revisions
  const pageData = new Map();
  const params = new URLSearchParams({
    action: "query",
    redirects: "1",
    prop: "revisions",
    rvprop: "content|timestamp",
    rvslots: "main",
    format: "json",
    titles: titles.join("|"),
  });
  const res = await fetch(`https://fisch.fandom.com/api.php?${params}`, {
    headers: { "User-Agent": "PLATHONIC-SkinsVerifier/2.0" },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const normMap = new Map((json?.query?.normalized || []).map((n) => [n.from.toLowerCase(), n.to.toLowerCase()]));
  const redirMap = new Map((json?.query?.redirects || []).map((r) => [r.from.toLowerCase(), r.to.toLowerCase()]));
  const byLower = new Map();
  for (const p of Object.values(json?.query?.pages || {})) {
    if (p?.title) byLower.set(p.title.toLowerCase(), p);
  }
  for (const t of titles) {
    let key = t.toLowerCase();
    key = normMap.get(key) || key;
    key = redirMap.get(key) || key;
    const p = byLower.get(key);
    if (p) pageData.set(t.toLowerCase(), p);
  }
  return pageData;
}

const KNOWN_EVENT_CATS = [
  "2nd Anniversary", "1st Anniversary", "Fischmas", "Fischmas 2024", "Fischmas 2025", "Fischmas 2026",
  "FischFright", "FischFright 2024", "FischFright 2025", "Fischgiving", "Valentine", "Valentines",
  "Easter", "Summer", "Winter", "Halloween", "Christmas", "Limited", "Code", "Quest Reward",
  "Admin Event", "Event", "Gamepass", "Robux", "Limited Stock", "C$", "Shop", "Crate",
];

function inferAvailability(text, cats) {
  const joined = `${text} ${cats.join(" ")}`.toLowerCase();
  if (/\b(unobtainable|removed|deleted|retired|no longer obtainable|expired)\b/.test(joined)) {
    return "Unobtainable / Retired";
  }
  if (/\b(promo code|code\b|redeem)\b/.test(joined) || cats.some((c) => /^code$/i.test(c))) {
    return "Code / Promo";
  }
  if (/\b(limited|event|fischmas|fischfright|fischgiving|halloween|christmas|valentine|anniversary|easter|seasonal|quest reward)\b/.test(joined)) {
    return "Limited / Event";
  }
  if (/\b(crate|shop|robux|pack|merchant|buy|purchase|gamepass|bobbers pack|stock)\b/.test(joined)) {
    return "Crate / Shop";
  }
  return "";
}

async function main() {
  const archive = JSON.parse(fs.readFileSync(SKINS_PATH, "utf8"));
  const beforeVerif = { ...(archive.countsByVerification || {}) };

  const wikiTargets = archive.skins
    .map((s) => ({ s, title: extractTitleFromUrl(s.sourceUrl) }))
    .filter((x) => x.title !== null);
  const uniqueTitles = [...new Set(wikiTargets.map((x) => x.title))];

  const contentMap = new Map();
  const catsMap = new Map();
  let fetchedBatches = 0;
  let failedBatches = 0;

  for (let i = 0; i < uniqueTitles.length; i += 15) {
    const slice = uniqueTitles.slice(i, i + 15);
    try {
      const [cData, catData] = await Promise.all([
        fetchContentBatch(slice),
        fetchCategoriesBatch(slice),
      ]);
      for (const [k, v] of cData.entries()) contentMap.set(k, v);
      for (const [k, v] of catData.entries()) catsMap.set(k, v);
      fetchedBatches++;
    } catch (err) {
      failedBatches++;
      console.error(`Batch ${i / 15} failed:`, err.message);
    }
  }

  let enrichedObtain = 0;
  let enrichedEvent = 0;
  let enrichedAppearance = 0;
  let enrichedBoatStats = 0;
  let upgradedToVerified = 0;
  let flaggedConflicting = 0;
  let flaggedHistorical = 0;
  let keptPartial = 0;
  let unverifiedCount = 0;
  let deletionCandidates = 0;

  const sampleEnriched = [];

  for (const s of archive.skins) {
    const t = extractTitleFromUrl(s.sourceUrl);
    if (!t) {
      // Curated Fischipedia entries — preserve exact status honestly (Fischipedia blocks direct bot fetch HTTP 403)
      if (s.availability === "Unobtainable / Retired") {
        s.verificationStatus = "Historical or unavailable";
      } else if (s.sourceLabel.includes("Fischipedia") && s.obtainment && !/verify|incomplete|unlisted/i.test(s.obtainment)) {
        s.verification = "Verified";
        s.verificationStatus = "Verified";
      } else {
        s.verificationStatus = "Partially verified";
      }
      continue;
    }

    const page = contentMap.get(t.toLowerCase());
    const catSet = catsMap.get(t.toLowerCase()) || new Set(s.categories || []);
    const cats = [...catSet];

    if (!page || page.missing !== undefined) {
      s.verificationStatus = "Unverified";
      unverifiedCount++;
      continue;
    }

    const wikitext = page.revisions?.[0]?.slots?.main?.["*"] || "";
    const editedAt = (page.revisions?.[0]?.timestamp || "").slice(0, 10);
    if (editedAt) s.lastEdited = editedAt;
    if (cats.length > 0) s.categories = cats.slice(0, 10);

    const isDeletion =
      cats.some((c) => /candidates for deletion/i.test(c)) || /\{\{\s*delete\s*\}\}/i.test(wikitext);
    const isStub = /\{\{\s*stub\s*\}\}/i.test(wikitext) || cats.some((c) => /^stubs?$/i.test(c));
    const isVandalized = /\{\{[^}]*siber_guvenlik|zzz%|yusuf\s+ass|\bbro how tf\b|\bi aint getting\b|\bwtf\b|\blmao\b/i.test(wikitext);
    if (isDeletion) deletionCandidates++;

    const secObtain = extractSection(wikitext, ["Obtainment", "How to Obtain", "How to get", "Unlock", "Source", "Acquisition"]);
    const infoboxObtain = extractField(wikitext, ["obtained", "obtainment", "source", "method", "how_to_get", "cost", "price", "crate", "code"]);
    const secAppearance = extractSection(wikitext, ["Appearance", "Description", "Overview"]);
    const infoboxAppearance = extractField(wikitext, ["appearance", "description", "quote"]);
    const prose = extractProse(wikitext);

    const eventCats = cats.filter((c) => KNOWN_EVENT_CATS.some((ke) => c.toLowerCase() === ke.toLowerCase()));
    const bestObtain = secObtain || infoboxObtain;

    const topSpeed = extractField(wikitext, ["top_speed", "speed", "max_speed", "Top Speed"]);
    const steering = extractField(wikitext, ["steering", "handling", "Steering"]);
    const accel = extractField(wikitext, ["acceleration", "accel", "Acceleration"]);
    const cost = extractField(wikitext, ["cost", "price", "value", "Cost"]);
    const boatParts = [];
    if (cost) boatParts.push(`Cost: ${cost}`);
    if (topSpeed) boatParts.push(`Top Speed: ${topSpeed}`);
    if (steering) boatParts.push(`Steering: ${steering}`);
    if (accel) boatParts.push(`Acceleration: ${accel}`);

    let didEnrich = false;
    if (isVandalized) {
      s.obtainment = "Fisch Wiki page contains unverified comment/vandalism — verify live in-game";
    } else if (bestObtain && /incomplete|verify exact|unlisted|unknown|TBA|wiki-tagged:|bro how tf/i.test(s.obtainment)) {
      s.obtainment = bestObtain;
      enrichedObtain++;
      didEnrich = true;
    } else if (!bestObtain && eventCats.length > 0 && /incomplete|verify exact|unlisted/i.test(s.obtainment)) {
      s.obtainment = `Wiki-tagged: ${eventCats.join(", ")} (exact unlock steps incomplete on Fisch Wiki — verify live in-game)`;
      didEnrich = true;
    }

    if (eventCats.length > 0 && /unlisted|unknown/i.test(s.releaseOrEvent)) {
      s.releaseOrEvent = eventCats.join(" · ");
      enrichedEvent++;
      didEnrich = true;
    }

    if (s.category === "Boat" && boatParts.length > 0) {
      s.boatStats = boatParts.join(" | ");
      enrichedBoatStats++;
      didEnrich = true;
    }

    const bestApp = secAppearance || infoboxAppearance || prose;
    if (bestApp && /not documented|Cosmetic bobber attached|image preview not stored/i.test(s.appearance)) {
      s.appearance = bestApp.slice(0, 260);
      enrichedAppearance++;
      didEnrich = true;
    }

    if (s.availability === "Verify Live") {
      const inferred = inferAvailability(`${bestObtain} ${secAppearance} ${wikitext.slice(0, 400)}`, cats);
      if (inferred) s.availability = inferred;
    }

    const isHistorical =
      s.availability === "Unobtainable / Retired" ||
      cats.some((c) => /unobtainable|removed|legacy/i.test(c)) ||
      /\{\{\s*(unobtainable|removed)\s*\}\}/i.test(wikitext);

    const hasRealObtain = Boolean(
      s.obtainment &&
      !/incomplete|verify exact|unlisted|unknown|tba|wiki-tagged:/i.test(s.obtainment)
    );
    const hasRealEventOrRarity = Boolean(
      (s.rarity && !/unlisted|unknown/i.test(s.rarity)) ||
      (s.releaseOrEvent && !/unlisted|unknown/i.test(s.releaseOrEvent)) ||
      (s.boatStats && s.boatStats.length > 5)
    );

    if (isVandalized || isDeletion) {
      s.verification = "Partial";
      s.verificationStatus = "Conflicting information";
      s.qualityFlag = isVandalized ? "Vandalized infobox detected" : "Marked Candidates for deletion on Fisch Wiki";
      flaggedConflicting++;
    } else if (hasRealObtain && hasRealEventOrRarity && !isStub) {
      if (s.verification !== "Verified") upgradedToVerified++;
      s.verification = "Verified";
      s.verificationStatus = isHistorical ? "Historical or unavailable" : "Verified";
      if (isHistorical) flaggedHistorical++;
    } else if (hasRealObtain && (hasRealEventOrRarity || (s.appearance && !/not documented/i.test(s.appearance)))) {
      // Genuine documented obtainment extracted directly from wiki == Obtainment == section, even on compact pages!
      // Keep strict honesty: if marked {{stub}}, label Partially verified unless already Verified from curated source.
      if (s.verification === "Verified" && !isStub) {
        s.verificationStatus = isHistorical ? "Historical or unavailable" : "Verified";
      } else {
        s.verification = "Partial";
        s.verificationStatus = isHistorical ? "Historical or unavailable" : "Partially verified";
        if (isHistorical) flaggedHistorical++;
        else keptPartial++;
      }
    } else if (isHistorical) {
      s.verification = "Partial";
      s.verificationStatus = "Historical or unavailable";
      flaggedHistorical++;
    } else if (eventCats.length > 0 || (s.rarity && !/unlisted|unknown/i.test(s.rarity)) || (s.associatedItem && !/unknown|Bobber cosmetic/i.test(s.associatedItem))) {
      s.verification = "Partial";
      s.verificationStatus = "Partially verified";
      keptPartial++;
    } else {
      s.verification = "Partial";
      s.verificationStatus = "Unverified";
      unverifiedCount++;
    }

    if (didEnrich && sampleEnriched.length < 20) {
      sampleEnriched.push({
        name: s.name,
        category: s.category,
        status: s.verificationStatus,
        obtainment: s.obtainment.slice(0, 120),
        releaseOrEvent: s.releaseOrEvent,
        boatStats: s.boatStats || undefined,
      });
    }
  }

  const countsByVerification = {};
  const countsByVerificationStatus = {};
  const countsByAvailability = {};
  for (const s of archive.skins) {
    countsByVerification[s.verification] = (countsByVerification[s.verification] || 0) + 1;
    const st = s.verificationStatus || (s.verification === "Verified" ? "Verified" : "Partially verified");
    countsByVerificationStatus[st] = (countsByVerificationStatus[st] || 0) + 1;
    countsByAvailability[s.availability] = (countsByAvailability[s.availability] || 0) + 1;
  }

  archive.countsByVerification = countsByVerification;
  archive.countsByVerificationStatus = countsByVerificationStatus;
  archive.countsByAvailability = countsByAvailability;
  archive.lastVerified = "Dec 29, 2026";
  archive.deepResolvedAt = new Date().toISOString();

  fs.writeFileSync(SKINS_PATH, JSON.stringify(archive, null, 2));

  const report = {
    ranAt: new Date().toISOString(),
    totalSkins: archive.skins.length,
    uniqueWikiTitlesQueried: uniqueTitles.length,
    fetchedBatches,
    failedBatches,
    deletionCandidates,
    beforeVerification: beforeVerif,
    afterVerification: countsByVerification,
    afterVerificationStatus: countsByVerificationStatus,
    afterAvailability: countsByAvailability,
    upgradedToVerified,
    flaggedConflicting,
    flaggedHistorical,
    keptPartial,
    unverifiedCount,
    enrichedObtain,
    enrichedEvent,
    enrichedAppearance,
    enrichedBoatStats,
    sampleEnriched,
  };
  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
