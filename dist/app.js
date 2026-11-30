const BASE_SCENARIO = {
  startLocation: "home",
  locations: [
    { id: "home", name: "집", searchMinutes: 8, clutter: .75, detectionRate: .72, tags: ["생활", "충전"], x: 75, y: 225 },
    { id: "bus_stop", name: "버스정류장", searchMinutes: 3, clutter: .15, detectionRate: .55, tags: ["이동", "실외"], x: 205, y: 140 },
    { id: "cafe", name: "카페", searchMinutes: 5, clutter: .35, detectionRate: .90, tags: ["공부", "충전", "실내"], x: 340, y: 235 },
    { id: "library", name: "도서관", searchMinutes: 7, clutter: .25, detectionRate: .93, tags: ["공부", "충전", "실내"], x: 430, y: 85 },
    { id: "classroom", name: "강의실", searchMinutes: 10, clutter: .60, detectionRate: .78, tags: ["수업", "충전", "실내"], x: 555, y: 190 }
  ],
  edges: [
    ["home", "bus_stop", 3], ["bus_stop", "cafe", 5], ["bus_stop", "library", 7],
    ["cafe", "library", 4], ["library", "classroom", 5], ["cafe", "classroom", 8]
  ],
  visits: [
    { locationId: "home", duration: .7, actions: ["가방에_넣음"], conditions: [] },
    { locationId: "cafe", duration: 1.7, actions: ["가방에서_꺼냄", "기기_충전", "자리_이동"], conditions: [] },
    { locationId: "library", duration: 1.7, actions: ["가방에서_꺼냄", "기기_충전"], conditions: [] },
    { locationId: "classroom", duration: 2, actions: ["수업", "급하게_이동"], conditions: [] },
    { locationId: "home", duration: 6, actions: ["가방_정리"], conditions: [] }
  ]
};

const PROFILES = {
  charger: {
    name: "USB-C 충전기", base: .06, lastSeen: "home", initialLeft: .14, unknown: .04,
    actionWeights: { "가방에_넣음": -1.2, "가방에서_꺼냄": 1.25, "기기_충전": 1.5, "자리_이동": .55, "급하게_이동": .85, "가방_정리": .2 },
    tagWeights: { "충전": .75, "공부": .25, "이동": -.35 }, conditionWeights: { "비": 0 }
  },
  umbrella: {
    name: "접이식 우산", base: .07, lastSeen: "home", initialLeft: .1, unknown: .05,
    actionWeights: { "가방에_넣음": -.5, "가방에서_꺼냄": .55, "자리_이동": .25, "급하게_이동": .7 },
    tagWeights: { "실외": .8, "이동": .45, "실내": .15 }, conditionWeights: { "비": 2.1 }
  },
  earbuds: {
    name: "무선 이어폰", base: .055, lastSeen: "home", initialLeft: .12, unknown: .08,
    actionWeights: { "가방에_넣음": -.65, "가방에서_꺼냄": .9, "자리_이동": .8, "급하게_이동": 1.0, "가방_정리": .1 },
    tagWeights: { "이동": .7, "공부": .35, "실내": .15 }, conditionWeights: { "비": -.1 }
  }
};

const el = id => document.getElementById(id);
const clone = value => JSON.parse(JSON.stringify(value));
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const percent = value => `${(value * 100).toFixed(1)}%`;
const fmtMinutes = value => `${Math.round(value)}분`;

let scenario = clone(BASE_SCENARIO);
let state = {};
let toastTimer;

function locationMap() {
  return Object.fromEntries(scenario.locations.map(location => [location.id, location]));
}

function applyClues(visits) {
  const used = el("clue-used").checked;
  const rushed = el("clue-rushed").checked;
  const rainy = el("clue-rain").checked;
  return visits.map(visit => ({
    ...visit,
    actions: visit.actions.filter(action => {
      if (!used && ["가방에서_꺼냄", "기기_충전"].includes(action)) return false;
      if (!rushed && action === "급하게_이동") return false;
      return true;
    }),
    conditions: rainy ? ["비"] : []
  }));
}

