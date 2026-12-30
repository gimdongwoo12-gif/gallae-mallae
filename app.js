const regionsEl = document.getElementById("regions");
const statusEl = document.getElementById("status");
const cardsEl = document.getElementById("cards");
const indoorEl = document.getElementById("indoor");

let places = [];
let selected = ""; // 고른 지역
let indoorOnly = false; // 지역을 바꿔도 유지한다
// 데이터 값은 textContent 로만 넣는다 (파일에 태그가 섞여도 그대로 글자로 보이게)
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

const isWebUrl = (url) => /^https?:\/\//.test(url || "");

function externalLink(className, text, url) {
  const link = el(isWebUrl(url) ? "a" : "span", className, text);
  if (isWebUrl(url)) {
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  return link;
}

// image 는 웹 주소이거나 images 폴더의 임시 그림이다
const isImageSrc = (src) => isWebUrl(src) || /^images\/[\w-]+\.svg$/.test(src || "");

// 웹 사진은 저작자·라이선스(photo)와 함께, 직접 그린 그림은 임시 그림이라고 밝혀 보여 준다
function photo(place) {
  const drawing = !isWebUrl(place.image);
  const figure = el("figure", "photo");
  const image = el("img");
  image.alt = drawing ? `${place.name} 임시 그림` : `${place.name} 사진`;
  image.loading = "lazy";
  image.src = place.image;
  image.addEventListener("error", () => figure.remove());

  const credit = el("figcaption", "credit");
  if (drawing) {
    credit.textContent = "임시 그림 (실제 모습이 아니에요)";
  } else {
    credit.append(
      "사진: ",
      externalLink("", place.photo.author || "위키미디어 공용", place.photo.page),
      " · ",
      externalLink("", place.photo.license, place.photo.licenseUrl)
    );
  }
  figure.append(image, credit);
  return figure;
}

const NEARBY_KINDS = ["맛집", "카페", "데이트", "놀거리"];
const MAPS = [
  ["네이버 지도", (query) => `https://map.naver.com/p/search/${encodeURIComponent(query)}`],
  ["구글 지도", (query) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`],
];

// 우도·소금강처럼 다른 곳에도 있을 수 있는 이름은 지역을 붙여 찾는다
const mapQuery = (place) =>
  place.name.includes(place.region) ? place.name : `${place.region} ${place.name}`;

// 가게 목록을 직접 관리하지 않고, 장소 이름으로 지도를 검색해 최신 리뷰를 보게 한다
function around(place) {
  const base = mapQuery(place);
  const box = el("details", "around");
  const summary = el("summary", "", "주변 보기");
  summary.setAttribute("aria-label", `${place.name} 주변 보기`);
  box.append(summary);

  for (const kind of NEARBY_KINDS) {
    const row = el("div", "around-row");
    row.append(el("span", "around-kind", kind));
    for (const [mapName, url] of MAPS) {
      const link = externalLink("map-link", mapName, url(`${base} ${kind}`));
      link.setAttribute("aria-label", `${place.name} 주변 ${kind} ${mapName}에서 보기 (새 창)`);
      row.append(link);
    }
    box.append(row);
  }
  return box;
}

function card(place) {
  const item = el("li", "ticket");
  const info = el("div", "info");
  info.append(el("h3", "", place.name), el("p", "", place.desc));

  if (isWebUrl(place.source)) {
    const link = externalLink("source", "출처 보기", place.source);
    link.setAttribute("aria-label", `${place.name} 출처 보기 (새 창)`);
    info.append(link);
  }

  // 장소 자체를 네이버 지도에서 열면 거기서 바로 길찾기를 할 수 있다
  const [mapName, mapUrl] = MAPS[0];
  const visit = externalLink("source", `${mapName}에서 위치 보기`, mapUrl(mapQuery(place)));
  visit.setAttribute("aria-label", `${place.name} ${mapName}에서 위치 보기 (새 창)`);
  info.append(visit);

  // 웹 사진은 라이선스 정보가 있을 때만 보여 준다
  if (isImageSrc(place.image) && (!isWebUrl(place.image) || place.photo?.license)) {
    item.append(photo(place));
  }
  item.append(el("span", "kind", place.kind), info, around(place));
  return item;
}

function statusText(region, total, shown) {
  if (!total) return `${region} 장소는 아직 준비 중이에요. 다른 지역을 골라 보세요.`;
  if (!shown) return `${region}에는 실내 장소가 아직 없어요. 버튼을 다시 누르면 전체가 보여요.`;
  return indoorOnly
    ? `${region}에서 갈 만한 실내 장소 ${shown}곳`
    : `${region}에서 갈 만한 곳 ${shown}곳`;
}

function show(region) {
  selected = region;
  for (const button of regionsEl.children) {
    button.setAttribute("aria-pressed", String(button.dataset.region === region));
  }
  const all = places.filter((place) => place.region === region);
  // indoor 값이 없는 장소는 실내로 치지 않는다
  const found = indoorOnly ? all.filter((place) => place.indoor === true) : all;
  indoorEl.hidden = all.length === 0;
  indoorEl.textContent = `실내만 보기 (${all.filter((place) => place.indoor === true).length}곳)`;
  indoorEl.setAttribute("aria-pressed", String(indoorOnly));
  statusEl.textContent = statusText(region, all.length, found.length);
  cardsEl.replaceChildren(...found.map(card));
}

indoorEl.addEventListener("click", () => {
  indoorOnly = !indoorOnly;
  show(selected);
});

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
  } catch (error) {
    console.error(error);
    statusEl.textContent =
      location.protocol === "file:"
        ? "파일을 직접 열면 장소 목록을 읽을 수 없어요. 로컬 서버로 열어 주세요."
        : "장소 목록을 불러오지 못했어요. data/places.json 을 확인한 뒤 새로고침해 주세요.";
  }
}

start();
