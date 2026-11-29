let state = loadMatchState();

const weekBadge = document.getElementById("weekBadge");
const courseBadge = document.getElementById("courseBadge");
const matchupText = document.getElementById("matchupText");
const overviewGrid = document.getElementById("overviewGrid");
const overviewTotals = document.getElementById("overviewTotals");
const activeHoleBadge = document.getElementById("activeHoleBadge");
const activeHoleParBadge = document.getElementById("activeHoleParBadge");
const activeHoleSiBadge = document.getElementById("activeHoleSiBadge");
const playerRowsEl = document.getElementById("playerRows");
const prevHoleBtn = document.getElementById("prevHoleBtn");
const nextHoleBtn = document.getElementById("nextHoleBtn");
const playerTotalsList = document.getElementById("playerTotalsList");
const clearBtn = document.getElementById("clearBtn");

function setPlayerScore(slotIdx, holeIdx, rawVal) {
  if (rawVal === "" || rawVal === null) {
    state.scores[slotIdx][holeIdx] = "";
  } else {
    const clamped = Math.max(1, Math.min(20, parseInt(rawVal, 10)));
    state.scores[slotIdx][holeIdx] = Number.isFinite(clamped)
      ? String(clamped)
      : "";
  }
  renderAll();
}

function renderBanner() {
  const course = getCourseById(state.courseId);
  const teamA = getTeamById(state.teamAId);
  const teamB = getTeamById(state.teamBId);

  weekBadge.textContent = state.week ? `Week ${state.week}` : "No Week";
  courseBadge.textContent = course ? course.name : "No Course";

  if (!teamA && !teamB) {
    matchupText.textContent = "No Matchup";
  } else {
    const labelA = teamA
      ? `<span class="ta">${teamA.name}</span>`
      : "No Team A";
    const labelB = teamB
      ? `<span class="tb">${teamB.name}</span>`
      : "No Team B";
    matchupText.innerHTML = `${labelA} vs ${labelB}`;
  }
}

function renderOverview(players) {
  overviewGrid.innerHTML = "";

  for (let hIdx = 0; hIdx < 9; hIdx += 1) {
    const par = toPositiveNum(state.pars[hIdx]) ?? 4;
    const si = toPositiveNum(state.strokeIndex[hIdx]) ?? hIdx + 1;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `ov-cell${hIdx === state.activeHole ? " selected" : ""}`;
    btn.setAttribute(
      "aria-label",
      `Select Hole ${hIdx + 1}, Stroke Index ${si}`,
    );

    const hSpan = document.createElement("span");
    hSpan.className = "ov-hole";
    hSpan.textContent = String(hIdx + 1);

    const pSpan = document.createElement("span");
    pSpan.className = "ov-par";
    pSpan.textContent = `P${par} · SI${si}`;

    const dotsDiv = document.createElement("div");
    dotsDiv.className = "ov-dots";

    players.forEach((player) => {
      const sc = toPositiveNum(state.scores[player.slotIdx]?.[hIdx]);
      const mini = document.createElement("span");
      mini.className = `ov-mini ${player.team === "A" ? "a" : "b"}`;
      mini.textContent = sc !== null ? String(sc) : "·";
      dotsDiv.appendChild(mini);
    });

    btn.appendChild(hSpan);
    btn.appendChild(pSpan);
    btn.appendChild(dotsDiv);
    btn.addEventListener("click", () => {
      state.activeHole = hIdx;
      renderAll();
    });
    overviewGrid.appendChild(btn);
  }
}

