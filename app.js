const regionsEl = document.getElementById("regions");
const statusEl = document.getElementById("status");
const cardsEl = document.getElementById("cards");
const indoorEl = document.getElementById("indoor");
const nearbyEl = document.getElementById("nearby");

let places = [];
let selected = ""; // 고른 지역
let indoorOnly = false; // 지역을 바꿔도 유지한다
let nearby = [];

// 하트는 이 브라우저에만 저장한다. 저장소를 못 쓰면 새로고침 전까지만 남는다
const HEARTS_KEY = "gallae-hearts";
const hearts = new Set(loadHearts());

function loadHearts() {
  try {
    const saved = JSON.parse(localStorage.getItem(HEARTS_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveHearts() {
  try {
    localStorage.setItem(HEARTS_KEY, JSON.stringify([...hearts]));
  } catch (error) {
    console.warn(error);
  }
}

const heartKey = (place) => `${place.region}/${place.name}`;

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

function heartButton(place) {
  const button = el("button", "heart");
  button.type = "button";
  button.setAttribute("aria-label", `${place.name} 가고 싶은 곳`);
  const draw = () => {
    const on = hearts.has(heartKey(place));
    button.textContent = on ? "♥" : "♡";
    button.setAttribute("aria-pressed", String(on));
  };
  button.addEventListener("click", () => {
    const key = heartKey(place);
    if (!hearts.delete(key)) hearts.add(key);
    saveHearts();
    draw();
    showNearby();
  });
  draw();
  return button;
}

// 오늘 날짜 (기기 시간 기준, YYYY-MM-DD)
function today() {
  const now = new Date();
  const two = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

function nearbyItem(item) {
  const row = el("li", "pick");
  row.append(el("span", "pick-type", item.type), el("h3", "", item.name), el("p", "", item.desc));
  if (item.until) {
    const [, month, day] = item.until.split("-").map(Number);
    row.append(el("p", "until", `${month}월 ${day}일까지`));
  }
  if (isWebUrl(item.source)) {
    const link = externalLink("source", "출처 보기", item.source);
    link.setAttribute("aria-label", `${item.name} 출처 보기 (새 창)`);
    row.append(link);
  }
  return row;
}

// 고른 지역에 하트한 장소가 있으면 같은 지역의 맛집·카페·특별한 곳을 보여 준다
function showNearby() {
  const liked = places.filter((place) => place.region === selected && hearts.has(heartKey(place)));
  const items = nearby.filter(
    (item) => item.region === selected && (!item.until || item.until >= today())
  );
  nearbyEl.hidden = !liked.length || !items.length;
  if (nearbyEl.hidden) {
    nearbyEl.replaceChildren();
    return;
  }
  const names = liked.length > 1 ? `${liked[0].name} 외 ${liked.length - 1}곳` : liked[0].name;
  const title = el("h2", "status", `♥ ${names}에 간다면, ${selected}의 이런 곳도`);
  title.id = "nearby-title";
  const list = el("ul", "cards");
  list.append(...items.map(nearbyItem));
  nearbyEl.replaceChildren(title, el("p", "note", "영업 여부와 시간은 방문 전에 확인해 주세요."), list);
}

function card(place) {
  const item = el("li", "ticket");
  const info = el("div", "info");
  const head = el("div", "head");
  head.append(el("h3", "", place.name), heartButton(place));
  info.append(head, el("p", "", place.desc));

  if (isWebUrl(place.source)) {
    const link = externalLink("source", "출처 보기", place.source);
    link.setAttribute("aria-label", `${place.name} 출처 보기 (새 창)`);
    info.append(link);
  }

  // 웹 사진은 라이선스 정보가 있을 때만 보여 준다
  if (isImageSrc(place.image) && (!isWebUrl(place.image) || place.photo?.license)) {
    item.append(photo(place));
  }
  item.append(el("span", "kind", place.kind), info);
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
  showNearby();
}

indoorEl.addEventListener("click", () => {
  indoorOnly = !indoorOnly;
  show(selected);
});

// 추천 목록을 못 읽어도 장소 목록은 그대로 보여 준다
async function loadNearby() {
  try {
    const response = await fetch("data/nearby.json", { cache: "no-cache" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return (await response.json()).items;
  } catch (error) {
    console.warn(error);
    return [];
  }
}

async function start() {
  try {
    const response = await fetch("data/places.json", { cache: "no-cache" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    places = data.places;
    nearby = await loadNearby();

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
