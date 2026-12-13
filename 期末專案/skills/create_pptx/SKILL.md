---
name: create_pptx
description: Create PowerPoint presentations (.pptx) from a user's requested topic using the bundled 16:9 template workflow.
---

# Create PowerPoint presentations

Use this skill whenever the user asks to create or generate a `.pptx` presentation. Treat the user's requested topic, audience, language, and constraints as the content brief; if details are missing, make sensible presentation-ready choices.

## Required slide layout

- Set every deck to widescreen 16:9.
- Every slide must first be filled edge to edge with `assets/d.png` as its background. Add the image as the first slide object and size it to the full slide. Never substitute a different background when this asset is missing; report the missing asset and request it before producing the deck.
- Put all slide text in editable PowerPoint text boxes placed inside a safe area with clear margins. Keep text separate from foreground pictures and illustrations; do not bake text into images or overlay text on foreground pictures. The full-slide template background is the sole exception.
- Add a small, readable slide number at the bottom right, inside the safe area, on every slide.
- Keep text concise, legible, and within the safe area. Use separate text boxes for headings and body content.

## Build workflow

1. Resolve this skill directory and check that `assets/d.png` exists. If it does not, stop before generating the deck and tell the user the template image is required.
2. Plan the slide sequence from the user's brief and write slide content in the requested language. Do not ask for details that can be reasonably inferred.
3. Save a UTF-8 JSON manifest with a `title` and a `slides` array. Each slide has `title` and `body` (a string or list of strings); optional `notes` are speaker notes. Keep body text short enough to fit comfortably.
4. Run `scripts/create_pptx.py` with the manifest, output path, and `assets/d.png`. The script uses the template image as the first full-bleed shape on every slide, places editable text in the safe area, and adds page numbers.
5. Provide the finished `.pptx` file and a brief summary of its slide count.

Run the script with `--help` for its command-line options and manifest details.