function initialDistribution() {
  const profile = PROFILES[el("item-select").value];
  const locations = locationMap();
  const probabilities = Object.fromEntries(scenario.locations.map(location => [location.id, 0]));
  probabilities[profile.lastSeen] = profile.initialLeft;
  let carried = 1 - profile.initialLeft - profile.unknown;

  applyClues(scenario.visits).forEach(visit => {
    const location = locations[visit.locationId];
    let evidence = 0;
    visit.actions.forEach(action => evidence += profile.actionWeights[action] || 0);
    location.tags.forEach(tag => evidence += profile.tagWeights[tag] || 0);
    visit.conditions.forEach(condition => evidence += profile.conditionWeights[condition] || 0);
    evidence += Math.min(.35, Math.log1p(Math.max(0, visit.duration)) * .15);
    evidence += location.clutter * .22;
    const base = clamp(profile.base, .001, .95);
    const logit = Math.log(base / (1 - base)) + evidence;
    const drop = clamp(1 / (1 + Math.exp(-logit)), .003, .72);
    const moved = carried * drop;
    probabilities[visit.locationId] += moved;
    carried -= moved;
  });
  const unknown = profile.unknown + carried;
  const total = Object.values(probabilities).reduce((a, b) => a + b, 0) + unknown;
  Object.keys(probabilities).forEach(id => probabilities[id] /= total);
  return { probabilities, unknown: unknown / total };
}

function graph() {
  const adjacency = Object.fromEntries(scenario.locations.map(location => [location.id, []]));
  scenario.edges.forEach(([a, b, minutes]) => {
    adjacency[a].push([b, Number(minutes)]);
    adjacency[b].push([a, Number(minutes)]);
  });
  return adjacency;
}

function shortestPath(start, end) {
  if (start === end) return { distance: 0, path: [start] };
  const adjacency = graph();
  const distance = Object.fromEntries(Object.keys(adjacency).map(id => [id, Infinity]));
  const previous = {};
  const queue = [[0, start]];
  distance[start] = 0;
  while (queue.length) {
    queue.sort((a, b) => a[0] - b[0]);
    const [cost, node] = queue.shift();
    if (cost !== distance[node]) continue;
    if (node === end) break;
    adjacency[node].forEach(([next, weight]) => {
      const candidate = cost + weight;
      if (candidate < distance[next]) {
        distance[next] = candidate;
        previous[next] = node;
        queue.push([candidate, next]);
      }
    });
  }
  if (!Number.isFinite(distance[end])) return { distance: Infinity, path: [] };
  const path = [end];
  while (path[0] !== start) path.unshift(previous[path[0]]);
  return { distance: distance[end], path };
}

function optimizePlan() {
  const locations = locationMap();
  const candidates = scenario.locations
    .map(location => location.id)
    .filter(id => state.probabilities[id] > 1e-9 && !state.searched.has(id));
  let best = { order: [], reward: -1, elapsed: Infinity };

  function visit(current, remaining, elapsed, reward, order) {
    if (reward > best.reward + 1e-12 || (Math.abs(reward - best.reward) <= 1e-12 && elapsed < best.elapsed)) {
      best = { order: [...order], reward, elapsed };
    }
    const optimistic = reward + remaining.reduce((sum, id) => sum + state.probabilities[id] * locations[id].detectionRate, 0);
    if (optimistic <= best.reward + 1e-12) return;
    remaining.forEach((id, index) => {
      const route = shortestPath(current, id);
      const nextElapsed = elapsed + route.distance + locations[id].searchMinutes;
      if (nextElapsed > state.remaining || !Number.isFinite(route.distance)) return;
      const nextRemaining = remaining.slice(0, index).concat(remaining.slice(index + 1));
      visit(id, nextRemaining, nextElapsed, reward + state.probabilities[id] * locations[id].detectionRate, [...order, id]);
    });
  }
  visit(state.currentLocation, candidates, 0, 0, []);
  let current = state.currentLocation;
  state.plan = best.order.map(id => {
    const route = shortestPath(current, id);
    const step = { id, ...route, cost: route.distance + locations[id].searchMinutes };
    current = id;
    return step;
  });
  state.expected = Math.max(0, best.reward);
  state.planTime = Number.isFinite(best.elapsed) ? best.elapsed : 0;
}

function resetState(showMessage = false) {
  const distribution = initialDistribution();
  state = {
    probabilities: distribution.probabilities,
    unknown: distribution.unknown,
    currentLocation: scenario.startLocation,
    searched: new Set(),
    total: Number(el("time-range").value),
    remaining: Number(el("time-range").value),
    plan: [], expected: 0, planTime: 0, complete: false
  };
  optimizePlan();
  render();
  if (showMessage) showToast("새 조건으로 탐색 경로를 계산했습니다.");
}

function edgeKey(a, b) { return [a, b].sort().join("|"); }

