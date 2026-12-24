#!/usr/bin/env python3
"""
ECONQUEST content validator.

Validates data/*.json files against the schemas expected by the
frontend game engine.  Exit code is 0 only if all files are valid.

Usage:
    python scripts/validate-content.py
    python scripts/validate-content.py --fix
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"

SCHEMAS: dict[str, dict[str, Any]] = {
    "tiles": {
        "required": ["tileTypes", "tilePositions", "tileEmojis"],
        "tileTypes_item": str,
        "tilePositions_item": {"x": float, "y": float},
        "tileEmojis_item": str,
    },
    "checkpoints": {
        "value": {"name": str, "desc": str},
        "optional": ["image", "audio", "tileIndex", "tip", "tip_student", "tip_employee"],
    },
    "events": {
        "item": {
            "id": str,
            "title": str,
            "desc": str,
            "choices": list,
        },
        "optional": ["image", "tags", "mode", "concept", "lesson"],
        "choices_item": {
            "text": str,
        },
        "choices_optional": ["coins", "feedback", "skipTurn", "random"],
    },
    "quizzes": {
        "item": {
            "id": str,
            "q": str,
            "opts": list,
            "correct": int,
            "diff": int,
            "reward": int,
            "explain": str,
        },
        "optional": ["tags", "mode", "why_wrong", "type", "answer", "tolerance", "figure"],
    },
    "investments": {
        "item": {
            "id": str,
            "title": str,
            "desc": str,
            "choices": list,
        },
        "optional": ["image", "tags", "mode", "lesson"],
        "choices_item": {"text": str},
        "choices_optional": ["coins", "feedback", "skipTurn", "random"],
    },
    "chances": {
        "item": {
            "id": str,
            "title": str,
            "desc": str,
            "coins": int,
        },
        "optional": ["tags", "feedback", "random", "mode"],
    },
    "rest-tiles": {
        "item": {
            "id": str,
            "title": str,
            "desc": str,
            "coins": int,
        },
        "optional": ["tags", "mode"],
    },
}

VALID_TILE_TYPES = {
    "start", "event", "quiz", "invest", "chance", "rest",
    "checkpoint", "finish", "boost", "setback", "double",
}


class ValidationError(Exception):
    pass


def _fmt_path(path: list[str | int]) -> str:
    out = ""
    for part in path:
        if isinstance(part, int):
            out += f"[{part}]"
        elif out:
            out += f".{part}"
        else:
            out = str(part)
    return out or "<root>"


def _assert(cond: bool, msg: str, path: list[str | int]) -> None:
    if not cond:
        raise ValidationError(f"{_fmt_path(path)}: {msg}")


def _check_type(value: Any, expected: type | dict, path: list[str | int]) -> None:
    if isinstance(expected, type):
        _assert(isinstance(value, expected), f"expected {expected.__name__}, got {type(value).__name__}", path)
    elif isinstance(expected, dict):
        _assert(isinstance(value, dict), f"expected object, got {type(value).__name__}", path)
        for key, typ in expected.items():
            _assert(key in value, f"missing key '{key}'", path)
            _check_type(value[key], typ, [*path, key])


def _has_any_of(item: dict, keys: list[str]) -> bool:
    return any(k in item for k in keys)


def validate_tiles(data: dict, path: list[str | int]) -> list[str]:
    errors: list[str] = []
    schema = SCHEMAS["tiles"]
    for key in schema["required"]:
        if key not in data:
            errors.append(f"{_fmt_path(path)}: missing '{key}'")

    if "tileTypes" in data:
        if not isinstance(data["tileTypes"], list):
            errors.append(f"{path}.tileTypes: expected list")
        else:
            for i, t in enumerate(data["tileTypes"]):
                if not isinstance(t, str):
                    errors.append(f"tileTypes[{i}]: expected str")
                elif t not in VALID_TILE_TYPES:
                    errors.append(f"tileTypes[{i}]: invalid tile type '{t}'")

    if "tilePositions" in data:
        if not isinstance(data["tilePositions"], list):
            errors.append(f"{path}.tilePositions: expected list")
        else:
            for i, pos in enumerate(data["tilePositions"]):
                if not isinstance(pos, dict) or not all(k in pos for k in ("x", "y")):
                    errors.append(f"tilePositions[{i}]: missing x/y")
                else:
                    for k in ("x", "y"):
                        if not isinstance(pos[k], (int, float)):
                            errors.append(f"tilePositions[{i}].{k}: expected number")

    if "tileEmojis" in data:
        if not isinstance(data["tileEmojis"], dict):
            errors.append(f"{path}.tileEmojis: expected object")
        else:
            for key, val in data["tileEmojis"].items():
                if not isinstance(val, str):
                    errors.append(f"tileEmojis.{key}: expected str")

    if "tileTypes" in data and "tilePositions" in data:
        if len(data["tileTypes"]) != len(data["tilePositions"]):
            errors.append(f"tileTypes length ({len(data['tileTypes'])}) != tilePositions length ({len(data['tilePositions'])})")

    return errors


def validate_checkpoints(data: dict, path: list[str | int]) -> list[str]:
    errors: list[str] = []
    schema = SCHEMAS["checkpoints"]
    if not isinstance(data, dict):
        return [f"{_fmt_path(path)}: expected object"]
    for key, cp in data.items():
        if not isinstance(cp, dict):
            errors.append(f"checkpoints.{key}: expected object")
            continue
        for req in schema["value"]:
            if req not in cp:
                errors.append(f"checkpoints.{key}: missing '{req}'")
        for k in cp:
            if k not in schema["value"] and k not in schema.get("optional", []):
                errors.append(f"checkpoints.{key}: unknown key '{k}'")
        if "tileIndex" in cp and cp.get("tileIndex") != int(key):
            errors.append(f"checkpoints.{key}: tileIndex mismatch {cp.get('tileIndex')} != {key}")
    return errors


def _validate_choice(choice: dict, parent_path: str, schema_name: str) -> list[str]:
    errors: list[str] = []
    schema = SCHEMAS[schema_name]
    choice_schema = schema.get("choices_item", {})
    optional = schema.get("choices_optional", [])
    if not isinstance(choice, dict):
        return [f"{parent_path}: expected object"]
    for req in choice_schema:
        if req not in choice:
            errors.append(f"{parent_path}: missing '{req}'")
    for k in choice:
        if k not in choice_schema and k not in optional:
            errors.append(f"{parent_path}: unknown key '{k}'")
    if "coins" in choice and not isinstance(choice["coins"], int):
        errors.append(f"{parent_path}.coins: expected int")
    if "skipTurn" in choice and not isinstance(choice["skipTurn"], bool):
        errors.append(f"{parent_path}.skipTurn: expected bool")
    if "random" in choice:
        rnd = choice["random"]
        if not isinstance(rnd, dict):
            errors.append(f"{parent_path}.random: expected object")
        else:
            for k in ("prob", "win", "lose"):
                if k not in rnd:
                    errors.append(f"{parent_path}.random: missing '{k}'")
            if "prob" in rnd and not isinstance(rnd["prob"], (int, float)):
                errors.append(f"{parent_path}.random.prob: expected number")
            if "win" in rnd and not isinstance(rnd["win"], int):
                errors.append(f"{parent_path}.random.win: expected int")
            if "lose" in rnd and not isinstance(rnd["lose"], int):
                errors.append(f"{parent_path}.random.lose: expected int")
    has_effect = ("coins" in choice and choice["coins"] != 0) or "random" in choice
    if not has_effect and "feedback" not in choice:
        # purely informational choices are allowed, but warn in strict mode
        pass
    return errors


def validate_list_items(name: str, data: list, path: list[str | int]) -> list[str]:
    errors: list[str] = []
    schema = SCHEMAS[name]
    if not isinstance(data, list):
        return [f"{_fmt_path(path)}: expected list"]
    seen_ids: set[str] = set()
    for i, item in enumerate(data):
        item_path = f"{name}[{i}]"
        if not isinstance(item, dict):
            errors.append(f"{item_path}: expected object")
            continue
        for req in schema["item"]:
            if req not in item:
                errors.append(f"{item_path}: missing '{req}'")
        for k in item:
            if k not in schema["item"] and k not in schema.get("optional", []):
                errors.append(f"{item_path}: unknown key '{k}'")
        if "id" in item:
            if item["id"] in seen_ids:
                errors.append(f"{item_path}: duplicate id '{item['id']}'")
            seen_ids.add(item["id"])
        if "opts" in item and not all(isinstance(o, str) for o in item["opts"]):
            errors.append(f"{item_path}.opts: all options must be strings")
        if "correct" in item:
            correct = item["correct"]
            opts = item.get("opts", [])
            if not isinstance(correct, int) or not (0 <= correct < len(opts)):
                errors.append(f"{item_path}.correct: index {correct} out of range for {len(opts)} options")
        if "diff" in item and not isinstance(item["diff"], int):
            errors.append(f"{item_path}.diff: expected int")
        if "reward" in item and not isinstance(item["reward"], int):
            errors.append(f"{item_path}.reward: expected int")
        if "coins" in item and not isinstance(item["coins"], int):
            errors.append(f"{item_path}.coins: expected int")
        if "choices" in item:
            for j, choice in enumerate(item["choices"]):
                errors.extend(_validate_choice(choice, f"{item_path}.choices[{j}]", name))
        if "random" in item:
            rnd = item["random"]
            if isinstance(rnd, dict):
                for k in ("prob", "win", "lose"):
                    if k not in rnd:
                        errors.append(f"{item_path}.random: missing '{k}'")
    return errors


VALID_MODES = {None, "both", "maturant", "student", "employee"}
VALID_FIGURES = {None, "sd-demand", "sd-both", "sd-move"}


def validate_pedagogy(name: str, data: Any) -> list[str]:
    """Didaktické kontroly: duplicitní otázky, tagy, režimy, číselné otázky."""
    errors: list[str] = []
    if name != "quizzes" or not isinstance(data, list):
        if isinstance(data, list):
            for i, item in enumerate(data):
                if isinstance(item, dict) and item.get("mode") not in VALID_MODES:
                    errors.append(f"{name}[{i}]: invalid mode {item.get('mode')!r}")
        return errors
    seen_q: dict[str, str] = {}
    for i, item in enumerate(data):
        norm = re.sub(r"[^a-zá-ž0-9]", "", item.get("q", "").lower())
        if norm in seen_q:
            errors.append(f"quizzes[{i}]: duplicate question (same as {seen_q[norm]})")
        seen_q[norm] = item.get("id", str(i))
        if not item.get("tags"):
            errors.append(f"quizzes[{i}]: missing topic tag")
        if item.get("mode") not in VALID_MODES:
            errors.append(f"quizzes[{i}]: invalid mode {item.get('mode')!r}")
        if item.get("figure") not in VALID_FIGURES:
            errors.append(f"quizzes[{i}]: unknown figure {item.get('figure')!r}")
        if item.get("type") == "number" and not isinstance(item.get("answer"), (int, float)):
            errors.append(f"quizzes[{i}]: numeric question needs 'answer'")
        if len(item.get("opts", [])) < 2:
            errors.append(f"quizzes[{i}]: needs at least 2 options")
    for mode in ("maturant", "student"):
        pool = [x for x in data if x.get("mode") in ({"maturant", "both"} if mode == "maturant" else {"student"})]
        if len(pool) < 25:
            errors.append(f"quizzes: only {len(pool)} questions for mode '{mode}' (min 25)")
    return errors


def validate(name: str, data: Any) -> list[str]:
    if name == "tiles":
        return validate_tiles(data, [name])
    if name == "checkpoints":
        return validate_checkpoints(data, [name])
    if name not in SCHEMAS:
        return []
    return validate_list_items(name, data, [name])


def load_json(path: Path) -> tuple[Any, list[str]]:
    try:
        return json.loads(path.read_text(encoding="utf-8")), []
    except json.JSONDecodeError as e:
        return None, [f"{path.name}: JSON decode error: {e}"]
    except FileNotFoundError:
        return None, [f"{path.name}: file not found"]


def collect_image_references(data: Any) -> set[str]:
    """Collect all image paths referenced in content data."""
    refs: set[str] = set()

    def _scan(value: Any) -> None:
        if isinstance(value, dict):
            for k, v in value.items():
                if k == "image" and isinstance(v, str):
                    refs.add(v)
                else:
                    _scan(v)
        elif isinstance(value, list):
            for item in value:
                _scan(item)

    _scan(data)
    return refs


def validate_image_paths(all_refs: set[str]) -> list[str]:
    """Ensure every referenced image file exists on disk."""
    errors: list[str] = []
    for ref in sorted(all_refs):
        # Strip leading ./ and resolve relative to project root
        path = ROOT / ref.lstrip("./")
        if not path.is_file():
            errors.append(f"missing image: {ref}")
    return errors


def report_unused_images(used_refs: set[str]) -> list[str]:
    """Warn about image files in /images that are not referenced by content.

    Some images are used by the application shell directly (hero, board
    background, victory screen) or are generated variants of referenced
    assets, so we ignore those and only flag content images.
    """
    warnings: list[str] = []
    images_dir = ROOT / "images"
    if not images_dir.is_dir():
        return warnings

    app_images = {
        "econquest-hero.jpg", "econquest-hero.webp",
        "board-illustrated.jpg", "board-illustrated.webp",
        "board-illustrated-375.jpg", "board-illustrated-375.webp",
        "board-illustrated-768.jpg", "board-illustrated-768.webp",
        "board-illustrated-1024.jpg", "board-illustrated-1024.webp",
        "victory-screen.jpg", "victory-screen.webp",
        "checkpoint-generic.jpg", "checkpoint-generic.webp",
        "event-generic.jpg", "event-generic.webp",
        "invest-generic.jpg", "invest-generic.webp",
    }
    used_basenames = {Path(ref).name for ref in used_refs}
    for path in sorted(images_dir.iterdir()):
        if (
            path.is_file()
            and path.suffix in {".jpg", ".jpeg", ".png", ".webp", ".gif"}
            and path.name not in used_basenames
            and path.name not in app_images
        ):
            warnings.append(f"unused image: {path.name}")
    return warnings


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate ECONQUEST game content JSON")
    parser.add_argument("--fix", action="store_true", help="Apply safe auto-fixes where possible")
    args = parser.parse_args()

    all_errors: list[str] = []
    files = sorted(DATA_DIR.glob("*.json"))
    if not files:
        print(f"No JSON files found in {DATA_DIR}")
        return 1

    all_image_refs: set[str] = set()

    for path in files:
        stem = path.stem
        if stem not in SCHEMAS and stem not in ("tiles", "story", "rules"):
            print(f"⚠️  skipping {path.name} (no schema)")
            continue
        data, errs = load_json(path)
        if errs:
            all_errors.extend(errs)
            continue
        errs = validate(stem, data) + validate_pedagogy(stem, data)
        if errs:
            all_errors.extend(f"{path.name}: {e}" for e in errs)
        else:
            print(f"✅ {path.name}")
        all_image_refs |= collect_image_references(data)

    img_errors = validate_image_paths(all_image_refs)
    if img_errors:
        all_errors.extend(img_errors)
    else:
        print("✅ all referenced images exist")

    unused = report_unused_images(all_image_refs)
    if unused:
        print("\n⚠️  Unused images in /images:")
        for w in unused:
            print(f"  • {w}")

    if all_errors:
        print("\n❌ Validation failed:")
        for e in all_errors:
            print(f"  • {e}")
        return 1

    print("\n🎉 All content files are valid.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
