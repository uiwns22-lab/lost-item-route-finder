const BASE_SCENARIO = {
  startLocation: "home",
  locations: [
    { id: "home", name: "집", searchMinutes: 8, clutter: .75, detectionRate: .72, tags: ["생활", "충전", "실내"], x: 75, y: 225 },
    { id: "bus_stop", name: "버스정류장", searchMinutes: 3, clutter: .15, detectionRate: .55, tags: ["이동", "실외"], x: 205, y: 140 },
    { id: "cafe", name: "카페", searchMinutes: 5, clutter: .35, detectionRate: .90, tags: ["공부", "충전", "실내", "테이블"], x: 340, y: 235 },
    { id: "library", name: "도서관", searchMinutes: 7, clutter: .25, detectionRate: .93, tags: ["공부", "충전", "실내", "테이블"], x: 430, y: 85 },
    { id: "classroom", name: "강의실", searchMinutes: 10, clutter: .60, detectionRate: .78, tags: ["수업", "충전", "실내", "의자"], x: 555, y: 190 }
  ],
  edges: [
    ["home", "bus_stop", 3], ["bus_stop", "cafe", 5], ["bus_stop", "library", 7],
    ["cafe", "library", 4], ["library", "classroom", 5], ["cafe", "classroom", 8]
  ],
  visits: [
    { locationId: "home", visitedAt: "2026-11-28T08:10:00+09:00", duration: .8, actions: ["가방에_넣음"], conditions: [] },
    { locationId: "library", visitedAt: "2026-11-28T10:00:00+09:00", duration: 2.2, actions: ["가방에서_꺼냄", "기기_충전"], conditions: [] },
    { locationId: "cafe", visitedAt: "2026-11-28T14:20:00+09:00", duration: 1.1, actions: ["자리_이동"], conditions: [] },
    { locationId: "home", visitedAt: "2026-11-29T07:30:00+09:00", duration: .7, actions: ["가방에_넣음"], conditions: [] },
    { locationId: "cafe", visitedAt: "2026-11-29T08:30:00+09:00", duration: 1.7, actions: ["가방에서_꺼냄", "기기_충전", "자리_이동"], conditions: [] },
    { locationId: "library", visitedAt: "2026-11-29T10:20:00+09:00", duration: 1.7, actions: ["가방에서_꺼냄", "기기_충전"], conditions: [] },
    { locationId: "classroom", visitedAt: "2026-11-29T13:00:00+09:00", duration: 2, actions: ["수업", "급하게_이동"], conditions: [] },
    { locationId: "home", visitedAt: "2026-11-29T16:00:00+09:00", duration: 6, actions: ["가방_정리"], conditions: [] }
  ]
};

