let state = loadMatchState();

const weekBadge = document.getElementById("weekBadge");
const courseBadge = document.getElementById("courseBadge");
const matchupText = document.getElementById("matchupText");
const gridHeaderRow = document.getElementById("gridHeaderRow");
const parGridRow = document.getElementById("parGridRow");
const siGridRow = document.getElementById("siGridRow");
const tbody = parGridRow.parentElement;
const clearBtn = document.getElementById("clearBtn");
const teamALabel = document.getElementById("teamALabel");
const teamBLabel = document.getElementById("teamBLabel");
const holeResultRow = document.getElementById("holeResultRow");
const matchPointsSummaryEl = document.getElementById("matchPointsSummary");
const matchResultsSummaryEl = document.getElementById("matchResultsSummary");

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

function renderGrid() {
  const players = getActivePlayers(state);
  const teamA = getTeamById(state.teamAId);
  const teamB = getTeamById(state.teamBId);
  const holeResultCells = [];

  renderBanner();

  while (gridHeaderRow.children.length > 1) {
    gridHeaderRow.removeChild(gridHeaderRow.lastChild);
  }
  for (let hIdx = 0; hIdx < 9; hIdx += 1) {
    const th = document.createElement("th");
    th.textContent = String(hIdx + 1);
    gridHeaderRow.appendChild(th);
  }

  const totHead = document.createElement("th");
  totHead.textContent = "Total";
  gridHeaderRow.appendChild(totHead);

  const diffHead = document.createElement("th");
  diffHead.textContent = "+/-";
  gridHeaderRow.appendChild(diffHead);

  while (parGridRow.children.length > 1) {
    parGridRow.removeChild(parGridRow.lastChild);
  }

  let nineParSum = 0;
  for (let hIdx = 0; hIdx < 9; hIdx += 1) {
    const parVal = toPositiveNum(state.pars[hIdx]) ?? 4;
    nineParSum += parVal;

    const parTd = document.createElement("td");
    parTd.textContent = String(parVal);
    parGridRow.appendChild(parTd);
  }

  const parTotTd = document.createElement("td");
  parTotTd.className = "gross-par";
  parGridRow.appendChild(parTotTd);

  if (siGridRow) {
    while (siGridRow.children.length > 1) {
      siGridRow.removeChild(siGridRow.lastChild);
    }

    for (let hIdx = 0; hIdx < 9; hIdx += 1) {
      const siVal = toPositiveNum(state.strokeIndex[hIdx]) ?? hIdx + 1;
      const siTd = document.createElement("td");
      siTd.textContent = String(siVal);
      siGridRow.appendChild(siTd);
    }
  }

  if (holeResultRow) {
    while (holeResultRow.children.length > 1) {
      holeResultRow.removeChild(holeResultRow.lastChild);
    }

    for (let hIdx = 0; hIdx < 9; hIdx += 1) {
      const holeResultTd = document.createElement("td");
      holeResultTd.textContent = "";
      holeResultRow.appendChild(holeResultTd);
      holeResultCells.push({ hIdx, holeResultTd });
    }

    const resTotTd = document.createElement("td");
    resTotTd.className = "tot-col";
    resTotTd.textContent = "0 / 0";
    holeResultRow.appendChild(resTotTd);

    const resBlankTd = document.createElement("td");
    resBlankTd.textContent = "";
    holeResultRow.appendChild(resBlankTd);
  }

  tbody.querySelectorAll(".hole-net-sub").forEach((el) => el.remove());
  tbody.querySelectorAll("tr.player-row").forEach((r) => r.remove());

  const playerRefs = players.map((player) => {
    const scoreRow = document.createElement("tr");
    scoreRow.className = "player-row";

    const nameTd = document.createElement("td");
    nameTd.className = "player-col";

    const nameSpan = document.createElement("span");
    nameSpan.className = "grid-player-name";
    nameSpan.textContent = `${player.displayName}`;

    const badgeSpan = document.createElement("span");
    badgeSpan.className = `grid-team-tag ${player.team === "A" ? "tag-a" : "tag-b"}`;
    badgeSpan.textContent = player.isSub
      ? `${player.teamName} · SUB`
      : player.teamName;

    nameTd.appendChild(nameSpan);
    nameTd.appendChild(badgeSpan);
    scoreRow.appendChild(nameTd);

    const holeCells = [];
    for (let hIdx = 0; hIdx < 9; hIdx += 1) {
      const scoreDiv = document.createElement("div");
      scoreDiv.className = "score-div";
      const scoreSpan = document.createElement("span");
      scoreSpan.className = "score-span";
      const netSpan = document.createElement("span");
      netSpan.className = "net-span";
      const scoreTd = document.createElement("td");
      scoreTd.className = "score-td";
      const inp = document.createElement("input");
      inp.type = "number";
      inp.min = "1";
      inp.max = "10";
      inp.inputMode = "numeric";
      inp.className = "hole-input";
      inp.value = state.scores[player.slotIdx]?.[hIdx] ?? "";
      inp.setAttribute(
        "aria-label",
        `${player.displayName} gross score hole ${hIdx + 1}`,
      );
      inp.addEventListener("input", () => {
        state.scores[player.slotIdx][hIdx] = inp.value;
        updateTotalsOnly();
      });

      scoreTd.appendChild(scoreDiv);
      scoreDiv.appendChild(scoreSpan);
      scoreDiv.appendChild(netSpan);
      scoreRow.appendChild(scoreTd);

      const netTd = document.createElement("td");
      netTd.className = "net-hole-cell";

      const netValueEl = document.createElement("span");
      netValueEl.className = "net";

      const dotEl = document.createElement("span");
      dotEl.className = "dot";

      netTd.appendChild(netValueEl);
      netTd.appendChild(dotEl);

      scoreSpan.appendChild(inp);
      netSpan.appendChild(netTd);

      holeCells.push({ hIdx, inp, netTd, netValueEl, dotEl });
    }

    const totDiv = document.createElement("div");
    totDiv.className = "tot-div";

    const grossTotLabel = document.createElement("span");
    grossTotLabel.className = "gross-label";
    grossTotLabel.textContent = "Gross";
    totDiv.appendChild(grossTotLabel);

    const grossTotSpan = document.createElement("span");
    grossTotSpan.className = "gross-tot";

    const grossDiffSpan = document.createElement("span");
    grossDiffSpan.className = "gross-diff";

    const netTotSpan = document.createElement("span");
    netTotSpan.className = "net-tot";

    const netDiffSpan = document.createElement("span");
    netDiffSpan.className = "net-diff";

    totDiv.appendChild(grossTotSpan);
    totDiv.appendChild(grossDiffSpan);

    const netTotLabel = document.createElement("span");
    netTotLabel.className = "net-label";
    netTotLabel.textContent = "Net";
    totDiv.appendChild(netTotLabel);

    totDiv.appendChild(netTotSpan);
    totDiv.appendChild(netDiffSpan);
    scoreRow.appendChild(totDiv);

    tbody.appendChild(scoreRow);

    return {
      player,
      grossTotSpan,
      grossDiffSpan,
      netTotSpan,
      netDiffSpan,
      holeCells,
    };
  });

  const nameA = teamA ? teamA.name : "Team A";
  const nameB = teamB ? teamB.name : "Team B";
  teamALabel.textContent = `${nameA}`;
  teamBLabel.textContent = `${nameB}`;

  function updateTotalsOnly() {
    playerRefs.forEach((ref) => {
      const totals = getPlayerNineTotals(ref.player, state);

      ref.holeCells.forEach(({ hIdx, netTd, netValueEl, dotEl }) => {
        const net = getPlayerHoleNet(ref.player, state, hIdx);
        const par = toPositiveNum(state.pars[hIdx]) ?? 4;
        const si = toPositiveNum(state.strokeIndex[hIdx]) ?? hIdx + 1;
        const dots = getHoleDots(ref.player.handicap, si);

        if (dotEl) {
          dotEl.textContent = dots > 0 ? "•".repeat(dots) : "";
        }

        if (net === null) {
          if (netValueEl) {
            netValueEl.textContent = "";
          }
          netTd.className = "net-hole-cell even";
        } else {
          const rel = formatDiff(net - par);
          if (netValueEl) {
            netValueEl.textContent = String(net);
          }
          netTd.className = `net-hole-cell ${rel.cls}`;
        }
      });

      ref.grossTotSpan.textContent = totals.hasScores
        ? String(totals.grossTotal)
        : "";
      if (!totals.hasScores) {
        ref.grossDiffSpan.textContent = "";
        ref.grossDiffSpan.className = "gross-diff even";
      } else {
        const grossRel = formatDiff(totals.grossDiff);
        ref.grossDiffSpan.textContent = grossRel.text;
        ref.grossDiffSpan.className = `gross-diff ${grossRel.cls}`;
      }

      ref.netTotSpan.textContent = totals.hasScores
        ? String(totals.netTotal)
        : "";
      if (!totals.hasScores) {
        ref.netDiffSpan.textContent = "";
        ref.netDiffSpan.className = "net-diff even";
      } else {
        const netRel = formatDiff(totals.netDiff);
        ref.netDiffSpan.textContent = netRel.text;
        ref.netDiffSpan.className = `net-diff ${netRel.cls}`;
      }
    });

    let matchPtsA = 0;
    let matchPtsB = 0;
    let matchRsltsA = 0;
    let matchRsltsB = 0;

    if (Array.isArray(holeResultCells)) {
      holeResultCells.forEach(({ hIdx, holeResultTd }) => {
        const res = getHoleMatchResult(players, state, hIdx);
        if (res.status === "pending") {
          holeResultTd.textContent = "";
        } else {
          holeResultTd.textContent = res.label;
          matchPtsA += res.totalPtsA;
          matchPtsB += res.totalPtsB;

          if (matchPtsA > matchPtsB) {
            if (matchPtsA > 25) {
              matchRsltsA = 3;
            } else {
              matchRsltsA = 2;
            }
            matchRsltsB = 0;
          } else {
            if (matchPtsB > 25) {
              matchRsltsB = 3;
            } else {
              matchRsltsB = 2;
            }
            matchRsltsA = 0;
          }
        }
      });
    }

    const matchPointsText = `${matchPtsA} / ${matchPtsB}`;
    const matchResultsText = `${matchRsltsA} / ${matchRsltsB}`;

    if (holeResultRow && holeResultRow.children.length >= 11) {
      holeResultRow.children[10].textContent = matchPointsText;
    }

    if (holeResultRow && holeResultRow.children.length >= 11) {
      holeResultRow.children[11].textContent = matchResultsText;
    }

    if (typeof matchPointsSummaryEl !== "undefined" && matchPointsSummaryEl) {
      matchPointsSummaryEl.textContent = matchPointsText;
    }

    if (typeof matchResultsSummaryEl !== "undefined" && matchResultsSummaryEl) {
      matchResultsSummaryEl.textContent = matchResultsText;
    }

    const nineParNow = state.pars.reduce(
      (acc, p) => acc + (toPositiveNum(p) ?? 4),
      0,
    );
    parTotTd.textContent = String(nineParNow);

    saveMatchState(state);
  }

  updateTotalsOnly();
}

clearBtn.addEventListener("click", () => {
  state.scores = createEmptyScores();
  renderGrid();
});

renderGrid();
