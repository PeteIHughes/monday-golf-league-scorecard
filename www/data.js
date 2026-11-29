const COURSES = [
  {
    id: "lake-front",
    name: "Lake Front",
    pars: [4, 4, 3, 5, 4, 4, 3, 4, 5],
    strokeIndex: [3, 7, 9, 1, 5, 2, 8, 4, 6],
  },
  {
    id: "lake-back",
    name: "Lake Back",
    pars: [4, 5, 3, 4, 4, 3, 5, 4, 4],
    strokeIndex: [4, 1, 8, 6, 2, 9, 3, 5, 7],
  },
  {
    id: "river-front",
    name: "River Front",
    pars: [4, 3, 4, 5, 4, 4, 3, 4, 5],
    strokeIndex: [2, 9, 5, 1, 6, 3, 8, 4, 7],
  },
  {
    id: "river-back",
    name: "River Back",
    pars: [5, 4, 4, 3, 4, 5, 3, 4, 4],
    strokeIndex: [1, 5, 7, 9, 3, 2, 8, 4, 6],
  },
];

const ROSTER_CSV_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vTXJJTNRWFaGVvx9tXVwagTVoMDfkbjboKwkPm-zMqxl8DsROa8EEXcIIv9ZpIyKgV3EDFDD3Jnsyqa/pub?gid=0&single=true&output=csv";
const ROSTER_STORAGE_KEY = "golf_league_roster_cache_v1";
const STORAGE_KEY = "golf_league_match_v6";
const DEFAULT_STROKE_INDEX = [1, 2, 3, 4, 5, 6, 7, 8, 9];

const DEFAULT_TEAMS = [
  {
    id: "1",
    name: "Team 1",
    players: [
      { name: "Player 1", handicap: 0 },
      { name: "Player 2", handicap: 0 },
    ],
  },
  {
    id: "2",
    name: "Team 2",
    players: [
      { name: "Player 3", handicap: 0 },
      { name: "Player 4", handicap: 0 },
    ],
  },
  {
    id: "3",
    name: "Team 3",
    players: [
      { name: "Player 5", handicap: 0 },
      { name: "Player 6", handicap: 0 },
    ],
  },
  {
    id: "4",
    name: "Team 4",
    players: [
      { name: "Player 7", handicap: 0 },
      { name: "Player 8", handicap: 0 },
    ],
  },
  {
    id: "5",
    name: "Team 5",
    players: [
      { name: "Player 9", handicap: 0 },
      { name: "Player 10", handicap: 0 },
    ],
  },
  {
    id: "6",
    name: "Team 6",
    players: [
      { name: "Player 11", handicap: 0 },
      { name: "Player 12", handicap: 0 },
    ],
  },
  {
    id: "7",
    name: "Team 7",
    players: [
      { name: "Player 13", handicap: 0 },
      { name: "Player 14", handicap: 0 },
    ],
  },
  {
    id: "8",
    name: "Team 8",
    players: [
      { name: "Player 15", handicap: 0 },
      { name: "Player 16", handicap: 0 },
    ],
  },
];

const DEFAULT_SUBS = [
  { name: "Sub 1", handicap: 0 },
  { name: "Sub 2", handicap: 0 },
  { name: "Sub 3", handicap: 0 },
  { name: "Sub 4", handicap: 0 },
  { name: "Sub 5", handicap: 0 },
  { name: "Sub 6", handicap: 0 },
];

function parseRosterCsv(csvText) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i += 1) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field.trim());
      field = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(field.trim());
      if (row.some((cell) => cell !== "")) rows.push(row);
      row = [];
      field = "";
      i += 1;
    } else if (ch === "\n" || ch === "\r") {
      row.push(field.trim());
      if (row.some((cell) => cell !== "")) rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((cell) => cell !== "")) rows.push(row);
  }

  if (rows.length < 2) return [];

  const headers = rows[0].map((h) => h.trim());
  return rows
    .slice(1)
    .map((cells) => {
      const record = {};
      headers.forEach((header, idx) => {
        record[header] = cells[idx] ?? "";
      });

      const parsedHandicap = Number(record.Handicap);
      const isSub = String(record.IsSub).toUpperCase() === "TRUE";

      return {
        teamId: String(record.TeamId ?? "").trim(),
        teamName: String(record.TeamName ?? "").trim(),
        playerName: String(record.PlayerName ?? "").trim(),
        handicap: Number.isFinite(parsedHandicap) ? parsedHandicap : 0,
        isSub,
      };
    })
    .filter((entry) => entry.playerName !== "");
}

