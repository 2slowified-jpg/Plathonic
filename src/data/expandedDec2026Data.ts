export interface ExpandedEntityEntry {
  id: string;
  entityType:
    | "event"
    | "location"
    | "fish"
    | "rod"
    | "companion"
    | "lantern"
    | "quest"
    | "mutation"
    | "mechanic"
    | "codes"
    | "history";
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
  disagreementNote?: string;
  priority: number;
}

export const EXPANDED_DEC2026_DATA: ExpandedEntityEntry[] = [
  // ======================== UPDATES & EVENTS ========================
  {
    id: "event-fischmas-3-v2-14",
    entityType: "event",
    name: "Fischmas 3 (Version 2.14.0)",
    aliases: ["Fischmas 3", "Fischmas 2026", "Version 2.14.0", "2.14.0", "Advent Calendar"],
    keywords: ["fischmas", "fischmas 3", "fischmas 2026", "christmas", "2.14", "advent calendar", "peppermints", "northstar bait", "santa"],
    summary: "December 2026 holiday event running Dec 12, 2026 – Jan 9, 2027 featuring Fischmas Miracle, Advent Calendar, Peppermints, and Rudolph the Reindeer.",
    structuredText:
      "Name: Fischmas 3 (Version 2.14.0)\n" +
      "Window: December 12, 2026 – January 9, 2027 (Limited / Seasonal Event)\n" +
      "Highlights: Fischmas Miracle event, Advent Calendar rewards, Peppermints event currency, Northstar Bait, Santa questline (Rudolph the Reindeer companion), seasonal mutations (Merry 5×, Merrylit 8×), and holiday promo codes (MerryFischmas3, SaintNick, ImFreezing).\n" +
      "Related Updates: Followed by Version 2.15 (The Frozen Furnace, Dec 19), Version 2.15.3 (Merrylight Meadow, Dec 24), and Version 2.16 (late Dec 2026 holiday patch fixes).\n" +
      "Sources: Fischipedia (Version 2.14.0 / Fischmas 3) + Roblox Live Game Banner (Fisch🎄[✨MERRYLIGHT]).",
    relatedIds: ["event-frozen-furnace-v2-15", "event-merrylight-meadow-v2-15-3", "comp-rudolph-reindeer", "codes-dec-2026"],
    url: "https://fischipedia.org/wiki/Fischmas_3",
    sourceLabel: "Fischipedia (Fischmas 3)",
    domain: "fischipedia.org",
    authority: "Official / Wiki",
    lastVerified: "2026-12-29",
    priority: 18,
  },
  {
    id: "event-frozen-furnace-v2-15",
    entityType: "event",
    name: "The Frozen Furnace (Version 2.15)",
    aliases: ["Frozen Furnace", "Version 2.15", "2.15", "Northern Expedition Expansion"],
    keywords: ["frozen furnace", "2.15", "northern expedition", "sno", "dr isbert", "horatio", "frigid barnacles"],
    summary: "December 19, 2026 Northern Expedition expansion introducing Frozen Furnace sub-location, Sno's return, NPCs Dr. Isbert & Horatio, and new fish/rods.",
    structuredText:
      "Name: The Frozen Furnace (Version 2.15)\n" +
      "Release Date: December 19, 2026\n" +
      "Highlights: Northern Expedition expansion area (Frozen Furnace), return of Sno, NPCs Dr. Isbert and Horatio, new fish including Frigid Barnacles (Trash tier in Frozen Furnace), new rods, and balance adjustments.\n" +
      "Followed By: Version 2.15.3 (Merrylight Meadow, Dec 24, 2026) and Version 2.16 (late Dec 2026).\n" +
      "Sources: Fischipedia (v2.15 / Frozen Furnace) + Fisch Wiki (Frigid Barnacles).",
    relatedIds: ["event-fischmas-3-v2-14", "event-merrylight-meadow-v2-15-3", "fish-frigid-barnacles"],
    url: "https://fischipedia.org/wiki/Frozen_Furnace",
    sourceLabel: "Fischipedia + Fisch Wiki",
    domain: "fischipedia.org",
    authority: "Official / Wiki",
    lastVerified: "2026-12-29",
    priority: 17,
  },
  {
    id: "event-merrylight-meadow-v2-15-3",
    entityType: "location",
    name: "Merrylight Meadow (Version 2.15.3)",
    aliases: ["Merrylight", "Merrylight Meadow", "Version 2.15.3", "2.15.3"],
    keywords: ["merrylight", "merrylight meadow", "2.15.3", "northstar express", "lamplighter elf", "merry minnow", "garland glowfish", "merrylight whale"],
    summary: "Fischmas 3 holiday zone unlocked via Northstar Express after completing the Lamplighter Elf's lantern quest at the North Pole station.",
    structuredText:
      "Location: Merrylight Meadow (Introduced Dec 24, 2026 — Version 2.15.3)\n" +
      "How to Unlock: Complete the Lamplighter Elf quest at the North Pole station by collecting his scattered lantern parts (Lantern Glass from fishing in North Pole, Lantern Wick in Gingerbread Town, Lantern Handle in Tinsel Timberland, and Christmas Lights). Then travel via the Northstar Express operator.\n" +
      "Exclusive Fish: Merry Minnow, Garland Glowfish, Merrylight Whale.\n" +
      "Related Rod & Mutation: Fairylight Line (25% chance to apply Merrylit 8× mutation).\n" +
      "Current Status: Live as of Roblox game banner 'Fisch🎄[✨MERRYLIGHT]' (updated Dec 26, 2026).\n" +
      "Sources: Fischipedia (v2.15.3 / Merrylight Meadow) + CixGaming + Roblox Game API.",
    relatedIds: ["quest-lamplighter-elf", "fish-merrylight-whale", "mut-merrylit", "rod-fairylight-line"],
    url: "https://fischipedia.org/wiki/Merrylight_Meadow",
    sourceLabel: "Fischipedia + Roblox Game API",
    domain: "fischipedia.org",
    authority: "Official / Wiki",
    lastVerified: "2026-12-29",
    priority: 20,
  },
  {
    id: "event-2nd-anniversary-v2-04",
    entityType: "history",
    name: "2nd Anniversary Update (Version 2.04.0)",
    aliases: ["Version 2.04.0", "2.04.0", "2nd Anniversary"],
    keywords: ["2.04.0", "2.04", "2nd anniversary", "october 2026", "terminus release", "halibut harpoon mastery release"],
    summary: "Released Oct 3, 2026 — introduced the reusable Terminus item, Halibut Harpoon Rod Mastery, and 2nd Anniversary event content.",
    structuredText:
      "Update: Version 2.04.0 — 2nd Anniversary Update\n" +
      "Release Date: October 3, 2026\n" +
      "Major Additions: Reusable Terminus item (triggers the 25-hunt-fish Terminus Challenge boss rush ending in Olympian Devil), Halibut Harpoon Rod Mastery questline (earning Terminus Fragments; reward includes Terminus Lantern), limited anniversary content, and balance updates.\n" +
      "Note: Halibut Harpoon itself originally launched earlier in Version 1.97; its mastery and Terminus Challenge arrived in v2.04.0.\n" +
      "Sources: Fischipedia (Version 2.04.0 / Terminus).",
    relatedIds: ["terminus-challenge", "halibut-harpoon", "lantern-terminus", "fish-olympian-devil"],
    url: "https://fischipedia.org/wiki/Terminus",
    sourceLabel: "Fischipedia (v2.04.0)",
    domain: "fischipedia.org",
    authority: "Official / Wiki",
    lastVerified: "2026-12-29",
    priority: 15,
  },

  // ======================== QUESTS & MECHANICS ========================
  {
    id: "quest-lamplighter-elf",
    entityType: "quest",
    name: "Lamplighter Elf Quest",
    aliases: ["Lamplighter Elf", "Merrylight Unlock Quest"],
    keywords: ["lamplighter elf", "lantern glass", "lantern wick", "lantern handle", "christmas lights", "north pole station", "gingerbread town", "tinsel timberland", "merrylight unlock"],
    summary: "North Pole station NPC quest repairing the elf's lantern using 4 scattered components to unlock Northstar Express access to Merrylight Meadow.",
    structuredText:
      "Quest: Lamplighter Elf Quest (Fischmas 3 / v2.15.3)\n" +
      "NPC Location: North Pole station.\n" +
      "Objective: Recover 4 missing lantern parts to repair the Lamplighter Elf's lantern:\n" +
      "  1. Lantern Glass — obtained by fishing in the North Pole.\n" +
      "  2. Lantern Wick — found in Gingerbread Town.\n" +
      "  3. Lantern Handle — found in Tinsel Timberland.\n" +
      "  4. Christmas Lights — event objective item.\n" +
      "Reward / Unlock: Grants access to Merrylight Meadow via the Northstar Express operator.\n" +
      "Sources: Fischipedia + CixGaming + YouTube community walkthroughs (verify exact spawn spots live in-game).",
    relatedIds: ["event-merrylight-meadow-v2-15-3", "event-fischmas-3-v2-14"],
    url: "https://fischipedia.org/wiki/Merrylight_Meadow",
    sourceLabel: "Fischipedia + Community Guides",
    domain: "fischipedia.org",
    authority: "Official / Wiki",
    lastVerified: "2026-12-29",
    priority: 16,
  },
  {
    id: "mechanic-personal-aquarium",
    entityType: "mechanic",
    name: "Personal Aquarium",
    aliases: ["Aquarium", "Personal Aquarium", "Passive Aquarium Farm"],
    keywords: ["personal aquarium", "aquarium", "offline farm", "passive xp", "aquariums tab", "level 25 aquarium", "sporey"],
    summary: "Level 25+ personal display area accessible from the top-right 'Aquariums' tab that passively farms XP, C$, and items both online and offline.",
    structuredText:
      "Mechanic: Personal Aquarium\n" +
      "Requirement: Level 25+.\n" +
      "Access: Click the 'Aquariums' tab at the top-right of the screen next to the 'Menu' button.\n" +
      "How It Works: Hold out a caught fish and click an empty aquarium slot to register/display it (click X to remove). Registered fish passively generate XP, C$, and items both while online and offline.\n" +
      "Inhabitants / NPCs (Wiki): Sporey, Sporey Mom, Agaric, Sporeticus, Lars, Old Man, Hector.\n" +
      "Cosmetic Furniture Code: Chess / ChessCode (Level 25+, unlocks Aquarium Chess Table/Furniture per Dec 2026 code trackers).\n" +
      "Source: Fisch Wiki (Personal Aquarium, last edited 2026-06-30).",
    relatedIds: ["codes-dec-2026"],
    url: "https://fisch.fandom.com/wiki/Personal_Aquarium",
    sourceLabel: "Fisch Wiki (Personal Aquarium)",
    domain: "fisch.fandom.com",
    authority: "Official / Wiki",
    lastVerified: "2026-12-29",
    priority: 18,
  },

  // ======================== LOCATIONS ========================
  {
    id: "loc-olympian-fissure",
    entityType: "location",
    name: "Olympian Fissure & Wrath of Olympus",
    aliases: ["Olympian Fissure", "Wrath of Olympus", "Hades Underworld of Indefinite"],
    keywords: ["olympian fissure", "wrath of olympus", "atlantis", "bellona", "apollo", "poseidon", "zeus", "hades", "six layers"],
    summary: "Final 6th layer beneath Atlantis → Wrath of Olympus, accessed via a tunnel from Hades' Underworld of Indefinite; hosts the Olympian Devil Hunt.",
    structuredText:
      "Location: Olympian Fissure (6th and deepest layer of Wrath of Olympus)\n" +
      "Layer Progression (from Atlantis downward):\n" +
      "  1. Bellona's Frenzy of War\n" +
      "  2. Apollo's Song of Light\n" +
      "  3. Poseidon's Storm of Floods\n" +
      "  4. Zeus's Thunder of Chaos\n" +
      "  5. Hades' Underworld of Indefinite\n" +
      "  6. Olympian Fissure (features 5 giant statues representing the prior layers)\n" +
      "Notable Catch: Olympian Devil (Secret fish, Olympian Devil Hunt).\n" +
      "Source: Fisch Wiki (Olympian Fissure, tagged Stub — verify exact puzzle steps live) + Fischipedia.",
    relatedIds: ["fish-olympian-devil", "rod-olympian-godbreaker"],
    url: "https://fisch.fandom.com/wiki/Olympian_Fissure",
    sourceLabel: "Fisch Wiki + Fischipedia",
    domain: "fisch.fandom.com",
    authority: "Official / Wiki",
    lastVerified: "2026-12-29",
    priority: 17,
  },
  {
    id: "loc-montys-lab",
    entityType: "location",
    name: "Monty's Lab",
    aliases: ["Monty's Lab", "Dr. Monty", "Monty Lab"],
    keywords: ["montys lab", "monty", "dr monty", "the deep", "cartographer", "oddly colored window", "halibut harpoon quest"],
    summary: "Hidden sub-area inside The Deep behind The Cartographer where Level 1000+ players accept Dr. Monty's quest to unlock the Halibut Harpoon (50,000,000 C$).",
    structuredText:
      "Location: Monty's Lab (sub-area inside The Deep)\n" +
      "How to Enter: Walk into the oddly colored window behind The Cartographer NPC in The Deep.\n" +
      "NPC: Dr. Monty (requires Level 1,000+).\n" +
      "Quest Reward: Halibut Harpoon — solve Dr. Monty's riddle, catch required pufferfish variants (including mutated and rod-specific catches), and pay 50,000,000 C$ to finish the quest.\n" +
      "Source: Fisch Wiki (Monty's lab, edited 2026-11-03).",
    relatedIds: ["halibut-harpoon", "terminus-challenge"],
    url: "https://fisch.fandom.com/wiki/Monty%27s_lab",
    sourceLabel: "Fisch Wiki (Monty's lab)",
    domain: "fisch.fandom.com",
    authority: "Official / Wiki",
    lastVerified: "2026-12-29",
    priority: 17,
  },
  {
    id: "loc-nates-cave",
    entityType: "location",
    name: "Nate's Cave",
    aliases: ["Nate's Cave", "Nates Cave"],
    keywords: ["nates cave", "nate", "sunstone island", "merlin", "chloe", "wooden path", "hole in wall"],
    summary: "Hidden cave on Sunstone Island accessed via the wall opening next to Chloe along the wooden path past Merlin.",
    structuredText:
      "Location: Nate's Cave (Sunstone Island)\n" +
      "Landmark Directions:\n" +
      "  1. Travel to Sunstone Island.\n" +
      "  2. Use Merlin as your waypoint.\n" +
      "  3. Head along the wooden path to the NPC Chloe.\n" +
      "  4. Enter the hole in the wall right next to Chloe to reach Nate's Cave.\n" +
      "Source: Fisch Wiki (Nate's Cave — newly added Dec 28, 2026).",
    relatedIds: [],
    url: "https://fisch.fandom.com/wiki/Nate%27s_Cave",
    sourceLabel: "Fisch Wiki (Nate's Cave)",
    domain: "fisch.fandom.com",
    authority: "Official / Wiki",
    lastVerified: "2026-12-29",
    priority: 15,
  },

  // ======================== NEW ENDGAME & EVENT FISH ========================
  {
    id: "fish-olympian-devil",
    entityType: "fish",
    name: "Olympian Devil",
    aliases: ["Olympian Devil"],
    keywords: ["olympian devil", "olympian fissure", "obsidian-bone", "stormy", "night", "terminus finale", "-80% forced"],
    summary: "Secret Hunt fish in Olympian Fissure (Wrath of Olympus) preferring Obsidian-Bone bait, Night & Stormy weather; also the finale of Terminus Challenge.",
    structuredText:
      "Fish: Olympian Devil (Secret)\n" +
      "Location: Olympian Fissure (6th layer of Wrath of Olympus) during Olympian Devil Hunts or admin events.\n" +
      "Conditions: Bait = Obsidian-Bone | Time = Night | Weather = Stormy | Season = Any.\n" +
      "Weight & Value (Fisch Wiki): 1,500,000 kg – 3,360,000 kg (avg 1,550,000 kg) | 0.04 C$/kg (avg 62,000 C$) | Base XP: 48,000.\n" +
      "Difficulty: -80% Forced Progress Speed and severe minigame penalties (wiki tagged Stub).\n" +
      "Terminus Connection: Final boss encounter (25th hunt fish) in the Terminus Challenge boss rush (corroborated by community video guides).\n" +
      "Sources: Fisch Wiki (Olympian Devil, edited 2026-12-21) + Fischipedia.",
    relatedIds: ["loc-olympian-fissure", "terminus-challenge"],
    url: "https://fisch.fandom.com/wiki/Olympian_Devil",
    sourceLabel: "Fisch Wiki + Fischipedia",
    domain: "fisch.fandom.com",
    authority: "Official / Wiki",
    lastVerified: "2026-12-29",
    priority: 19,
  },
  {
    id: "fish-veiled-charybdis",
    entityType: "fish",
    name: "Veiled Charybdis",
    aliases: ["Veiled Charybdis", "Charybdis"],
    keywords: ["veiled charybdis", "charybdis", "obsidian trench", "apex", "meteor", "stag beetle"],
    summary: "Apex fish found at night in the Obsidian Trench preferring Meteor or Stag Beetle bait (1M–8.4M kg, 40,000 base XP).",
    structuredText:
      "Fish: Veiled Charybdis (Apex)\n" +
      "Location: Obsidian Trench\n" +
      "Conditions: Bait = Meteor, Stag Beetle | Time = Night | Weather = Any | Season = Any.\n" +
      "Weight & Value (Fisch Wiki): 1,000,000 kg – 8,400,000 kg (avg 2,500,000 kg) | 0.01 C$/kg (avg 23,437.5 C$) | Base XP: 40,000 | Tradable & Appraisable: Yes.\n" +
      "Note: Tagged Stub on Fisch Wiki (last edited 2026-12-28).",
    relatedIds: [],
    url: "https://fisch.fandom.com/wiki/Veiled_Charybdis",
    sourceLabel: "Fisch Wiki (Veiled Charybdis)",
    domain: "fisch.fandom.com",
    authority: "Official / Wiki",
    lastVerified: "2026-12-29",
    priority: 16,
  },
  {
    id: "fish-colossus-reef-titan",
    entityType: "fish",
    name: "Colossus Reef Titan",
    aliases: ["Colossus Reef Titan"],
    keywords: ["colossus reef titan", "coral bastion", "tidefall", "deep coral", "-99% progress locked"],
    summary: "Secret hunt fish in Coral Bastion (Tidefall) preferring Deep Coral bait with -99% locked progress speed (avg 322,000 C$, 18,000 XP).",
    structuredText:
      "Fish: Colossus Reef Titan (Secret — Hunt Fish)\n" +
      "Location: Coral Bastion (Tidefall)\n" +
      "Conditions: Bait = Deep Coral | Time/Weather/Season = Any.\n" +
      "Weight & Value (Fisch Wiki): 90,000 kg – 375,000 kg (avg 150,000 kg) | 2.1 C$/kg (avg 322,000 C$) | Base XP: 18,000.\n" +
      "Minigame Modifier: -99% Progress Speed (Locked) — Forced Progress Speed sources (e.g., Overclocked, Veiled Gauntlets) are critical.\n" +
      "Source: Fisch Wiki (Colossus Reef Titan, edited 2026-12-28).",
    relatedIds: [],
    url: "https://fisch.fandom.com/wiki/Colossus_Reef_Titan",
    sourceLabel: "Fisch Wiki (Colossus Reef Titan)",
    domain: "fisch.fandom.com",
    authority: "Official / Wiki",
    lastVerified: "2026-12-29",
    priority: 16,
  },
  {
    id: "fish-photic-terrosunder",
    entityType: "fish",
    name: "Photic Terrosunder",
    aliases: ["Photic Terrosunder"],
    keywords: ["photic terrosunder", "drylands", "cacti pulp", "summer", "clear", "day"],
    summary: "Secret hunt fish in Drylands caught during Photic Terrosunder Hunts using Cacti Pulp bait (Day, Clear, Summer; 57,500 avg C$, 30,000 XP).",
    structuredText:
      "Fish: Photic Terrosunder (Secret — Hunt Fish)\n" +
      "Location: Drylands (during Photic Terrosunder Hunt).\n" +
      "Conditions: Bait = Cacti Pulp (Legendary) | Time = Day | Weather = Clear | Season = Summer.\n" +
      "Weight & Value (Fisch Wiki): 60,000 kg – 163,800 kg (avg 69,000 kg) | 0.833 C$/kg (avg 57,500 C$) | Base XP: 30,000 | Tradable & Appraisable: Yes.\n" +
      "Source: Fisch Wiki (Photic Terrosunder, edited 2026-12-03).",
    relatedIds: [],
    url: "https://fisch.fandom.com/wiki/Photic_Terrosunder",
    sourceLabel: "Fisch Wiki (Photic Terrosunder)",
    domain: "fisch.fandom.com",
    authority: "Official / Wiki",
    lastVerified: "2026-12-29",
    priority: 16,
  },
  {
    id: "fish-glass-diamond",
    entityType: "fish",
    name: "Glass Diamond",
    aliases: ["Glass Diamond"],
    keywords: ["glass diamond", "overgrowth caves", "frigid cavern", "northern expedition", "northern summit"],
    summary: "Mythical fish caught in Overgrowth Caves and Frigid Cavern (Northern Expedition / Northern Summit); slow/steady minigame, 300 C$/kg.",
    structuredText:
      "Fish: Glass Diamond (Mythical)\n" +
      "Location: Northern Expedition — Overgrowth Caves & Frigid Cavern.\n" +
      "Conditions: Bait/Time/Weather/Season = Any.\n" +
      "Weight & Value (Fisch Wiki): 2 kg – 10 kg (avg 4 kg) | 300 C$/kg (avg 1,200 C$) | Base XP: 375.\n" +
      "Minigame: Slow and steady despite Mythical rarity.\n" +
      "Source: Fisch Wiki (Glass Diamond, edited 2026-12-28).",
    relatedIds: [],
    url: "https://fisch.fandom.com/wiki/Glass_Diamond",
    sourceLabel: "Fisch Wiki (Glass Diamond)",
    domain: "fisch.fandom.com",
    authority: "Official / Wiki",
    lastVerified: "2026-12-29",
    priority: 14,
  },
  {
    id: "fish-sunray-sunscale",
    entityType: "fish",
    name: "Sunray Sunscale",
    aliases: ["Sunray Sunscale"],
    keywords: ["sunray sunscale", "second sea", "pine shoals", "extinct", "removed"],
    summary: "Extinct (formerly Exotic) fish from the removed Second Sea at Pine Shoals (Day, Clear, Summer; 4,500 XP, -65% progress).",
    structuredText:
      "Fish: Sunray Sunscale (Extinct — previously Exotic)\n" +
      "Location: Second Sea — Pine Shoals (HISTORICAL / REMOVED area).\n" +
      "Conditions: Time = Day | Weather = Clear | Season = Summer | Bait = None.\n" +
      "Weight & Value (Fisch Wiki): 8 kg – 42 kg (avg 14 kg) | 422.5 C$/kg (avg 5,915 C$) | Base XP: 4,500 | -65% progress speed.\n" +
      "Historical Note: Reclassified from Exotic to Extinct after Second Sea deletion.\n" +
      "Source: Fisch Wiki (Sunray Sunscale, edited 2026-12-28).",
    relatedIds: [],
    url: "https://fisch.fandom.com/wiki/Sunray_Sunscale",
    sourceLabel: "Fisch Wiki (Sunray Sunscale)",
    domain: "fisch.fandom.com",
    authority: "Official / Wiki",
    lastVerified: "2026-12-29",
    priority: 14,
  },
  {
    id: "fish-merrylight-whale",
    entityType: "fish",
    name: "Merrylight Whale",
    aliases: ["Merrylight Whale", "Merry Minnow", "Garland Glowfish"],
    keywords: ["merrylight whale", "merry minnow", "garland glowfish", "merrylight meadow fish"],
    summary: "Limited Fischmas 3 holiday fish exclusive to Merrylight Meadow (introduced v2.15.3, Dec 24, 2026), alongside Merry Minnow and Garland Glowfish.",
    structuredText:
      "Fish Group: Merrylight Meadow Exclusive Catches (Limited — Fischmas 3 / v2.15.3)\n" +
      "Documented Species: Merrylight Whale, Merry Minnow, Garland Glowfish.\n" +
      "Location: Merrylight Meadow (unlocked via Lamplighter Elf quest → Northstar Express).\n" +
      "Data Honesty Note: Exact kg/C$/XP tables were not accessible directly from Fischipedia (HTTP 403) — verify exact catch odds & prices live in-game.\n" +
      "Source: Fischipedia search index (Merrylight Whale, Merry Minnow, Garland Glowfish).",
    relatedIds: ["event-merrylight-meadow-v2-15-3", "quest-lamplighter-elf"],
    url: "https://fischipedia.org/wiki/Merrylight_Whale",
    sourceLabel: "Fischipedia (Limited)",
    domain: "fischipedia.org",
    authority: "Official / Wiki",
    lastVerified: "2026-12-29",
    priority: 14,
  },
  {
    id: "fish-frigid-barnacles",
    entityType: "fish",
    name: "Frigid Barnacles",
    aliases: ["Frigid Barnacles"],
    keywords: ["frigid barnacles", "frozen furnace", "trash fish"],
    summary: "Trash-tier Bestiary catch inside Frozen Furnace (Northern Expedition expansion, v2.15).",
    structuredText:
      "Fish: Frigid Barnacles (Trash tier)\n" +
      "Location: Frozen Furnace (Northern Expedition expansion, v2.15).\n" +
      "Bestiary Quote: 'A cluster of barnacles frozen stiff. They let go of the furnace walls a long time ago.'\n" +
      "Note: Tagged Stub on Fisch Wiki (2026-12-20); exact weight/C$ values not yet listed.",
    relatedIds: ["event-frozen-furnace-v2-15"],
    url: "https://fisch.fandom.com/wiki/Frigid_Barnacles",
    sourceLabel: "Fisch Wiki (Frigid Barnacles)",
    domain: "fisch.fandom.com",
    authority: "Official / Wiki",
    lastVerified: "2026-12-29",
    priority: 12,
  },

  // ======================== NEW ENDGAME RODS ========================
  {
    id: "rod-masterline",
    entityType: "rod",
    name: "Masterline Rod",
    aliases: ["Masterline Rod", "Masterline"],
    keywords: ["masterline", "masterline rod", "10000% lure", "3500% luck", "ascended", "blessed mutation"],
    summary: "Endgame rod (10,000% Lure, 3,500% Luck, 0.5 Control, 150% Resilience, 10,000 kg Max) with 30% Ascended & 25% Blessed mutations and 200 hazard durability.",
    structuredText:
      "Rod: Masterline Rod (Endgame)\n" +
      "Stats (Fisch Wiki, 2026-12-28): Lure Speed: 10,000% | Luck: 3,500% | Control: 0.5 | Resilience: 150% | Max Kg: 10,000 kg | Durability: 200 (Lava, Noxious Fluid, Brine).\n" +
      "Passives: 30% chance for Ascended mutation, 25% chance for Blessed mutation.\n" +
      "Note: Wiki page is tagged Stub without cost/location listed — verify exact current unlock requirement live in-game.",
    relatedIds: [],
    url: "https://fisch.fandom.com/wiki/Masterline_Rod",
    sourceLabel: "Fisch Wiki (Masterline Rod — Stub)",
    domain: "fisch.fandom.com",
    authority: "Official / Wiki",
    lastVerified: "2026-12-29",
    priority: 15,
  },
  {
    id: "rod-black-fairy",
    entityType: "rod",
    name: "Black Fairy Rod",
    aliases: ["Black Fairy Rod", "Black Fairy"],
    keywords: ["black fairy", "black fairy rod", "draven", "underground music venue", "guiltbound", "otherworldly", "purgatorial"],
    summary: "53,000,000 C$ endgame rod from Underground Music Venue requiring Draven's 28-fish quest; +65% weight, +34% progress speed, Guiltbound/Otherworldly/Purgatorial mutations.",
    structuredText:
      "Rod: Black Fairy Rod (Endgame)\n" +
      "Location: Underground Music Venue | Cost: 53,000,000 C$ | Unlock: Complete Draven's long quest catching 28 specific fish.\n" +
      "Stats (Fisch Wiki, 2026-12-29): Lure Speed: 188% | Luck: 288% | Control: 0.08 (38% bar width) | Resilience: 28% | Max Kg: inf.\n" +
      "Passives: +65% Fish Weight | +34% Progress Speed | 30% Guiltbound (6×) | 25% Otherworldly (8×) | 20% Purgatorial (11.2×).\n" +
      "Source: Fisch Wiki (Black Fairy rod, edited 2026-12-29 — verify full 28-fish checklist live).",
    relatedIds: [],
    url: "https://fisch.fandom.com/wiki/Black_Fairy_rod",
    sourceLabel: "Fisch Wiki (Black Fairy rod)",
    domain: "fisch.fandom.com",
    authority: "Official / Wiki",
    lastVerified: "2026-12-29",
    priority: 16,
  },
  {
    id: "rod-oppressor",
    entityType: "rod",
    name: "Oppressor",
    aliases: ["Oppressor", "Oppressor Rod"],
    keywords: ["oppressor", "oppressor rod", "the auditorium", "70000000", "slash passive", "disturbance +5"],
    summary: "70,000,000 C$ endgame rod from The Auditorium (300% Lure, 310% Luck, 0.1 Control, 35% Resilience, inf Kg, +55% Progress, +5 Disturbance) with stun slashes.",
    structuredText:
      "Rod: Oppressor (Endgame)\n" +
      "Location: The Auditorium | Cost: 70,000,000 C$.\n" +
      "Stats (Fisch Wiki, 2026-12-28): Lure Speed: 300% | Luck: 310% | Control: 0.1 | Resilience: 35% | Max Kg: Infinite | Progress Speed: +55% | Disturbance: +5.\n" +
      "Passives: +65% Fish Weight | 20% chance every second to slash, stunning the fish for 1.5s and granting +10% progress (each slash shrinks bar size slightly by -0.005%).\n" +
      "Source: Fisch Wiki (Oppressor, tagged Stub).",
    relatedIds: [],
    url: "https://fisch.fandom.com/wiki/Oppressor",
    sourceLabel: "Fisch Wiki (Oppressor)",
    domain: "fisch.fandom.com",
    authority: "Official / Wiki",
    lastVerified: "2026-12-29",
    priority: 16,
  },
  {
    id: "rod-astraeus-serenade",
    entityType: "rod",
    name: "Astraeus Serenade",
    aliases: ["Astraeus Serenade"],
    keywords: ["astraeus serenade", "astraeus", "astraeus void", "underground music venue", "unobtainable serenade"],
    summary: "Unobtainable 50,000,000 C$ quest rod from Astraeus in Astraeus' Void / Underground Music Venue (100% Lure, 300% Luck, 0.3 Control, +50% Progress, inf Kg).",
    structuredText:
      "Rod: Astraeus Serenade (UNOBTAINABLE)\n" +
      "Location: Underground Music Venue — Astraeus' Void (NPC Astraeus quest) | Cost: 50,000,000 C$.\n" +
      "Stats (Fisch Wiki, 2026-12-28): Lure Speed: 100% | Luck: 300% | Control: 0.3 | Resilience: 20% | Max Kg: inf | Progress Speed: +50% | Disturbance: +1 | Durability: +100 (Lava).\n" +
      "Status: Tagged {{Unobtainable}} on Fisch Wiki; comparable stat profile to Polaris Serenade.\n" +
      "Source: Fisch Wiki (Astraeus Serenade).",
    relatedIds: [],
    url: "https://fisch.fandom.com/wiki/Astraeus_Serenade",
    sourceLabel: "Fisch Wiki (Astraeus Serenade)",
    domain: "fisch.fandom.com",
    authority: "Official / Wiki",
    lastVerified: "2026-12-29",
    priority: 15,
  },
  {
    id: "rod-fairylight-line",
    entityType: "rod",
    name: "Fairylight Line",
    aliases: ["Fairylight Line"],
    keywords: ["fairylight line", "merrylit", "fischmas 3 rod"],
    summary: "Fischmas 3 holiday rod with a 25% chance to apply the 8× Merrylit event mutation.",
    structuredText:
      "Rod: Fairylight Line (Fischmas 3 / Limited)\n" +
      "Documented Effect: 25% chance to apply the Merrylit mutation (8× sell value multiplier).\n" +
      "Data Honesty Note: Exact base rod stats (Luck/Lure/Control/Resilience/Max Kg) were behind Fischipedia's HTTP 403 block — do not invent stats; verify live in-game.\n" +
      "Source: Fischipedia search index (Fairylight Line / Merrylit).",
    relatedIds: ["mut-merrylit", "event-merrylight-meadow-v2-15-3"],
    url: "https://fischipedia.org/wiki/Fairylight_Line",
    sourceLabel: "Fischipedia (Limited)",
    domain: "fischipedia.org",
    authority: "Official / Wiki",
    lastVerified: "2026-12-29",
    priority: 14,
  },
  {
    id: "rod-olympian-godbreaker",
    entityType: "rod",
    name: "Olympian Godbreaker",
    aliases: ["Olympian Godbreaker"],
    keywords: ["olympian godbreaker", "godbreaker", "olympian rod", "vandalism warning"],
    summary: "50,000,000 C$ endgame C$-grinding rod (200 hazard durability); Fisch Wiki infobox was vandalized on Dec 25, 2026 so exact stats are withheld.",
    structuredText:
      "Rod: Olympian Godbreaker (Endgame)\n" +
      "Confirmed Fields: Cost = 50,000,000 C$ | Durability = 200 (Lava, Noxious Fluid, Brine) | Role = high-end C$-grinding, weight & mutation boost rod.\n" +
      "QUALITY / VANDALISM WARNING: On Dec 25, 2026, the Fisch Wiki infobox for Olympian Godbreaker contained vandalized placeholder entries ('zzz%', corrupted location/title). PLATHONIC intentionally refuses to repeat vandalized stats — verify exact Luck/Lure/Control/Resilience/Max Kg live in-game or on Fischipedia.",
    relatedIds: ["loc-olympian-fissure", "fish-olympian-devil"],
    url: "https://fisch.fandom.com/wiki/Olympian_Godbreaker",
    sourceLabel: "Fisch Wiki (Vandalism Flagged)",
    domain: "fisch.fandom.com",
    authority: "Official / Wiki",
    lastVerified: "2026-12-29",
    disagreementNote: "Fisch Wiki infobox (2026-12-25) had confirmed vandalism ('zzz%' stats, corrupted title/location). Corrupted values are excluded; verify exact stats live in-game.",
    priority: 14,
  },

  // ======================== MUTATIONS ========================
  {
    id: "mut-merrylit",
    entityType: "mutation",
    name: "Merrylit & Merry Mutations",
    aliases: ["Merrylit", "Merry mutation", "Merrylit mutation"],
    keywords: ["merrylit", "merry mutation", "8x", "5x", "fischmas 3 mutation", "fairylight line"],
    summary: "Fischmas 3 limited mutations: Merrylit (8× sell value, 25% via Fairylight Line) and Merry (5× sell value, Christmas-tree light aesthetic).",
    structuredText:
      "Fischmas 3 Event Mutations:\n" +
      "  • Merrylit — 8× sell value multiplier. Limited to Fischmas 3; obtainable via Fairylight Line rod (25% chance).\n" +
      "  • Merry — 5× sell value multiplier. Seasonal Christmas-tree light visual effect.\n" +
      "Source: Fischipedia (Merrylit & Merry).",
    relatedIds: ["event-fischmas-3-v2-14", "rod-fairylight-line"],
    url: "https://fischipedia.org/wiki/Merrylit",
    sourceLabel: "Fischipedia (Mutations)",
    domain: "fischipedia.org",
    authority: "Official / Wiki",
    lastVerified: "2026-12-29",
    priority: 16,
  },

  // ======================== COMPANIONS & LANTERNS ========================
  {
    id: "comp-baby-nessie",
    entityType: "companion",
    name: "Baby Nessie (Companion & Fish)",
    aliases: ["Baby Nessie", "Baby Nessie Companion"],
    keywords: ["baby nessie", "fischfright", "headless horseman", "nessie companion"],
    summary: "Event-exclusive FischFright name shared by BOTH a Companion (Headless Horseman questline) and a Limited 2025 Bestiary fish.",
    structuredText:
      "Disambiguation — 'Baby Nessie' refers to two separate FischFright entries:\n" +
      "  1. Baby Nessie (Companion): Quest-exclusive companion earned via the Headless Horseman's questline during FischFright. Requires Lv 30 Companion Satchel (C) to equip; must be unequipped for Terminus Challenge.\n" +
      "  2. Baby Nessie (Fish): Limited, event-exclusive Bestiary fish introduced during FischFright 2025.\n" +
      "Source: Fischipedia (Baby Nessie).",
    relatedIds: [],
    url: "https://fischipedia.org/wiki/Baby_Nessie_(Companion)",
    sourceLabel: "Fischipedia (Companions)",
    domain: "fischipedia.org",
    authority: "Official / Wiki",
    lastVerified: "2026-12-29",
    priority: 15,
  },
  {
    id: "comp-gus-gobbler",
    entityType: "companion",
    name: "Gus the Gobbler",
    aliases: ["Gus the Gobbler"],
    keywords: ["gus the gobbler", "fischgiving 3", "pilgrim", "turkey companion"],
    summary: "Event-exclusive Companion earned from Pilgrim's third questline during Fischgiving 3.",
    structuredText:
      "Companion: Gus the Gobbler (Limited / Event)\n" +
      "Obtainment: Complete Pilgrim's third questline during the Fischgiving 3 seasonal event.\n" +
      "System Rules: Requires Lv 30 Companion Satchel (press C); cannot be equipped during Terminus Challenge.\n" +
      "Source: Fischipedia (Gus the Gobbler).",
    relatedIds: [],
    url: "https://fischipedia.org/wiki/Gus_the_Gobbler",
    sourceLabel: "Fischipedia (Companions)",
    domain: "fischipedia.org",
    authority: "Official / Wiki",
    lastVerified: "2026-12-29",
    priority: 13,
  },
  {
    id: "comp-rudolph-reindeer",
    entityType: "companion",
    name: "Rudolph the Reindeer",
    aliases: ["Rudolph the Reindeer", "Rudolph"],
    keywords: ["rudolph", "rudolph the reindeer", "santa companion", "fischmas 3 companion"],
    summary: "Fischmas 3 event-exclusive Companion obtained from Santa; helps fish up holiday-themed mutations.",
    structuredText:
      "Companion: Rudolph the Reindeer (Limited / Event — Fischmas 3)\n" +
      "Obtainment: Earned from Santa during the Fischmas 3 (Dec 2026) update.\n" +
      "Passive Effect: Assists with fishing up holiday-themed mutations (verify exact proc rate live in-game).\n" +
      "System Rules: Requires Lv 30 Companion Satchel (C); disabled during Terminus Challenge.\n" +
      "Source: Fischipedia (Rudolph the Reindeer).",
    relatedIds: ["event-fischmas-3-v2-14"],
    url: "https://fischipedia.org/wiki/Rudolph_the_Reindeer",
    sourceLabel: "Fischipedia (Companions)",
    domain: "fischipedia.org",
    authority: "Official / Wiki",
    lastVerified: "2026-12-29",
    priority: 15,
  },
  {
    id: "lantern-terminus",
    entityType: "lantern",
    name: "Terminus Lantern",
    aliases: ["Terminus Lantern"],
    keywords: ["terminus lantern", "mastery lantern", "terminus reward"],
    summary: "Rod Mastery-exclusive cosmetic light source rewarded for completing the Halibut Harpoon Terminus Challenge.",
    structuredText:
      "Item: Terminus Lantern (Cosmetic Lantern — Rod Mastery-Exclusive)\n" +
      "Obtainment: Reward for completing the Terminus Challenge (25 consecutive Hunt fishes, culminating in Olympian Devil, with Halibut Harpoon, NO companions, NO gloves).\n" +
      "Stat Effect: Cosmetic/light source only — does not alter base fishing stats.\n" +
      "Sources: Fischipedia (Terminus Lantern) + Community video demonstrations.",
    relatedIds: ["terminus-challenge", "halibut-harpoon", "lantern-keeper-npc"],
    url: "https://fischipedia.org/wiki/Terminus_Lantern",
    sourceLabel: "Fischipedia (Lanterns)",
    domain: "fischipedia.org",
    authority: "Official / Wiki",
    lastVerified: "2026-12-29",
    priority: 15,
  },
  {
    id: "lantern-keeper-npc",
    entityType: "lantern",
    name: "Lantern Keeper NPC (Lantern Shop)",
    aliases: ["Lantern Keeper", "Lantern NPC", "Lantern Shop"],
    keywords: ["lantern keeper", "moosewood lighthouse", "1000 c$ lantern", "eternal lantern of abyss"],
    summary: "NPC near Moosewood lighthouse selling random cosmetic lanterns (1/16 roll) for 1,000 C$ each, plus Robux variants like Eternal Lantern of Abyss.",
    structuredText:
      "NPC: Lantern Keeper\n" +
      "Location: Behind Moosewood near the lighthouse during the day (shifts spots occasionally).\n" +
      "Shop Mechanic: Sells random cosmetic lanterns for 1,000 C$ each (1/16 roll per purchase). Some Robux lanterns (e.g., Eternal Lantern of Abyss) are also available.\n" +
      "Gameplay Effect: Light source & cosmetic only — zero fishing stat bonus.\n" +
      "Source: Fisch Wiki (Lantern Keeper, edited 2026-12-25).",
    relatedIds: ["lantern-terminus"],
    url: "https://fisch.fandom.com/wiki/Lantern_Keeper",
    sourceLabel: "Fisch Wiki (Lantern Keeper)",
    domain: "fisch.fandom.com",
    authority: "Official / Wiki",
    lastVerified: "2026-12-29",
    priority: 14,
  },

  // ======================== ACTIVE CODES (DEC 2026) ========================
  {
    id: "codes-dec-2026",
    entityType: "codes",
    name: "Active Fisch Codes (December 2026)",
    aliases: ["Fisch Codes", "Active Codes", "Promo Codes", "Redeem Codes"],
    keywords: ["fisch codes", "active codes", "promo codes", "imso", "imsogreencode", "imsoredcode", "merryfischmas3", "saintnick", "imfreezing", "temporarysubmarine", "scarlet", "carbon", "chess", "chesscode"],
    summary: "Verified Dec 2026 active codes including MerryFischmas3, SaintNick, ImFreezing, Chess/ChessCode, TemporarySubmarine, SCARLET, CARBON, and ImSoGreen(Code)/ImSoRed(Code).",
    structuredText:
      "How to Redeem: Open Fisch → click Menu (or press M / Settings) → scroll to the [Codes] box → enter code and press Enter/Use.\n\n" +
      "Active / Recently Verified Codes (December 2026):\n" +
      "  • ImSoGreenCode / ImSoGreen — Spectral Nevermoor skin (Lv 1+, expires Dec 31, 2026).\n" +
      "  • ImSoRedCode / ImSoRed — Fire Nevermoor skin (Lv 1+, expires Dec 31, 2026).\n" +
      "  • MerryFischmas3 — Snowman title, 250× Peppermints, 15× Northstar Bait & seasonal items (Lv 25+).\n" +
      "  • SaintNick — Bag of Gifts Bobber, Saint Nick title & holiday items (Lv 25+).\n" +
      "  • ImFreezing — Ice Bobber, Title, 250× Peppermints & seasonal bait/grubs (Lv 25+).\n" +
      "  • Chess / ChessCode — Chess Table/Furniture for Personal Aquarium (Lv 25+).\n" +
      "  • TemporarySubmarine — Submarine Parts (fins, top, metal panels, windows).\n" +
      "  • SCARLET — Scarlet skin for Nate's Blade.\n" +
      "  • CARBON — Carbon Bobber (permanent).\n\n" +
      "DISCREPANCY NOTE: Fischipedia lists 'ImSoGreenCode' / 'ImSoRedCode' and 'Chess' / 'ChessCode', while Roblox Den (HTTP 200 verified Dec 29, 2026) lists 'ImSoGreen' / 'ImSoRed' / 'Chess' plus 'MerryChristmas'. Codes can expire without notice — test both variants in-game.\n" +
      "Sources: Fischipedia + Roblox Den (HTTP 200) + GamesRadar + Sportskeeda + Gamer Tweak.",
    relatedIds: ["event-fischmas-3-v2-14", "mechanic-personal-aquarium"],
    url: "https://robloxden.com/game-codes/fisch",
    sourceLabel: "Roblox Den + Fischipedia + GamesRadar",
    domain: "robloxden.com",
    authority: "Guide Database",
    lastVerified: "2026-12-29",
    disagreementNote: "Code suffix discrepancy: Fischipedia cites ImSoGreenCode/ImSoRedCode while Roblox Den lists ImSoGreen/ImSoRed (and MerryChristmas). Try both if one rejects.",
    priority: 18,
  },

  // ======================== HISTORICAL & TRADING ========================
  {
    id: "history-trello-snapshot-2025",
    entityType: "history",
    name: "Legacy Trello Wiki Snapshot (Jan 2025)",
    aliases: ["Fisch Trello", "Trello Wiki", "Historical Titles"],
    keywords: ["trello", "fisch trello", "legacy trello", "titles list", "67 titles"],
    summary: "Public Trello board (355 cards incl. 67 Titles, 139 Fish, 44 NPCs) last edited Jan 21, 2025 — preserved strictly for historical early-Fisch reference.",
    structuredText:
      "Source: Fisch Trello Wiki (https://trello.com/b/k8WMQFb3/fisch-trello-wiki)\n" +
      "Snapshot Date: Last activity 2025-01-21 (OUTDATED for 2026 stats/patches).\n" +
      "Verified Card Counts: 355 open cards — 139 Fish, 67 Titles, 44 NPCs, 23 Enchants, 19 Rods, 17 Baits, 11 Credits, 10 Islands/Locations, 9 Events, 8 Items, 5 Mechanics, 2 Help, 1 Weather.\n" +
      "Policy: Use ONLY for historical comparisons and early Title lists. Never override Fischipedia/2026 Fisch Wiki data with Jan 2025 Trello cards.",
    relatedIds: [],
    url: "https://trello.com/b/k8WMQFb3/fisch-trello-wiki",
    sourceLabel: "Fisch Trello Wiki (Legacy Jan 2025)",
    domain: "trello.com",
    authority: "Community Source",
    lastVerified: "2026-12-29",
    disagreementNote: "Trello board has been inactive since Jan 21, 2025 and omits 2025–2026 updates (Mariana's Veil, Mastery, Shells, Companions, Fischmas 3).",
    priority: 10,
  },
  {
    id: "system-trading-values",
    entityType: "mechanic",
    name: "Fisch Trading & Community Value Lists",
    aliases: ["Trading Value List", "Fisch Values", "W/F/L"],
    keywords: ["trading", "value list", "traderie", "game.guide", "w/f/l", "cosmetic value", "trading server"],
    summary: "Player-to-player trade demand is tracked on Game.Guide, Traderie, and Discord trading servers — values fluctuate and differ from NPC C$ sell prices.",
    structuredText:
      "Trading Ecosystem & Trading Value Lists (Community Sources):\n" +
      "  • Game.Guide Value List (https://www.game.guide/fisch-value-list) — HTTP 200 verified Dec 2026; tracks skins, boats, bobbers, and W/F/L checks.\n" +
      "  • Traderie (https://traderie.com/fisch) — Player marketplace & recent trade listings (HTTP 403 to direct bot fetch).\n" +
      "  • Discord Trading Communities: 'Fisch Trading Server' (discord.gg/fischofficial, ~83k members) and 'Fisch Community | Trading & Values' (discord.gg/fisching, ~85k members). Distinct from the main 2.2M-member Fisch server (discord.gg/fisch).\n" +
      "Honesty Rule: Trade values reflect volatile player demand — PLATHONIC never invents fixed C$ trade prices for cosmetics or limiteds.",
    relatedIds: [],
    url: "https://www.game.guide/fisch-value-list",
    sourceLabel: "Game.Guide + Traderie",
    domain: "game.guide",
    authority: "Community Source",
    lastVerified: "2026-12-29",
    priority: 12,
  },
];
