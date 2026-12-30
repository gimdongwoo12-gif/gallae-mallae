"""data/places.json 검사. 사용법: python scripts/check_places.py [places.json 경로]"""
import json
import pathlib
import sys
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parent.parent
USER_AGENT = "gallae-mallae-data-check/1.0"
TRIES = 5
PAUSE = 1.0  # 이미지 서버에 몰아서 요청하지 않는다


def is_image_bytes(head):
    return (
        head.startswith((b"\xff\xd8\xff", b"\x89PNG\r\n\x1a\n", b"GIF87a", b"GIF89a"))
        or (head[:4] == b"RIFF" and head[8:12] == b"WEBP")
    )


def check_url(url):
    """문제가 있으면 이유를, 이미지로 열리면 None 을 돌려준다."""
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    for attempt in range(1, TRIES + 1):
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                kind = response.headers.get_content_type()
                head = response.read(16)
            if not kind.startswith("image/") or not is_image_bytes(head):
                return f"이미지가 아닙니다 (Content-Type: {kind})"
            return None
        except urllib.error.HTTPError as error:
            if error.code != 429 and error.code < 500:
                return f"열리지 않습니다 (HTTP {error.code})"
            reason = f"HTTP {error.code}"
            wait = error.headers.get("Retry-After", "")
            wait = min(int(wait), 120) if wait.isdigit() else 10 * attempt
        except (urllib.error.URLError, TimeoutError, ConnectionError) as error:
            reason = str(getattr(error, "reason", error))
            wait = 10 * attempt
        if attempt < TRIES:
            print(f"다시 시도 {attempt}/{TRIES - 1}: {reason}, {wait}초 뒤: {url}", flush=True)
            time.sleep(wait)
    return f"{TRIES}번 시도했지만 확인하지 못했습니다 ({reason}). 일시적일 수 있으니 다시 실행해 보세요"


def check_file(path):
    """저장소 안의 SVG 임시 그림 검사"""
    target = (ROOT / path).resolve()
    if not target.is_relative_to(ROOT / "images") or target.suffix != ".svg":
        return "웹 주소(https://)나 images/ 폴더의 SVG 경로여야 합니다"
    if not target.is_file():
        return "파일이 없습니다"
    try:
        tag = ET.parse(target).getroot().tag
    except ET.ParseError as error:
        return f"SVG 를 읽을 수 없습니다 ({error})"
    return None if tag == "{http://www.w3.org/2000/svg}svg" else "SVG 파일이 아닙니다"


def check(places):
    problems = []
    used = {}  # image 주소 -> 처음 쓴 장소
    for number, place in enumerate(places, 1):
        label = place.get("name") or f"{number}번째 장소"
        for key in ("region", "name", "desc"):
            value = place.get(key)
            if not isinstance(value, str) or not value.strip():
                problems.append(f"{label}: {key} 가 없습니다")
        if not isinstance(place.get("indoor"), bool):
            problems.append(f"{label}: indoor 는 true 나 false 여야 합니다 (지금: {place.get('indoor')!r})")

        image = place.get("image")
        if not isinstance(image, str) or not image:
            problems.append(f"{label}: image 가 없습니다")
            continue
        if image in used:
            problems.append(f"{label}: image 주소가 {used[image]} 과(와) 같습니다: {image}")
            continue
        used[image] = label
        if image.startswith(("https://", "http://")):
            reason = check_url(image)
            time.sleep(PAUSE)
        else:
            reason = check_file(image)
        if reason:
            problems.append(f"{label}: image {reason}: {image}")
    return problems


def main():
    path = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "data" / "places.json"
    try:
        places = json.loads(path.read_text(encoding="utf-8"))["places"]
        assert places and all(isinstance(place, dict) for place in places)
    except (OSError, ValueError, KeyError, TypeError, AssertionError) as error:
        print(f"::error::{path.name} 에서 장소 목록을 읽을 수 없습니다: {error!r}")
        return 1
    problems = check(places)
    for problem in problems:
        print(f"::error::{problem}")
    print(f"장소 {len(places)}곳 검사, 문제 {len(problems)}건")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
