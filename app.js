const regionsEl = document.getElementById("regions");
const statusEl = document.getElementById("status");
const cardsEl = document.getElementById("cards");

let places = [];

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
  } catch (error) {
    console.error(error);
    statusEl.textContent =
      location.protocol === "file:"
        ? "파일을 직접 열면 장소 목록을 읽을 수 없어요. 로컬 서버로 열어 주세요."
        : "장소 목록을 불러오지 못했어요. data/places.json 을 확인한 뒤 새로고침해 주세요.";
  }
}

start();
