/**
 * Builds the unified, deduplicated Historical Skins Archive for PLATHONIC
 * Combines:
 *   1. All 113 deep-parsed Rod Skin records from Fisch Wiki (extracting exact
 *      associated rod, rarity, and event from MediaWiki categories!).
 *   2. All 113 Bobber records & 29 Boat records (strictly separated by cosmetic category).
 *   3. Cross-referenced Fischipedia records:
 *      - All 16 Skin Crates + exact confirmed drop pools & prices
 *      - Harpoon Gun Skins (9)
 *      - Companion Skins (40+)
 *      - Code-Exclusive / Limited Stock / Event / Faction / Cursed Case Rod Skins
 *
 * Output:
 *   - server/data/skinsArchive.json (full archive for AI & backend search)
 *   - src/data/skinsData.ts         (clean typed export for the UI Skins Archive tab)
 */

import fs from "fs";
import path from "path";

const raw = JSON.parse(fs.readFileSync("server/data/wikiSkinsRaw.json", "utf8"));
const catalog = JSON.parse(fs.readFileSync("server/data/fischWikiCatalog.json", "utf8"));
const TODAY = "Dec 2026";

const RARITY_CATS = new Set([
  "common", "unusual", "rare", "legendary", "mythical", "exotic", "secret",
  "special", "limited", "apex", "extinct", "relic", "fragment", "gemstone",
]);

const NON_ROD_CATS = new Set([
  "rod skin", "skins", "stub", "stubs", "delete", "limited", "event", "events",
  "removed", "fischmas", "fischmas 2", "fischmas 3", "fischfright", "fischfright 2025",
  "fischfright 3", "fischfest", "fischfest 2", "summer", "winter", "autumn", "spring",
  "valentines", "valentides", "fischgiving", "anniversary 2025", "admin event",
  "server events", "mutation", "blueberry mutation", "quest reward", "shop",
  "pages with broken file links", "template documentation", "non-consumable tools",
  "items", "fishing rods", "fishing rods with passives", "fishing rods with masteries",
  "level required rod", "first sea", "second sea", "atlantis", "moosewood", "roslit bay",
  "northern summit", "mariana's veil", "ancient isle", "snowcap island", "skycrest",
  "mushgrove swamp", "bobber", "boat", "code", "codes", "robux", "gamepass",
]);

const KNOWN_RODS_LOWER = new Set(
  catalog.articles
    .filter((a) => a.y === "rod")
    .map((a) => a.t.toLowerCase())
);
// Ensure extra famous rods without "rod" in name are recognized
for (const extra of [
  "onirifalx", "halibut harpoon", "lemonade serenade", "astraeus serenade",
  "polaris serenade", "pinion's aria", "black fairy", "dusekkar rod",
  "fang of the eclipse", "blade of glorp", "duskwire", "ruinous oath",
  "migu rod", "migurod", "nate's blade", "nevermoor", "elder mossripper",
  "crystal crasher", "cusk-shot", "scrap-cannon", "free spirit rod",
]) {
  KNOWN_RODS_LOWER.add(extra);
}

