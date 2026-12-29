import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const SKINS_PATH = path.join(ROOT, "server", "data", "skinsArchive.json");
const OUT_PATH = path.join(ROOT, "server", "data", "boatSkinsDatabase.json");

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
    .replace(/\{\{C\$\|([^}]+)\}\}/gi, (_, v) => (/C\$/i.test(v) ? v.trim() : `${v.trim()} C$`))
    .replace(/\{\{E\$\|([^}]+)\}\}/gi, (_, v) => (/E\$/i.test(v) ? v.trim() : `${v.trim()} E$`))
    .replace(/\{\{Robux\|([^}]+)\}\}/gi, "$1 Robux")
    .replace(/\{\{R\$\|([^}]+)\}\}/gi, "$1 Robux")
    .replace(/\{\{Cost\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{None\}\}/gi, "None")
    .replace(/\{\{PAGENAME\}\}/gi, "")
    .replace(/\{\{LocationColor\|([^}|]+)[^}]*\}\}/gi, "$1")
    .replace(/\{\{Rarity\|([^}|]+)(?:\|([^}|]*))?[^}]*\}\}/gi, (_, r, label) => label?.trim() || r.trim())
    .replace(/\{\{Color\|[^|}]+\|([^}]+)\}\}/gi, "$1")
    .replace(/\{\{RodIcon\|([^}|]+)[^}]*\}\}/gi, "$1")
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

function slugId(name) {
  return `boat-${name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64)}`;
}

function inferAssociatedBoat(name) {
  const n = name.toLowerCase();
  if (/dutchman/.test(n) && n !== "flying dutchman") return "Flying Dutchman";
  if (/jetski|-ski\b|\bski\b/.test(n) && n !== "jetski") return "Jetski";
  if (/speedboat/.test(n) && !/^(speedboat|luxury speedboat)$/i.test(name)) return "Speedboat";
  if (/rowboat/.test(n) && n !== "rowboat") return "Rowboat";
  if (/pirate ship/.test(n) && n !== "pirate ship") return "Pirate Ship";
  if (/quack/.test(n) && n !== "quack cruiser") return "Quack Cruiser";
  if (/pontoon/.test(n) && n !== "pontoon") return "Pontoon";
  if (/surfboard/.test(n) && n !== "surfboard") return "Surfboard";
  if (/raft/.test(n)) return "Raft (variant watercraft)";
  if (/sleigh/.test(n)) return "Sleigh (seasonal watercraft)";
  if (/cruiser/.test(n)) return "Cruiser (standalone class)";
  if (/skiff/.test(n)) return "Skiff (standalone class)";
  if (/submarine/.test(n)) return "Submarine (standalone class)";
  if (/utility boat/.test(n)) return "Utility Boat class";
  return "Standalone boat (no interchangeable base hull confirmed)";
}

function classifyTab(tabName) {
  const t = tabName.toLowerCase();
  if (t.includes("massive") || t.includes("regular")) {
    return { tab: "Regular Boats", itemKind: "Standalone Boat (Regular)", sourceType: "Shipwright Shop", availability: "Obtainable", isVariant: false };
  }
  if (t.includes("utility")) {
    return { tab: "Utility Boats", itemKind: "Standalone Boat (Utility)", sourceType: "Shipwright Shop", availability: "Mixed (check per boat)", isVariant: false };
  }
  if (t.includes("mastery")) {
    return { tab: "Rod Mastery Boats", itemKind: "Event / Variant Boat (Rod Mastery Reward — not an interchangeable skin)", sourceType: "Rod Mastery Reward", availability: "Obtainable via Mastery", isVariant: true };
  }
  if (t.includes("limited")) {
    return { tab: "Limited-Time Boats", itemKind: "Event / Variant Boat (informally called boat skin; standalone boat item)", sourceType: "Limited Event", availability: "Limited / Historical", isVariant: true };
  }
  if (t.includes("unavailable robux")) {
    return { tab: "Unavailable Robux Boats", itemKind: "Historical / Variant Boat (retired Robux bundle; standalone boat item)", sourceType: "Retired Robux Bundle", availability: "Unavailable / Historical", isVariant: true };
  }
  if (t.includes("available robux")) {
    return { tab: "Available Robux Boats", itemKind: "Shop / Variant Boat (Robux bundle; standalone boat item)", sourceType: "Robux Shop / Bundle", availability: "Obtainable (Robux)", isVariant: true };
  }
  if (t.includes("code")) {
    return { tab: "Code Boats", itemKind: "Code / Variant Boat (informally called boat skin; standalone boat item)", sourceType: "Code Redemption", availability: "Code-Gated / Check Expiry", isVariant: true };
  }
  if (t.includes("exclusive")) {
    return { tab: "Exclusive Boats", itemKind: "Exclusive / Creator Boat (standalone boat item)", sourceType: "Creator / Special Exclusive", availability: "Unavailable / Exclusive", isVariant: true };
  }
  return { tab: "Miscellaneous Boats", itemKind: "Quest / Event / Misc Boat (standalone boat item)", sourceType: "Quest / Event / Misc", availability: "Check Requirements", isVariant: true };
}

