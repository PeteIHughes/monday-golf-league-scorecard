let state = loadMatchState();

const weekSelect = document.getElementById("weekSelect");
const courseSelect = document.getElementById("courseSelect");
const teamASelect = document.getElementById("teamASelect");
const teamBSelect = document.getElementById("teamBSelect");
const rosterPreview = document.getElementById("rosterPreview");
const clearBtn = document.getElementById("clearBtn");

function addPlaceholder(selectEl, labelText) {
  const opt = document.createElement("option");
  opt.value = "";
  opt.textContent = labelText;
  selectEl.appendChild(opt);
}

function populateDropdowns() {
  weekSelect.innerHTML = "";
  addPlaceholder(weekSelect, "-- Select Week --");
  for (let w = 1; w <= 20; w += 1) {
    const opt = document.createElement("option");
    opt.value = String(w);
    opt.textContent = `Week ${w}`;
    if (state.week === w) opt.selected = true;
    weekSelect.appendChild(opt);
  }
  if (!state.week) weekSelect.value = "";

  courseSelect.innerHTML = "";
  addPlaceholder(courseSelect, "-- Select Course --");
  COURSES.forEach((course) => {
    const opt = document.createElement("option");
    opt.value = course.id;
    opt.textContent = course.name;
    if (state.courseId === course.id) opt.selected = true;
    courseSelect.appendChild(opt);
  });
  if (!state.courseId) courseSelect.value = "";

  teamASelect.innerHTML = "";
  teamBSelect.innerHTML = "";
  addPlaceholder(teamASelect, "-- Select Team A --");
  addPlaceholder(teamBSelect, "-- Select Team B --");

  getLeagueTeams().forEach((team) => {
    const optA = document.createElement("option");
    optA.value = team.id;
    optA.textContent = team.name;
    if (state.teamAId === team.id) optA.selected = true;
    teamASelect.appendChild(optA);

    const optB = document.createElement("option");
    optB.value = team.id;
    optB.textContent = team.name;
    if (state.teamBId === team.id) optB.selected = true;
    teamBSelect.appendChild(optB);
  });
  if (!state.teamAId) teamASelect.value = "";
  if (!state.teamBId) teamBSelect.value = "";
}

function getAvailableSubs(currentSlotIdx) {
  const usedElsewhere = new Set(
    state.subs
      .map((name, idx) =>
        idx !== currentSlotIdx && !state.activePlayers[idx] ? name : "",
      )
      .filter(Boolean),
  );
  return getLeagueSubs().filter(
    (sub) =>
      !usedElsewhere.has(sub.name) || sub.name === state.subs[currentSlotIdx],
  );
}

function getAvailableSubs(currentSlotIdx) {
  const usedElsewhere = new Set(
    state.subs
      .map((name, idx) =>
        idx !== currentSlotIdx && !state.activePlayers[idx] ? name : "",
      )
      .filter(Boolean),
  );
  return getLeagueSubs().filter(
    (sub) =>
      !usedElsewhere.has(sub.name) || sub.name === state.subs[currentSlotIdx],
  );
}