const CATEGORY_RULES = [
  {
    id: "umbrella", label: "우산·우비", keywords: ["우산", "양산", "우비"], base: .07,
    clues: [
      clue("rain", "비가 올 때 사용했나요?", "실외·이동 장소의 가능성을 크게 높입니다.", 1.9, ["실외", "이동"], ["비"]),
      clue("opened", "건물에 들어가기 직전 접었나요?", "실내 입구와 직전 이동 장소를 확인합니다.", .9, ["실내", "이동"]),
      clue("entrance", "출입구 우산꽂이에 두었나요?", "실내 장소의 발견 가능성을 높입니다.", .8, ["실내"])
    ]
  },
  {
    id: "electronics", label: "전자기기", keywords: ["충전", "이어폰", "헤드폰", "노트북", "태블릿", "카메라", "마우스", "키보드", "보조배터리", "휴대폰", "usb"], base: .06,
    clues: [
      clue("connected", "기기에 연결하거나 충전했나요?", "콘센트가 있는 장소를 우선 반영합니다.", 1.45, ["충전"], ["기기_충전"]),
      clue("taken", "가방에서 꺼내 사용했나요?", "직접 사용한 장소의 가능성을 높입니다.", 1.15, ["공부", "수업"], ["가방에서_꺼냄"]),
      clue("cable", "책상이나 테이블 위에 놓았나요?", "오래 머문 작업 장소를 확인합니다.", .65, ["테이블", "공부"])
    ]
  },
  {
    id: "document", label: "문서·학용품", keywords: ["책", "노트", "교재", "서류", "파일", "필통", "펜", "과제"], base: .055,
    clues: [
      clue("studied", "읽거나 작성하기 위해 꺼냈나요?", "공부·수업 장소의 가능성을 높입니다.", 1.25, ["공부", "수업"], ["가방에서_꺼냄"]),
      clue("submitted", "수업이나 제출에 사용했나요?", "강의실과 관련 장소를 우선합니다.", 1.0, ["수업"]),
      clue("desk", "책상 위에 펼쳐 두었나요?", "테이블과 의자가 있는 장소를 반영합니다.", .75, ["테이블", "의자"])
    ]
  },
  {
    id: "clothing", label: "의류·착용품", keywords: ["목도리", "장갑", "모자", "외투", "옷", "안경", "액세서리", "신발"], base: .065,
    clues: [
      clue("removed", "실내에서 벗어 두었나요?", "오래 머문 실내 장소를 우선합니다.", 1.05, ["실내"]),
      clue("chair", "의자나 옷걸이에 걸어 두었나요?", "좌석이 있는 장소의 가능성을 높입니다.", .85, ["의자", "공부", "수업"]),
      clue("rushed", "급하게 이동한 순간이 있었나요?", "직전 방문 장소의 가능성을 높입니다.", .8, [], ["급하게_이동", "자리_이동"])
    ]
  },
  {
    id: "small", label: "열쇠·카드·지갑", keywords: ["열쇠", "키", "카드", "지갑", "학생증", "사원증", "신분증", "교통카드"], base: .075,
    clues: [
      clue("handled", "결제·출입·잠금에 사용했나요?", "손에 꺼낸 가능성이 높은 장소를 반영합니다.", 1.1, ["생활", "이동"]),
      clue("pocket", "주머니나 가방 바깥칸에 넣었나요?", "이동 중 떨어졌을 가능성을 높입니다.", .8, ["이동", "실외"]),
      clue("counter", "카운터나 테이블에 올려두었나요?", "카페와 테이블 장소를 확인합니다.", .75, ["테이블"])
    ]
  },
  {
    id: "bottle", label: "물병·텀블러", keywords: ["텀블러", "물병", "컵", "보틀", "음료"], base: .07,
    clues: [
      clue("drank", "음료를 마시기 위해 꺼냈나요?", "공부·수업 중 머문 장소를 반영합니다.", 1.0, ["공부", "수업"]),
      clue("table", "테이블이나 책상 위에 두었나요?", "테이블이 있는 장소를 우선합니다.", .9, ["테이블"]),
      clue("rushed", "마신 뒤 급하게 이동했나요?", "마지막 사용 장소의 가능성을 높입니다.", .8, [], ["급하게_이동", "자리_이동"])
    ]
  },
  {
    id: "general", label: "일반 물건", keywords: [], base: .06,
    clues: [
      clue("used", "방문한 장소에서 직접 사용했나요?", "사용한 것으로 보이는 장소를 우선합니다.", 1.0, ["공부", "수업"], ["가방에서_꺼냄"]),
      clue("bag", "가방에서 꺼낸 기억이 있나요?", "가방을 열었던 장소를 반영합니다.", .85, [], ["가방에서_꺼냄", "가방_정리"]),
      clue("rushed", "급하게 자리를 떠난 적이 있나요?", "직전 방문 장소의 가능성을 높입니다.", .75, [], ["급하게_이동", "자리_이동"])
    ]
  }
];

function clue(id, label, description, weight, tags = [], actions = []) {
  return { id, label, description, weight, tags, actions };
}