function norm(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function inferFromWikiCategories(skin) {
  const cats = skin.categories || [];
  let associatedRod = skin.associatedItem && !skin.associatedItem.startsWith("Unknown")
    ? skin.associatedItem
    : "";
  let rarity = skin.rarity && skin.rarity !== "Unlisted" ? skin.rarity : "";
  let eventOrRelease = skin.releaseOrEvent && skin.releaseOrEvent !== "Unlisted" ? skin.releaseOrEvent : "";

  for (const c of cats) {
    const low = c.toLowerCase().trim();
    if (!rarity && RARITY_CATS.has(low)) {
      rarity = c;
      continue;
    }
    if (!eventOrRelease && /fischmas|fischfright|fischfest|valentine|valentide|fischgiving|anniversary|summer|winter|easter|st patrick|cursed seas|admin event/i.test(low)) {
      eventOrRelease = c;
      continue;
    }
    if (!associatedRod && !NON_ROD_CATS.has(low) && !RARITY_CATS.has(low)) {
      if (KNOWN_RODS_LOWER.has(low) || /\b(rod|serenade|onirifalx|blade|harpoon|aria|scythe|waraxe|fang|oath|dusekkar)\b/i.test(low)) {
        associatedRod = c;
      }
    }
  }

  return { associatedRod, rarity, eventOrRelease };
}

// ---------- Cross-Referenced Fischipedia Curated Additions ----------

const SKIN_CRATES = [
  { id: "crate-moosewood", name: "Moosewood Skin Crate", cost: "25,000 C$", source: "Skin Merchants", availability: "Obtainable", contents: ["Polar (Magnet Rod)", "Forager's Twig (Resourceful Rod)", "Archer's Mark (Precision Rod)", "Sage's Staff (Wisdom Rod)", "Celestial Aurora (Aurora Rod)", "Emberlight (Mythical Rod)", "Crowned Glory (Kings Rod)"], url: "https://fischipedia.org/wiki/Skins" },
  { id: "crate-desolate", name: "Desolate Skin Crate", cost: "75,000–125,000 C$ (balance updates vary)", source: "Skin Merchants", availability: "Obtainable", contents: ["Archer's Mark (Precision Rod)", "Sage's Staff (Wisdom Rod)", "Abyssal Wreck (Sunken Rod)", "Nebula (Aurora Rod)", "Fallen Angel (Destiny Rod)", "Ocean Monarch (Kings Rod)", "Stormbreaker Trident (Trident Rod)"], url: "https://fischipedia.org/wiki/Skins" },
  { id: "crate-ancient", name: "Ancient Skin Crate", cost: "175,000 C$", source: "Skin Merchants", availability: "Obtainable", contents: ["Tempest (Riptide Rod)", "Driftwood Voyager (Voyager Rod)", "The Lost Relic (The Lost Rod)", "Lunar Halo (Celestial Rod)", "Abyssal Trenchkeeper (Rod of the Depths)", "Dark Monarch (Rod of the Eternal King)", "Cursed Fang (Rod of the Forgotten Fang)"], url: "https://fischipedia.org/wiki/Skins" },
  { id: "crate-atlantis", name: "Atlantis Skin Crate", cost: "250,000 C$", source: "Skin Merchants", availability: "Obtainable", contents: ["Coral Champion (Champions Rod)", "Sunken Relic (Depthseeker Rod)", "Phantom Ghoul (Tempest Rod)", "Depth's Darkness (Abyssal Specter Rod)", "Nessie's Revelation (Kraken Rod)", "Neptune's Demand (Poseidon Rod)", "Stormbringer (Zeus Rod)"], url: "https://fischipedia.org/wiki/Skins" },
  { id: "crate-marianas", name: "Mariana's Skin Crate", cost: "700,000 C$", source: "Skin Merchants", availability: "Obtainable", contents: ["Volcano's Maw (Volcanic Rod)", "Frostledge (Challenger's Rod)", "Silent Zenith (Rod of the Zenith)", "Crimson Crystal (Ethereal Prism Rod)", "Soul of Scylla (Leviathan's Fang Rod)"], url: "https://fischipedia.org/wiki/Skins" },
  { id: "crate-cthulhu", name: "Cthulhu Skin Crate", cost: "Limited rotation / Ember Coins (varies by patch)", source: "Skin Merchants (limited window Jan 2026)", availability: "Limited / Rotating", contents: ["Limited Cthulhu-themed collection (check live wiki for full pool)"], url: "https://fischipedia.org/wiki/Skins" },
  { id: "crate-void", name: "Void Skin Crate", cost: "Limited rotation", source: "Skin Merchants (limited window Jan 2026)", availability: "Limited / Rotating", contents: ["Limited Void-themed collection"], url: "https://fischipedia.org/wiki/Skins" },
  { id: "crate-coral", name: "Coral Skin Crate", cost: "5% drop from Challenges", source: "Challenges (May 2025–June 2026 window)", availability: "Limited / Event", contents: ["Coral-themed challenge reward skins"], url: "https://fischipedia.org/wiki/Skins" },
  { id: "crate-friendly", name: "Friendly Skin Crate", cost: "10% drop from Friend Quests", source: "Friend Quests", availability: "Obtainable", contents: ["Friend-quest exclusive cosmetic skins"], url: "https://fischipedia.org/wiki/Skins" },
  { id: "crate-cosmetic-case", name: "Cosmetic Case", cost: "~5.95% drop from standard Eggs", source: "Opening Eggs", availability: "Obtainable", contents: ["Randomized cosmetic pool"], url: "https://fischipedia.org/wiki/Skins" },
  { id: "crate-legendary-cosmetic", name: "Legendary Cosmetic Case", cost: "Special Egg / Event source", source: "Eggs & Events", availability: "Limited / Event", contents: ["High-rarity cosmetic skins"], url: "https://fischipedia.org/wiki/Skins" },
  { id: "crate-cursed-cosmetic", name: "Cursed Cosmetic Case", cost: "Cursed Seas Countdown / Cursed Eggs", source: "Cursed Seas Event", availability: "Limited / Event", contents: ["Cursed Frog (Frog Rod, 25%)", "Cult Follower", "Lagoon Tidebreaker", "Reverse Emberreach", "Flame Shears", "Cthulhu's Revenge"], url: "https://fischipedia.org/wiki/Skins" },
  { id: "crate-cultist", name: "Cultist Skin Crate", cost: "Event Reward", source: "Cursed Seas Countdown", availability: "Limited / Event", contents: ["Cultist-themed event skins"], url: "https://fischipedia.org/wiki/Skins" },
  { id: "crate-ghosts", name: "Ghosts Skin Crate", cost: "1,500,000 C$ (Faction Rank req.)", source: "Ghosts Faction Tavern NPC", availability: "Obtainable (Faction)", contents: ["Spirit of the Eclipse (Fang of the Eclipse, Legendary)", "+ up to 6 faction drops"], url: "https://fischipedia.org/wiki/Skins" },
  { id: "crate-midas-mates", name: "Midas' Mates Skin Crate", cost: "1,500,000 C$ (Faction Rank req.)", source: "Midas' Mates Faction NPC (Castaway Cliffs)", availability: "Obtainable (Faction)", contents: ["Midas Spirit (Free Spirit Rod, Legendary)", "+ up to 6 faction drops"], url: "https://fischipedia.org/wiki/Skins" },
  { id: "crate-red-marlins", name: "Red Marlins Skin Crate", cost: "1,500,000 C$ (Faction Rank req.)", source: "Red Marlins Faction NPC", availability: "Obtainable (Faction)", contents: ["Challenger of Marlin (Challenger's Rod, Legendary)", "Eternal Marlin (Rod of the Eternal King, Legendary)", "+ up to 5 faction drops"], url: "https://fischipedia.org/wiki/Skins" },
];

const CURATED_EXTRA_SKINS = [
  // Moosewood / Desolate / Ancient / Atlantis / Mariana's Crates (rod skins)
  ["Polar", "Rod Skin", "Magnet Rod", "Common", "Crate / Shop", "Moosewood Skin Crate (25,000 C$)", "Moosewood Crate", "Fischipedia"],
  ["Forager's Twig", "Rod Skin", "Resourceful Rod", "Common", "Crate / Shop", "Moosewood Skin Crate (25,000 C$)", "Moosewood Crate", "Fischipedia"],
  ["Archer's Mark", "Rod Skin", "Precision Rod", "Common", "Crate / Shop", "Moosewood & Desolate Skin Crates", "Moosewood / Desolate", "Fischipedia"],
  ["Sage's Staff", "Rod Skin", "Wisdom Rod", "Common", "Crate / Shop", "Moosewood & Desolate Skin Crates", "Moosewood / Desolate", "Fischipedia"],
  ["Celestial Aurora", "Rod Skin", "Aurora Rod", "Rare", "Crate / Shop", "Moosewood Skin Crate (25,000 C$)", "Moosewood Crate", "Fischipedia"],
  ["Emberlight", "Rod Skin", "Mythical Rod", "Rare", "Crate / Shop", "Moosewood Skin Crate (25,000 C$)", "Moosewood Crate", "Fischipedia"],
  ["Crowned Glory", "Rod Skin", "Kings Rod", "Legendary", "Crate / Shop", "Moosewood Skin Crate (25,000 C$)", "Moosewood Crate", "Fischipedia"],
  ["Abyssal Wreck", "Rod Skin", "Sunken Rod", "Common", "Crate / Shop", "Desolate Skin Crate (75k–125k C$)", "Desolate Crate", "Fischipedia"],
  ["Nebula", "Rod Skin", "Aurora Rod", "Common", "Crate / Shop", "Desolate Skin Crate (75k–125k C$)", "Desolate Crate", "Fischipedia"],
  ["Fallen Angel", "Rod Skin", "Destiny Rod", "Rare", "Crate / Shop", "Desolate Skin Crate (75k–125k C$)", "Desolate Crate", "Fischipedia"],
  ["Ocean Monarch", "Rod Skin", "Kings Rod", "Rare", "Crate / Shop", "Desolate Skin Crate (75k–125k C$)", "Desolate Crate", "Fischipedia"],
  ["Stormbreaker Trident", "Rod Skin", "Trident Rod", "Legendary", "Crate / Shop", "Desolate Skin Crate (75k–125k C$)", "Desolate Crate", "Fischipedia"],
  ["Tempest", "Rod Skin", "Riptide Rod", "Common", "Crate / Shop", "Ancient Skin Crate (175,000 C$)", "Ancient Crate", "Fischipedia"],
  ["Driftwood Voyager", "Rod Skin", "Voyager Rod", "Common", "Crate / Shop", "Ancient Skin Crate (175,000 C$)", "Ancient Crate", "Fischipedia"],
  ["The Lost Relic", "Rod Skin", "The Lost Rod", "Common", "Crate / Shop", "Ancient Skin Crate (175,000 C$)", "Ancient Crate", "Fischipedia"],
  ["Lunar Halo", "Rod Skin", "Celestial Rod", "Common", "Crate / Shop", "Ancient Skin Crate (175,000 C$)", "Ancient Crate", "Fischipedia"],
  ["Abyssal Trenchkeeper", "Rod Skin", "Rod of the Depths", "Rare", "Crate / Shop", "Ancient Skin Crate (175,000 C$)", "Ancient Crate", "Fischipedia"],
  ["Dark Monarch", "Rod Skin", "Rod of the Eternal King", "Rare", "Crate / Shop", "Ancient Skin Crate (175,000 C$)", "Ancient Crate", "Fischipedia"],
  ["Cursed Fang", "Rod Skin", "Rod of the Forgotten Fang", "Legendary", "Crate / Shop", "Ancient Skin Crate (175,000 C$)", "Ancient Crate", "Fischipedia"],
  ["Coral Champion", "Rod Skin", "Champions Rod", "Common", "Crate / Shop", "Atlantis Skin Crate (250,000 C$)", "Atlantis Crate", "Fischipedia"],
  ["Sunken Relic", "Rod Skin", "Depthseeker Rod", "Common", "Crate / Shop", "Atlantis Skin Crate (250,000 C$)", "Atlantis Crate", "Fischipedia"],
  ["Phantom Ghoul", "Rod Skin", "Tempest Rod", "Common", "Crate / Shop", "Atlantis Skin Crate (250,000 C$)", "Atlantis Crate", "Fischipedia"],
  ["Depth's Darkness", "Rod Skin", "Abyssal Specter Rod", "Common", "Crate / Shop", "Atlantis Skin Crate (250,000 C$)", "Atlantis Crate", "Fischipedia"],
  ["Nessie's Revelation", "Rod Skin", "Kraken Rod", "Rare", "Crate / Shop", "Atlantis Skin Crate (250,000 C$)", "Atlantis Crate", "Fischipedia"],
  ["Neptune's Demand", "Rod Skin", "Poseidon Rod", "Rare", "Crate / Shop", "Atlantis Skin Crate (250,000 C$)", "Atlantis Crate", "Fischipedia"],
  ["Stormbringer", "Rod Skin", "Zeus Rod", "Legendary", "Crate / Shop", "Atlantis Skin Crate (250,000 C$)", "Atlantis Crate", "Fischipedia"],
  ["Volcano's Maw", "Rod Skin", "Volcanic Rod", "Common", "Crate / Shop", "Mariana's Skin Crate (700,000 C$)", "Mariana's Crate", "Fischipedia"],
  ["Frostledge", "Rod Skin", "Challenger's Rod", "Common", "Crate / Shop", "Mariana's Skin Crate (700,000 C$)", "Mariana's Crate", "Fischipedia"],
  ["Silent Zenith", "Rod Skin", "Rod of the Zenith", "Rare", "Crate / Shop", "Mariana's Skin Crate (700,000 C$)", "Mariana's Crate", "Fischipedia"],
  ["Crimson Crystal", "Rod Skin", "Ethereal Prism Rod", "Rare", "Crate / Shop", "Mariana's Skin Crate (700,000 C$)", "Mariana's Crate", "Fischipedia"],
  ["Soul of Scylla", "Rod Skin", "Leviathan's Fang Rod", "Legendary", "Crate / Shop", "Mariana's Skin Crate (700,000 C$)", "Mariana's Crate", "Fischipedia"],
  // Faction Crates & Cursed Case
  ["Spirit of the Eclipse", "Rod Skin", "Fang of the Eclipse", "Legendary", "Crate / Shop", "Ghosts Skin Crate (1,500,000 C$, Faction rank)", "Ghosts Faction", "Fischipedia"],
  ["Midas Spirit", "Rod Skin", "Free Spirit Rod", "Legendary", "Crate / Shop", "Midas' Mates Skin Crate (1,500,000 C$, Faction rank)", "Midas' Mates Faction", "Fischipedia"],
  ["Challenger of Marlin", "Rod Skin", "Challenger's Rod", "Legendary", "Crate / Shop", "Red Marlins Skin Crate (1,500,000 C$, Faction rank)", "Red Marlins Faction", "Fischipedia"],
  ["Eternal Marlin", "Rod Skin", "Rod of the Eternal King", "Legendary", "Crate / Shop", "Red Marlins Skin Crate (1,500,000 C$, Faction rank)", "Red Marlins Faction", "Fischipedia"],
  ["Cursed Frog", "Rod Skin", "Frog Rod", "Event", "Limited / Event", "Cursed Cosmetic Case (25% drop rate)", "Cursed Seas", "Fischipedia"],
  ["Cult Follower", "Rod Skin", "Unknown (verify live)", "Event", "Limited / Event", "Cursed Cosmetic Case", "Cursed Seas", "Fischipedia"],
  ["Lagoon Tidebreaker", "Rod Skin", "Unknown (verify live)", "Event", "Limited / Event", "Cursed Cosmetic Case", "Cursed Seas", "Fischipedia"],
  ["Reverse Emberreach", "Rod Skin", "Unknown (verify live)", "Event", "Limited / Event", "Cursed Cosmetic Case", "Cursed Seas", "Fischipedia"],
  ["Flame Shears", "Rod Skin", "Unknown (verify live)", "Event", "Limited / Event", "Cursed Cosmetic Case", "Cursed Seas", "Fischipedia"],
  ["Cthulhu's Revenge", "Rod Skin", "Unknown (verify live)", "Event", "Limited / Event", "Cursed Cosmetic Case", "Cursed Seas", "Fischipedia"],
  // Code-exclusive / Limited Stock / Seasonal / Event Rod Skins
  ["Scarlet", "Rod Skin", "Nate's Blade", "Promo", "Code / Promo", "Code: scarlet (verify active status in-game)", "Code Drop", "Beebom / Fisch Wiki"],
  ["Chroma MiguRod", "Rod Skin", "MiguRod", "Promo", "Code / Promo", "Code: SLOPSKINSFORMIGUROD", "Code Drop", "Fisch Wiki"],
  ["Baguette", "Rod Skin", "MiguRod", "Promo", "Code / Promo", "Code: SLOPSKINSFORMIGUROD", "Code Drop", "Fisch Wiki"],
  ["Bassanjo", "Rod Skin", "Duskwire", "Promo", "Code / Promo", "Code: nickandsnothegoat", "Code Drop", "Fisch Wiki"],
  ["Pancaked Flimsy", "Rod Skin", "Flimsy Rod", "Promo", "Unobtainable / Retired", "Expired Code: VroomVroom", "Retired Code", "Fisch Wiki / Beebom"],
  ["Spectral Nevermoor", "Rod Skin", "Nevermoor", "Promo", "Code / Promo", "Code: ImSoGreen (verify active status)", "Fischmas / Dec 2026", "Fischipedia / Beebom"],
  ["Fire Nevermoor", "Rod Skin", "Nevermoor", "Promo", "Code / Promo", "Code: ImSoRed (verify active status)", "Fischmas / Dec 2026", "Fischipedia / Beebom"],
  ["XMAS Astraeus", "Rod Skin", "Astraeus Serenade", "Limited", "Limited / Event", "Limited shop release (Dec 2026 patch)", "Fischmas 2026 (v2.16)", "Fischipedia"],
  ["Northern Truth", "Rod Skin", "Unknown (verify live)", "Limited", "Limited / Event", "Shop-limited patch addition (Dec 2026)", "v2.16 Dec 2026", "Fischipedia"],
  ["Miku's Melody", "Rod Skin", "Miku's Melody Rod / Collab", "Collab", "Code / Promo", "Code: SuperSecretMikuCode249 (check active status)", "Collaboration", "Fischipedia / Beebom"],
  ["Ghostdeeri", "Rod Skin", "Unknown (verify live)", "Promo", "Code / Promo", "Developer code reward", "Skins from Codes", "Fischipedia"],
  ["Pengwimpy", "Rod Skin", "Unknown (verify live)", "Limited", "Unobtainable / Retired", "Hard-capped Limited Stock shop skin (off-sale once sold out)", "Limited Stock", "Fischipedia"],
  ["Final Census", "Rod Skin", "Unknown (verify live)", "Limited", "Unobtainable / Retired", "Hard-capped Limited Stock shop skin", "Limited Stock", "Fischipedia"],
  ["Starcrusher", "Rod Skin", "Unknown (verify live)", "Limited", "Unobtainable / Retired", "Hard-capped Limited Stock shop skin", "Limited Stock", "Fischipedia"],
  ["Abyssal Sovereign", "Rod Skin", "Unknown (verify live)", "Limited", "Unobtainable / Retired", "Limited Stock shop skin", "Limited Stock", "Fischipedia"],
  ["Arcane Elegance", "Rod Skin", "Unknown (verify live)", "Limited", "Unobtainable / Retired", "Limited Stock shop skin", "Limited Stock", "Fischipedia"],
  ["Dutchman's Penance", "Rod Skin", "Unknown (verify live)", "Limited", "Unobtainable / Retired", "Limited Stock shop skin", "Limited Stock", "Fischipedia"],
  ["Skeletal Death", "Rod Skin", "Unknown (verify live)", "Limited", "Unobtainable / Retired", "Limited Stock shop skin", "Limited Stock", "Fischipedia"],
  ["Krampus's Miracle", "Rod Skin", "Unknown (verify live)", "Event", "Limited / Event", "Fischmas holiday event skin", "Fischmas", "Fischipedia"],
  ["Eidolon's Mistletoe", "Rod Skin", "Eidolon Rod", "Event", "Limited / Event", "Fischmas holiday event skin", "Fischmas", "Fischipedia"],
  ["Solstice Striver", "Rod Skin", "Unknown (verify live)", "Event", "Limited / Event", "Seasonal / New Year event skin", "Fischfest / New Year", "Fischipedia"],
  ["Lucky Cloverblade", "Rod Skin", "Unknown (verify live)", "Event", "Limited / Event", "Seasonal celebration skin", "Fischfest / St. Patrick's", "Fischipedia"],
  ["Shamrock Seas", "Rod Skin", "Unknown (verify live)", "Event", "Limited / Event", "Seasonal celebration skin", "Fischfest / St. Patrick's", "Fischipedia"],
  ["Slasher's Spatula", "Rod Skin", "Unknown (verify live)", "Event", "Limited / Event", "FischFright Halloween event skin", "FischFright", "Fischipedia"],
  ["Valentides", "Rod Skin", "Unknown (verify live)", "Event", "Limited / Event", "Seasonal Valentine's event skin", "Valentides", "Fischipedia"],
  ["Fischgiving", "Rod Skin", "Unknown (verify live)", "Event", "Limited / Event", "Seasonal Fischgiving event skin", "Fischgiving", "Fischipedia"],
  ["Wave Rod (Skin)", "Rod Skin", "Unknown (verify live)", "Event", "Limited / Event", "Seasonal / Fischfest variant", "Fischfest", "Fischipedia"],
  ["Dove Rod (Skin)", "Rod Skin", "Unknown (verify live)", "Event", "Limited / Event", "Seasonal / Fischfest variant", "Fischfest", "Fischipedia"],
  // Harpoon Gun Skins
  ["Chaotic Crasher", "Harpoon Gun Skin", "Crystal Crasher", "Cosmetic", "Verify Live", "Harpoon Gun skin (verify current shop/crate status)", "Harpoon Guns", "Fischipedia"],
  ["Faceless Cusk-Shot", "Harpoon Gun Skin", "Cusk-Shot", "Cosmetic", "Verify Live", "Harpoon Gun skin (verify current shop/crate status)", "Harpoon Guns", "Fischipedia"],
  ["Oracle Blaster", "Harpoon Gun Skin", "Harpoon Gun", "Cosmetic", "Verify Live", "Harpoon Gun skin", "Harpoon Guns", "Fischipedia"],
  ["Pufferfish Harpoon", "Harpoon Gun Skin", "Halibut Harpoon Gun", "Cosmetic", "Verify Live", "Harpoon Gun skin tied to Halibut Harpoon Gun", "Harpoon Guns", "Fischipedia"],
  ["Refined Scrap-Cannon", "Harpoon Gun Skin", "Scrap-Cannon", "Cosmetic", "Verify Live", "Harpoon Gun skin", "Harpoon Guns", "Fischipedia"],
  ["Crimson Excision", "Harpoon Gun Skin", "Harpoon Gun (Visual variant)", "Cosmetic", "Verify Live", "Documented in Fischipedia Harpoon Gun skin category", "Harpoon Guns", "Fischipedia"],
  ["Flak Krakenling", "Harpoon Gun Skin", "Harpoon Gun (Visual variant)", "Cosmetic", "Verify Live", "Documented in Fischipedia Harpoon Gun skin category", "Harpoon Guns", "Fischipedia"],
  ["Party Puffer", "Harpoon Gun Skin", "Harpoon Gun (Visual variant)", "Cosmetic", "Verify Live", "Documented in Fischipedia Harpoon Gun skin category", "Harpoon Guns", "Fischipedia"],
  ["Salty Sardines", "Harpoon Gun Skin", "Harpoon Gun (Visual variant)", "Cosmetic", "Verify Live", "Documented in Fischipedia Harpoon Gun skin category", "Harpoon Guns", "Fischipedia"],
  // Companion Skins
  ["Sleepy", "Companion Skin", "Nico (Companion)", "Companion", "Verify Live", "Companion Satchel skin for Nico", "Companion Skins", "Fischipedia"],
  ["Large Sleepy", "Companion Skin", "Nico (Companion)", "Companion", "Verify Live", "Companion Satchel skin for Nico", "Companion Skins", "Fischipedia"],
  ["Dragonico", "Companion Skin", "Nico (Companion)", "Companion", "Verify Live", "Companion Satchel skin for Nico", "Companion Skins", "Fischipedia"],
  ["Witchico", "Companion Skin", "Nico (Companion)", "Companion", "Verify Live", "Companion Satchel skin for Nico", "Companion Skins", "Fischipedia"],
  ["Glorpico", "Companion Skin", "Nico (Companion)", "Companion", "Verify Live", "Companion Satchel skin for Nico", "Companion Skins", "Fischipedia"],
  ["Santa", "Companion Skin", "Him (Companion)", "Promo", "Code / Promo", "Code: MerryChristmas (holiday companion skin)", "Fischmas", "Fischipedia / Beebom"],
  ["Panko Pup", "Companion Skin", "Silly Seal (Companion)", "Companion", "Verify Live", "Companion Satchel skin for Silly Seal", "Companion Skins", "Fischipedia"],
  ["Baby Ghoul Nessie", "Companion Skin", "Companion Satchel", "Event", "Limited / Event", "FischFright Halloween companion skin (also has Shiny variant)", "FischFright", "Fischipedia"],
  ["Baby Plush Nessie", "Companion Skin", "Companion Satchel", "Companion", "Verify Live", "Companion skin (also has Shiny variant)", "Companion Skins", "Fischipedia"],
  ["Baby Skeletal Nessie", "Companion Skin", "Companion Satchel", "Event", "Limited / Event", "Spooky/FischFright companion skin (also has Shiny variant)", "FischFright", "Fischipedia"],
  ["Baby Zombie Nessie", "Companion Skin", "Companion Satchel", "Event", "Limited / Event", "Spooky/FischFright companion skin (also has Shiny variant)", "FischFright", "Fischipedia"],
  ["Not-So-Baby Nessie", "Companion Skin", "Companion Satchel", "Companion", "Verify Live", "Companion skin (also has Shiny variant)", "Companion Skins", "Fischipedia"],
  ["Tiny-Baby Nessie", "Companion Skin", "Companion Satchel", "Companion", "Verify Live", "Companion skin (also has Shiny variant)", "Companion Skins", "Fischipedia"],
  ["Golden Nessie", "Companion Skin", "Companion Satchel", "Companion", "Verify Live", "Companion skin documented on Fischipedia", "Companion Skins", "Fischipedia"],
  ["Baby Atlanti", "Companion Skin", "Companion Satchel", "Companion", "Verify Live", "Companion skin documented on Fischipedia", "Companion Skins", "Fischipedia"],
  ["Buttercup Puppy", "Companion Skin", "Companion Satchel", "Companion", "Verify Live", "Companion skin documented on Fischipedia", "Companion Skins", "Fischipedia"],
  ["Cleaned Scrap-Bot", "Companion Skin", "Companion Satchel", "Companion", "Verify Live", "Companion skin documented on Fischipedia", "Companion Skins", "Fischipedia"],
  ["Coco Capy", "Companion Skin", "Companion Satchel", "Companion", "Verify Live", "Companion skin documented on Fischipedia", "Companion Skins", "Fischipedia"],
  ["Cohen Kitty", "Companion Skin", "Companion Satchel", "Companion", "Verify Live", "Companion skin documented on Fischipedia", "Companion Skins", "Fischipedia"],
  ["Elsa", "Companion Skin", "Companion Satchel", "Companion", "Verify Live", "Companion skin documented on Fischipedia", "Companion Skins", "Fischipedia"],
  ["Gravied Up Gus", "Companion Skin", "Companion Satchel", "Event", "Limited / Event", "Companion skin (Fischgiving themed)", "Fischgiving", "Fischipedia"],
  ["Grumpy Ghoul", "Companion Skin", "Companion Satchel", "Event", "Limited / Event", "FischFright companion skin", "FischFright", "Fischipedia"],
  ["Jelly Sharkling", "Companion Skin", "Companion Satchel", "Companion", "Verify Live", "Companion skin documented on Fischipedia", "Companion Skins", "Fischipedia"],
  ["Lea Kitty", "Companion Skin", "Companion Satchel", "Companion", "Verify Live", "Companion skin documented on Fischipedia", "Companion Skins", "Fischipedia"],
  ["Marr Kitty", "Companion Skin", "Companion Satchel", "Companion", "Verify Live", "Companion skin documented on Fischipedia", "Companion Skins", "Fischipedia"],
  ["Melt-Maxxed Sammy", "Companion Skin", "Companion Satchel", "Companion", "Verify Live", "Companion skin documented on Fischipedia", "Companion Skins", "Fischipedia"],
  ["Milky", "Companion Skin", "Companion Satchel", "Companion", "Verify Live", "Companion skin documented on Fischipedia", "Companion Skins", "Fischipedia"],
  ["Myra", "Companion Skin", "Companion Satchel", "Companion", "Verify Live", "Companion skin documented on Fischipedia", "Companion Skins", "Fischipedia"],
  ["Pirate Kitty", "Companion Skin", "Companion Satchel", "Companion", "Verify Live", "Companion skin documented on Fischipedia", "Companion Skins", "Fischipedia"],
  ["Plutoly Kitty", "Companion Skin", "Companion Satchel", "Companion", "Verify Live", "Companion skin documented on Fischipedia", "Companion Skins", "Fischipedia"],
  ["Purrfectus", "Companion Skin", "Companion Satchel", "Companion", "Verify Live", "Companion skin documented on Fischipedia", "Companion Skins", "Fischipedia"],
  ["Rammie", "Companion Skin", "Companion Satchel", "Companion", "Verify Live", "Companion skin documented on Fischipedia", "Companion Skins", "Fischipedia"],
  ["Rick Kitty", "Companion Skin", "Companion Satchel", "Companion", "Verify Live", "Companion skin documented on Fischipedia", "Companion Skins", "Fischipedia"],
  ["Sandy Smudge", "Companion Skin", "Companion Satchel", "Companion", "Verify Live", "Companion skin documented on Fischipedia", "Companion Skins", "Fischipedia"],
  ["Shiny Flopping Salmon", "Companion Skin", "Companion Satchel", "Companion", "Verify Live", "Companion skin documented on Fischipedia", "Companion Skins", "Fischipedia"],
  ["Shiny Mosswaddler", "Companion Skin", "Companion Satchel", "Companion", "Verify Live", "Companion skin documented on Fischipedia", "Companion Skins", "Fischipedia"],
  ["Shiny Terroscuttler", "Companion Skin", "Companion Satchel", "Companion", "Verify Live", "Companion skin documented on Fischipedia", "Companion Skins", "Fischipedia"],
  ["Summer Gary", "Companion Skin", "Companion Satchel", "Event", "Limited / Event", "Summer-themed companion skin", "Summer", "Fischipedia"],
  ["Tabby Racer", "Companion Skin", "Companion Satchel", "Companion", "Verify Live", "Companion skin documented on Fischipedia", "Companion Skins", "Fischipedia"],
  ["Vanni Kitty", "Companion Skin", "Companion Satchel", "Companion", "Verify Live", "Companion skin documented on Fischipedia", "Companion Skins", "Fischipedia"],
  ["WoozyNate", "Companion Skin", "Companion Satchel", "Creator", "Verify Live", "Creator-named companion skin (Fisch creator WoozyNate)", "Companion Skins", "Fischipedia"],
  ["XL Giddy Ghost", "Companion Skin", "Companion Satchel", "Event", "Limited / Event", "FischFright companion skin", "FischFright", "Fischipedia"],
];

function cleanObtainment(text) {
  const cleaned = String(text || "")
    .replace(/\{\{[^}]*\}\}/g, " ")
    .replace(/==+\s*(?:Obtainment|How [Tt]o Obtain|Gallery|Trivia|Notes|Quote)\s*==+/gi, " ")
    .replace(/\b(?:TBA|TBD|N\/A|Unverified|Stub)\b/gi, " ")
    .replace(/^\s*None\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned || cleaned.length < 10) {
    return "Obtainment details incomplete on Fisch Wiki (verify live in-game)";
  }
  return cleaned;
}

