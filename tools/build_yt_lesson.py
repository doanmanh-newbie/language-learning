#!/usr/bin/env python3
"""
HánFlash — Script bán tự động lấy / chuyển phụ đề YouTube (SRT/VTT/JSON3)
thành bài nghe chép chuẩn JSON cho zh/data/yt-lessons.json.

Quy tắc chia tập theo bản chốt:
  - HSK 1–2: cắt ngắn 10–20 câu/tập (mặc định 16 câu, gộp phần dư < 8 câu vào tập cuối).
  - HSK 3+ : giữ độ dài linh hoạt theo video gốc (hoặc truyền --max-lines để tự cắt).

Ví dụ sử dụng:
  1. Từ link YouTube (cần yt-dlp):
     python tools/build_yt_lesson.py --url "https://www.youtube.com/watch?v=rbLlUXT72C4" ^
       --id yt-hsk1-myhome --lv "HSK 1" --subtopic daily ^
       --title "Nhà của tôi (我的家)" --merge zh/data/yt-lessons.json

  2. Từ file phụ đề .srt/.vtt cục bộ (không cần mạng):
     python tools/build_yt_lesson.py --srt clip.srt --video-id rbLlUXT72C4 ^
       --id yt-hsk1-myhome --lv "HSK 1" --title "Nhà của tôi" --out out.json

  3. Chạy hàng loạt từ file danh sách manifest JSON:
     python tools/build_yt_lesson.py --batch manifest.json --merge zh/data/yt-lessons.json
"""

from __future__ import annotations

import argparse
import html
import json
import math
import re
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
HSK_PATH = ROOT / "zh" / "data" / "hsk.json"
CHARS_PATH = ROOT / "zh" / "data" / "chars.json"
DEFAULT_YT_JSON = ROOT / "zh" / "data" / "yt-lessons.json"

HAN_RE = re.compile(r"[\u3400-\u9fff]")
TIME_RE = re.compile(r"(?:(\d+):)?(\d+):(\d+)[,.](\d+)")
TAG_RE = re.compile(r"<[^>]+>")
YT_ID_RE = re.compile(
    r"(?:youtube\.com/watch\?v=|youtu\.be/|youtube\.com/shorts/|youtube\.com/embed/)([A-Za-z0-9_-]{11})"
)
TRAD_TO_SIMP_WARN_NOTE = "Cần soát lại dịch Việt (vi), câu hỏi (qs) và chữ phồn/giản thể nếu có."

# Chuyển một số từ/chữ chỉ dùng trong phụ đề phồn thể sang giản thể? Giữ an toàn: chỉ làm sạch khoảng trắng & ký tự thừa.
NOISE_LINE_RE = re.compile(r"^(\[.*\]|\(.*\)|（.*）|♪+|♫+|music|applause|subtitles?\s+by.*)$", re.I)


def load_lexicon() -> tuple[dict[str, str], dict[str, str], int]:
    words: dict[str, str] = {}
    chars: dict[str, str] = {}
    max_len = 4
    if HSK_PATH.exists():
        data = json.loads(HSK_PATH.read_text(encoding="utf-8"))
        for row in data.get("words", []):
            if len(row) >= 2 and row[0]:
                hz, py = str(row[0]), str(row[1])
                if hz not in words:
                    words[hz] = py
                if len(hz) > max_len and len(hz) <= 6:
                    max_len = len(hz)
    if CHARS_PATH.exists():
        data = json.loads(CHARS_PATH.read_text(encoding="utf-8"))
        for ch, row in data.get("chars", {}).items():
            if row and isinstance(row, list) and row[0]:
                chars[ch] = str(row[0])
    return words, chars, min(max_len, 4)


def parse_time_sec(text: str) -> float:
    m = TIME_RE.search(text.strip())
    if not m:
        return 0.0
    h = int(m.group(1) or 0)
    mi = int(m.group(2))
    s = int(m.group(3))
    ms = int(m.group(4).ljust(3, "0")[:3])
    return round(h * 3600 + mi * 60 + s + ms / 1000.0, 2)


def clean_caption_text(raw: str) -> str:
    txt = html.unescape(raw or "")
    txt = TAG_RE.sub("", txt)
    txt = txt.replace("\u200b", "").replace("\ufeff", "").replace("\xa0", " ")
    txt = re.sub(r"\s+", " ", txt).strip()
    return txt