function buildTeamRosterBox(team, teamKey, slotIndices) {
  const box = document.createElement("div");
  box.className = `roster-box ${teamKey === "A" ? "a" : "b"}`;

  const heading = document.createElement("strong");
  if (!team) {
    heading.textContent = `Team ${teamKey} · None selected`;
    box.appendChild(heading);

    const emptyNote = document.createElement("div");
    emptyNote.className = "roster-player-label unchecked";
    emptyNote.textContent = "Select a team above";
    box.appendChild(emptyNote);
    return box;
  }

  heading.textContent = `Team ${teamKey} · ${team.name}`;
  box.appendChild(heading);

  const uncheckedSlots = [];

  slotIndices.forEach((slotIdx, idxInTeam) => {
    const playerObj = team.players[idxInTeam];
    const playerDisplay = formatPlayerWithHcp(
      playerObj.name,
      playerObj.handicap,
    );
    const isChecked = state.activePlayers[slotIdx] !== false;

    const row = document.createElement("div");
    row.className = "roster-player-row";

    const cbId = `playerCheck_${slotIdx}`;
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.id = cbId;
    cb.className = "roster-check";
    cb.checked = isChecked;

    const lbl = document.createElement("label");
    lbl.htmlFor = cbId;
    lbl.className = `roster-player-label${isChecked ? "" : " unchecked"}`;
    lbl.textContent = `${idxInTeam + 1}. ${playerDisplay}`;

    cb.addEventListener("change", () => {
      state.activePlayers[slotIdx] = cb.checked;
      if (cb.checked) {
        state.subs[slotIdx] = "";
      }
      saveMatchState(state);
      renderRosterPreview();
    });

    row.appendChild(cb);
    row.appendChild(lbl);
    box.appendChild(row);

    if (!isChecked) {
      uncheckedSlots.push({ slotIdx, playerDisplay });
    }
  });

  if (uncheckedSlots.length > 0) {
    const pickerWrap = document.createElement("div");
    pickerWrap.className = "sub-picker-wrap";

    uncheckedSlots.forEach(({ slotIdx, playerDisplay }) => {
      const pLabel = document.createElement("label");
      const selId = `subSelect_${slotIdx}`;
      pLabel.htmlFor = selId;
      pLabel.className = "sub-picker-label";
      pLabel.textContent = `Sub for ${playerDisplay}`;

      const sel = document.createElement("select");
      sel.id = selId;
      sel.className = "sub-select";

      const noSubOpt = document.createElement("option");
      noSubOpt.value = "";
      noSubOpt.textContent = "No Sub";
      if (!state.subs[slotIdx]) {
        noSubOpt.selected = true;
      }
      sel.appendChild(noSubOpt);

      getAvailableSubs(slotIdx).forEach((subObj) => {
        const opt = document.createElement("option");
        opt.value = subObj.name;
        opt.textContent = formatPlayerWithHcp(subObj.name, subObj.handicap);
        if (state.subs[slotIdx] === subObj.name) {
          opt.selected = true;
        }
        sel.appendChild(opt);
      });

      sel.addEventListener("change", () => {
        state.subs[slotIdx] = sel.value;
        saveMatchState(state);
      });

      pickerWrap.appendChild(pLabel);
      pickerWrap.appendChild(sel);
    });

    box.appendChild(pickerWrap);
  }

  return box;
}

function renderRosterPreview() {
  const teamA = getTeamById(state.teamAId);
  const teamB = getTeamById(state.teamBId);

  rosterPreview.innerHTML = "";
  rosterPreview.appendChild(buildTeamRosterBox(teamA, "A", [0, 1]));
  rosterPreview.appendChild(buildTeamRosterBox(teamB, "B", [2, 3]));
}

weekSelect.addEventListener("change", () => {
  const parsed = parseInt(weekSelect.value, 10);
  state.week = Number.isFinite(parsed) && parsed > 0 ? parsed : "";
  saveMatchState(state);
});

courseSelect.addEventListener("change", () => {
  state.courseId = courseSelect.value;
  const course = getCourseById(state.courseId);
  state.pars = course ? [...course.pars] : [4, 4, 4, 4, 4, 4, 4, 4, 4];
  state.strokeIndex = course
    ? [...course.strokeIndex]
    : [...DEFAULT_STROKE_INDEX];
  saveMatchState(state);
});

teamASelect.addEventListener("change", () => {
  state.teamAId = teamASelect.value;
  state.activePlayers[0] = true;
  state.activePlayers[1] = true;
  state.subs[0] = "";
  state.subs[1] = "";
  renderRosterPreview();
  saveMatchState(state);
});

teamBSelect.addEventListener("change", () => {
  state.teamBId = teamBSelect.value;
  state.activePlayers[2] = true;
  state.activePlayers[3] = true;
  state.subs[2] = "";
  state.subs[3] = "";
  renderRosterPreview();
  saveMatchState(state);
});

clearBtn.addEventListener("click", () => {
  state = getDefaultMatchState();
  populateDropdowns();
  renderRosterPreview();
  saveMatchState(state);
});

function refreshSetupRosterUI() {
  populateDropdowns();
  renderRosterPreview();
  saveMatchState(state);
}

refreshSetupRosterUI();

(async () => {
  try {
    if (typeof syncRosterFromSheet === "function") {
      await syncRosterFromSheet();
      refreshSetupRosterUI();
    }
  } catch (err) {
    console.warn("Background roster sync skipped/failed:", err);
  }
})();
