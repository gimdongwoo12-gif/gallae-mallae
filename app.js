const regionsEl = document.getElementById("regions");
const statusEl = document.getElementById("status");
const cardsEl = document.getElementById("cards");

const mapEl = document.getElementById("map");

let places = [];
let map = null;
let markerLayer = null;
const markers = new Map(); // 장소 → 지도 표시

const hasCoords = (place) => Number.isFinite(place.lat) && Number.isFinite(place.lng);

// 지도를 불러오지 못해도(인터넷 없음 등) 카드는 그대로 동작한다
function setupMap() {
  if (!window.L) return;
  mapEl.hidden = false;
  map = L.map(mapEl, { scrollWheelZoom: false });
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
  markerLayer = L.layerGroup().addTo(map);
}

function drawMarkers(list) {
  if (!map) return;
  markerLayer.clearLayers();
  markers.clear();
  const points = [];

  for (const place of list.filter(hasCoords)) {
    const popup = el("div", "popup");
    popup.append(el("span", "popup-kind", place.kind), el("strong", "", place.name), el("p", "", place.desc));
    const marker = L.circleMarker([place.lat, place.lng], { className: "pin", radius: 9, weight: 3 })
      .bindPopup(popup)
      .bindTooltip(el("span", "", place.name), { direction: "top", offset: [0, -8] })
      .addTo(markerLayer);
    markers.set(place, marker);
    points.push([place.lat, place.lng]);
  }

  // 표시할 곳이 없는 지역은 지도를 숨긴다
  mapEl.hidden = points.length === 0;
  if (points.length) {
    map.invalidateSize();
    // 확대 애니메이션이 '지도에서 보기'와 겹치면 확대가 무시되므로 끈다
    map.fitBounds(points, { padding: [32, 32], maxZoom: 14, animate: false });
  }
}

function focusPlace(place) {
  const marker = markers.get(place);
  if (!marker) return;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  mapEl.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" });
  map.setView(marker.getLatLng(), 15, { animate: false });
  marker.openPopup();
}

// 데이터 값은 textContent 로만 넣는다 (파일에 태그가 섞여도 그대로 글자로 보이게)
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function card(place) {
  const item = el("li", "ticket");
  const info = el("div", "info");
  info.append(el("h3", "", place.name), el("p", "", place.desc));

  if (map && hasCoords(place)) {
    const button = el("button", "locate", "지도에서 보기");
    button.type = "button";
    button.setAttribute("aria-label", `${place.name} 지도에서 보기`);
    button.addEventListener("click", () => focusPlace(place));
    info.append(button);
  }

  if (/^https?:\/\//.test(place.source || "")) {
    const link = el("a", "source", "출처 보기");
    link.href = place.source;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.setAttribute("aria-label", `${place.name} 출처 보기 (새 창)`);
    info.append(link);
  }

  item.append(el("span", "kind", place.kind), info);
  return item;
}

function show(region) {
  for (const button of regionsEl.children) {
    button.setAttribute("aria-pressed", String(button.dataset.region === region));
  }
  const found = places.filter((place) => place.region === region);
  statusEl.textContent = found.length
    ? `${region}에서 갈 만한 곳 ${found.length}곳`
    : `${region} 장소는 아직 준비 중이에요. 다른 지역을 골라 보세요.`;
  drawMarkers(found);
  cardsEl.replaceChildren(...found.map(card));
}

async function start() {
  try {
    const response = await fetch("data/places.json", { cache: "no-cache" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    places = data.places;

    for (const region of data.regions) {
      const count = places.filter((place) => place.region === region).length;
      const button = el("button", "region", region);
      button.type = "button";
      button.dataset.region = region;
      button.setAttribute("aria-pressed", "false");
      button.append(el("small", "", count ? `${count}곳` : "준비 중"));
      button.addEventListener("click", () => show(region));
      regionsEl.append(button);
    }
    statusEl.textContent = "지역을 골라 주세요.";
    setupMap();
    drawMarkers(places); // 고르기 전에는 전체 장소를 보여 준다
  } catch (error) {
    console.error(error);
    statusEl.textContent =
      location.protocol === "file:"
        ? "파일을 직접 열면 장소 목록을 읽을 수 없어요. 로컬 서버로 열어 주세요."
        : "장소 목록을 불러오지 못했어요. data/places.json 을 확인한 뒤 새로고침해 주세요.";
  }
}

start();
