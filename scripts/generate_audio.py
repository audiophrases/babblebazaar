#!/usr/bin/env python3
"""Generate Babble Bazaar prototype speech clips with Edge TTS.

Run from the project root:
    python scripts/generate_audio.py
"""
from __future__ import annotations

import argparse
import asyncio
import json
from pathlib import Path

try:
    import edge_tts
except ImportError as exc:  # pragma: no cover
    raise SystemExit("Install edge-tts first: python -m pip install edge-tts") from exc

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "assets" / "audio" / "manifest.json"


async def main() -> None:
    parser = argparse.ArgumentParser(description="Generate Babble Bazaar Edge TTS clips.")
    parser.add_argument("--force", action="store_true", help="Regenerate clips even when MP3 files already exist.")
    args = parser.parse_args()

    data = json.loads(MANIFEST.read_text(encoding="utf-8"))
    voice = data.get("voice", "en-US-JennyNeural")
    generated = 0
    skipped = 0
    for key, clip in data["clips"].items():
        out = ROOT / clip["file"]
        out.parent.mkdir(parents=True, exist_ok=True)
        if out.exists() and out.stat().st_size > 1000 and not args.force:
            skipped += 1
            continue
        communicate = edge_tts.Communicate(clip["phrase"], voice)
        await communicate.save(str(out))
        generated += 1
        print(f"{key}: {out.relative_to(ROOT)}")
    print(f"audio: generated {generated}, skipped {skipped}")

    fallback = ROOT / "assets" / "audio" / "audio_manifest.js"
    fallback.write_text(
        "'use strict';\n"
        "// Generated fallback for file:// play where fetch() cannot read local JSON.\n"
        "window.BABBLE_BAZAAR_AUDIO_MANIFEST = Object.freeze("
        + json.dumps(data, ensure_ascii=False, indent=2)
        + ");\n",
        encoding="utf-8",
    )
    print(f"fallback: {fallback.relative_to(ROOT)}")


if __name__ == "__main__":
    asyncio.run(main())