const el = id => document.getElementById(id);
const clone = value => JSON.parse(JSON.stringify(value));
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const percent = value => `${(value * 100).toFixed(1)}%`;
const fmtMinutes = value => `${Math.round(value)}분`;
const dateOnly = value => String(value || "").slice(0, 10);

let scenario = clone(BASE_SCENARIO);
let state = {};
let activeCategory = CATEGORY_RULES[1];
let clueAnswers = new Set(["connected", "taken"]);
let toastTimer;
let itemTimer;

function inferCategory(itemName) {
  const normalized = itemName.trim().toLowerCase();
  return CATEGORY_RULES.find(category => category.keywords.some(keyword => normalized.includes(keyword))) || CATEGORY_RULES.at(-1);
}

function locationMap() {
  return Object.fromEntries(scenario.locations.map(location => [location.id, location]));
}

function filteredVisits() {
  const start = el("start-date").value;
  const end = el("end-date").value;
  if (!start || !end || start > end) return [];
  return scenario.visits
    .filter(visit => dateOnly(visit.visitedAt) >= start && dateOnly(visit.visitedAt) <= end)
    .sort((a, b) => new Date(a.visitedAt) - new Date(b.visitedAt));
}

function activeLocationIds() {
  return new Set(filteredVisits().map(visit => visit.locationId));
}

function renderClues(preserve = true) {
  const previous = preserve ? new Set(clueAnswers) : new Set(activeCategory.clues.slice(0, 2).map(item => item.id));
  clueAnswers = new Set(activeCategory.clues.filter(item => previous.has(item.id)).map(item => item.id));
  if (!clueAnswers.size) activeCategory.clues.slice(0, 2).forEach(item => clueAnswers.add(item.id));
  el("item-category").textContent = activeCategory.label;
  const itemName = el("item-input").value.trim() || "물건";
  el("clue-legend").textContent = `${itemName}에 대해 기억나는 단서`;
  el("clue-list").innerHTML = activeCategory.clues.map(item => `
    <label class="check-card">
      <input type="checkbox" data-clue="${item.id}" ${clueAnswers.has(item.id) ? "checked" : ""}>
      <span class="check-box" aria-hidden="true"></span>
      <span><strong>${item.label}</strong><small>${item.description}</small></span>
    </label>`).join("");
  el("clue-list").querySelectorAll("input").forEach(input => input.addEventListener("change", event => {
    if (event.target.checked) clueAnswers.add(event.target.dataset.clue);
    else clueAnswers.delete(event.target.dataset.clue);
  }));
}

function renderVisitPreview() {
  const visits = filteredVisits();
  const locations = locationMap();
  const unique = [...new Set(visits.map(visit => visit.locationId))];
  el("visit-count").textContent = visits.length ? `방문 ${unique.length}곳 · 기록 ${visits.length}개` : "방문 기록 없음";
  el("visit-preview").innerHTML = unique.length
    ? unique.map(id => `<span class="visit-chip">${locations[id]?.name || id}</span>`).join("")
    : `<span class="visit-chip empty">선택한 날짜에 방문 기록이 없습니다</span>`;
}

function clueEvidence(visit, location) {
  return activeCategory.clues.reduce((sum, item) => {
    if (!clueAnswers.has(item.id)) return sum;
    const tagMatch = item.tags.some(tag => location.tags.includes(tag));
    const actionMatch = item.actions.some(action => visit.actions.includes(action));
    return sum + (tagMatch || actionMatch ? item.weight : 0);
  }, 0);
}