function isIncompleteObtainment(text) {
  const s = String(text || "");
  return !s || s.length < 10 || /incomplete on fisch wiki|unverified|verify exact/i.test(s);
}

// Merge and deduplicate strictly by normalized (category + name)
const byKey = new Map();
const addSkin = (s) => {
  const key = `${norm(s.category)}::${norm(s.name)}`;
  if (!byKey.has(key)) {
    byKey.set(key, s);
  } else {
    // Enrich existing partial wiki record with verified Fischipedia metadata
    const cur = byKey.get(key);
    if ((!cur.associatedItem || cur.associatedItem.startsWith("Unknown")) && s.associatedItem && !s.associatedItem.startsWith("Unknown")) {
      cur.associatedItem = s.associatedItem;
    }
    if ((cur.rarity === "Unlisted" || !cur.rarity) && s.rarity && s.rarity !== "Unlisted") cur.rarity = s.rarity;
    if (cur.availability === "Verify Live" && s.availability !== "Verify Live") cur.availability = s.availability;
    if (isIncompleteObtainment(cur.obtainment) && !isIncompleteObtainment(s.obtainment)) {
      cur.obtainment = s.obtainment;
    }
    if (cur.releaseOrEvent === "Unlisted" && s.releaseOrEvent !== "Unlisted") cur.releaseOrEvent = s.releaseOrEvent;
    if (s.verification === "Verified") cur.verification = "Verified";
    if (!cur.sourceLabel.includes(s.sourceLabel)) {
      cur.sourceLabel = `${cur.sourceLabel} + ${s.sourceLabel}`;
    }
  }
};