function renderMap() {
  const map = el("route-map");
  const locations = locationMap();
  const activeEdges = new Set();
  state.plan.forEach(step => {
    for (let i = 0; i < step.path.length - 1; i++) activeEdges.add(edgeKey(step.path[i], step.path[i + 1]));
  });
  const edges = scenario.edges.map(([a, b]) => {
    const active = activeEdges.has(edgeKey(a, b)) ? " active" : "";
    return `<line class="edge${active}" x1="${locations[a].x}" y1="${locations[a].y}" x2="${locations[b].x}" y2="${locations[b].y}"></line>`;
  }).join("");
  const planIndex = Object.fromEntries(state.plan.map((step, index) => [step.id, index + 1]));
  const nodes = scenario.locations.map(location => {
    const classes = ["node"];
    if (planIndex[location.id]) classes.push("active");
    if (location.id === state.currentLocation) classes.push("current");
    if (state.searched.has(location.id)) classes.push("searched");
    const labelY = location.y < 100 ? location.y - 34 : location.y + 48;
    const metaY = labelY + 16;
    return `<g class="${classes.join(" ")}">
      <circle cx="${location.x}" cy="${location.y}" r="18"></circle>
      ${planIndex[location.id] ? `<text x="${location.x}" y="${location.y + 5}" fill="white" style="fill:white">${planIndex[location.id]}</text>` : ""}
      <text x="${location.x}" y="${labelY}">${location.name}</text>
      <text class="node-meta" x="${location.x}" y="${metaY}">탐색 ${location.searchMinutes}분</text>
    </g>`;
  }).join("");
  map.innerHTML = edges + nodes;
  el("route-legend").innerHTML = state.plan.length
    ? state.plan.map((step, index) => `<span class="route-chip ${index === 0 ? "active" : ""}">${index + 1}. ${locations[step.id].name}</span>`).join("")
    : `<span class="route-chip">탐색 가능한 장소 없음</span>`;
}

function renderProbabilities() {
  const locations = locationMap();
  const rows = Object.entries(state.probabilities)
    .sort((a, b) => b[1] - a[1])
    .map(([id, value]) => ({ name: locations[id].name, value }));
  rows.push({ name: "기록 밖 / 가방 속", value: state.unknown, unknown: true });
  el("probability-list").innerHTML = rows.map(row => `
    <div class="prob-row">
      <div class="prob-row-head"><span>${row.name}</span><span>${percent(row.value)}</span></div>
      <div class="prob-track"><div class="prob-fill" style="width:${Math.max(1, row.value * 100)}%;${row.unknown ? "background:#9aa4b4" : ""}"></div></div>
    </div>`).join("");
}

function render() {
  const locations = locationMap();
  el("expected-value").textContent = percent(state.expected);
  el("expected-delta").textContent = state.searched.size ? `${state.searched.size}곳의 결과 반영` : "현재 단서 기준";
  el("duration-value").textContent = fmtMinutes(state.planTime);
  el("remaining-value").textContent = `현재 남은 시간 ${fmtMinutes(state.remaining)}`;
  el("place-count").textContent = `${state.plan.length}곳`;
  el("algorithm-label").textContent = state.plan.length <= 12 ? "가지치기 최적해" : "효율 기반 근사해";
  el("result-summary").textContent = `${state.remaining}분 안에 발견 가능성을 최대화한 결과입니다.`;
  el("current-location-badge").textContent = `현재 위치 · ${locations[state.currentLocation].name}`;
  const next = state.plan[0];
  if (state.complete) {
    el("next-title").textContent = "탐색을 완료했습니다";
    el("next-detail").textContent = "처음부터 버튼을 누르면 새 탐색을 시작할 수 있습니다.";
  } else if (next) {
    el("next-title").textContent = `${locations[next.id].name}부터 확인하세요`;
    el("next-detail").textContent = `이동 ${fmtMinutes(next.distance)} + 탐색 ${fmtMinutes(locations[next.id].searchMinutes)} · 현재 위치 가능성 ${percent(state.probabilities[next.id])}`;
  } else {
    el("next-title").textContent = "남은 시간 안에 탐색 가능한 장소가 없습니다";
    el("next-detail").textContent = "시간을 늘리거나 탐색 조건을 초기화해 보세요.";
  }
  el("found-button").disabled = !next || state.complete;
  el("not-found-button").disabled = !next || state.complete;
  renderMap();
  renderProbabilities();
}