function initialDistribution() {
  const visits = filteredVisits();
  const ids = activeLocationIds();
  const locations = locationMap();
  const probabilities = Object.fromEntries(scenario.locations.map(location => [location.id, 0]));
  if (!visits.length) return { probabilities, unknown: 1 };

  const firstId = visits[0].locationId;
  probabilities[firstId] = .14;
  let carried = .82;
  let unknown = .04;
  visits.forEach(visit => {
    const location = locations[visit.locationId];
    if (!location) return;
    let evidence = clueEvidence(visit, location);
    if (visit.actions.includes("가방에서_꺼냄")) evidence += .35;
    if (visit.actions.includes("급하게_이동")) evidence += .45;
    evidence += Math.min(.35, Math.log1p(Math.max(0, visit.duration)) * .15) + location.clutter * .22;
    const base = clamp(activeCategory.base, .001, .95);
    const logit = Math.log(base / (1 - base)) + evidence;
    const drop = clamp(1 / (1 + Math.exp(-logit)), .003, .72);
    const moved = carried * drop;
    probabilities[visit.locationId] += moved;
    carried -= moved;
  });
  unknown += carried;
  Object.keys(probabilities).forEach(id => { if (!ids.has(id)) probabilities[id] = 0; });
  const total = Object.values(probabilities).reduce((sum, value) => sum + value, 0) + unknown;
  Object.keys(probabilities).forEach(id => probabilities[id] /= total);
  return { probabilities, unknown: unknown / total };
}

function graph() {
  const adjacency = Object.fromEntries(scenario.locations.map(location => [location.id, []]));
  scenario.edges.forEach(([a, b, minutes]) => {
    if (!adjacency[a] || !adjacency[b]) return;
    adjacency[a].push([b, Number(minutes)]);
    adjacency[b].push([a, Number(minutes)]);
  });
  return adjacency;
}

