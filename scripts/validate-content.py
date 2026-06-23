#!/usr/bin/env python3
"""Validate game content JSON files against schemas, IDs, image references."""
from __future__ import annotations

import json
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
IMAGES_DIR = ROOT / "images"

SCHEMAS = {
    "checkpoints": {
        "type": "array",
        "items": {
            "required": ["id", "tileIndex", "name", "image", "desc"],
            "types": {
                "id": str,
                "tileIndex": int,
                "name": str,
                "image": (str, type(None)),
                "desc": str,
                "lat": (float, int, type(None)),
                "lng": (float, int, type(None)),
                "funFact": (str, type(None)),
                "audio": (str, type(None)),
                "tags": list,
            },
        },
    },
    "tiles": {
        "type": "object",
        "required": ["tileTypes", "tilePositions", "tileEmojis"],
        "checks": ["tile_types_length", "tile_positions_length", "tile_emojis_keys"],
    },
    "events": {
        "type": "array",
        "items": {
            "required": ["id", "title", "desc", "choices"],
            "types": {
                "id": str,
                "title": str,
                "desc": str,
                "image": (str, type(None)),
                "choices": list,
                "tags": list,
            },
        },
    },
    "quizzes": {
        "type": "array",
        "items": {
            "required": ["id", "q", "opts", "correct", "diff", "reward", "explain"],
            "types": {
                "id": str,
                "q": str,
                "opts": list,
                "correct": int,
                "diff": int,
                "reward": int,
                "explain": str,
                "topic": (str, type(None)),
                "tags": list,
            },
        },
    },
    "investments": {
        "type": "array",
        "items": {
            "required": ["id", "title", "desc", "choices"],
            "types": {
                "id": str,
                "title": str,
                "desc": str,
                "image": (str, type(None)),
                "choices": list,
                "tags": list,
            },
        },
    },
    "chances": {
        "type": "array",
        "items": {
            "required": ["id", "title", "desc", "coins"],
            "types": {
                "id": str,
                "title": str,
                "desc": str,
                "coins": int,
                "feedback": (str, type(None)),
                "random": (dict, type(None)),
                "tags": list,
            },
        },
    },
    "rest-tiles": {
        "type": "array",
        "items": {
            "required": ["id", "title", "desc", "coins"],
            "types": {
                "id": str,
                "title": str,
                "desc": str,
                "coins": int,
                "tags": list,
            },
        },
    },
}

ERRORS: list[str] = []
WARNINGS: list[str] = []


def error(msg: str) -> None:
    ERRORS.append(msg)


def warn(msg: str) -> None:
    WARNINGS.append(msg)


def check_type(value, allowed):
    if not isinstance(allowed, tuple):
        allowed = (allowed,)
    return any(isinstance(value, t) for t in allowed)


def validate_array(name: str, data: list, schema: dict) -> None:
    ids = []
    for idx, item in enumerate(data):
        prefix = f"{name}[{idx}]"
        if not isinstance(item, dict):
            error(f"{prefix} is not an object")
            continue
        for req in schema["items"].get("required", []):
            if req not in item:
                error(f"{prefix} missing required field '{req}'")
        for field, allowed in schema["items"].get("types", {}).items():
            if field in item and not check_type(item[field], allowed):
                error(f"{prefix} field '{field}' has wrong type (expected {allowed})")
        if "id" in item:
            ids.append(item["id"])

    duplicates = [k for k, v in Counter(ids).items() if v > 1]
    for dup in duplicates:
        error(f"{name} duplicate id: {dup}")


def validate_quiz_correct_indices(name: str, quizzes: list) -> None:
    for idx, q in enumerate(quizzes):
        opts = q.get("opts", [])
        correct = q.get("correct")
        if not isinstance(opts, list) or not isinstance(correct, int):
            continue
        if correct < 0 or correct >= len(opts):
            error(f"{name}[{idx}] correct index {correct} out of bounds (opts length {len(opts)})")