def keep_chinese_line(lines: list[str]) -> str:
    """Ưu tiên dòng có chữ Hán; loại bỏ dòng chú thích âm nhạc/tiếng Anh kèm theo."""
    cleaned = [clean_caption_text(x) for x in lines]
    cleaned = [x for x in cleaned if x and not x.upper().startswith("WEBVTT") and not NOISE_LINE_RE.match(x)]
    han_lines = [x for x in cleaned if HAN_RE.search(x)]
    if not han_lines:
        return ""
    # Nếu có nhiều dòng Hán cùng block (ví dụ sub 2 dòng), ghép lại bằng khoảng trắng mỏng/không dấu
    joined = "".join(han_lines) if len(han_lines) > 1 and all(HAN_RE.search(x) for x in han_lines) else han_lines[0]
    # Bỏ chú thích trong ngoặc nếu nguyên dòng vẫn chứa nhiều chữ Hán
    joined = re.sub(r"\s*[\(\[（](?:music|applause|laughter|tiếng nhạc|nhạc)[\)\]）]\s*", "", joined, flags=re.I)
    return joined.strip()


def parse_srt_or_vtt(text: str) -> list[dict[str, Any]]:
    raw = text.replace("\r\n", "\n").replace("\r", "\n").strip()
    blocks = re.split(r"\n{2,}", raw)
    out: list[dict[str, Any]] = []
    for block in blocks:
        ls = [x.strip() for x in block.split("\n") if x.strip()]
        t_idx = next((i for i, l in enumerate(ls) if "-->" in l), -1)
        if t_idx < 0:
            continue
        t_parts = ls[t_idx].split("-->")
        start = parse_time_sec(t_parts[0])
        end = parse_time_sec(t_parts[1].split()[0])
        zh = keep_chinese_line(ls[t_idx + 1 :])
        if not zh or end <= start:
            continue
        if len(HAN_RE.findall(zh)) == 0:
            continue
        # Loại trùng cuộn (auto-caption hay lặp dòng trước)
        if out and out[-1]["zh"] == zh:
            out[-1]["end"] = max(out[-1]["end"], end)
            continue
        if out and zh.startswith(out[-1]["zh"]) and (end - out[-1]["start"]) <= 9.0:
            out[-1]["zh"] = zh
            out[-1]["end"] = end
            continue
        if out and out[-1]["zh"].endswith(zh) and (end - out[-1]["end"]) <= 2.5:
            out[-1]["end"] = max(out[-1]["end"], end)
            continue
        out.append({"start": start, "end": end, "zh": zh})
    return out


def parse_json3(data: dict[str, Any]) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    for ev in data.get("events", []):
        segs = ev.get("segs")
        if not segs:
            continue
        raw = "".join(str(s.get("utf8", "")) for s in segs)
        zh = keep_chinese_line(raw.split("\n"))
        if not zh or not HAN_RE.search(zh):
            continue
        start = round(float(ev.get("tStartMs", 0)) / 1000.0, 2)
        dur = float(ev.get("dDurationMs", 0)) / 1000.0
        end = round(start + max(dur, 1.0), 2)
        if out and out[-1]["zh"] == zh:
            out[-1]["end"] = max(out[-1]["end"], end)
            continue
        out.append({"start": start, "end": end, "zh": zh})
    return out