function shortestPath(start, end) {
  if (start === end) return { distance: 0, path: [start] };
  const adjacency = graph();
  if (!adjacency[start] || !adjacency[end]) return { distance: Infinity, path: [] };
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
  const candidates = [...activeLocationIds()].filter(id => state.probabilities[id] > 1e-9 && !state.searched.has(id));
  let best = { order: [], reward: -1, elapsed: Infinity };
  function visit(current, remaining, elapsed, reward, order) {
    if (reward > best.reward + 1e-12 || (Math.abs(reward - best.reward) <= 1e-12 && elapsed < best.elapsed)) best = { order: [...order], reward, elapsed };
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
  renderVisitPreview();
  const distribution = initialDistribution();
  const visits = filteredVisits();
  const currentLocation = visits[0]?.locationId || scenario.startLocation;
  state = {
    probabilities: distribution.probabilities, unknown: distribution.unknown,
    currentLocation, searched: new Set(), remaining: Number(el("time-range").value),
    plan: [], expected: 0, planTime: 0, complete: false
  };
  optimizePlan();
  render();
  if (showMessage) showToast(visits.length ? "물건·날짜·단서를 반영해 경로를 계산했습니다." : "선택한 날짜에 방문 기록이 없습니다.");
}

function edgeKey(a, b) { return [a, b].sort().join("|"); }

function renderMap() {
  const map = el("route-map");
  const locations = locationMap();
  const activeIds = activeLocationIds();
  const activeEdges = new Set();
  state.plan.forEach(step => { for (let i = 0; i < step.path.length - 1; i++) activeEdges.add(edgeKey(step.path[i], step.path[i + 1])); });
  const edges = scenario.edges.map(([a, b]) => `<line class="edge${activeEdges.has(edgeKey(a, b)) ? " active" : ""}" x1="${locations[a].x}" y1="${locations[a].y}" x2="${locations[b].x}" y2="${locations[b].y}"></line>`).join("");
  const planIndex = Object.fromEntries(state.plan.map((step, index) => [step.id, index + 1]));
  const nodes = scenario.locations.map(location => {
    const classes = ["node"];
    if (planIndex[location.id]) classes.push("active");
    if (location.id === state.currentLocation && activeIds.has(location.id)) classes.push("current");
    if (state.searched.has(location.id)) classes.push("searched");
    if (!activeIds.has(location.id)) classes.push("inactive");
    const labelY = location.y < 100 ? location.y - 34 : location.y + 48;
    return `<g class="${classes.join(" ")}"><circle cx="${location.x}" cy="${location.y}" r="18"></circle>
      ${planIndex[location.id] ? `<text x="${location.x}" y="${location.y + 5}" style="fill:white">${planIndex[location.id]}</text>` : ""}
      <text x="${location.x}" y="${labelY}">${location.name}</text><text class="node-meta" x="${location.x}" y="${labelY + 16}">탐색 ${location.searchMinutes}분</text></g>`;
  }).join("");
  map.innerHTML = edges + nodes;
  el("route-legend").innerHTML = state.plan.length
    ? state.plan.map((step, index) => `<span class="route-chip ${index === 0 ? "active" : ""}">${index + 1}. ${locations[step.id].name}</span>`).join("")
    : `<span class="route-chip">탐색 가능한 장소 없음</span>`;
}

function renderProbabilities() {
  const locations = locationMap();
  const rows = Object.entries(state.probabilities).filter(([, value]) => value > 0)
    .sort((a, b) => b[1] - a[1]).map(([id, value]) => ({ name: locations[id].name, value }));
  rows.push({ name: "기록 밖 / 가방 속", value: state.unknown, unknown: true });
  el("probability-list").innerHTML = rows.map(row => `<div class="prob-row"><div class="prob-row-head"><span>${row.name}</span><span>${percent(row.value)}</span></div>
    <div class="prob-track"><div class="prob-fill" style="width:${Math.max(1, row.value * 100)}%;${row.unknown ? "background:#9aa4b4" : ""}"></div></div></div>`).join("");
}

function render() {
  const locations = locationMap();
  const visits = filteredVisits();
  el("expected-value").textContent = percent(state.expected);
  el("expected-delta").textContent = state.searched.size ? `${state.searched.size}곳의 결과 반영` : `${el("item-input").value.trim() || "물건"} 단서 기준`;
  el("duration-value").textContent = fmtMinutes(state.planTime);
  el("remaining-value").textContent = `현재 남은 시간 ${fmtMinutes(state.remaining)}`;
  el("place-count").textContent = `${state.plan.length}곳`;
  el("algorithm-label").textContent = state.plan.length <= 12 ? "가지치기 최적해" : "효율 기반 근사해";
  el("result-summary").textContent = visits.length ? `${dateOnly(visits[0].visitedAt)} ~ ${dateOnly(visits.at(-1).visitedAt)} 방문 기록을 반영했습니다.` : "선택한 날짜의 방문 기록이 필요합니다.";
  el("current-location-badge").textContent = `현재 위치 · ${locations[state.currentLocation]?.name || "—"}`;
  const next = state.plan[0];
  if (state.complete) {
    el("next-title").textContent = "탐색을 완료했습니다";
    el("next-detail").textContent = "예시 초기화를 누르면 새 탐색을 시작할 수 있습니다.";
  } else if (next) {
    el("next-title").textContent = `${locations[next.id].name}부터 확인하세요`;
    el("next-detail").textContent = `이동 ${fmtMinutes(next.distance)} + 탐색 ${fmtMinutes(locations[next.id].searchMinutes)} · 현재 위치 가능성 ${percent(state.probabilities[next.id])}`;
  } else {
    el("next-title").textContent = visits.length ? "남은 시간 안에 탐색 가능한 장소가 없습니다" : "날짜 범위 또는 방문 기록을 확인하세요";
    el("next-detail").textContent = visits.length ? "시간을 늘리거나 탐색 조건을 초기화해 보세요." : "방문 기록이 있는 날짜를 선택하거나 JSON 파일을 불러오세요.";
  }
  el("found-button").disabled = !next || state.complete;
  el("not-found-button").disabled = !next || state.complete;
  renderMap();
  renderProbabilities();
}

function recordNotFound() {
  const next = state.plan[0];
  if (!next) return;
  const location = locationMap()[next.id];
  state.remaining = Math.max(0, state.remaining - next.cost);
  state.currentLocation = next.id;
  state.searched.add(next.id);
  state.probabilities[next.id] *= 1 - location.detectionRate;
  const total = Object.values(state.probabilities).reduce((sum, value) => sum + value, 0) + state.unknown;
  Object.keys(state.probabilities).forEach(id => state.probabilities[id] /= total);
  state.unknown /= total;
  optimizePlan(); render();
  showToast(`${location.name}의 미발견 결과로 경로를 다시 계산했습니다.`);
}

function recordFound() {
  const next = state.plan[0];
  if (!next) return;
  const name = locationMap()[next.id].name;
  state.complete = true; render();
  el("next-title").textContent = `${name}에서 ${el("item-input").value.trim() || "물건"}을(를) 찾았습니다!`;
  el("next-detail").textContent = "탐색 결과가 기록되었습니다. 수고하셨어요.";
  showToast("발견 완료! 탐색을 종료합니다.");
}

function showToast(message) {
  clearTimeout(toastTimer);
  el("toast").textContent = message;
  el("toast").classList.add("show");
  toastTimer = setTimeout(() => el("toast").classList.remove("show"), 2800);
}

function makeLocationsFromVisits(visits) {
  const names = [...new Set(visits.map(visit => visit.locationName).filter(Boolean))];
  const locations = names.map((name, index) => ({
    id: `place_${index}`, name, searchMinutes: 6, clutter: .45, detectionRate: .82,
    tags: ["방문", index % 2 ? "실내" : "이동"], x: 75 + (index % 4) * 155, y: 80 + Math.floor(index / 4) * 150
  }));
  const idByName = Object.fromEntries(locations.map(location => [location.name, location.id]));
  const normalized = visits.map(visit => ({ ...visit, locationId: idByName[visit.locationName] }));
  const edges = [];
  for (let i = 0; i < normalized.length - 1; i++) {
    const a = normalized[i].locationId, b = normalized[i + 1].locationId;
    if (a !== b && !edges.some(edge => [edge[0], edge[1]].includes(a) && [edge[0], edge[1]].includes(b))) edges.push([a, b, 8]);
  }
  if (locations.length > 1 && !edges.length) edges.push([locations[0].id, locations[1].id, 8]);
  return { startLocation: locations[0]?.id, locations, edges, visits: normalized };
}

function normalizeTimestamp(value) {
  if (value === undefined || value === null) return "";
  const text = String(value);
  return /^\d{11,}$/.test(text) ? new Date(Number(text)).toISOString() : text;
}

function normalizeImported(raw) {
  if (raw.locations && raw.visits) {
    const locations = raw.locations.map((location, index) => ({
      id: location.id, name: location.name, searchMinutes: Number(location.search_minutes ?? location.searchMinutes ?? 6),
      clutter: Number(location.clutter ?? .5), detectionRate: Number(location.detection_rate ?? location.detectionRate ?? .8),
      tags: location.tags || [], x: location.x ?? 75 + (index % 4) * 155, y: location.y ?? 80 + Math.floor(index / 4) * 150
    }));
    const visits = raw.visits.map(visit => ({
      locationId: visit.location_id ?? visit.locationId,
      visitedAt: visit.arrived_at ?? visit.visitedAt ?? visit.startTime,
      duration: Number(visit.duration ?? (((new Date(visit.departed_at) - new Date(visit.arrived_at)) / 3600000) || 1)),
      actions: visit.actions || [], conditions: visit.conditions || []
    }));
    return { startLocation: raw.start_location ?? raw.startLocation ?? visits[0]?.locationId, locations, edges: raw.edges || [], visits, itemName: raw.item?.name };
  }
  const objects = raw.timelineObjects || [];
  const oldVisits = objects.map(object => object.placeVisit).filter(Boolean).map(visit => ({
    locationName: visit.location?.name || visit.location?.address || "이름 없는 장소",
    visitedAt: normalizeTimestamp(visit.duration?.startTimestamp || visit.duration?.startTimestampMs),
    duration: (visit.duration?.endTimestamp || visit.duration?.endTimestampMs) && (visit.duration?.startTimestamp || visit.duration?.startTimestampMs)
      ? (new Date(normalizeTimestamp(visit.duration.endTimestamp || visit.duration.endTimestampMs)) - new Date(normalizeTimestamp(visit.duration.startTimestamp || visit.duration.startTimestampMs))) / 3600000 : 1,
    actions: [], conditions: []
  }));
  const segments = raw.semanticSegments || [];
  const newVisits = segments.filter(segment => segment.visit).map(segment => ({
    locationName: segment.visit.topCandidate?.placeLocation?.name || segment.visit.topCandidate?.placeLocation?.address || segment.visit.topCandidate?.semanticType || "이름 없는 장소",
    visitedAt: segment.startTime, duration: segment.endTime ? (new Date(segment.endTime) - new Date(segment.startTime)) / 3600000 : 1,
    actions: [], conditions: []
  }));
  const visits = oldVisits.length ? oldVisits : newVisits;
  if (!visits.length) throw new Error("지원하는 방문 기록을 찾지 못했습니다.");
  return makeLocationsFromVisits(visits);
}

function updateDateBounds() {
  const dates = scenario.visits.map(visit => dateOnly(visit.visitedAt)).filter(Boolean).sort();
  if (!dates.length) return;
  el("start-date").min = dates[0]; el("start-date").max = dates.at(-1);
  el("end-date").min = dates[0]; el("end-date").max = dates.at(-1);
  el("start-date").value = dates[0]; el("end-date").value = dates.at(-1);
}

el("time-range").addEventListener("input", event => el("time-output").value = `${event.target.value}분`);
el("item-input").addEventListener("input", () => {
  clearTimeout(itemTimer);
  itemTimer = setTimeout(() => {
    const category = inferCategory(el("item-input").value);
    const changed = category.id !== activeCategory.id;
    activeCategory = category; renderClues(!changed); resetState();
  }, 220);
});
["start-date", "end-date"].forEach(id => el(id).addEventListener("change", () => {
  if (el("start-date").value > el("end-date").value) {
    showToast("시작일은 종료일보다 늦을 수 없습니다."); return;
  }
  resetState(true);
}));
el("calculate-button").addEventListener("click", () => resetState(true));
el("found-button").addEventListener("click", recordFound);
el("not-found-button").addEventListener("click", recordNotFound);
el("reset-button").addEventListener("click", () => {
  scenario = clone(BASE_SCENARIO); el("item-input").value = "USB-C 충전기";
  activeCategory = inferCategory(el("item-input").value); clueAnswers = new Set(["connected", "taken"]);
  el("start-date").value = "2026-11-29"; el("end-date").value = "2026-11-29";
  el("time-range").value = 35; el("time-output").value = "35분";
  renderClues(); resetState(); showToast("예시 데이터를 처음 상태로 되돌렸습니다.");
});
el("timeline-load-button").addEventListener("click", () => el("timeline-file-input").click());
el("timeline-file-input").addEventListener("change", async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const imported = normalizeImported(JSON.parse(await file.text()));
    scenario = imported;
    if (imported.itemName) el("item-input").value = imported.itemName;
    activeCategory = inferCategory(el("item-input").value); renderClues(false); updateDateBounds(); resetState();
    showToast(`${file.name}에서 ${scenario.visits.length}개의 방문 기록을 불러왔습니다.`);
  } catch (error) { showToast(error.message || "JSON 구조를 확인해 주세요."); }
  event.target.value = "";
});
el("about-button").addEventListener("click", () => el("about-dialog").showModal());
el("close-dialog").addEventListener("click", () => el("about-dialog").close());
el("about-dialog").addEventListener("click", event => { if (event.target === el("about-dialog")) el("about-dialog").close(); });

renderClues();
renderVisitPreview();
resetState();