function organizeRosterData(entries) {
  const teamsMap = new Map();
  const subs = [];

  for (const entry of entries) {
    const isSub =
      entry.isSub ||
      String(entry.teamId || "")
        .trim()
        .toUpperCase() === "SUB";

    if (isSub) {
      subs.push({
        name: entry.playerName,
        handicap: entry.handicap,
        isSub: true,
      });
      continue;
    }

    const teamKey = entry.teamId || entry.teamName;
    if (!teamsMap.has(teamKey)) {
      teamsMap.set(teamKey, {
        id: entry.teamId,
        name: entry.teamName || `Team ${entry.teamId}`,
        players: [],
      });
    }

    teamsMap.get(teamKey).players.push({
      name: entry.playerName,
      handicap: entry.handicap,
      isSub: false,
    });
  }

  const teams = Array.from(teamsMap.values()).sort((a, b) => {
    const numA = Number(a.id);
    const numB = Number(b.id);
    return Number.isFinite(numA) && Number.isFinite(numB)
      ? numA - numB
      : a.name.localeCompare(b.name);
  });

  return {
    teams,
    subs,
    allEntries: entries,
    updatedAt: new Date().toISOString(),
  };
}

async function syncRosterFromSheet(csvUrl = ROSTER_CSV_URL) {
  if (!csvUrl || csvUrl.startsWith("PASTE_")) {
    throw new Error(
      "Set ROSTER_CSV_URL to your published Google Sheet CSV URL.",
    );
  }

  const bustUrl = `${csvUrl}${csvUrl.includes("?") ? "&" : "?"}_t=${Date.now()}`;
  const response = await fetch(bustUrl, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Failed to fetch roster CSV (HTTP ${response.status})`);
  }

  const csvText = await response.text();
  const entries = parseRosterCsv(csvText);
  if (entries.length === 0) {
    throw new Error("Roster CSV returned no player rows.");
  }

  const organized = organizeRosterData(entries);
  localStorage.setItem(ROSTER_STORAGE_KEY, JSON.stringify(organized));
  return organized;
}

function getCachedRoster() {
  try {
    const raw = localStorage.getItem(ROSTER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    console.warn("Unable to read cached roster:", err);
    return null;
  }
}

function getLeagueTeams() {
  const cached = getCachedRoster();
  return cached?.teams?.length ? cached.teams : DEFAULT_TEAMS;
}

function getLeagueSubs() {
  const cached = getCachedRoster();
  if (cached && Array.isArray(cached.subs) && cached.subs.length > 0) {
    return cached.subs;
  }
  if (typeof DEFAULT_SUBS !== "undefined" && Array.isArray(DEFAULT_SUBS)) {
    return DEFAULT_SUBS;
  }
  return [];
}

function getTeamById(teamId) {
  return getLeagueTeams().find((t) => String(t.id) === String(teamId)) || null;
}

function formatPlayerWithHcp(name, handicap) {
  return `${name} (${handicap})`;
}

function getSubByName(name) {
  if (!name) return null;
  return getLeagueSubs().find((s) => s.name === name) || null;
}

function createEmptyScores() {
  return Array.from({ length: 4 }, () => Array(9).fill(""));
}

function getDefaultMatchState() {
  return {
    week: "",
    courseId: "",
    teamAId: "",
    teamBId: "",
    activeHole: 0,
    pars: [4, 4, 4, 4, 4, 4, 4, 4, 4],
    strokeIndex: [...DEFAULT_STROKE_INDEX],
    scores: createEmptyScores(),
    activePlayers: [true, true, true, true],
    subs: ["", "", "", ""],
  };
}

function loadMatchState() {
  const defaults = getDefaultMatchState();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (saved && Array.isArray(saved.scores)) {
      return {
        week: Number.isInteger(saved.week) && saved.week > 0 ? saved.week : "",
        courseId: typeof saved.courseId === "string" ? saved.courseId : "",
        teamAId: typeof saved.teamAId === "string" ? saved.teamAId : "",
        teamBId: typeof saved.teamBId === "string" ? saved.teamBId : "",
        activeHole: Number.isInteger(saved.activeHole)
          ? Math.max(0, Math.min(8, saved.activeHole))
          : 0,
        pars:
          Array.isArray(saved.pars) && saved.pars.length === 9
            ? saved.pars
            : [...defaults.pars],
        strokeIndex:
          Array.isArray(saved.strokeIndex) && saved.strokeIndex.length === 9
            ? saved.strokeIndex
            : [...defaults.strokeIndex],
        scores: saved.scores.length === 4 ? saved.scores : createEmptyScores(),
        activePlayers:
          Array.isArray(saved.activePlayers) && saved.activePlayers.length === 4
            ? saved.activePlayers.map(Boolean)
            : [...defaults.activePlayers],
        subs:
          Array.isArray(saved.subs) && saved.subs.length === 4
            ? saved.subs.map((s) => (typeof s === "string" ? s : ""))
            : [...defaults.subs],
      };
    }
  } catch (err) {
    console.warn("Storage load failed:", err);
  }
  return defaults;
}

function saveMatchState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function toPositiveNum(v) {
  const n = parseInt(v, 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function getCourseById(id) {
  if (!id) return null;
  return COURSES.find((c) => c.id === id) || null;
}

function getTeamById(id) {
  if (!id) return null;
  return getLeagueTeams().find((t) => t.id === id) || null;
}

function getActivePlayers(state) {
  const teamA = getTeamById(state.teamAId);
  const teamB = getTeamById(state.teamBId);
  const activeFlags = Array.isArray(state.activePlayers)
    ? state.activePlayers
    : [true, true, true, true];
  const subs = Array.isArray(state.subs) ? state.subs : ["", "", "", ""];

  const slots = [];
  if (teamA) {
    slots.push({
      slotIdx: 0,
      player: teamA.players[0],
      team: "A",
      teamName: teamA.name,
    });
    slots.push({
      slotIdx: 1,
      player: teamA.players[1],
      team: "A",
      teamName: teamA.name,
    });
  }
  if (teamB) {
    slots.push({
      slotIdx: 2,
      player: teamB.players[0],
      team: "B",
      teamName: teamB.name,
    });
    slots.push({
      slotIdx: 3,
      player: teamB.players[1],
      team: "B",
      teamName: teamB.name,
    });
  }

  const mapped = slots
    .map((slot) => {
      const isChecked = activeFlags[slot.slotIdx] !== false;
      if (isChecked) {
        return {
          slotIdx: slot.slotIdx,
          name: slot.player.name,
          handicap: slot.player.handicap,
          displayName: formatPlayerWithHcp(
            slot.player.name,
            slot.player.handicap,
          ),
          isSub: false,
          team: slot.team,
          teamName: slot.teamName,
        };
      }

      const chosenSubName = (subs[slot.slotIdx] || "").trim();
      const subObj = getSubByName(chosenSubName);
      if (!subObj) {
        return null;
      }

      return {
        slotIdx: slot.slotIdx,
        name: subObj.name,
        handicap: subObj.handicap,
        displayName: formatPlayerWithHcp(subObj.name, subObj.handicap),
        isSub: true,
        team: slot.team,
        teamName: slot.teamName,
      };
    })
    .filter(Boolean);

  const orderTeam = (teamKey) =>
    mapped
      .filter((p) => p.team === teamKey)
      .sort((a, b) => Number(a.isSub) - Number(b.isSub));

  return [...orderTeam("A"), ...orderTeam("B")];
}

function getHoleDots(handicap, strokeIndex) {
  const hcp = Number.isFinite(Number(handicap))
    ? Math.max(0, Math.floor(Number(handicap)))
    : 0;
  const si = toPositiveNum(strokeIndex);
  if (!si || hcp <= 0) return 0;

  const firstPassCutoff = Math.min(9, hcp);
  const secondPassCutoff = Math.max(0, Math.min(9, hcp - 9));

  let dots = 0;
  if (si <= firstPassCutoff) dots += 1;
  if (si <= secondPassCutoff) dots += 1;
  return dots;
}

function getPlayerHoleNet(player, state, holeIdx) {
  const gross = toPositiveNum(state.scores[player.slotIdx]?.[holeIdx]);
  if (gross === null) return null;

  const si = toPositiveNum(state.strokeIndex?.[holeIdx]) ?? holeIdx + 1;
  const dots = getHoleDots(player.handicap, si);
  return gross - dots;
}

function getPlayerNineTotals(player, state) {
  let grossTotal = 0;
  let netTotal = 0;
  let playedGross = 0;
  let playedNet = 0;
  let playedPar = 0;

  for (let hIdx = 0; hIdx < 9; hIdx += 1) {
    const gross = toPositiveNum(state.scores[player.slotIdx]?.[hIdx]);
    if (gross !== null) {
      const par = toPositiveNum(state.pars?.[hIdx]) ?? 4;
      const net = getPlayerHoleNet(player, state, hIdx);

      grossTotal += gross;
      netTotal += net;
      playedGross += gross;
      playedNet += net;
      playedPar += par;
    }
  }

  return {
    grossTotal,
    netTotal,
    hasScores: playedGross > 0,
    grossDiff: playedGross - playedPar,
    netDiff: playedNet - playedPar,
  };
}

function compareTwoPointMetric(valA, valB) {
  if (valA === null || valB === null) {
    return { ptsA: null, ptsB: null };
  }
  if (valA < valB) {
    return { ptsA: 2, ptsB: 0 };
  }
  if (valB < valA) {
    return { ptsA: 0, ptsB: 2 };
  }
  return { ptsA: 1, ptsB: 1 };
}

function getHoleMatchResult(players, state, holeIdx) {
  const teamANets = [];
  const teamBNets = [];

  players.forEach((player) => {
    const net = getPlayerHoleNet(player, state, holeIdx);
    if (net === null) return;
    if (player.team === "A") teamANets.push(net);
    if (player.team === "B") teamBNets.push(net);
  });

  if (teamANets.length === 0 || teamBNets.length === 0) {
    return {
      status: "pending",
      bestPtsA: null,
      bestPtsB: null,
      combPtsA: null,
      combPtsB: null,
      totalPtsA: 0,
      totalPtsB: 0,
      label: "— / —",
    };
  }

  const bestA = Math.min(...teamANets);
  const bestB = Math.min(...teamBNets);
  const bestRes = compareTwoPointMetric(bestA, bestB);

  const combA = teamANets.reduce((sum, n) => sum + n, 0);
  const combB = teamBNets.reduce((sum, n) => sum + n, 0);
  const combRes = compareTwoPointMetric(combA, combB);

  const totalPtsA = bestRes.ptsA + combRes.ptsA;
  const totalPtsB = bestRes.ptsB + combRes.ptsB;

  return {
    status: "scored",
    bestPtsA: bestRes.ptsA,
    bestPtsB: bestRes.ptsB,
    combPtsA: combRes.ptsA,
    combPtsB: combRes.ptsB,
    totalPtsA,
    totalPtsB,
    label: `${totalPtsA} / ${totalPtsB}`,
  };
}

function formatDiff(diff) {
  if (diff < 0) return { text: String(diff), cls: "under" };
  if (diff > 0) return { text: `+${diff}`, cls: "over" };
  return { text: "E", cls: "even" };
}
