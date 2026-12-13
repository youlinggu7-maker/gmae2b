#!/usr/bin/env python3
"""Build a 16:9 PowerPoint from a JSON slide manifest and a full-bleed template image."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt


SLIDE_W = Inches(13.333333)
SLIDE_H = Inches(7.5)
SAFE_LEFT = Inches(0.72)
SAFE_RIGHT = Inches(0.72)
SAFE_TOP = Inches(0.55)
SAFE_BOTTOM = Inches(0.55)
TEXT_DARK = RGBColor(30, 40, 54)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path, help="UTF-8 JSON file with title and slides")
    parser.add_argument("output", type=Path, help="Output .pptx path")
    parser.add_argument("--background", required=True, type=Path, help="Template image used full-bleed on every slide")
    parser.add_argument("--font", default="Aptos", help="Font family (default: Aptos)")
    return parser.parse_args()


def load_manifest(path: Path) -> dict[str, Any]:
    try:
        data = json.loads(path.read_text(encoding="utf-8-sig"))
    except (OSError, json.JSONDecodeError) as exc:
        raise ValueError(f"Cannot read manifest {path}: {exc}") from exc
    if not isinstance(data, dict) or not isinstance(data.get("slides"), list) or not data["slides"]:
        raise ValueError("Manifest must be an object with a non-empty 'slides' array.")
    for index, slide in enumerate(data["slides"], start=1):
        if not isinstance(slide, dict) or not isinstance(slide.get("title"), str):
            raise ValueError(f"Slide {index} needs a string 'title'.")
        body = slide.get("body", [])
        if not isinstance(body, (str, list)) or (isinstance(body, list) and not all(isinstance(item, str) for item in body)):
            raise ValueError(f"Slide {index} body must be a string or a list of strings.")
    return data


def add_text(slide, text: str, x, y, w, h, *, font: str, size: int, bold: bool = False, align=PP_ALIGN.LEFT):
    shape = slide.shapes.add_textbox(x, y, w, h)
    frame = shape.text_frame
    frame.clear()
    frame.word_wrap = True
    frame.vertical_anchor = MSO_ANCHOR.MIDDLE
    frame.margin_left = Inches(0.04)
    frame.margin_right = Inches(0.04)
    frame.margin_top = Inches(0.02)
    frame.margin_bottom = Inches(0.02)
    paragraph = frame.paragraphs[0]
    paragraph.alignment = align
    paragraph.space_after = Pt(0)
    run = paragraph.add_run()
    run.text = text
    run.font.name = font
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.color.rgb = TEXT_DARK
    return shape


def build(data: dict[str, Any], output: Path, background: Path, font: str) -> None:
    prs = Presentation()
    prs.slide_width = SLIDE_W
    prs.slide_height = SLIDE_H
    layout = prs.slide_layouts[6]
    content_w = SLIDE_W - SAFE_LEFT - SAFE_RIGHT
    title_y = SAFE_TOP
    title_h = Inches(0.85)
    body_y = title_y + title_h + Inches(0.22)
    body_h = SLIDE_H - body_y - SAFE_BOTTOM - Inches(0.35)

    for page, spec in enumerate(data["slides"], start=1):
        slide = prs.slides.add_slide(layout)
        # Keep the template as the first object and cover the entire 16:9 canvas.
        slide.shapes.add_picture(str(background), 0, 0, width=SLIDE_W, height=SLIDE_H)
        add_text(slide, spec["title"], SAFE_LEFT, title_y, content_w, title_h,
                 font=font, size=30, bold=True)

        body = spec.get("body", [])
        items = body.splitlines() if isinstance(body, str) else body
        items = [item.strip() for item in items if item.strip()]
        if items:
            textbox = slide.shapes.add_textbox(SAFE_LEFT, body_y, content_w, body_h)
            frame = textbox.text_frame
            frame.clear()
            frame.word_wrap = True
            frame.vertical_anchor = MSO_ANCHOR.TOP
            frame.margin_left = Inches(0.06)
            frame.margin_right = Inches(0.06)
            frame.margin_top = Inches(0.06)
            frame.margin_bottom = Inches(0.04)
            for idx, item in enumerate(items):
                paragraph = frame.paragraphs[0] if idx == 0 else frame.add_paragraph()
                paragraph.text = item
                paragraph.level = 0
                paragraph.space_after = Pt(14)
                paragraph.font.name = font
                paragraph.font.size = Pt(21)
                paragraph.font.color.rgb = TEXT_DARK

        add_text(slide, str(page), SLIDE_W - SAFE_RIGHT - Inches(0.48),
                 SLIDE_H - SAFE_BOTTOM - Inches(0.30), Inches(0.48), Inches(0.28),
                 font=font, size=11, align=PP_ALIGN.RIGHT)
        if spec.get("notes"):
            slide.notes_slide.notes_text_frame.text = str(spec["notes"])

    output.parent.mkdir(parents=True, exist_ok=True)
    prs.save(output)


def main() -> int:
    args = parse_args()
    if not args.background.is_file():
        print(f"Template image not found: {args.background}", file=sys.stderr)
        return 2
    try:
        data = load_manifest(args.manifest)
        build(data, args.output, args.background, args.font)
    except (ValueError, OSError) as exc:
        print(str(exc), file=sys.stderr)
        return 2
    print(f"Created {args.output} ({len(data['slides'])} slides, 16:9)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