function parseTableRows(tableText, tabMeta) {
  const results = [];
  const rawRows = tableText.split(/\n\|-\s*(?:\n|$)/);
  for (const row of rawRows) {
    if (/^\s*!/.test(row.trim()) || !row.includes("|")) continue;
    // Normalize single-line or multi-line cells
    const lines = row
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const cells = [];
    for (const l of lines) {
      if (l.startsWith("|}")) continue;
      if (l.startsWith("!")) continue;
      if (l.startsWith("|")) {
        // Split inline || cells safely ignoring [[...]] and {{...}}
        const body = l.slice(1);
        let db = 0, dbr = 0, cur = "";
        for (let i = 0; i < body.length; i++) {
          if (body[i] === "{" && body[i + 1] === "{") { db++; cur += "{{"; i++; continue; }
          if (body[i] === "}" && body[i + 1] === "}") { db = Math.max(0, db - 1); cur += "}}"; i++; continue; }
          if (body[i] === "[" && body[i + 1] === "[") { dbr++; cur += "[["; i++; continue; }
          if (body[i] === "]" && body[i + 1] === "]") { dbr = Math.max(0, dbr - 1); cur += "]]"; i++; continue; }
          if (body[i] === "|" && body[i + 1] === "|" && db === 0 && dbr === 0) {
            cells.push(cur.trim());
            cur = "";
            i++;
            continue;
          }
          cur += body[i];
        }
        cells.push(cur.trim());
      } else if (cells.length > 0) {
        cells[cells.length - 1] += " " + l;
      }
    }
    if (cells.length < 4) continue;
    // Usually cell 0 is [[File:...]], cell 1 is Name
    const nameIdx = /File:|Image:/i.test(cells[0]) ? 1 : 0;
    const rawName = cells[nameIdx] || "";
    const name = cleanWikiText(rawName).replace(/^["']|["']$/g, "").trim();
    if (!name || name.length < 2 || /^(Name|Picture|Speed|Boat)$/i.test(name)) continue;
    // Skip vandalized garbage
    if (/massive jerking|yusuf ass|siber_guvenlik/i.test(name)) continue;

    const speed = cleanWikiText(cells[nameIdx + 1] || "");
    const steering = cleanWikiText(cells[nameIdx + 2] || "");
    const acceleration = cleanWikiText(cells[nameIdx + 3] || "");
    const seats = cleanWikiText(cells[nameIdx + 4] || "");
    const costOrNote = cleanWikiText(cells[nameIdx + 5] || "");
    const reqOrAvail = cleanWikiText(cells[nameIdx + 6] || "");

    const isUnavailable = /\b(no|unavailable|unobtainable|removed|expired|retired|only during|ended|creator)\b/i.test(`${reqOrAvail} ${costOrNote} ${tabMeta.availability}`);
    const eventMatch = `${costOrNote} ${reqOrAvail}`.match(/(Fischmas(?:\s+\d{4})?|Fischfright(?:\s+\d{4})?|Fischfest(?:\s+\d{4})?|Valentine(?:'s)?(?:\s+Event)?(?:\s+\d{4})?|Lucky Event(?:\s+\d{4})?|Egg Hunt(?:\s+\d{4})?|Easter(?:\s+\d{4})?|2nd Anniversary|1st Anniversary|Anniversary|Advent Calendar|Christmas|Halloween|Summer)/i);
    const codeMatch = `${costOrNote} ${reqOrAvail}`.match(/["“]([A-Z0-9_a-z]{3,30})["”]\s*code/i);

    let obtainment = "";
    if (tabMeta.tab === "Code Boats" && codeMatch) {
      obtainment = `Redeem code "${codeMatch[1]}" (verify whether the code is currently active in-game).`;
    } else if (tabMeta.tab === "Rod Mastery Boats") {
      obtainment = `Unlocked via ${reqOrAvail || costOrNote}.`;
    } else if (reqOrAvail && !/^(yes|no)$/i.test(reqOrAvail)) {
      obtainment = costOrNote && !/^N\/A$/i.test(costOrNote) ? `${costOrNote} — ${reqOrAvail}` : reqOrAvail;
    } else if (costOrNote && !/^N\/A$/i.test(costOrNote)) {
      obtainment = `Cost: ${costOrNote}${/^yes$/i.test(reqOrAvail) ? " (marked Available)" : /^no$/i.test(reqOrAvail) ? " (marked Unavailable)" : ""}`;
    } else {
      obtainment = reqOrAvail || "";
    }

    let availability = tabMeta.availability;
    if (tabMeta.tab === "Utility Boats") {
      availability = /^yes$/i.test(reqOrAvail) ? "Obtainable" : /^no$/i.test(reqOrAvail) ? "Unavailable / Historical" : tabMeta.availability;
    } else if (tabMeta.tab === "Regular Boats") {
      availability = "Obtainable";
    } else if (isUnavailable && tabMeta.tab !== "Regular Boats" && tabMeta.tab !== "Available Robux Boats") {
      availability = "Limited / Historical (check current availability)";
    }

    results.push({
      name,
      tab: tabMeta.tab,
      itemKind: tabMeta.itemKind,
      sourceType: tabMeta.sourceType,
      associatedBoat: inferAssociatedBoat(name),
      availability,
      isVariant: tabMeta.isVariant,
      isHistorical: tabMeta.tab === "Unavailable Robux Boats" || tabMeta.tab === "Exclusive Boats" || (tabMeta.tab === "Utility Boats" && /^no$/i.test(reqOrAvail)),
      releaseOrEvent: eventMatch ? eventMatch[1] : undefined,
      requirements: reqOrAvail && !/^(yes|no)$/i.test(reqOrAvail) ? reqOrAvail : undefined,
      obtainment: obtainment || undefined,
      stats: {
        topSpeed: speed || undefined,
        steering: steering || undefined,
        acceleration: acceleration || undefined,
        seats: seats || undefined,
        cost: costOrNote && !/^(N\/A)$/i.test(costOrNote) && costOrNote.length <= 60 ? costOrNote : undefined,
      },
      sourceUrl: "https://fisch.fandom.com/wiki/Boats",
      sources: ["Fisch Wiki: Boats"],
    });
  }
  return results;
}

async function getCategoryMembers(cat) {
  const out = [];
  let cm;
  do {
    const params = new URLSearchParams({
      action: "query",
      list: "categorymembers",
      cmtitle: `Category:${cat}`,
      cmlimit: "max",
      format: "json",
    });
    if (cm) params.set("cmcontinue", cm);
    const res = await fetch(`https://fisch.fandom.com/api.php?${params}`, {
      headers: { "User-Agent": "PLATHONIC-BoatDbBuilder/1.0" },
      signal: AbortSignal.timeout(15000),
    });
    const j = await res.json();
    for (const m of j?.query?.categorymembers || []) out.push(m.title);
    cm = j?.continue?.cmcontinue;
  } while (cm);
  return out;
}

async function fetchPages(titles) {
  const out = new Map();
  for (let i = 0; i < titles.length; i += 15) {
    const slice = titles.slice(i, i + 15);
    const params = new URLSearchParams({
      action: "query",
      redirects: "1",
      prop: "revisions|info",
      inprop: "url",
      rvprop: "content|timestamp",
      rvslots: "main",
      format: "json",
      titles: slice.join("|"),
    });
    const res = await fetch(`https://fisch.fandom.com/api.php?${params}`, {
      headers: { "User-Agent": "PLATHONIC-BoatDbBuilder/1.0" },
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) continue;
    const j = await res.json();
    for (const p of Object.values(j?.query?.pages || {})) {
      if (p?.title && p.missing === undefined) {
        out.set(p.title, p);
      }
    }
  }
  return out;
}

function extractSection(wikitext, headingPattern, maxLen = 450) {
  const re = new RegExp(`={2,3}\\s*(?:'{2,3})?(?:${headingPattern})(?:'{2,3})?\\s*={2,3}([\\s\\S]{0,1600}?)(?:\\n={2,3}\\s|\\[\\[Category:|$)`, "i");
  const m = wikitext.match(re);
  if (!m) return "";
  const cleaned = cleanWikiText(m[1]);
  return cleaned.length >= 16 ? cleaned.slice(0, maxLen) : "";
}

function extractBoatInfobox(wikitext) {
  const m = wikitext.match(/\{\{\s*Boat\b([\s\S]{0,1800}?)\}\}/i);
  if (!m) return {};
  const fields = {};
  for (const line of m[1].split(/\r?\n/)) {
    const fm = line.match(/^\s*\|\s*([a-zA-Z0-9_]+)\s*=\s*(.+)$/);
    if (!fm) continue;
    const key = fm[1].toLowerCase();
    if (/^(image|image1|caption|caption-image1|title|title1|color|style)$/.test(key)) continue;
    const val = cleanWikiText(fm[2]);
    if (val && !/^(n\/a|unknown|tba|tbd)$/i.test(val)) fields[key] = val.slice(0, 220);
  }
  return fields;
}

async function main() {
  // 1. Fetch main Boats page + category members
  const [catBoat, catBoats] = await Promise.all([getCategoryMembers("Boat"), getCategoryMembers("Boats")]);
  const indivTitles = Array.from(
    new Set([...catBoat, ...catBoats].filter((t) => t !== "Boats"))
  );

  // Also fetch supplemental event pages for advent / holiday boats
  const specialPages = await fetchPages(["Boats", "2025 Advent Calendar", "Advent Calendar", "Codes"]);
  const boatsPage = specialPages.get("Boats");
  const boatsRaw = boatsPage?.revisions?.[0]?.slots?.main?.["*"] || "";
  const boatsEdited = (boatsPage?.revisions?.[0]?.timestamp || "").slice(0, 10) || "unknown";
  const boatsPageOutdated = /\{\{\s*outdated\s*\}\}/i.test(boatsRaw);

  // 2. Parse ALL <tabber> tabs from Boats page
  const byName = new Map();
  const tabberMatch = boatsRaw.match(/<tabber>([\s\S]*?)<\/tabber>/i);
  let tableRowCount = 0;
  const tabCounts = {};
  if (tabberMatch) {
    const tabs = tabberMatch[1].split(/\|-\|/);
    for (let i = 0; i < tabs.length; i++) {
      const part = tabs[i];
      const eq = part.indexOf("=");
      if (eq === -1) continue;
      const rawTabName = part.slice(0, eq).trim();
      const body = part.slice(eq + 1);
      const tabMeta = classifyTab(rawTabName);
      const rows = parseTableRows(body, tabMeta);
      tabCounts[tabMeta.tab] = (tabCounts[tabMeta.tab] || 0) + rows.length;
      tableRowCount += rows.length;
      for (const r of rows) {
        const key = r.name.toLowerCase().replace(/[’']/g, "'");
        if (!byName.has(key)) {
          byName.set(key, {
            ...r,
            lastEdited: boatsEdited,
            fromBoatsIndex: true,
            indexOutdated: boatsPageOutdated,
          });
        }
      }
    }
  }

  // 3. Fetch ALL individual boat pages in Category:Boat + Category:Boats
  const indivPages = await fetchPages(indivTitles);
  let indivEnriched = 0;
  for (const [title, p] of indivPages.entries()) {
    const raw = p.revisions?.[0]?.slots?.main?.["*"] || "";
    if (/^#redirect/i.test(raw.trim())) continue;
    const isStub = /\{\{\s*stub\s*\}\}/i.test(raw);
    const isOutdated = /\{\{\s*outdated\s*\}\}/i.test(raw);
    const isUnobtainable = /\{\{\s*(?:unobtainable|removed)\s*\}\}/i.test(raw);
    const isDelete = /\{\{\s*delete\s*\}\}/i.test(raw);
    const fields = extractBoatInfobox(raw);
    const overview = extractSection(raw, "Overview|Description|About", 420);
    const obtainment = extractSection(raw, "Obtainment|How to Get|How to Unlock|Acquisition", 450);
    const appearance = extractSection(raw, "Appearance|Design|Visuals", 260);
    const changes = extractSection(raw, "Change History|Changes|History|Trivia", 300);
    const lastEdited = (p.revisions?.[0]?.timestamp || "").slice(0, 10) || "unknown";
    const key = title.toLowerCase().replace(/[’']/g, "'");
    const existing = byName.get(key) || byName.get(key.replace(/\s*\(boat\)\s*$/i, ""));

    const eventMatch = `${raw.slice(0, 2000)}`.match(/(Fischmas(?:\s+\d{4})?|Fischfright(?:\s+\d{4})?|Fischfest(?:\s+\d{4})?|Valentine(?:'s)?(?:\s+Event)?(?:\s+\d{4})?|2nd Anniversary|1st Anniversary|Advent Calendar|Christmas|Halloween|Summer)/i);

    const merged = existing || {
      name: title,
      tab: "Individual Wiki Page",
      itemKind: /raft|submarine|motorcycle|saucer|rowboat|skiff|cruiser|train|car|whale|crab|boat/i.test(title)
        ? "Event / Variant Boat (informally called boat skin; standalone boat item)"
        : "Standalone Boat",
      sourceType: eventMatch ? "Limited Event" : "Unknown / Verify In-Game",
      associatedBoat: inferAssociatedBoat(title),
      availability: isUnobtainable ? "Unavailable / Historical" : eventMatch ? "Limited / Event-Exclusive" : "Check In-Game",
      isVariant: true,
      isHistorical: isUnobtainable,
      stats: {},
      sources: [],
    };

    merged.hasIndividualPage = true;
    merged.sourceUrl = p.fullurl || `https://fisch.fandom.com/wiki/${encodeURIComponent(title.replace(/\s+/g, "_"))}`;
    merged.sources = Array.from(new Set([...(merged.sources || []), `Fisch Wiki: ${title}`]));
    merged.lastEdited = lastEdited;
    merged.isStub = isStub;
    merged.isOutdated = isOutdated;
    merged.isDeleteCandidate = isDelete;
    if (isUnobtainable) merged.isHistorical = true;
    if (overview && !merged.overview) merged.overview = overview;
    if (obtainment && (!merged.obtainment || obtainment.length > merged.obtainment.length)) merged.obtainment = obtainment;
    if (appearance) merged.appearance = appearance;
    if (changes) merged.historicalNotes = changes;
    if (eventMatch && !merged.releaseOrEvent) merged.releaseOrEvent = eventMatch[1];
    if (fields.speed && !merged.stats.topSpeed) merged.stats.topSpeed = fields.speed;
    if (fields.steering && !merged.stats.steering) merged.stats.steering = fields.steering;
    if (fields.acceleration && !merged.stats.acceleration) merged.stats.acceleration = fields.acceleration;
    if (fields.seats && !merged.stats.seats) merged.stats.seats = fields.seats;
    if (fields.cost && !merged.stats.cost) merged.stats.cost = fields.cost;

    const cleanKey = existing ? (byName.has(key) ? key : key.replace(/\s*\(boat\)\s*$/i, "")) : key;
    byName.set(cleanKey, merged);
    indivEnriched++;
  }

  // 4. Add known Advent Calendar boats mentioned on 2025 Advent Calendar / Fischipedia search results if not yet present
  const adventRaw = specialPages.get("2025 Advent Calendar")?.revisions?.[0]?.slots?.main?.["*"] || "";
  const adventBoatMatches = Array.from(adventRaw.matchAll(/\[\[([^\]]*(?:Boat|Ski|Sleigh|Snowman|Cruiser|Train|Express)[^\]]*)\]\]/gi))
    .map((m) => m[1].split("|")[0].trim())
    .filter((n) => n.length >= 3 && n.length <= 40 && !/^(File:|Category:|Boats|Skin)/i.test(n));
  const extraNamedBoats = [
    { name: "Northstar-Ski", event: "Fischmas / 2025 Advent Calendar", note: "Cited via Fischipedia v2.12 update log as an Advent Calendar-exclusive standalone boat (not an interchangeable boat skin).", url: "https://fischipedia.org/wiki/Boats" },
  ];
  for (const name of Array.from(new Set(adventBoatMatches))) {
    const k = name.toLowerCase().replace(/[’']/g, "'");
    if (!byName.has(k) && /boat|-ski|sleigh|express/i.test(name)) {
      byName.set(k, {
        name,
        tab: "2025 Advent Calendar",
        itemKind: "Event / Variant Boat (informally called boat skin; standalone boat item)",
        sourceType: "Advent Calendar",
        associatedBoat: inferAssociatedBoat(name),
        availability: "Limited / Seasonal Event",
        isVariant: true,
        isHistorical: true,
        releaseOrEvent: "Fischmas 2025 Advent Calendar",
        obtainment: "Listed on the Fisch Wiki 2025 Advent Calendar page.",
        stats: {},
        sourceUrl: "https://fisch.fandom.com/wiki/2025_Advent_Calendar",
        sources: ["Fisch Wiki: 2025 Advent Calendar"],
        lastEdited: (specialPages.get("2025 Advent Calendar")?.revisions?.[0]?.timestamp || "").slice(0, 10) || "unknown",
        fromIndexOnly: true,
      });
    }
  }
  for (const extra of extraNamedBoats) {
    const k = extra.name.toLowerCase();
    if (!byName.has(k)) {
      byName.set(k, {
        name: extra.name,
        tab: "External Corroboration (Fischipedia)",
        itemKind: "Event / Variant Boat (informally called boat skin; standalone boat item)",
        sourceType: "Advent Calendar",
        associatedBoat: inferAssociatedBoat(extra.name),
        availability: "Limited / Seasonal Event",
        isVariant: true,
        isHistorical: true,
        releaseOrEvent: extra.event,
        obtainment: extra.note,
        stats: {},
        sourceUrl: extra.url,
        sources: ["Fischipedia (search-indexed v2.12 summary)"],
        lastEdited: "2026-12",
        externalSnippetOnly: true,
      });
    }
  }

  // 5. Cross-enrich skinsArchive.json Boat entries & assign honest 5-state verification
  let skinsArchive = null;
  let skinsBoatUpdated = 0;
  if (fs.existsSync(SKINS_PATH)) {
    skinsArchive = JSON.parse(fs.readFileSync(SKINS_PATH, "utf8"));
  }

  const finalEntries = [];
  const byVerificationStatus = {};
  const byItemKind = {};
  const bySourceType = {};

  for (const entry of byName.values()) {
    // Check 5-state verification strictly
    let verificationStatus = "Partially verified";
    const warnings = [];
    if (entry.isDeleteCandidate || entry.isOutdated) {
      verificationStatus = "Conflicting information";
      warnings.push(
        entry.isDeleteCandidate
          ? "Individual Fisch Wiki page is flagged as a deletion candidate."
          : "Individual Fisch Wiki page is marked {{Outdated}} — stats or availability may have changed."
      );
    } else if (entry.externalSnippetOnly || entry.fromIndexOnly) {
      verificationStatus = "Partially verified";
    } else if (entry.isHistorical) {
      verificationStatus = "Historical or unavailable";
    } else if (entry.hasIndividualPage && !entry.isStub && (entry.obtainment || entry.overview) && (entry.stats?.topSpeed || entry.releaseOrEvent)) {
      verificationStatus = "Verified";
    } else if (entry.fromBoatsIndex && !entry.hasIndividualPage && entry.stats?.topSpeed && entry.obtainment) {
      // Main Boats page itself is marked {{Outdated}}, so table-only rows stay honest as Partially verified
      verificationStatus = entry.indexOutdated ? "Partially verified" : "Verified";
      if (entry.indexOutdated) {
        warnings.push("Corroborated from the Fisch Wiki Boats table (currently tagged {{Outdated}}); no standalone individual page yet.");
      }
    } else if (!entry.obtainment && !entry.overview && !entry.stats?.topSpeed) {
      verificationStatus = "Unverified";
    } else {
      verificationStatus = "Partially verified";
    }

    const statsLine = [
      entry.stats?.topSpeed ? `Speed: ${entry.stats.topSpeed} S/ps` : "",
      entry.stats?.steering ? `Steering: ${entry.stats.steering}` : "",
      entry.stats?.acceleration ? `Acceleration: ${entry.stats.acceleration}` : "",
      entry.stats?.seats ? `Seats: ${entry.stats.seats}` : "",
      entry.stats?.cost ? `Cost: ${entry.stats.cost}` : "",
    ].filter(Boolean).join(" | ");

    const lines = [
      `${entry.name} [BOAT / VARIANT · ${entry.itemKind} · Verification: ${verificationStatus}]`,
      `Skin vs Boat Distinction: Fisch does NOT have a separate interchangeable "Boat Skin" equip category like Rod Skins/Companion Skins/Harpoon Gun Skins. "${entry.name}" is catalogued as a ${entry.itemKind}.`,
      `Associated Base Boat / Class: ${entry.associatedBoat}`,
      `Category Tab: ${entry.tab} | Source Type: ${entry.sourceType} | Availability: ${entry.availability}`,
      entry.releaseOrEvent ? `Release / Event: ${entry.releaseOrEvent}` : "",
      statsLine ? `Stats: ${statsLine}` : "",
      entry.obtainment ? `Obtainment: ${entry.obtainment}` : "",
      entry.requirements && entry.requirements !== entry.obtainment ? `Requirements: ${entry.requirements}` : "",
      entry.appearance ? `Appearance: ${entry.appearance}` : "",
      entry.overview ? `Overview: ${entry.overview}` : "",
      entry.historicalNotes ? `Historical / Trivia Notes: ${entry.historicalNotes}` : "",
      warnings.length ? `Verification Warning: ${warnings.join(" ")}` : "",
      `Sources: ${(entry.sources || []).join("; ")} (${entry.sourceUrl}, last edited ${entry.lastEdited || "unknown"})`,
    ].filter(Boolean);

    const record = {
      id: slugId(entry.name),
      name: entry.name,
      itemKind: entry.itemKind,
      isInterchangeableSkin: false, // Truthful domain finding across Fisch Wiki & Fischipedia
      associatedBoat: entry.associatedBoat,
      tab: entry.tab,
      sourceType: entry.sourceType,
      availability: entry.availability,
      isVariant: Boolean(entry.isVariant),
      isHistorical: Boolean(entry.isHistorical),
      releaseOrEvent: entry.releaseOrEvent,
      requirements: entry.requirements,
      obtainment: entry.obtainment,
      appearance: entry.appearance,
      overview: entry.overview,
      historicalNotes: entry.historicalNotes,
      stats: entry.stats || {},
      verificationStatus,
      warnings: warnings.length ? warnings : undefined,
      sourceUrl: entry.sourceUrl,
      sources: entry.sources || [],
      lastEdited: entry.lastEdited || "unknown",
      structuredText: lines.join("\n"),
      summary: `${entry.itemKind} · ${entry.availability}${entry.releaseOrEvent ? ` (${entry.releaseOrEvent})` : ""}${entry.stats?.topSpeed ? ` · ${entry.stats.topSpeed} S/ps` : ""}`.slice(0, 220),
    };

    finalEntries.push(record);
    byVerificationStatus[verificationStatus] = (byVerificationStatus[verificationStatus] || 0) + 1;
    byItemKind[entry.tab] = (byItemKind[entry.tab] || 0) + 1;
    bySourceType[entry.sourceType] = (bySourceType[entry.sourceType] || 0) + 1;

    // Cross-enrich skinsArchive.json Boat entry if matching
    if (skinsArchive?.skins) {
      const sk = skinsArchive.skins.find(
        (s) => s.category === "Boat" && s.name.toLowerCase().replace(/[’']/g, "'") === entry.name.toLowerCase().replace(/[’']/g, "'")
      );
      if (sk) {
        let changed = false;
        if (entry.obtainment && (!sk.obtainment || sk.obtainment.length < entry.obtainment.length || /incomplete on Fisch Wiki/i.test(sk.obtainment))) {
          sk.obtainment = entry.obtainment;
          changed = true;
        }
        if (entry.releaseOrEvent && (!sk.releaseOrEvent || sk.releaseOrEvent === "Unknown")) {
          sk.releaseOrEvent = entry.releaseOrEvent;
          changed = true;
        }
        if (entry.associatedBoat && (!sk.associatedItem || sk.associatedItem === "Watercraft / Shipwright vessel")) {
          sk.associatedItem = entry.associatedBoat;
          changed = true;
        }
        if (entry.stats?.topSpeed && !sk.stats) {
          sk.stats = entry.stats;
          changed = true;
        }
        if (changed) skinsBoatUpdated++;
      }
    }
  }

  finalEntries.sort((a, b) => a.name.localeCompare(b.name));

  // Save updated skinsArchive.json if any boat entry gained obtainment/event/association
  if (skinsArchive && skinsBoatUpdated > 0) {
    fs.writeFileSync(SKINS_PATH, JSON.stringify(skinsArchive, null, 2));
  }

  const payload = {
    generatedAt: new Date().toISOString(),
    domainNote:
      "Neither Fischipedia nor Fisch Wiki defines an interchangeable 'Boat Skin' equip category comparable to Rod Skins, Companion Skins, or Harpoon Gun Skins. Alternative designs, holiday boats, code boats, and Robux bundles are standalone/variant boats managed at the Shipwright.",
    sources: [
      "https://fisch.fandom.com/wiki/Boats",
      "https://fisch.fandom.com/wiki/Category:Boat",
      "https://fisch.fandom.com/wiki/Category:Boats",
      "https://fisch.fandom.com/wiki/2025_Advent_Calendar",
      "https://fischipedia.org/wiki/Boats (search-indexed verification; direct fetch HTTP 403)",
    ],
    totalDiscoveredTableRows: tableRowCount,
    totalIndividualPagesFetched: indivEnriched,
    totalEntries: finalEntries.length,
    skinsArchiveBoatsEnriched: skinsBoatUpdated,
    tabCounts,
    byVerificationStatus,
    byItemKind,
    bySourceType,
    boats: finalEntries,
  };

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(payload, null, 2));
  console.log("DONE BOATS DB:", JSON.stringify({
    totalDiscoveredTableRows: payload.totalDiscoveredTableRows,
    totalIndividualPagesFetched: payload.totalIndividualPagesFetched,
    totalEntries: payload.totalEntries,
    skinsArchiveBoatsEnriched: payload.skinsArchiveBoatsEnriched,
    tabCounts: payload.tabCounts,
    byVerificationStatus: payload.byVerificationStatus,
    bySourceType: payload.bySourceType,
  }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
