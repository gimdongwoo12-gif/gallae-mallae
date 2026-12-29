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

// 사진은 저작자·라이선스 표시와 항상 함께 보여 준다
function photo(place) {
  const figure = el("figure", "photo");
  const image = el("img");
  image.alt = `${place.name} 사진`;
  image.loading = "lazy";
  image.src = place.photo.url;
  image.addEventListener("error", () => figure.remove());

  const credit = el("figcaption", "credit");
  credit.append(
    "사진: ",
    externalLink("", place.photo.author || "위키미디어 공용", place.photo.page),
    " · ",
    externalLink("", place.photo.license, place.photo.licenseUrl)
  );
  figure.append(image, credit);
  return figure;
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

  if (isWebUrl(place.photo?.url) && place.photo.license) item.append(photo(place));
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
