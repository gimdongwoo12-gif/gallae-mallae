# 갈래말래

어디갈래요? 지역을 고르면 갈 만한 곳을 카드로 보여 주는 작은 웹 앱입니다.

## 기능

- 서울, 부산, 강릉, 수원, 제주 중에서 지역 고르기
- 하트(♡)로 가고 싶은 곳 표시 (이 브라우저에 저장)
- 하트한 장소가 있는 지역은 맛집·카페·팝업 추천 표시 (`until` 날짜가 지난 항목은 숨김)
- "실내만 보기"로 실내 장소만 추려 보기 (지역을 바꿔도 유지)
- 장소마다 이름, 한 줄 설명, 종류 표시
- 공개 라이선스 사진과 저작자·라이선스 표시 (사진이 없는 곳은 임시 그림)
- "출처 보기"를 누르면 새 창에서 출처 페이지 열기

## 실행 방법

Python 3이 설치되어 있어야 합니다. 이 폴더에서 아래 명령을 실행합니다.

```powershell
python -m http.server 8770 --bind 127.0.0.1
```

브라우저에서 <http://127.0.0.1:8770> 를 엽니다. 끝낼 때는 터미널에서 `Ctrl+C`를 누릅니다.

`index.html`을 더블클릭해서 열면 장소 목록을 읽지 못하므로 꼭 위처럼 서버로 열어야 합니다.

## 파일 구성

| 파일 | 내용 |
|---|---|
| `index.html` | 화면 구조 |
| `style.css` | 모양 |
| `app.js` | 지역·실내 고르기와 카드 표시 |
| `data/places.json` | 지역 목록과 장소 데이터 |
| `data/nearby.json` | 맛집·카페·특별한 곳 추천 데이터 |

## 장소 추가하기

`data/places.json`의 `places`에 아래 모양으로 한 줄을 넣습니다.

```json
{ "region": "서울", "name": "경복궁", "desc": "조선 왕조의 으뜸 궁궐", "kind": "궁궐", "indoor": false, "source": "https://..." }
```

- `region`은 `regions` 목록에 있는 이름과 똑같이 씁니다.
- `indoor`가 `true`인 장소만 "실내만 보기"에 나옵니다.
- `source`가 `http://`나 `https://`로 시작할 때만 "출처 보기"가 보입니다.

## 사진

장소의 `image`에는 이미지 주소를 넣습니다. 파일은 저장소에 받지 않습니다. 쓸 만한 사진이 없으면 `images/` 폴더의 SVG 임시 그림 경로를 넣습니다.

웹 사진은 [위키미디어 공용](https://commons.wikimedia.org)에서 불러오며, 카드에 맞게 잘라서 보여 줍니다. 저작자와 라이선스(`photo`)가 있어야 사진이 보입니다.

```json
"image": "https://...", "photo": { "author": "저작자", "license": "CC BY-SA 4.0", "licenseUrl": "https://...", "page": "https://..." }
```

## 데이터 검사

PR 을 올리면 GitHub Actions 가 `data/places.json` 의 `region`·`name`·`desc`·`indoor`·`image` 를 검사합니다. 이미지 주소는 실제로 열어 보고, 서로 다른 장소가 같은 `image` 를 쓰면 실패합니다. 직접 돌리려면:

```powershell
python scripts/check_places.py
```

## 글꼴

화면 글꼴은 Google Fonts의 [Hi Melody](https://fonts.google.com/specimen/Hi+Melody)(SIL Open Font License)를 불러와 씁니다. 인터넷 연결이 없으면 기기의 기본 글꼴로 보입니다.