def merge_short_cues(cues: list[dict[str, Any]], min_chars: int = 4, max_chars: int = 34, max_gap: float = 1.6) -> list[dict[str, Any]]:
    """Gộp các mảnh phụ đề quá vụn (1–3 chữ) thành câu dễ nghe chép hơn."""
    if not cues:
        return []
    cues = sorted(cues, key=lambda c: (c["start"], c["end"]))
    merged: list[dict[str, Any]] = []
    for cue in cues:
        zh = cue["zh"].strip()
        if not zh:
            continue
        if not merged:
            merged.append({"start": cue["start"], "end": cue["end"], "zh": zh})
            continue
        prev = merged[-1]
        prev_han = len(HAN_RE.findall(prev["zh"]))
        cur_han = len(HAN_RE.findall(zh))
        gap = cue["start"] - prev["end"]
        prev_ends_sent = prev["zh"][-1] in "。？！?!"
        should_merge = (
            gap <= max_gap
            and (prev_han + cur_han) <= max_chars
            and (prev_han < min_chars or cur_han < min_chars or (not prev_ends_sent and (cue["end"] - prev["start"]) <= 7.5))
        )
        if should_merge:
            sep = "" if (prev["zh"][-1] in "，。？！、；：,;:" or zh[0] in "，。？！、；：,;:") else "，"
            if len(HAN_RE.findall(prev["zh"])) <= 2:
                sep = ""
            prev["zh"] = f"{prev['zh']}{sep}{zh}"
            prev["end"] = max(prev["end"], cue["end"])
        else:
            merged.append({"start": cue["start"], "end": cue["end"], "zh": zh})
    # Làm tròn timestamp và bảo đảm không chồng lấn start/end
    for i, item in enumerate(merged):
        item["start"] = round(max(0.0, item["start"]), 2)
        item["end"] = round(max(item["start"] + 0.8, item["end"]), 2)
        if i > 0 and item["start"] < merged[i - 1]["end"]:
            mid = round((item["start"] + merged[i - 1]["end"]) / 2.0, 2)
            if mid > merged[i - 1]["start"] + 0.5:
                merged[i - 1]["end"] = mid
                item["start"] = mid
    return merged


def auto_segment(zh: str, words: dict[str, str], max_len: int = 4) -> list[str]:
    out: list[str] = []
    i = 0
    n = len(zh)
    while i < n:
        ch = zh[i]
        if not HAN_RE.match(ch):
            out.append(ch)
            i += 1
            continue
        hit = ""
        for length in range(min(max_len, n - i), 1, -1):
            sub = zh[i : i + length]
            if sub in words:
                hit = sub
                break
        if hit:
            out.append(hit)
            i += len(hit)
        else:
            out.append(ch)
            i += 1
    return out


def auto_pinyin(segs: list[str], words: dict[str, str], chars: dict[str, str]) -> tuple[str, list[str]]:
    parts: list[str] = []
    missing: list[str] = []
    for seg in segs:
        if not HAN_RE.search(seg):
            mapped = {"，": ", ", "。": ". ", "？": "? ", "！": "! ", "、": ", ", "；": "; ", "：": ": "}.get(seg, seg)
            if parts and mapped.startswith((",", ".", "?", "!", ";", ":")):
                parts[-1] = parts[-1].rstrip() + mapped
            else:
                parts.append(mapped)
            continue
        if seg in words:
            parts.append(words[seg] + " ")
        else:
            tok_py = []
            for ch in seg:
                if ch in chars:
                    tok_py.append(chars[ch])
                else:
                    tok_py.append(ch)
                    missing.append(ch)
            parts.append(" ".join(tok_py) + " ")
    py = re.sub(r"\s+", " ", "".join(parts)).strip()
    if py:
        py = py[0].upper() + py[1:]
    return py, missing


def split_episodes(lines: list[dict[str, Any]], lv: str, max_lines: int | None, min_lines: int = 10) -> list[list[dict[str, Any]]]:
    is_beginner = bool(re.search(r"HSK\s*[12](?!\d)", lv, re.I))
    if max_lines is None:
        if not is_beginner:
            return [lines] if lines else []
        max_lines = 16
    if max_lines <= 0 or len(lines) <= max_lines + (4 if is_beginner else 0):
        return [lines] if lines else []
    if is_beginner and len(lines) <= 20:
        return [lines]
    chunks: list[list[dict[str, Any]]] = []
    for i in range(0, len(lines), max_lines):
        chunks.append(lines[i : i + max_lines])
    # Nếu tập cuối quá ngắn (< min_lines - 2), gộp vào tập trước (vẫn giữ hợp lý <= 20 với HSK 1-2 nếu có thể)
    if len(chunks) >= 2 and len(chunks[-1]) < min_lines:
        if len(chunks[-2]) + len(chunks[-1]) <= 20:
            chunks[-2].extend(chunks[-1])
            chunks.pop()
        else:
            combo = chunks[-2] + chunks[-1]
            half = len(combo) // 2
            chunks[-2] = combo[:half]
            chunks[-1] = combo[half:]
    return chunks


def extract_video_id(url_or_id: str) -> str:
    s = (url_or_id or "").strip()
    if re.fullmatch(r"[A-Za-z0-9_-]{11}", s):
        return s
    m = YT_ID_RE.search(s)
    return m.group(1) if m else ""


