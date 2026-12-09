"""
Generate natural narration audio + word/sentence timing cues using edge-tts.
Usage:
  python scripts/generate_tts.py <input_json_path> <output_dir> [voice]

Input JSON:
  {"scenes": [{"id": "scene-1", "text": "..."}]}
Output JSON to stdout:
  {"scenes": [{"id": "scene-1", "audio_path": "...", "duration_seconds": float, "subtitles": [{"start": float, "end": float, "text": str}]}]}
"""

import asyncio
import json
import os
import subprocess
import sys
import edge_tts


def get_audio_duration(audio_path: str) -> float:
    try:
        res = subprocess.run(
            [
                "ffprobe",
                "-v",
                "error",
                "-show_entries",
                "format=duration",
                "-of",
                "default=noprint_wrappers=1:nokey=1",
                audio_path,
            ],
            capture_output=True,
            text=True,
            check=True,
        )
        return max(2.0, float(res.stdout.strip()))
    except Exception:
        return 8.0


async def synthesize_scene(scene: dict, output_dir: str, voice: str) -> dict:
    scene_id = scene["id"]
    text = (scene.get("text") or "").strip() or "Let us look at this concept."
    audio_path = os.path.join(output_dir, f"{scene_id}.mp3")

    communicate = edge_tts.Communicate(text, voice)
    subtitles = []
    with open(audio_path, "wb") as f:
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] in ("SentenceBoundary", "WordBoundary"):
                offset_sec = chunk["offset"] / 10_000_000
                dur_sec = chunk["duration"] / 10_000_000
                subtitles.append({
                    "start": round(offset_sec, 3),
                    "end": round(offset_sec + dur_sec, 3),
                    "text": chunk["text"],
                })

    duration = get_audio_duration(audio_path)

    # Group word boundaries into readable caption chunks if only WordBoundary was emitted
    if not subtitles:
        subtitles = [{"start": 0.0, "end": round(duration, 2), "text": text}]
    elif len(subtitles) > 6 and all(len(s["text"].split()) <= 2 for s in subtitles):
        grouped = []
        bucket = []
        for cue in subtitles:
            bucket.append(cue)
            if len(bucket) >= 7:
                grouped.append({
                    "start": bucket[0]["start"],
                    "end": bucket[-1]["end"],
                    "text": " ".join(c["text"] for c in bucket),
                })
                bucket = []
        if bucket:
            grouped.append({
                "start": bucket[0]["start"],
                "end": bucket[-1]["end"],
                "text": " ".join(c["text"] for c in bucket),
            })
        subtitles = grouped

    return {
        "id": scene_id,
        "audio_path": audio_path,
        "duration_seconds": round(duration, 2),
        "subtitles": subtitles,
    }


async def main_async(input_json_path: str, output_dir: str, voice: str):
    os.makedirs(output_dir, exist_ok=True)
    with open(input_json_path, "r", encoding="utf-8-sig") as f:
        data = json.load(f)

    results = []
    for scene in data.get("scenes", []):
        res = await synthesize_scene(scene, output_dir, voice)
        results.append(res)

    print(json.dumps({"scenes": results}))


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    if len(sys.argv) < 3:
        print(json.dumps({"error": "Usage: generate_tts.py <input_json_path> <output_dir> [voice]"}))
        sys.exit(1)

    in_path = sys.argv[1]
    out_dir = sys.argv[2]
    voice_name = sys.argv[3] if len(sys.argv) > 3 else "en-US-AndrewNeural"
    asyncio.run(main_async(in_path, out_dir, voice_name))