def validate_choice_schemas(name: str, items: list) -> None:
    """Validate event/investment choice shape."""
    for idx, item in enumerate(items):
        prefix = f"{name}[{idx}]"
        choices = item.get("choices", [])
        if not isinstance(choices, list):
            continue
        for cidx, choice in enumerate(choices):
            cprefix = f"{prefix}.choices[{cidx}]"
            if not isinstance(choice, dict):
                error(f"{cprefix} is not an object")
                continue
            if "text" not in choice:
                error(f"{cprefix} missing 'text'")
            if "coins" not in choice and "random" not in choice:
                error(f"{cprefix} missing both 'coins' and 'random'")
            rand = choice.get("random")
            if rand is not None:
                if not isinstance(rand, dict):
                    error(f"{cprefix}.random is not an object")
                else:
                    for rk in ("prob", "win", "lose"):
                        if rk not in rand:
                            error(f"{cprefix}.random missing '{rk}'")
                    if isinstance(rand.get("prob"), (int, float)) and not (0 <= rand["prob"] <= 1):
                        error(f"{cprefix}.random.prob must be between 0 and 1")


def collect_image_refs(data) -> set[str]:
    refs = set()
    if isinstance(data, dict):
        for k, v in data.items():
            if k == "image" and isinstance(v, str):
                refs.add(v)
            else:
                refs.update(collect_image_refs(v))
    elif isinstance(data, list):
        for item in data:
            refs.update(collect_image_refs(item))
    return refs


def validate_image_paths(refs: set[str]) -> None:
    for ref in refs:
        # Only handle relative ./images/ paths
        if ref.startswith("./images/"):
            rel = ref[2:]  # strip leading ./
            path = ROOT / rel
            if not path.exists():
                error(f"Referenced image missing: {ref}")


def report_unused_images(refs: set[str]) -> None:
    if not IMAGES_DIR.exists():
        return
    used_names = {Path(r).name for r in refs if r.startswith("./images/")}
    for img in IMAGES_DIR.iterdir():
        if img.is_file() and img.name not in used_names:
            warn(f"Unused image: {img.name}")


def validate_tiles_schema(name: str, data: dict) -> None:
    tile_types = data.get("tileTypes", [])
    tile_positions = data.get("tilePositions", [])
    tile_emojis = data.get("tileEmojis", {})
    if len(tile_types) != 64:
        error(f"{name}.tileTypes must have 64 entries, got {len(tile_types)}")
    if len(tile_positions) != 64:
        error(f"{name}.tilePositions must have 64 entries, got {len(tile_positions)}")
    allowed_types = {"start", "event", "rest", "quiz", "chance", "invest", "checkpoint", "finish", "boost", "setback", "double"}
    for i, t in enumerate(tile_types):
        if t not in allowed_types:
            error(f"{name}.tileTypes[{i}] unknown type '{t}'")
    for i, pos in enumerate(tile_positions):
        if not isinstance(pos, dict) or set(pos.keys()) != {"x", "y"}:
            error(f"{name}.tilePositions[{i}] must be object with x and y")
        elif not (isinstance(pos["x"], (int, float)) and isinstance(pos["y"], (int, float))):
            error(f"{name}.tilePositions[{i}] x/y must be numeric")
    for t in tile_types:
        if t not in tile_emojis:
            error(f"{name}.tileEmojis missing emoji for type '{t}'")


def main() -> int:
    all_image_refs = set()

    for filename, schema in SCHEMAS.items():
        path = DATA_DIR / f"{filename}.json"
        if not path.exists():
            error(f"Missing file: {path}")
            continue
        try:
            with open(path, encoding="utf-8") as f:
                data = json.load(f)
        except json.JSONDecodeError as exc:
            error(f"{filename}.json is not valid JSON: {exc}")
            continue

        if schema["type"] == "array":
            if not isinstance(data, list):
                error(f"{filename}.json root must be an array")
                continue
            validate_array(filename, data, schema)
            all_image_refs.update(collect_image_refs(data))
            if filename == "quizzes":
                validate_quiz_correct_indices(filename, data)
            if filename in ("events", "investments"):
                validate_choice_schemas(filename, data)
        elif schema["type"] == "object":
            if not isinstance(data, dict):
                error(f"{filename}.json root must be an object")
                continue
            for req in schema.get("required", []):
                if req not in data:
                    error(f"{filename}.json missing required field '{req}'")
            if filename == "tiles":
                validate_tiles_schema(filename, data)

    validate_image_paths(all_image_refs)
    report_unused_images(all_image_refs)

    if WARNINGS:
        print("WARNINGS:")
        for w in WARNINGS:
            print(f"  - {w}")
    if ERRORS:
        print("ERRORS:")
        for e in ERRORS:
            print(f"  - {e}")
        return 1
    print("OK — all content JSON files are valid.")
    if WARNINGS:
        print("(with warnings above)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