def fetch_yt_subtitles(url: str, sub_langs: str = "zh-Hans,zh-CN,zh,zh-Hant") -> tuple[dict[str, Any], list[dict[str, Any]], str]:
    with tempfile.TemporaryDirectory(prefix="hf_yt_") as tmp:
        tmp_path = Path(tmp)
        info_cmd = [sys.executable, "-m", "yt_dlp", "--dump-json", "--skip-download", url]
        info_res = subprocess.run(info_cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
        if info_res.returncode != 0:
            raise RuntimeError(f"yt-dlp metadata failed:\n{info_res.stderr.strip()[:500]}")
        meta = json.loads(info_res.stdout.splitlines()[0])

        out_tpl = str(tmp_path / "%(id)s.%(ext)s")
        sub_cmd = [
            sys.executable, "-m", "yt_dlp",
            "--skip-download",
            "--write-subs", "--write-auto-subs",
            "--sub-langs", sub_langs,
            "--sub-format", "json3/srt/vtt/best",
            "-o", out_tpl,
            url,
        ]
        subprocess.run(sub_cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
        files = sorted(tmp_path.glob(f"{meta['id']}*.json3")) + sorted(tmp_path.glob(f"{meta['id']}*.srt")) + sorted(tmp_path.glob(f"{meta['id']}*.vtt"))
        if not files:
            raise RuntimeError(f"Không tìm thấy phụ đề ({sub_langs}) cho video {meta['id']}.")
        # Ưu tiên phụ đề tiếng Trung giản thể
        def score_file(p: Path) -> int:
            n = p.name.lower()
            s = 0
            if "zh-hans" in n or "zh-cn" in n:
                s += 100
            elif ".zh." in n or "zh-" in n:
                s += 50
            if "hant" in n or "zh-tw" in n or "zh-hk" in n:
                s -= 20
            if p.suffix == ".json3":
                s += 10
            elif p.suffix == ".srt":
                s += 8
            return s

        chosen = max(files, key=score_file)
        if chosen.suffix == ".json3":
            cues = parse_json3(json.loads(chosen.read_text(encoding="utf-8")))
        else:
            cues = parse_srt_or_vtt(chosen.read_text(encoding="utf-8"))
        return meta, cues, chosen.name


def build_lessons(
    *,
    base_id: str,
    lv: str,
    subtopic: str,
    title: str,
    zh_title: str,
    summary: str,
    video_id: str,
    dur: float,
    cues: list[dict[str, Any]],
    words: dict[str, str],
    chars: dict[str, str],
    max_lines: int | None = None,
    min_lines: int = 10,
    start_sec: float | None = None,
    end_sec: float | None = None,
    src_label: str = "YouTube",
    merge_cues: bool = True,
) -> tuple[list[dict[str, Any]], list[str]]:
    filtered = [
        c for c in cues
        if (start_sec is None or c["end"] >= start_sec) and (end_sec is None or c["start"] <= end_sec)
    ]
    if merge_cues:
        filtered = merge_short_cues(filtered)
    else:
        filtered = sorted(filtered, key=lambda c: (c["start"], c["end"]))
    enriched: list[dict[str, Any]] = []
    missing_chars: list[str] = []
    for c in filtered:
        segs = auto_segment(c["zh"], words)
        py, miss = auto_pinyin(segs, words, chars)
        missing_chars.extend(miss)
        enriched.append({
            "start": round(c["start"], 2),
            "end": round(c["end"], 2),
            "zh": c["zh"],
            "py": py,
            "vi": "",
            "segs": segs,
        })
    episodes = split_episodes(enriched, lv, max_lines=max_lines, min_lines=min_lines)
    total_ep = len(episodes)
    lessons: list[dict[str, Any]] = []
    for idx, ep_lines in enumerate(episodes, start=1):
        p_start = ep_lines[0]["start"]
        p_end = ep_lines[-1]["end"]
        lid = base_id if total_ep == 1 else f"{base_id}-p{idx}"
        ep_title = title if total_ep == 1 else f"{title} (Phần {idx}/{total_ep})"
        ep_src = src_label if total_ep == 1 else f"{src_label} · Phần {idx}/{total_ep}"
        mins = max(1, math.ceil((p_end - p_start) / 60.0))
        lessons.append({
            "id": lid,
            "lv": lv,
            "section": "youtube",
            "subtopic": subtopic,
            "topic": "youtube",
            "src": ep_src,
            "title": ep_title,
            "zhTitle": zh_title,
            "summary": summary or f"Luyện nghe chép {len(ep_lines)} câu ngắn từ video gốc ({lv}).",
            "mins": mins,
            "video": {
                "kind": "yt",
                "id": video_id,
                "url": f"https://www.youtube.com/watch?v={video_id}",
                "embed": f"https://www.youtube.com/embed/{video_id}?rel=0",
                "partStart": round(p_start, 1),
                "partEnd": round(p_end, 1),
                "dur": int(round(dur or p_end)),
            },
            "lines": ep_lines,
            "qs": [],
        })
    return lessons, sorted(set(missing_chars))


def validate_lesson(lesson: dict[str, Any]) -> list[str]:
    errs: list[str] = []
    for key in ("id", "lv", "section", "title", "video", "lines"):
        if key not in lesson:
            errs.append(f"Thiếu khóa bắt buộc: {key}")
    v = lesson.get("video") or {}
    if not v.get("id"):
        errs.append("Thiếu video.id")
    lines = lesson.get("lines") or []
    if not lines:
        errs.append("Bài không có câu thoại (lines rỗng)")
    for i, ln in enumerate(lines):
        if not ln.get("zh") or not isinstance(ln.get("start"), (int, float)) or not isinstance(ln.get("end"), (int, float)):
            errs.append(f"Câu #{i + 1} sai định dạng start/end/zh")
        elif i > 0 and ln["start"] < lines[i - 1]["start"]:
            errs.append(f"Câu #{i + 1} timestamp bị lùi ({ln['start']} < {lines[i - 1]['start']})")
    if v.get("partEnd", 0) < v.get("partStart", 0):
        errs.append("video.partEnd < video.partStart")
    return errs


def merge_into_file(path: Path, new_lessons: list[dict[str, Any]]) -> None:
    existing = json.loads(path.read_text(encoding="utf-8")) if path.exists() else []
    by_id = {x["id"]: i for i, x in enumerate(existing) if "id" in x}
    added, updated = 0, 0
    for les in new_lessons:
        if les["id"] in by_id:
            existing[by_id[les["id"]]] = les
            updated += 1
        else:
            existing.append(les)
            by_id[les["id"]] = len(existing) - 1
            added += 1
    path.write_text(json.dumps(existing, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Merged into {path}: +{added} added, {updated} updated (total {len(existing)}).")


def process_spec(spec: dict[str, Any], words: dict[str, str], chars: dict[str, str]) -> tuple[list[dict[str, Any]], list[str]]:
    url = spec.get("url") or ""
    srt_path = spec.get("srt") or ""
    video_id = extract_video_id(spec.get("video_id") or url)
    dur = float(spec.get("dur") or 0)
    zh_title = spec.get("zh_title") or ""
    title = spec.get("title") or ""

    if srt_path:
        p = Path(srt_path)
        raw = p.read_text(encoding="utf-8")
        cues = parse_json3(json.loads(raw)) if p.suffix.lower() == ".json3" else parse_srt_or_vtt(raw)
        if not video_id:
            raise ValueError("Cần truyền --video-id hoặc --url khi chuyển từ file phụ đề cục bộ.")
    elif url:
        meta, cues, chosen = fetch_yt_subtitles(url, spec.get("sub_langs") or "zh-Hans,zh-CN,zh,zh-Hant")
        video_id = meta.get("id") or video_id
        dur = float(meta.get("duration") or dur)
        zh_title = zh_title or str(meta.get("title") or "")
        title = title or zh_title
        print(f"Fetched {len(cues)} raw cues from {chosen} ({video_id}, {int(dur)}s)")
    else:
        raise ValueError("Phải chỉ định --url hoặc --srt (hoặc --batch).")

    return build_lessons(
        base_id=spec["id"],
        lv=spec.get("lv") or "HSK 2",
        subtopic=spec.get("subtopic") or "daily",
        title=title,
        zh_title=zh_title,
        summary=spec.get("summary") or "",
        video_id=video_id,
        dur=dur,
        cues=cues,
        words=words,
        chars=chars,
        max_lines=spec.get("max_lines"),
        min_lines=int(spec.get("min_lines") or 10),
        start_sec=spec.get("start"),
        end_sec=spec.get("end"),
        src_label=spec.get("src") or "YouTube",
        merge_cues=not spec.get("no_merge_cues", False),
    )


def main() -> int:
    ap = argparse.ArgumentParser(description="Chuyển phụ đề YouTube thành JSON chuẩn cho HánFlash yt-lessons.json")
    ap.add_argument("--url", help="URL hoặc video ID YouTube")
    ap.add_argument("--srt", help="Đường dẫn file phụ đề cục bộ (.srt/.vtt/.json3)")
    ap.add_argument("--batch", help="File JSON danh sách video cần xử lý hàng loạt")
    ap.add_argument("--video-id", help="YouTube video ID (11 ký tự) nếu dùng --srt")
    ap.add_argument("--id", dest="lesson_id", help="ID gốc của bài (vd: yt-hsk1-myhome)")
    ap.add_argument("--lv", default="HSK 2", help="Cấp độ (vd: HSK 1, HSK 2, HSK 3)")
    ap.add_argument("--subtopic", default="daily", choices=["daily", "work", "vlog", "gaming"])
    ap.add_argument("--title", default="", help="Tiêu đề tiếng Việt")
    ap.add_argument("--zh-title", default="", help="Tiêu đề tiếng Trung")
    ap.add_argument("--summary", default="", help="Tóm tắt ngắn 1 câu")
    ap.add_argument("--src", default="YouTube", help="Nhãn nguồn hiển thị")
    ap.add_argument("--sub-langs", default="zh-Hans,zh-CN,zh,zh-Hant")
    ap.add_argument("--max-lines", type=int, default=None, help="Số câu tối đa mỗi tập (HSK 1–2 mặc định 16)")
    ap.add_argument("--min-lines", type=int, default=10)
    ap.add_argument("--start", type=float, default=None, help="Mốc bắt đầu (giây)")
    ap.add_argument("--end", type=float, default=None, help="Mốc kết thúc (giây)")
    ap.add_argument("--no-merge-cues", action="store_true", help="Không gộp các mảnh phụ đề ngắn")
    ap.add_argument("--out", help="Ghi kết quả ra file JSON riêng")
    ap.add_argument("--merge", help="Gộp thẳng vào file yt-lessons.json (mặc định không ghi đè file chính)")
    args = ap.parse_args()

    words, chars, _ = load_lexicon()
    all_lessons: list[dict[str, Any]] = []
    all_missing: set[str] = set()

    if args.batch:
        specs = json.loads(Path(args.batch).read_text(encoding="utf-8"))
        for spec in specs:
            lessons, miss = process_spec(spec, words, chars)
            all_lessons.extend(lessons)
            all_missing.update(miss)
    else:
        if not args.lesson_id:
            ap.error("Cần --id khi không dùng --batch")
        spec = {
            "url": args.url,
            "srt": args.srt,
            "video_id": args.video_id,
            "id": args.lesson_id,
            "lv": args.lv,
            "subtopic": args.subtopic,
            "title": args.title,
            "zh_title": args.zh_title,
            "summary": args.summary,
            "src": args.src,
            "sub_langs": args.sub_langs,
            "max_lines": args.max_lines,
            "min_lines": args.min_lines,
            "start": args.start,
            "end": args.end,
            "no_merge_cues": args.no_merge_cues,
        }
        all_lessons, miss = process_spec(spec, words, chars)
        all_missing.update(miss)

    for les in all_lessons:
        errs = validate_lesson(les)
        if errs:
            print(f"[INVALID] {les.get('id')}: {'; '.join(errs)}", file=sys.stderr)
            return 2
        print(f"OK {les['id']} | {les['lv']} | {len(les['lines'])} lines | {les['video']['partStart']}-{les['video']['partEnd']}s")

    if all_missing:
        print(f"Note: {len(all_missing)} chars missing pinyin in lexicon: {''.join(sorted(all_missing)[:40])}")
    print(TRAD_TO_SIMP_WARN_NOTE)

    if args.out:
        Path(args.out).write_text(json.dumps(all_lessons, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Wrote {len(all_lessons)} lesson(s) to {args.out}")
    if args.merge:
        merge_into_file(Path(args.merge), all_lessons)
    if not args.out and not args.merge:
        print(json.dumps(all_lessons, ensure_ascii=False, indent=2)[:1500])
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