function recordNotFound() {
  const next = state.plan[0];
  if (!next) return;
  const locations = locationMap();
  const location = locations[next.id];
  state.remaining = Math.max(0, state.remaining - next.cost);
  state.currentLocation = next.id;
  state.searched.add(next.id);
  state.probabilities[next.id] *= 1 - location.detectionRate;
  const total = Object.values(state.probabilities).reduce((a, b) => a + b, 0) + state.unknown;
  Object.keys(state.probabilities).forEach(id => state.probabilities[id] /= total);
  state.unknown /= total;
  optimizePlan();
  render();
  showToast(`${location.name}의 미발견 결과를 반영해 경로를 다시 계산했습니다.`);
}

function recordFound() {
  const next = state.plan[0];
  if (!next) return;
  const name = locationMap()[next.id].name;
  state.complete = true;
  render();
  el("next-title").textContent = `${name}에서 물건을 찾았습니다!`;
  el("next-detail").textContent = "탐색 결과가 기록되었습니다. 수고하셨어요.";
  showToast("발견 완료! 탐색을 종료합니다.");
}

function showToast(message) {
  clearTimeout(toastTimer);
  el("toast").textContent = message;
  el("toast").classList.add("show");
  toastTimer = setTimeout(() => el("toast").classList.remove("show"), 2800);
}

function normalizeImported(raw) {
  const locations = raw.locations.map((location, index) => ({
    id: location.id,
    name: location.name,
    searchMinutes: Number(location.search_minutes ?? location.searchMinutes),
    clutter: Number(location.clutter ?? .5),
    detectionRate: Number(location.detection_rate ?? location.detectionRate ?? .8),
    tags: location.tags || [],
    x: 80 + (index % 3) * 220,
    y: 80 + Math.floor(index / 3) * 140
  }));
  const visits = raw.visits.map(visit => ({
    locationId: visit.location_id ?? visit.locationId,
    duration: visit.duration ?? (new Date(visit.departed_at) - new Date(visit.arrived_at)) / 3600000,
    actions: visit.actions || [], conditions: visit.conditions || []
  }));
  const item = raw.item || {};
  const profile = {
    name: item.name || "불러온 물건",
    base: Number(item.base_drop_probability ?? item.base ?? .06),
    lastSeen: item.last_seen_location ?? item.lastSeen ?? (raw.start_location ?? raw.startLocation),
    initialLeft: Number(item.initial_left_probability ?? item.initialLeft ?? .14),
    unknown: Number(item.unknown_probability ?? item.unknown ?? .04),
    actionWeights: item.action_weights ?? item.actionWeights ?? {},
    tagWeights: item.tag_weights ?? item.tagWeights ?? {},
    conditionWeights: item.condition_weights ?? item.conditionWeights ?? {}
  };
  return { scenario: { startLocation: raw.start_location ?? raw.startLocation, locations, edges: raw.edges, visits }, profile };
}

el("time-range").addEventListener("input", event => el("time-output").value = `${event.target.value}분`);
el("calculate-button").addEventListener("click", () => resetState(true));
el("item-select").addEventListener("change", () => resetState());
el("found-button").addEventListener("click", recordFound);
el("not-found-button").addEventListener("click", recordNotFound);
el("reset-button").addEventListener("click", () => {
  scenario = clone(BASE_SCENARIO);
  el("item-select").value = "charger";
  el("time-range").value = 35;
  el("time-output").value = "35분";
  el("clue-used").checked = true;
  el("clue-rushed").checked = true;
  el("clue-rain").checked = false;
  resetState();
  showToast("예시 데이터를 처음 상태로 되돌렸습니다.");
});
el("load-button").addEventListener("click", () => el("file-input").click());
el("file-input").addEventListener("change", async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const imported = normalizeImported(JSON.parse(await file.text()));
    scenario = imported.scenario;
    PROFILES.imported = imported.profile;
    let option = el("item-select").querySelector('option[value="imported"]');
    if (!option) {
      option = document.createElement("option");
      option.value = "imported";
      el("item-select").appendChild(option);
    }
    option.textContent = imported.profile.name;
    el("item-select").value = "imported";
    resetState();
    showToast(`${file.name} 데이터를 불러왔습니다.`);
  } catch (error) {
    showToast("JSON 구조를 확인해 주세요.");
  }
  event.target.value = "";
});
el("about-button").addEventListener("click", () => el("about-dialog").showModal());
el("close-dialog").addEventListener("click", () => el("about-dialog").close());
el("about-dialog").addEventListener("click", event => {
  if (event.target === el("about-dialog")) el("about-dialog").close();
});

resetState();