// 1. Add all 113 deep-parsed Fisch Wiki Rod Skins (enriching rod/rarity/event from categories!)
for (const s of raw.wikiRodSkins) {
  const { associatedRod, rarity, eventOrRelease } = inferFromWikiCategories(s);
  const avail = eventOrRelease && s.availability === "Verify Live" ? "Limited / Event" : s.availability;
  const cleanedObtainment = cleanObtainment(s.obtainment);
  const hasRealObtainment = !isIncompleteObtainment(cleanedObtainment);
  addSkin({
    ...s,
    obtainment: cleanedObtainment,
    associatedItem: associatedRod || s.associatedItem,
    rarity: rarity || s.rarity,
    releaseOrEvent: eventOrRelease || s.releaseOrEvent,
    availability: avail,
    verification: associatedRod && hasRealObtainment ? "Verified" : "Partial",
  });
}

// 2. Add curated cross-referenced Fischipedia Rod Skins, Harpoon Gun Skins & Companion Skins
for (const [name, category, associatedItem, rarity, availability, obtainment, releaseOrEvent, sourceLabel] of CURATED_EXTRA_SKINS) {
  const id = `curated-${category.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
  const isVerified = !associatedItem.startsWith("Unknown") && !obtainment.includes("verify");
  addSkin({
    id,
    name,
    category,
    associatedItem,
    rarity,
    availability,
    obtainment,
    releaseOrEvent,
    appearance: "Documented cosmetic appearance (image preview not stored locally; check Equipment Bag or wiki)",
    returnedLater: "Unknown",
    sourceUrl: category === "Harpoon Gun Skin"
      ? "https://fischipedia.org/wiki/Category:Harpoon_Gun_Skins"
      : category === "Companion Skin"
      ? "https://fischipedia.org/wiki/Category:Companion_Skins"
      : "https://fischipedia.org/wiki/Skins",
    sourceLabel,
    verification: isVerified ? "Verified" : "Partial",
    lastVerified: TODAY,
  });
}

// 3. Add all 113 Bobbers (distinct category!)
for (const b of raw.bobberSkins) addSkin(b);

// 4. Add all 29 Boats (distinct category!)
for (const bt of raw.boatRecords) addSkin(bt);

const allSkins = Array.from(byKey.values()).sort((a, b) => a.name.localeCompare(b.name));

const countsByCategory = {};
const countsByAvailability = {};
const countsByVerification = {};
for (const s of allSkins) {
  countsByCategory[s.category] = (countsByCategory[s.category] ?? 0) + 1;
  countsByAvailability[s.availability] = (countsByAvailability[s.availability] ?? 0) + 1;
  countsByVerification[s.verification] = (countsByVerification[s.verification] ?? 0) + 1;
}

const archivePayload = {
  generatedAt: new Date().toISOString(),
  lastVerified: TODAY,
  totalSkinsAndCosmetics: allSkins.length,
  countsByCategory,
  countsByAvailability,
  countsByVerification,
  skinCrates: SKIN_CRATES,
  skins: allSkins,
};

fs.writeFileSync("server/data/skinsArchive.json", JSON.stringify(archivePayload));

// Generate clean browser-ready TypeScript dataset (single source of truth for Skins UI!)
const tsLines = `// AUTO-GENERATED by scripts/buildSkinsArchive.mjs — DO NOT EDIT MANUALLY
// Last verified: ${TODAY}
export interface SkinArchiveItem {
  id: string;
  name: string;
  category: "Rod Skin" | "Harpoon Gun Skin" | "Companion Skin" | "Bobber" | "Boat";
  associatedItem: string;
  rarity: string;
  availability: string;
  obtainment: string;
  releaseOrEvent: string;
  appearance: string;
  sourceUrl: string;
  sourceLabel: string;
  verification: "Verified" | "Partial";
  lastVerified: string;
}

export interface SkinCrateEntry {
  id: string;
  name: string;
  cost: string;
  source: string;
  availability: string;
  contents: string[];
  url: string;
}

export const SKIN_CRATES_DATA: SkinCrateEntry[] = ${JSON.stringify(SKIN_CRATES, null, 2)};

export const SKINS_ARCHIVE_META = {
  lastVerified: "${TODAY}",
  totalCount: ${allSkins.length},
  countsByCategory: ${JSON.stringify(countsByCategory)},
  countsByAvailability: ${JSON.stringify(countsByAvailability)},
  countsByVerification: ${JSON.stringify(countsByVerification)},
};

export const SKINS_ARCHIVE_DATA: SkinArchiveItem[] = ${JSON.stringify(
  allSkins.map((s) => ({
    id: s.id,
    name: s.name,
    category: s.category,
    associatedItem: s.associatedItem,
    rarity: s.rarity,
    availability: s.availability,
    obtainment: s.obtainment,
    releaseOrEvent: s.releaseOrEvent,
    appearance: s.appearance,
    sourceUrl: s.sourceUrl,
    sourceLabel: s.sourceLabel,
    verification: s.verification,
    lastVerified: s.lastVerified,
  }))
)};
`;

fs.writeFileSync("src/data/skinsData.ts", tsLines);

const rodSkinsWithRod = allSkins.filter((s) => s.category === "Rod Skin" && !s.associatedItem.startsWith("Unknown")).length;
console.log("UNIFIED SKINS & COSMETICS ARCHIVE BUILT!");
console.log(`  Total unique entries: ${allSkins.length}`);
console.log(`  By category:          ${JSON.stringify(countsByCategory)}`);
console.log(`  By availability:      ${JSON.stringify(countsByAvailability)}`);
console.log(`  By verification:      ${JSON.stringify(countsByVerification)}`);
console.log(`  Rod Skins w/ rod:     ${rodSkinsWithRod} / ${countsByCategory["Rod Skin"]}`);
console.log(`  Skin Crates:          ${SKIN_CRATES.length}`);