function renderFocusCard(players) {
  const hIdx = state.activeHole;
  const par = toPositiveNum(state.pars[hIdx]) ?? 4;
  const si = toPositiveNum(state.strokeIndex[hIdx]) ?? hIdx + 1;

  activeHoleBadge.textContent = `Hole ${hIdx + 1} of 9`;
  activeHoleParBadge.textContent = `Par ${par}`;
  if (activeHoleSiBadge) {
    activeHoleSiBadge.textContent = `SI ${si}`;
  }

  playerRowsEl.innerHTML = "";

  players.forEach((player) => {
    const sc = toPositiveNum(state.scores[player.slotIdx]?.[hIdx]);
    const dots = getHoleDots(player.handicap, si);
    const netScore = getPlayerHoleNet(player, state, hIdx);
    const dotGlyph = dots > 0 ? "•".repeat(dots) : "";

    const row = document.createElement("div");
    row.className = "player-row-card";

    const meta = document.createElement("div");
    meta.className = "player-meta";

    const title = document.createElement("span");
    title.className = "player-title";
    title.textContent = player.displayName;

    const sub = document.createElement("span");
    sub.className = "player-sub";

    const tag = document.createElement("span");
    tag.className = player.team === "A" ? "team-pill-a" : "team-pill-b";
    tag.textContent = player.teamName;
    sub.appendChild(tag);

    if (player.isSub) {
      const subTag = document.createElement("span");
      subTag.className = "meta-chip";
      subTag.textContent = "SUB";
      sub.appendChild(subTag);
    }

    const grossRel = document.createElement("span");
    if (sc === null) {
      grossRel.textContent = "Gross —";
      grossRel.className = "even";
    } else {
      const d = formatDiff(sc - par);
      grossRel.textContent = `Gross ${d.text}`;
      grossRel.className = d.cls;
    }
    sub.appendChild(grossRel);

    const netBadge = document.createElement("span");
    netBadge.className = "meta-chip";
    if (netScore === null) {
      netBadge.textContent = dots > 0 ? `Net — (${dotGlyph})` : "Net —";
    } else {
      const netDiff = formatDiff(netScore - par);
      netBadge.textContent =
        dots > 0
          ? `Net ${netScore} (${netDiff.text}) · ${dotGlyph}`
          : `Net ${netScore} (${netDiff.text})`;
    }
    sub.appendChild(netBadge);

    meta.appendChild(title);
    meta.appendChild(sub);

    const controls = document.createElement("div");
    controls.className = "score-controls";

    const decBtn = document.createElement("button");
    decBtn.type = "button";
    decBtn.className = "step-btn";
    decBtn.textContent = "−";
    decBtn.setAttribute(
      "aria-label",
      `Decrease ${player.displayName} score on hole ${hIdx + 1}`,
    );
    decBtn.addEventListener("click", () => {
      const next = sc === null ? par : sc - 1;
      setPlayerScore(player.slotIdx, hIdx, next < 1 ? "" : next);
    });

    const inp = document.createElement("input");
    inp.type = "number";
    inp.min = "1";
    inp.max = "20";
    inp.inputMode = "numeric";
    inp.className = "score-num-input";
    inp.placeholder = "";
    inp.value = sc !== null ? String(sc) : "";
    inp.setAttribute(
      "aria-label",
      `${player.displayName} score on hole ${hIdx + 1}`,
    );
    inp.addEventListener("input", () => {
      setPlayerScore(player.slotIdx, hIdx, inp.value.trim());
    });

    const incBtn = document.createElement("button");
    incBtn.type = "button";
    incBtn.className = "step-btn";
    incBtn.textContent = "+";
    incBtn.setAttribute(
      "aria-label",
      `Increase ${player.displayName} score on hole ${hIdx + 1}`,
    );
    incBtn.addEventListener("click", () => {
      const next = sc === null ? par : sc + 1;
      setPlayerScore(player.slotIdx, hIdx, next);
    });

    controls.appendChild(decBtn);
    controls.appendChild(inp);
    controls.appendChild(incBtn);

    row.appendChild(meta);
    row.appendChild(controls);
    playerRowsEl.appendChild(row);
  });

  prevHoleBtn.disabled = hIdx === 0;
  nextHoleBtn.disabled = hIdx === 8;
}

function renderTotals(players) {
  playerTotalsList.innerHTML = "";

  players.forEach((player) => {
    const totals = getPlayerNineTotals(player, state);

    const card = document.createElement("div");
    card.className = "standing-item";

    const nm = document.createElement("span");
    nm.className = "standing-name";
    nm.textContent = player.isSub
      ? `${player.displayName} · SUB`
      : player.displayName;

    const line = document.createElement("div");
    line.className = "standing-score";

    const totSpan = document.createElement("span");
    totSpan.textContent = totals.hasScores
      ? `G ${totals.grossTotal} / N ${totals.netTotal}`
      : "G 0 / N 0";

    const relSpan = document.createElement("span");
    if (!totals.hasScores) {
      relSpan.textContent = "E";
      relSpan.className = "even";
    } else {
      const netRel = formatDiff(totals.netDiff);
      relSpan.textContent = `Net ${netRel.text}`;
      relSpan.className = netRel.cls;
    }

    line.appendChild(totSpan);
    line.appendChild(relSpan);
    card.appendChild(nm);
    card.appendChild(line);
    playerTotalsList.appendChild(card);
  });

  const teamA = getTeamById(state.teamAId);
  const teamB = getTeamById(state.teamBId);
  const nameA = teamA ? teamA.name : "Team A";
  const nameB = teamB ? teamB.name : "Team B";

  overviewTotals.textContent = `${nameA}: | ${nameB}: `;
}

function renderAll() {
  const players = getActivePlayers(state);
  renderBanner();
  renderOverview(players);
  renderFocusCard(players);
  renderTotals(players);
  saveMatchState(state);
}

prevHoleBtn.addEventListener("click", () => {
  if (state.activeHole > 0) {
    state.activeHole -= 1;
    renderAll();
  }
});

nextHoleBtn.addEventListener("click", () => {
  if (state.activeHole < 8) {
    state.activeHole += 1;
    renderAll();
  }
});

clearBtn.addEventListener("click", () => {
  const hIdx = state.activeHole;
  const players = getActivePlayers(state);
  players.forEach((player) => {
    state.scores[player.slotIdx][hIdx] = "";
  });
  renderAll();
});

renderAll();
