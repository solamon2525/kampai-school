#!/usr/bin/env python3
"""
Author & build Math Runner v5.1 Task 2 visual assets via Agent Sprite Forge:
  - 12 crisp portable-SVG biome obstacles (svg_render.py lint/render --crisp --strict-qc)
  - 4 animated runner FX clips (fx_build.py --build-clips -> export_engine.py godot-spriteframes)
  - 6 seam-proven multi-layer biome parallax packs (parallax_build.py --validate --sweep-frames 25)

Art Source Disclosure:
  Every asset produced by this script is 100% code-drawn, no image model
  (art_source: "code") via Agent Sprite Forge (codeart2d + generate2dsprite + generate2dmap).

Usage (PowerShell, with $env:PYTHONUTF8 = '1'):
  python godot-projects/math-runner/forge_specs/build_v51_task2.py --emit-only
  python godot-projects/math-runner/forge_specs/build_v51_task2.py --build --copy-outputs
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw

REPO_ROOT = Path(__file__).resolve().parents[3]
SPEC_ROOT = Path(__file__).resolve().parent
OBS_SPEC_DIR = SPEC_ROOT / "obstacles"
FX_SPEC_DIR = SPEC_ROOT / "fx"
PARALLAX_SPEC_DIR = SPEC_ROOT / "parallax"

GODOT_ROOT = REPO_ROOT / "godot-projects" / "math-runner"
OUT_OBS_DIR = GODOT_ROOT / "assets" / "sprites" / "obstacles"
OUT_FX_DIR = GODOT_ROOT / "assets" / "sprites" / "fx"
OUT_BIOME_DIR = GODOT_ROOT / "assets" / "sprites" / "biomes"
STAGE_ROOT = REPO_ROOT / ".artifacts" / "forge-v51"

DEFAULT_PREVIEW_DIR = Path(
    r"C:\Users\Admin\.gemini\antigravity\brain\e79eda63-1108-455a-992d-2c37319fb364\scratch\sdd-math-runner-v51\previews"
)

SKILLS_ROOT = REPO_ROOT / ".agents" / "skills"
SVG_RENDER_PY = SKILLS_ROOT / "codeart2d" / "scripts" / "svg_render.py"
FX_BUILD_PY = SKILLS_ROOT / "codeart2d" / "scripts" / "fx_build.py"
EXPORT_ENGINE_PY = SKILLS_ROOT / "generate2dsprite" / "scripts" / "export_engine.py"
PARALLAX_BUILD_PY = SKILLS_ROOT / "codeart2d" / "scripts" / "parallax_build.py"

OUTLINE = "#131c35"

# Shared exact palette for all 12 crisp portable-SVG obstacles (0 off-palette, 0 partial-alpha).
OBSTACLE_PALETTE: dict[str, str] = {
    "out": OUTLINE,
    "white": "#ffffff",
    "cream": "#fef9c3",
    "gold-hi": "#fde047",
    "gold": "#eab308",
    "amber": "#d97706",
    "ochre": "#b45309",
    "brown": "#78350f",
    "bark": "#451a03",
    "sand-hi": "#fde68a",
    "sand": "#f59e0b",
    "sand-lo": "#92400e",
    "sand-dk": "#5c2808",
    "mint": "#a7f3d0",
    "teal-hi": "#5eead4",
    "teal": "#14b8a6",
    "teal-lo": "#0f766e",
    "emerald-hi": "#34d399",
    "emerald": "#10b981",
    "emerald-lo": "#047857",
    "forest": "#064e3b",
    "ice-hi": "#e0f2fe",
    "ice": "#7dd3fc",
    "cyan": "#22d3ee",
    "sky": "#38bdf8",
    "glacier": "#0284c7",
    "cobalt": "#0369a1",
    "steel-hi": "#94a3b8",
    "steel": "#64748b",
    "steel-lo": "#334155",
    "slate": "#1e293b",
    "magma-hi": "#fef08a",
    "orange-hi": "#fdba74",
    "orange": "#f97316",
    "ember": "#ea580c",
    "red": "#ef4444",
    "crimson": "#b91c1c",
    "rose-hi": "#fda4af",
    "rose": "#f43f5e",
    "rose-lo": "#be123c",
    "lavender": "#e9d5ff",
    "violet-hi": "#c084fc",
    "violet": "#a855f7",
    "purple": "#7e22ce",
    "indigo": "#3b0764",
    "rock-hi": "#57534e",
    "rock": "#44403c",
    "rock-lo": "#292524",
}

OBSTACLE_ORDER: list[str] = [
    "hay_bale",
    "windmill_beam",
    "spore_trampoline",
    "hanging_vine",
    "quicksand_pit",
    "sandstone_pillar",
    "icicle_overhang",
    "frozen_crate",
    "magma_vent",
    "ember_bar",
    "laser_gate",
    "meteor_roller",
]

SLIDE_OBSTACLES = {"windmill_beam", "hanging_vine", "icicle_overhang", "ember_bar", "laser_gate"}


def svg_wrap(body: str, oid: str) -> str:
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64" '
        f'shape-rendering="crispEdges" data-codeart="obstacle" data-id="{oid}">\n'
        f"{body.strip()}\n"
        f"</svg>\n"
    )


def build_obstacle_svgs() -> dict[str, str]:
    svgs: dict[str, str] = {}

    # 1. hay_bale (windmill_meadow, jump, bottom ~60)
    svgs["hay_bale"] = svg_wrap(
        """
  <!-- Outline silhouette -->
  <rect class="c-out" x="8" y="25" width="48" height="35" rx="6"/>
  <polygon class="c-out" points="6,41 11,36 11,45"/>
  <polygon class="c-out" points="58,34 53,30 53,39"/>
  <polygon class="c-out" points="20,22 26,26 17,26"/>
  <polygon class="c-out" points="43,21 47,26 39,26"/>
  <!-- Hay body fills -->
  <rect class="c-gold" x="10" y="27" width="44" height="31" rx="4"/>
  <rect class="c-gold-hi" x="11" y="27" width="42" height="10" rx="3"/>
  <rect class="c-cream" x="13" y="29" width="22" height="4" rx="1"/>
  <rect class="c-amber" x="10" y="45" width="44" height="13" rx="2"/>
  <rect class="c-ochre" x="11" y="53" width="42" height="5" rx="2"/>
  <!-- Rounded left/right straw cap rings -->
  <rect class="c-amber" x="10" y="30" width="8" height="24" rx="3"/>
  <rect class="c-gold" x="11" y="32" width="5" height="20" rx="2"/>
  <rect class="c-ochre" x="13" y="39" width="2" height="6"/>
  <!-- Straw grain lines -->
  <rect class="c-ochre" x="21" y="33" width="8" height="2"/>
  <rect class="c-gold-hi" x="30" y="35" width="12" height="2"/>
  <rect class="c-ochre" x="23" y="41" width="10" height="2"/>
  <rect class="c-gold" x="36" y="42" width="10" height="2"/>
  <rect class="c-cream" x="40" y="32" width="6" height="2"/>
  <rect class="c-ochre" x="28" y="49" width="12" height="2"/>
  <rect class="c-amber" x="42" y="36" width="8" height="2"/>
  <!-- Protruding straw tufts -->
  <polygon class="c-gold-hi" points="8,41 11,38 11,43"/>
  <polygon class="c-gold-hi" points="56,34 53,32 53,37"/>
  <polygon class="c-gold-hi" points="21,24 24,27 19,27"/>
  <polygon class="c-gold" points="43,23 45,27 40,27"/>
  <!-- Twine ropes -->
  <rect class="c-out" x="20" y="25" width="6" height="35"/>
  <rect class="c-brown" x="21" y="27" width="4" height="31"/>
  <rect class="c-ochre" x="22" y="29" width="2" height="14"/>
  <rect class="c-out" x="41" y="25" width="6" height="35"/>
  <rect class="c-brown" x="42" y="27" width="4" height="31"/>
  <rect class="c-ochre" x="43" y="29" width="2" height="14"/>
  <!-- Rope knot accents -->
  <rect class="c-amber" x="21" y="40" width="4" height="3"/>
  <rect class="c-amber" x="42" y="40" width="4" height="3"/>
        """,
        "hay_bale",
    )

    # 2. windmill_beam (windmill_meadow, slide, end_y=37 -> z=21.94)
    svgs["windmill_beam"] = svg_wrap(
        """
  <!-- Suspension iron chains from ceiling y=0 -->
  <rect class="c-out" x="11" y="0" width="8" height="14"/>
  <rect class="c-steel-lo" x="13" y="0" width="4" height="12"/>
  <rect class="c-steel-hi" x="14" y="1" width="2" height="3"/>
  <rect class="c-steel-hi" x="14" y="6" width="2" height="3"/>
  <rect class="c-out" x="45" y="0" width="8" height="14"/>
  <rect class="c-steel-lo" x="47" y="0" width="4" height="12"/>
  <rect class="c-steel-hi" x="48" y="1" width="2" height="3"/>
  <rect class="c-steel-hi" x="48" y="6" width="2" height="3"/>
  <!-- Main beam outline (y=10..36, end_y=37 -> visual_bottom_z=21.94) -->
  <rect class="c-out" x="3" y="10" width="58" height="27" rx="3"/>
  <!-- Wood timber fills -->
  <rect class="c-ochre" x="5" y="12" width="54" height="23" rx="2"/>
  <rect class="c-amber" x="5" y="12" width="54" height="7"/>
  <rect class="c-gold" x="7" y="13" width="40" height="3"/>
  <rect class="c-brown" x="5" y="21" width="54" height="3"/>
  <rect class="c-brown" x="5" y="33" width="54" height="2"/>
  <!-- Iron corner brackets -->
  <rect class="c-steel-lo" x="5" y="12" width="10" height="23"/>
  <rect class="c-steel" x="6" y="13" width="8" height="12"/>
  <rect class="c-steel-hi" x="7" y="14" width="2" height="2"/>
  <rect class="c-steel-hi" x="11" y="14" width="2" height="2"/>
  <rect class="c-steel-lo" x="49" y="12" width="10" height="23"/>
  <rect class="c-steel" x="50" y="13" width="8" height="12"/>
  <rect class="c-steel-hi" x="51" y="14" width="2" height="2"/>
  <rect class="c-steel-hi" x="55" y="14" width="2" height="2"/>
  <!-- Hazard warning chevrons along lower face signaling DUCK -->
  <rect class="c-gold-hi" x="15" y="25" width="34" height="8"/>
  <polygon class="c-out" points="16,25 22,25 19,33 15,33"/>
  <polygon class="c-out" points="27,25 33,25 30,33 24,33"/>
  <polygon class="c-out" points="38,25 44,25 41,33 35,33"/>
  <polygon class="c-out" points="47,25 49,25 49,33 45,33"/>
  <!-- Down arrow rivet accents on brackets -->
  <rect class="c-white" x="9" y="20" width="2" height="6"/>
  <polygon class="c-white" points="7,26 13,26 10,30"/>
  <rect class="c-white" x="53" y="20" width="2" height="6"/>
  <polygon class="c-white" points="51,26 57,26 54,30"/>
        """,
        "windmill_beam",
    )

    # 3. spore_trampoline (luminous_mushroom, beneficial bounce, bottom ~61)
    svgs["spore_trampoline"] = svg_wrap(
        """
  <!-- Outline silhouette -->
  <rect class="c-out" x="20" y="34" width="24" height="27" rx="5"/>
  <rect class="c-out" x="14" y="53" width="36" height="8" rx="4"/>
  <path class="c-out" d="M 6 35 Q 6 12 32 12 Q 58 12 58 35 Q 58 43 32 43 Q 6 43 6 35 Z"/>
  <!-- Base mossy pad & bouncy coiled stalk -->
  <rect class="c-forest" x="16" y="55" width="32" height="4" rx="2"/>
  <rect class="c-teal-lo" x="22" y="38" width="20" height="19" rx="3"/>
  <rect class="c-cream" x="24" y="38" width="16" height="17" rx="2"/>
  <rect class="c-mint" x="24" y="38" width="8" height="15"/>
  <!-- Spring stripes on stalk -->
  <rect class="c-teal-lo" x="23" y="43" width="18" height="2"/>
  <rect class="c-teal-lo" x="23" y="49" width="18" height="2"/>
  <!-- Underside gills -->
  <path class="c-teal-lo" d="M 9 34 Q 32 44 55 34 L 54 39 Q 32 42 10 39 Z"/>
  <rect class="c-forest" x="16" y="35" width="2" height="5"/>
  <rect class="c-forest" x="23" y="36" width="2" height="5"/>
  <rect class="c-forest" x="31" y="37" width="2" height="5"/>
  <rect class="c-forest" x="39" y="36" width="2" height="5"/>
  <rect class="c-forest" x="46" y="35" width="2" height="5"/>
  <!-- Mushroom bouncy cap -->
  <path class="c-teal" d="M 8 34 Q 8 15 32 15 Q 56 15 56 34 Q 56 38 32 38 Q 8 38 8 34 Z"/>
  <path class="c-teal-hi" d="M 10 29 Q 12 16 32 16 Q 50 16 53 26 Q 42 29 32 28 Q 19 27 10 29 Z"/>
  <!-- Glowing spots -->
  <circle class="c-white" cx="19" cy="26" r="4"/>
  <circle class="c-mint" cx="18" cy="25" r="2"/>
  <circle class="c-white" cx="45" cy="25" r="4"/>
  <circle class="c-mint" cx="46" cy="24" r="2"/>
  <ellipse class="c-teal-lo" cx="32" cy="22" rx="10" ry="7"/>
  <!-- Upward bounce chevron emblem -->
  <polygon class="c-white" points="32,17 40,24 36,24 32,20 28,24 24,24"/>
  <rect class="c-white" x="29" y="25" width="6" height="2"/>
  <!-- Floating bioluminescent spores above cap -->
  <rect class="c-teal-hi" x="14" y="9" width="3" height="3"/>
  <rect class="c-white" x="49" y="8" width="3" height="3"/>
  <rect class="c-mint" x="30" y="5" width="3" height="3"/>
        """,
        "spore_trampoline",
    )

    # 4. hanging_vine (luminous_mushroom, slide, end_y=38 -> z=21.13)
    svgs["hanging_vine"] = svg_wrap(
        """
  <!-- Top canopy branch spanning ceiling y=0..10 -->
  <rect class="c-out" x="2" y="0" width="60" height="12" rx="2"/>
  <!-- Hanging braided vine outlines ending at y=37 (end_y=38 -> z=21.13) -->
  <rect class="c-out" x="6" y="10" width="12" height="26" rx="4"/>
  <rect class="c-out" x="19" y="10" width="10" height="28" rx="4"/>
  <rect class="c-out" x="31" y="10" width="14" height="27" rx="4"/>
  <rect class="c-out" x="47" y="10" width="11" height="25" rx="4"/>
  <!-- Canopy wood/moss fill -->
  <rect class="c-forest" x="4" y="1" width="56" height="9" rx="1"/>
  <rect class="c-emerald-lo" x="5" y="2" width="54" height="5"/>
  <rect class="c-emerald" x="8" y="2" width="22" height="3"/>
  <rect class="c-emerald-hi" x="40" y="2" width="14" height="2"/>
  <!-- Vine stalks -->
  <rect class="c-emerald-lo" x="8" y="10" width="8" height="23" rx="2"/>
  <rect class="c-emerald" x="10" y="10" width="4" height="22"/>
  <rect class="c-emerald-lo" x="21" y="10" width="6" height="25" rx="2"/>
  <rect class="c-emerald" x="22" y="10" width="3" height="24"/>
  <rect class="c-emerald-lo" x="33" y="10" width="10" height="24" rx="3"/>
  <rect class="c-emerald" x="35" y="10" width="5" height="22"/>
  <rect class="c-emerald-lo" x="49" y="10" width="7" height="22" rx="2"/>
  <rect class="c-emerald" x="51" y="10" width="3" height="20"/>
  <!-- Vibrant leaves & twists -->
  <polygon class="c-emerald-hi" points="4,20 10,16 14,22 8,24"/>
  <polygon class="c-emerald-hi" points="28,17 34,13 36,20 30,21"/>
  <polygon class="c-emerald-hi" points="44,21 50,17 53,23 47,25"/>
  <polygon class="c-emerald" points="14,26 20,22 23,28 17,29"/>
  <polygon class="c-emerald" points="40,26 46,23 49,29 43,30"/>
  <!-- Bioluminescent glowing spore buds along bottom edge -->
  <circle class="c-teal-hi" cx="12" cy="32" r="3"/>
  <circle class="c-white" cx="11" cy="31" r="1"/>
  <circle class="c-mint" cx="24" cy="34" r="3"/>
  <circle class="c-white" cx="24" cy="33" r="1"/>
  <circle class="c-teal-hi" cx="38" cy="33" r="3"/>
  <circle class="c-white" cx="37" cy="32" r="1"/>
  <circle class="c-mint" cx="52" cy="31" r="3"/>
  <circle class="c-white" cx="52" cy="30" r="1"/>
  <!-- Small connecting cross-tendrils -->
  <rect class="c-emerald-lo" x="15" y="15" width="7" height="2"/>
  <rect class="c-emerald-lo" x="27" y="24" width="7" height="2"/>
  <rect class="c-emerald-lo" x="43" y="16" width="7" height="2"/>
        """,
        "hanging_vine",
    )

    # 5. quicksand_pit (sun_pyramid, jump/slow, bottom ~61)
    svgs["quicksand_pit"] = svg_wrap(
        """
  <!-- Low sunken pit outline -->
  <ellipse class="c-out" cx="32" cy="51" rx="29" ry="10"/>
  <rect class="c-out" x="8" y="42" width="4" height="4"/>
  <rect class="c-out" x="51" y="40" width="5" height="5"/>
  <!-- Sunlit outer sand rim -->
  <ellipse class="c-sand-hi" cx="32" cy="51" rx="27" ry="8"/>
  <ellipse class="c-sand" cx="32" cy="51" rx="23" ry="6"/>
  <ellipse class="c-ochre" cx="32" cy="51" rx="18" ry="5"/>
  <ellipse class="c-sand-lo" cx="32" cy="52" rx="12" ry="4"/>
  <ellipse class="c-sand-dk" cx="32" cy="52" rx="6" ry="2"/>
  <!-- Swirling vortex rings -->
  <rect class="c-sand-hi" x="12" y="48" width="10" height="2"/>
  <rect class="c-sand-hi" x="42" y="53" width="9" height="2"/>
  <rect class="c-gold-hi" x="19" y="54" width="12" height="2"/>
  <rect class="c-gold-hi" x="34" y="47" width="10" height="2"/>
  <!-- Warning pebbles / sand ripples outside -->
  <rect class="c-sand-hi" x="9" y="43" width="2" height="2"/>
  <rect class="c-sand" x="52" y="41" width="3" height="3"/>
  <rect class="c-cream" x="25" y="45" width="4" height="2"/>
        """,
        "quicksand_pit",
    )

    # 6. sandstone_pillar (sun_pyramid, dash-breakable, bottom ~61)
    svgs["sandstone_pillar"] = svg_wrap(
        """
  <!-- Outline silhouette -->
  <rect class="c-out" x="11" y="54" width="42" height="7" rx="1"/>
  <rect class="c-out" x="14" y="14" width="36" height="42"/>
  <rect class="c-out" x="10" y="7" width="44" height="9" rx="1"/>
  <!-- Base plinth -->
  <rect class="c-ochre" x="13" y="56" width="38" height="3"/>
  <rect class="c-amber" x="13" y="56" width="38" height="1"/>
  <!-- Capital top -->
  <rect class="c-amber" x="12" y="9" width="40" height="5"/>
  <rect class="c-sand-hi" x="12" y="9" width="40" height="2"/>
  <rect class="c-brown" x="12" y="13" width="40" height="1"/>
  <!-- Carved pillar shaft -->
  <rect class="c-sand" x="16" y="15" width="32" height="41"/>
  <rect class="c-sand-hi" x="16" y="15" width="10" height="41"/>
  <rect class="c-amber" x="36" y="15" width="12" height="41"/>
  <rect class="c-ochre" x="42" y="15" width="6" height="41"/>
  <!-- Horizontal masonry block seams -->
  <rect class="c-brown" x="16" y="25" width="32" height="2"/>
  <rect class="c-brown" x="16" y="37" width="32" height="2"/>
  <rect class="c-brown" x="16" y="48" width="32" height="2"/>
  <!-- Fluted shading notches -->
  <rect class="c-ochre" x="23" y="17" width="2" height="8"/>
  <rect class="c-ochre" x="33" y="27" width="2" height="10"/>
  <rect class="c-ochre" x="22" y="39" width="2" height="9"/>
  <!-- Diagonal glowing break-fissure cracks signaling DASH TO SHATTER -->
  <polygon class="c-out" points="28,15 33,15 29,26 37,33 31,45 35,55 30,55 26,44 31,34 23,25"/>
  <polygon class="c-cyan" points="29,16 32,16 28,26 35,33 29,44 33,54 31,54 28,44 33,34 25,25"/>
  <polygon class="c-white" points="30,17 31,17 27,26 33,33 29,42 31,42 35,33 29,26"/>
  <!-- Dash chevron glyph on left flank -->
  <polygon class="c-cream" points="18,30 22,32 18,34"/>
        """,
        "sandstone_pillar",
    )

    # 7. icicle_overhang (crystal_glacier, slide, end_y=38 -> z=21.13)
    svgs["icicle_overhang"] = svg_wrap(
        """
  <!-- Top glacier ledge outline -->
  <rect class="c-out" x="2" y="0" width="60" height="13" rx="2"/>
  <!-- Jagged crystal icicle outlines ending at y=37 (end_y=38 -> z=21.13) -->
  <polygon class="c-out" points="4,10 18,10 11,35"/>
  <polygon class="c-out" points="16,10 30,10 23,38"/>
  <polygon class="c-out" points="27,10 43,10 35,33"/>
  <polygon class="c-out" points="40,10 53,10 46,37"/>
  <polygon class="c-out" points="50,10 61,10 55,29"/>
  <!-- Glacier cap fills -->
  <rect class="c-sky" x="4" y="1" width="56" height="10"/>
  <rect class="c-ice-hi" x="4" y="1" width="56" height="5"/>
  <rect class="c-white" x="6" y="1" width="38" height="3"/>
  <rect class="c-glacier" x="4" y="9" width="56" height="3"/>
  <!-- Individual crystalline icicles (bright left facet, darker right facet) -->
  <polygon class="c-ice" points="7,11 11,11 11,31"/>
  <polygon class="c-glacier" points="11,11 15,11 11,31"/>
  <polygon class="c-white" points="8,11 10,11 10,23"/>

  <polygon class="c-ice-hi" points="19,11 23,11 23,34"/>
  <polygon class="c-sky" points="23,11 27,11 23,34"/>
  <polygon class="c-white" points="20,11 22,11 22,26"/>

  <polygon class="c-ice" points="30,11 35,11 35,29"/>
  <polygon class="c-glacier" points="35,11 40,11 35,29"/>
  <polygon class="c-white" points="32,11 34,11 34,21"/>

  <polygon class="c-ice-hi" points="43,11 46,11 46,33"/>
  <polygon class="c-glacier" points="46,11 50,11 46,33"/>
  <polygon class="c-white" points="44,11 45,11 45,25"/>

  <polygon class="c-ice" points="52,11 55,11 55,25"/>
  <polygon class="c-cobalt" points="55,11 58,11 55,25"/>
  <rect class="c-white" x="53" y="12" width="2" height="6"/>
        """,
        "icicle_overhang",
    )

    # 8. frozen_crate (crystal_glacier, dash-breakable, bottom ~60)
    svgs["frozen_crate"] = svg_wrap(
        """
  <!-- Outline silhouette -->
  <rect class="c-out" x="10" y="16" width="44" height="44" rx="4"/>
  <!-- Outer frost frame -->
  <rect class="c-cobalt" x="12" y="18" width="40" height="40" rx="2"/>
  <rect class="c-glacier" x="14" y="20" width="36" height="36" rx="1"/>
  <!-- Inner translucent ice core -->
  <rect class="c-sky" x="16" y="22" width="32" height="32"/>
  <polygon class="c-ice-hi" points="16,22 48,22 16,54"/>
  <polygon class="c-ice" points="48,22 48,54 16,54"/>
  <polygon class="c-cyan" points="28,22 48,22 48,42 28,54"/>
  <!-- Diagonal specular glass shine -->
  <polygon class="c-white" points="19,22 25,22 16,33 16,27"/>
  <polygon class="c-white" points="29,22 33,22 16,42 16,38"/>
  <!-- Frost corner brackets -->
  <rect class="c-ice-hi" x="12" y="18" width="9" height="4"/>
  <rect class="c-ice-hi" x="12" y="18" width="4" height="9"/>
  <rect class="c-ice-hi" x="43" y="18" width="9" height="4"/>
  <rect class="c-ice-hi" x="48" y="18" width="4" height="9"/>
  <rect class="c-cobalt" x="12" y="54" width="9" height="4"/>
  <rect class="c-cobalt" x="43" y="54" width="9" height="4"/>
  <!-- Crisp cross-fracture cracks signaling DASH TO SHATTER -->
  <polygon class="c-out" points="31,20 34,20 32,35 45,32 45,35 33,38 38,54 35,54 30,39 18,45 18,42 29,36"/>
  <polygon class="c-white" points="32,21 33,21 31,35 44,33 44,34 32,37 36,53 35,53 31,38 19,43 19,42 30,36"/>
  <!-- Outer frame bolts -->
  <rect class="c-white" x="15" y="21" width="2" height="2"/>
  <rect class="c-white" x="47" y="21" width="2" height="2"/>
        """,
        "frozen_crate",
    )

    # 9. magma_vent (molten_caldera, jump, bottom ~61)
    svgs["magma_vent"] = svg_wrap(
        """
  <!-- Bubbling lava crest & basalt crater outline -->
  <circle class="c-out" cx="32" cy="21" r="7"/>
  <circle class="c-out" cx="24" cy="27" r="5"/>
  <circle class="c-out" cx="40" cy="26" r="5"/>
  <polygon class="c-out" points="8,61 15,32 23,29 41,29 49,32 56,61"/>
  <!-- Rising lava geyser blobs -->
  <circle class="c-red" cx="32" cy="21" r="5"/>
  <circle class="c-orange" cx="32" cy="20" r="3"/>
  <circle class="c-magma-hi" cx="31" cy="19" r="2"/>
  <circle class="c-orange" cx="24" cy="27" r="3"/>
  <circle class="c-magma-hi" cx="24" cy="26" r="1.5"/>
  <circle class="c-orange" cx="40" cy="26" r="3"/>
  <circle class="c-gold-hi" cx="40" cy="25" r="1.5"/>
  <!-- Crater cone basalt fill -->
  <polygon class="c-rock-lo" points="10,59 17,34 47,34 54,59"/>
  <polygon class="c-rock" points="12,59 18,34 32,34 26,59"/>
  <polygon class="c-rock-hi" points="18,34 25,34 19,54 14,54"/>
  <!-- Glowing crater mouth -->
  <rect class="c-crimson" x="19" y="31" width="26" height="5" rx="2"/>
  <rect class="c-orange" x="21" y="31" width="22" height="3" rx="1"/>
  <rect class="c-magma-hi" x="25" y="31" width="14" height="2"/>
  <!-- Molten lava streams spilling down flanks -->
  <polygon class="c-red" points="22,35 28,35 25,52 21,59 18,59 22,47"/>
  <polygon class="c-orange" points="23,35 27,35 24,49 21,55 20,55 23,46"/>
  <polygon class="c-magma-hi" points="24,35 26,35 24,42 23,42"/>
  <polygon class="c-red" points="36,35 42,35 46,56 42,56 39,45"/>
  <polygon class="c-orange" points="37,35 41,35 43,50 41,50 38,42"/>
  <polygon class="c-gold-hi" points="38,35 40,35 39,40"/>
  <!-- Basalt surface highlight -->
  <rect class="c-rock-hi" x="29" y="45" width="4" height="6"/>
  <rect class="c-rock-hi" x="45" y="47" width="4" height="5"/>
  <rect class="c-magma-hi" x="28" y="13" width="3" height="3"/>
  <rect class="c-orange-hi" x="39" y="16" width="2" height="2"/>
        """,
        "magma_vent",
    )

    # 10. ember_bar (molten_caldera, slide, end_y=37 -> z=21.94)
    svgs["ember_bar"] = svg_wrap(
        """
  <!-- Dark forge iron chains from top y=0 -->
  <rect class="c-out" x="12" y="0" width="8" height="14"/>
  <rect class="c-slate" x="14" y="0" width="4" height="12"/>
  <rect class="c-orange" x="15" y="2" width="2" height="3"/>
  <rect class="c-steel" x="15" y="7" width="2" height="3"/>
  <rect class="c-out" x="44" y="0" width="8" height="14"/>
  <rect class="c-slate" x="46" y="0" width="4" height="12"/>
  <rect class="c-orange" x="47" y="2" width="2" height="3"/>
  <rect class="c-steel" x="47" y="7" width="2" height="3"/>
  <!-- Main molten bar outline (y=11..36, end_y=37 -> visual_bottom_z=21.94) -->
  <rect class="c-out" x="3" y="11" width="58" height="26" rx="4"/>
  <!-- Forged dark iron housing -->
  <rect class="c-slate" x="5" y="13" width="54" height="22" rx="3"/>
  <rect class="c-steel-lo" x="5" y="13" width="54" height="5" rx="2"/>
  <rect class="c-steel" x="7" y="14" width="50" height="2"/>
  <!-- Glowing molten inner heating core -->
  <rect class="c-crimson" x="9" y="19" width="46" height="13" rx="2"/>
  <rect class="c-red" x="10" y="20" width="44" height="10" rx="1"/>
  <rect class="c-orange" x="12" y="22" width="40" height="7"/>
  <rect class="c-gold-hi" x="15" y="23" width="34" height="4"/>
  <rect class="c-magma-hi" x="20" y="24" width="24" height="2"/>
  <!-- Iron grate ribs over the molten bar -->
  <rect class="c-slate" x="18" y="18" width="3" height="15"/>
  <rect class="c-slate" x="30" y="18" width="4" height="15"/>
  <rect class="c-slate" x="43" y="18" width="3" height="15"/>
  <!-- Glowing rivets on steel end-caps -->
  <rect class="c-orange-hi" x="6" y="23" width="2" height="4"/>
  <rect class="c-orange-hi" x="56" y="23" width="2" height="4"/>
  <rect class="c-steel-hi" x="7" y="16" width="2" height="2"/>
  <rect class="c-steel-hi" x="55" y="16" width="2" height="2"/>
  <!-- Rising ember flecks inside top iron border -->
  <rect class="c-magma-hi" x="24" y="15" width="2" height="2"/>
  <rect class="c-orange" x="38" y="15" width="2" height="2"/>
        """,
        "ember_bar",
    )

    # 11. laser_gate (starlight_cosmos, slide, end_y=37 -> z=21.94)
    svgs["laser_gate"] = svg_wrap(
        """
  <!-- Top mounting struts from y=0 -->
  <rect class="c-out" x="5" y="0" width="10" height="10"/>
  <rect class="c-out" x="49" y="0" width="10" height="10"/>
  <!-- Twin emitter pylon housings (y=6..36, end_y=37 -> visual_bottom_z=21.94) -->
  <rect class="c-out" x="3" y="6" width="14" height="31" rx="3"/>
  <rect class="c-out" x="47" y="6" width="14" height="31" rx="3"/>
  <!-- Dual horizontal laser beam bands -->
  <rect class="c-out" x="15" y="13" width="34" height="8"/>
  <rect class="c-out" x="15" y="24" width="34" height="8"/>
  <!-- Struts fill -->
  <rect class="c-steel-lo" x="7" y="0" width="6" height="8"/>
  <rect class="c-steel-hi" x="8" y="0" width="2" height="6"/>
  <rect class="c-steel-lo" x="51" y="0" width="6" height="8"/>
  <rect class="c-steel-hi" x="52" y="0" width="2" height="6"/>
  <!-- Left emitter pylon -->
  <rect class="c-indigo" x="5" y="8" width="10" height="27" rx="2"/>
  <rect class="c-purple" x="6" y="9" width="8" height="24" rx="1"/>
  <rect class="c-violet-hi" x="6" y="9" width="3" height="22"/>
  <rect class="c-rose" x="12" y="14" width="3" height="6"/>
  <rect class="c-rose" x="12" y="25" width="3" height="6"/>
  <rect class="c-cyan" x="8" y="11" width="2" height="2"/>
  <!-- Right emitter pylon -->
  <rect class="c-indigo" x="49" y="8" width="10" height="27" rx="2"/>
  <rect class="c-purple" x="50" y="9" width="8" height="24" rx="1"/>
  <rect class="c-violet-hi" x="55" y="9" width="3" height="22"/>
  <rect class="c-rose" x="49" y="14" width="3" height="6"/>
  <rect class="c-rose" x="49" y="25" width="3" height="6"/>
  <rect class="c-cyan" x="54" y="11" width="2" height="2"/>
  <!-- Bright dual laser beams (rose outer + hot white core) -->
  <rect class="c-rose-lo" x="15" y="14" width="34" height="6"/>
  <rect class="c-rose" x="15" y="15" width="34" height="4"/>
  <rect class="c-white" x="16" y="16" width="32" height="2"/>

  <rect class="c-rose-lo" x="15" y="25" width="34" height="6"/>
  <rect class="c-rose" x="15" y="26" width="34" height="4"/>
  <rect class="c-white" x="16" y="27" width="32" height="2"/>
  <!-- Pulsing beam nodes -->
  <rect class="c-rose-hi" x="23" y="14" width="4" height="6"/>
  <rect class="c-white" x="24" y="15" width="2" height="4"/>
  <rect class="c-rose-hi" x="37" y="25" width="4" height="6"/>
  <rect class="c-white" x="38" y="26" width="2" height="4"/>
        """,
        "laser_gate",
    )

    # 12. meteor_roller (starlight_cosmos, jump, bottom ~60)
    svgs["meteor_roller"] = svg_wrap(
        """
  <!-- Rolling comet trail pebbles on right edge -->
  <rect class="c-out" x="50" y="28" width="9" height="6" rx="2"/>
  <rect class="c-out" x="54" y="39" width="7" height="5" rx="2"/>
  <!-- Main asteroid sphere outline (bottom y=60) -->
  <circle class="c-out" cx="29" cy="40" r="20"/>
  <!-- Trailing cosmic flare -->
  <rect class="c-violet" x="52" y="30" width="5" height="2"/>
  <rect class="c-gold-hi" x="56" y="41" width="3" height="1"/>
  <!-- Asteroid rocky violet body -->
  <circle class="c-indigo" cx="29" cy="40" r="18"/>
  <circle class="c-purple" cx="28" cy="39" r="17"/>
  <path class="c-violet" d="M 14 39 A 15 15 0 0 1 39 26 A 14 14 0 0 0 14 39 Z"/>
  <circle class="c-violet-hi" cx="21" cy="31" r="7"/>
  <circle class="c-lavender" cx="19" cy="29" r="3"/>
  <!-- Deep impact craters -->
  <circle class="c-indigo" cx="35" cy="36" r="5"/>
  <circle class="c-purple" cx="36" cy="35" r="3"/>
  <circle class="c-indigo" cx="22" cy="46" r="4"/>
  <circle class="c-purple" cx="23" cy="45" r="2"/>
  <circle class="c-indigo" cx="34" cy="49" r="3"/>
  <!-- Glowing star-ore crystal veins -->
  <polygon class="c-gold-hi" points="28,31 31,34 28,37 25,34"/>
  <polygon class="c-white" points="28,32 29,34 28,36 27,34"/>
  <rect class="c-rose-hi" x="14" y="38" width="4" height="2"/>
  <rect class="c-cyan" x="40" y="42" width="4" height="2"/>
  <!-- Bottom ground contact edge highlight -->
  <rect class="c-indigo" x="20" y="55" width="18" height="2"/>
        """,
        "meteor_roller",
    )

    assert set(svgs.keys()) == set(OBSTACLE_ORDER)
    return svgs


def build_fx_spec() -> dict[str, Any]:
    return {
        "schema": "codeart2d.fx.v1",
        "canvas": [64, 64],
        "origin": [32, 32],
        "palette": {
            "white": "#ffffff",
            "cream": "#fef9c3",
            "gold": "#fde047",
            "amber": "#f59e0b",
            "ember": "#f97316",
            "emerald": "#34d399",
            "green": "#10b981",
            "ice": "#bae6fd",
            "cyan": "#38bdf8",
            "blue": "#0284c7",
            "dust-hi": "#f1f5f9",
            "dust-mid": "#cbd5e1",
            "dust-lo": "#64748b",
            "ink": OUTLINE,
        },
        "routes": ["pixel"],
        "effects": [
            {
                "id": "dash_burst",
                "durationMs": 250,
                "impactMs": 50,
                "frameMs": 50,
                "seed": 101,
                "outline": "ink",
                "ramps": {
                    "dash": ["white", "ice", "cyan", "blue"],
                    "spark": ["white", "gold", "cyan"],
                },
                "primitives": [
                    {
                        "type": "slash",
                        "ramp": "dash",
                        "center": [30, 32],
                        "radius": 18,
                        "from": -155,
                        "to": 25,
                        "width": 7,
                        "trail": 0.85,
                    },
                    {
                        "type": "ring",
                        "ramp": "dash",
                        "origin": [32, 32],
                        "atMs": 50,
                        "radius": [4, 21],
                        "width": [4, 1],
                        "squash": 0.65,
                        "lifeMs": 190,
                    },
                    {
                        "type": "sparks",
                        "ramp": "spark",
                        "origin": [36, 32],
                        "atMs": 50,
                        "count": 8,
                        "angle": 180,
                        "spread": 110,
                        "speed": 75,
                        "lifeMs": 190,
                        "length": 5,
                    },
                ],
            },
            {
                "id": "answer_smash",
                "durationMs": 300,
                "impactMs": 50,
                "frameMs": 50,
                "seed": 202,
                "outline": "ink",
                "ramps": {
                    "smash": ["white", "gold", "emerald", "green"],
                    "star": ["white", "cream", "gold", "amber"],
                },
                "primitives": [
                    {
                        "type": "flash",
                        "ramp": "star",
                        "origin": [32, 32],
                        "atMs": 0,
                        "radius": 6,
                        "rays": 6,
                        "rayLength": 15,
                        "rotation": 15,
                        "lifeMs": 170,
                    },
                    {
                        "type": "ring",
                        "ramp": "smash",
                        "origin": [32, 32],
                        "atMs": 50,
                        "radius": [5, 22],
                        "width": [4.5, 1.5],
                        "lifeMs": 240,
                    },
                    {
                        "type": "sparks",
                        "ramp": "star",
                        "origin": [32, 32],
                        "atMs": 50,
                        "count": 12,
                        "angle": -90,
                        "spread": 360,
                        "speed": 80,
                        "lifeMs": 220,
                        "length": 5,
                        "gravity": 40,
                    },
                ],
            },
            {
                "id": "shield_crack",
                "durationMs": 300,
                "impactMs": 0,
                "frameMs": 50,
                "seed": 303,
                "outline": "ink",
                "ramps": {
                    "shard": ["white", "ice", "cyan", "blue"],
                    "bolt": ["white", "gold", "ember"],
                },
                "primitives": [
                    {
                        "type": "ring",
                        "ramp": "shard",
                        "origin": [32, 32],
                        "atMs": 0,
                        "radius": [6, 22],
                        "width": [5, 1.5],
                        "lifeMs": 260,
                    },
                    {
                        "type": "flash",
                        "ramp": "bolt",
                        "origin": [32, 32],
                        "atMs": 0,
                        "radius": 5,
                        "rays": 5,
                        "rayLength": 14,
                        "rotation": 36,
                        "lifeMs": 140,
                    },
                    {
                        "type": "sparks",
                        "ramp": "shard",
                        "origin": [32, 32],
                        "atMs": 0,
                        "count": 10,
                        "spread": 360,
                        "speed": 75,
                        "lifeMs": 260,
                        "length": 5,
                        "gravity": 90,
                    },
                ],
            },
            {
                "id": "dust_puff",
                "durationMs": 300,
                "impactMs": 0,
                "frameMs": 50,
                "seed": 404,
                "outline": "ink",
                "primitives": [
                    {
                        "type": "dust",
                        "colors": ["dust-hi", "dust-mid", "dust-lo"],
                        "origin": [32, 42],
                        "atMs": 0,
                        "count": 8,
                        "spread": 22,
                        "rise": 11,
                        "drift": 8,
                        "radius": [2.0, 4.5],
                        "lifeMs": 290,
                    }
                ],
            },
        ],
    }


def build_parallax_specs() -> dict[str, dict[str, Any]]:
    common = {
        "schema": "codeart2d.parallax_spec.v1",
        "viewport": [320, 180],
        "camera": {"x": [0, 640], "y": [0, 0], "zoom": [1, 1]},
        "pixel_art": True,
        "sweep_frames": 25,
    }
    return {
        "windmill_meadow": {
            **common,
            "seed": 101,
            "layers": [
                {
                    "id": "sky",
                    "kind": "sky",
                    "colors": ["#0284c7", "#38bdf8", "#bae6fd", "#fef9c3"],
                    "bands": 10,
                    "dither": True,
                    "sun": {"x": 254, "y": 24, "radius": 11, "color": "#fef08a"},
                },
                {
                    "id": "clouds",
                    "kind": "clouds",
                    "scroll": 0.08,
                    "period": 320,
                    "count": 5,
                    "y_range": [12, 30],
                    "size": [7, 11],
                    "puffs": 5,
                    "fill": "#f8fafc",
                    "shade": "#bae6fd",
                },
                {
                    "id": "far",
                    "kind": "ridge",
                    "role": "far",
                    "scroll": 0.20,
                    "period": 320,
                    "base_y": 122,
                    "amplitude": 32,
                    "cells": 3,
                    "octaves": 4,
                    "fill": "#4d7c0f",
                    "rim": "#84cc16",
                    "rim_px": 2,
                },
                {
                    "id": "mid",
                    "kind": "ridge",
                    "role": "mid",
                    "scroll": 0.48,
                    "period": 320,
                    "base_y": 146,
                    "amplitude": 20,
                    "cells": 4,
                    "octaves": 3,
                    "fill": "#15803d",
                    "rim": "#4ade80",
                    "rim_px": 2,
                    "trees": {"count": 20, "height": [10, 17], "width_ratio": 0.55, "tiers": 3, "color": "#166534"},
                },
                {
                    "id": "fg",
                    "kind": "foreground",
                    "scroll": 1.0,
                    "period": 320,
                    "base_y": 170,
                    "amplitude": 5,
                    "cells": 6,
                    "fill": "#1a2e05",
                    "rim": "#3f6212",
                    "rim_px": 2,
                    "grass": {"count": 56, "height": [4, 9], "color": "#3f6212"},
                },
            ],
        },
        "luminous_mushroom": {
            **common,
            "seed": 202,
            "layers": [
                {
                    "id": "sky",
                    "kind": "sky",
                    "colors": ["#0f172a", "#1e1b4b", "#312e81", "#4c1d95"],
                    "bands": 10,
                    "dither": True,
                    "stars": {"count": 52, "color": "#99f6e4", "band": [0.0, 0.42]},
                    "sun": {"x": 258, "y": 24, "radius": 10, "color": "#a7f3d0"},
                },
                {
                    "id": "clouds",
                    "kind": "clouds",
                    "scroll": 0.08,
                    "period": 320,
                    "count": 5,
                    "y_range": [14, 34],
                    "size": [6, 10],
                    "puffs": 4,
                    "fill": "#6366f1",
                    "shade": "#3730a3",
                },
                {
                    "id": "far",
                    "kind": "ridge",
                    "role": "far",
                    "scroll": 0.20,
                    "period": 320,
                    "base_y": 122,
                    "amplitude": 34,
                    "cells": 4,
                    "octaves": 4,
                    "fill": "#1e293b",
                    "rim": "#4f46e5",
                    "rim_px": 2,
                },
                {
                    "id": "mid",
                    "kind": "ridge",
                    "role": "mid",
                    "scroll": 0.48,
                    "period": 320,
                    "base_y": 146,
                    "amplitude": 18,
                    "cells": 4,
                    "octaves": 3,
                    "fill": "#0f172a",
                    "rim": "#2dd4bf",
                    "rim_px": 2,
                    "trees": {"count": 18, "height": [11, 18], "width_ratio": 0.65, "tiers": 2, "color": "#115e59"},
                },
                {
                    "id": "fg",
                    "kind": "foreground",
                    "scroll": 1.0,
                    "period": 320,
                    "base_y": 170,
                    "amplitude": 5,
                    "cells": 6,
                    "fill": "#0f172a",
                    "rim": "#14b8a6",
                    "rim_px": 2,
                    "grass": {"count": 48, "height": [4, 9], "color": "#2dd4bf"},
                },
            ],
        },
        "sun_pyramid": {
            **common,
            "seed": 303,
            "layers": [
                {
                    "id": "sky",
                    "kind": "sky",
                    "colors": ["#d97706", "#f59e0b", "#fde68a", "#fef3c7"],
                    "bands": 10,
                    "dither": True,
                    "sun": {"x": 248, "y": 25, "radius": 13, "color": "#fffbeb"},
                },
                {
                    "id": "clouds",
                    "kind": "clouds",
                    "scroll": 0.08,
                    "period": 320,
                    "count": 4,
                    "y_range": [12, 30],
                    "size": [7, 11],
                    "puffs": 4,
                    "fill": "#fef3c7",
                    "shade": "#fcd34d",
                },
                {
                    "id": "far",
                    "kind": "ridge",
                    "role": "far",
                    "scroll": 0.20,
                    "period": 320,
                    "base_y": 124,
                    "amplitude": 38,
                    "cells": 4,
                    "octaves": 2,
                    "fill": "#b45309",
                    "rim": "#fbbf24",
                    "rim_px": 2,
                },
                {
                    "id": "mid",
                    "kind": "ridge",
                    "role": "mid",
                    "scroll": 0.48,
                    "period": 320,
                    "base_y": 148,
                    "amplitude": 22,
                    "cells": 5,
                    "octaves": 3,
                    "fill": "#92400e",
                    "rim": "#f59e0b",
                    "rim_px": 2,
                },
                {
                    "id": "fg",
                    "kind": "foreground",
                    "scroll": 1.0,
                    "period": 320,
                    "base_y": 170,
                    "amplitude": 5,
                    "cells": 6,
                    "fill": "#451a03",
                    "rim": "#b45309",
                    "rim_px": 2,
                    "grass": {"count": 32, "height": [3, 7], "color": "#d97706"},
                },
            ],
        },
        "crystal_glacier": {
            **common,
            "seed": 404,
            "layers": [
                {
                    "id": "sky",
                    "kind": "sky",
                    "colors": ["#0369a1", "#0ea5e9", "#bae6fd", "#e0f2fe"],
                    "bands": 10,
                    "dither": True,
                    "stars": {"count": 28, "color": "#ffffff", "band": [0.0, 0.30]},
                    "sun": {"x": 256, "y": 23, "radius": 10, "color": "#f0f9ff"},
                },
                {
                    "id": "clouds",
                    "kind": "clouds",
                    "scroll": 0.08,
                    "period": 320,
                    "count": 5,
                    "y_range": [12, 32],
                    "size": [6, 11],
                    "puffs": 5,
                    "fill": "#f0f9ff",
                    "shade": "#7dd3fc",
                },
                {
                    "id": "far",
                    "kind": "ridge",
                    "role": "far",
                    "scroll": 0.20,
                    "period": 320,
                    "base_y": 122,
                    "amplitude": 38,
                    "cells": 5,
                    "octaves": 4,
                    "fill": "#0c4a6e",
                    "rim": "#e0f2fe",
                    "rim_px": 2,
                },
                {
                    "id": "mid",
                    "kind": "ridge",
                    "role": "mid",
                    "scroll": 0.48,
                    "period": 320,
                    "base_y": 146,
                    "amplitude": 22,
                    "cells": 4,
                    "octaves": 3,
                    "fill": "#0284c7",
                    "rim": "#bae6fd",
                    "rim_px": 2,
                    "trees": {"count": 18, "height": [10, 17], "width_ratio": 0.48, "tiers": 3, "color": "#0369a1"},
                },
                {
                    "id": "fg",
                    "kind": "foreground",
                    "scroll": 1.0,
                    "period": 320,
                    "base_y": 170,
                    "amplitude": 5,
                    "cells": 6,
                    "fill": "#082f49",
                    "rim": "#7dd3fc",
                    "rim_px": 2,
                    "grass": {"count": 36, "height": [4, 9], "color": "#bae6fd"},
                },
            ],
        },
        "molten_caldera": {
            **common,
            "seed": 505,
            "layers": [
                {
                    "id": "sky",
                    "kind": "sky",
                    "colors": ["#450a0a", "#7f1d1d", "#b91c1c", "#ea580c"],
                    "bands": 10,
                    "dither": True,
                    "sun": {"x": 252, "y": 26, "radius": 11, "color": "#fbbf24"},
                },
                {
                    "id": "clouds",
                    "kind": "clouds",
                    "scroll": 0.08,
                    "period": 320,
                    "count": 5,
                    "y_range": [12, 34],
                    "size": [7, 12],
                    "puffs": 5,
                    "fill": "#7c2d12",
                    "shade": "#451a03",
                },
                {
                    "id": "far",
                    "kind": "ridge",
                    "role": "far",
                    "scroll": 0.20,
                    "period": 320,
                    "base_y": 122,
                    "amplitude": 36,
                    "cells": 4,
                    "octaves": 4,
                    "fill": "#292524",
                    "rim": "#f97316",
                    "rim_px": 2,
                },
                {
                    "id": "mid",
                    "kind": "ridge",
                    "role": "mid",
                    "scroll": 0.48,
                    "period": 320,
                    "base_y": 146,
                    "amplitude": 20,
                    "cells": 5,
                    "octaves": 3,
                    "fill": "#1c1917",
                    "rim": "#fb923c",
                    "rim_px": 2,
                },
                {
                    "id": "fg",
                    "kind": "foreground",
                    "scroll": 1.0,
                    "period": 320,
                    "base_y": 170,
                    "amplitude": 5,
                    "cells": 6,
                    "fill": "#0c0a09",
                    "rim": "#ea580c",
                    "rim_px": 2,
                    "grass": {"count": 40, "height": [3, 8], "color": "#fb923c"},
                },
            ],
        },
        "starlight_cosmos": {
            **common,
            "seed": 606,
            "layers": [
                {
                    "id": "sky",
                    "kind": "sky",
                    "colors": ["#020617", "#0f172a", "#1e1b4b", "#3b0764"],
                    "bands": 10,
                    "dither": True,
                    "stars": {"count": 72, "color": "#fef08a", "band": [0.0, 0.50]},
                    "sun": {"x": 258, "y": 24, "radius": 10, "color": "#e9d5ff"},
                },
                {
                    "id": "clouds",
                    "kind": "clouds",
                    "scroll": 0.08,
                    "period": 320,
                    "count": 4,
                    "y_range": [12, 34],
                    "size": [7, 12],
                    "puffs": 4,
                    "fill": "#6d28d9",
                    "shade": "#3b0764",
                },
                {
                    "id": "far",
                    "kind": "ridge",
                    "role": "far",
                    "scroll": 0.20,
                    "period": 320,
                    "base_y": 122,
                    "amplitude": 34,
                    "cells": 4,
                    "octaves": 4,
                    "fill": "#1e1b4b",
                    "rim": "#a855f7",
                    "rim_px": 2,
                },
                {
                    "id": "mid",
                    "kind": "ridge",
                    "role": "mid",
                    "scroll": 0.48,
                    "period": 320,
                    "base_y": 146,
                    "amplitude": 20,
                    "cells": 5,
                    "octaves": 3,
                    "fill": "#0f172a",
                    "rim": "#c084fc",
                    "rim_px": 2,
                },
                {
                    "id": "fg",
                    "kind": "foreground",
                    "scroll": 1.0,
                    "period": 320,
                    "base_y": 170,
                    "amplitude": 5,
                    "cells": 6,
                    "fill": "#020617",
                    "rim": "#7e22ce",
                    "rim_px": 2,
                    "grass": {"count": 42, "height": [3, 8], "color": "#c084fc"},
                },
            ],
        },
    }


def write_json(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")


def emit_specs() -> None:
    OBS_SPEC_DIR.mkdir(parents=True, exist_ok=True)
    FX_SPEC_DIR.mkdir(parents=True, exist_ok=True)
    PARALLAX_SPEC_DIR.mkdir(parents=True, exist_ok=True)

    write_json(OBS_SPEC_DIR / "palette.json", {"colors": OBSTACLE_PALETTE})
    for oid, text in build_obstacle_svgs().items():
        (OBS_SPEC_DIR / f"{oid}.svg").write_text(text, encoding="utf-8", newline="\n")

    write_json(FX_SPEC_DIR / "runner_fx.fx.json", build_fx_spec())

    for bid, spec in build_parallax_specs().items():
        write_json(PARALLAX_SPEC_DIR / f"{bid}.parallax.json", spec)

    print(f"Emitted 12 obstacle SVGs + palette, 1 FX spec, and 6 parallax specs under {SPEC_ROOT}")


def run_tool(cmd: list[str], label: str) -> str:
    env = {**os.environ, "PYTHONUTF8": "1", "PYTHONDONTWRITEBYTECODE": "1"}
    proc = subprocess.run(cmd, cwd=str(REPO_ROOT), capture_output=True, text=True, encoding="utf-8", errors="replace", env=env)
    if proc.returncode != 0:
        raise RuntimeError(
            f"{label} failed (exit {proc.returncode})\nCMD: {' '.join(cmd)}\nSTDOUT: {proc.stdout}\nSTDERR: {proc.stderr}"
        )
    return proc.stdout.strip()


def clean_dir(path: Path) -> None:
    if path.exists():
        shutil.rmtree(path)


def build_all(py_exe: str, copy_outputs: bool, preview_dir: Path) -> dict[str, Any]:
    STAGE_ROOT.mkdir(parents=True, exist_ok=True)
    summary: dict[str, Any] = {
        "art_source": "code",
        "disclosure": "100% code-drawn via Agent Sprite Forge (no image model)",
        "obstacles": {},
        "fx": {},
        "parallax": {},
        "warns": [],
        "fails": [],
    }

    palette_path = OBS_SPEC_DIR / "palette.json"

    # 1. Obstacles (12 crisp portable SVGs)
    for oid in OBSTACLE_ORDER:
        svg_path = OBS_SPEC_DIR / f"{oid}.svg"
        out_dir = STAGE_ROOT / "obstacles" / oid
        clean_dir(out_dir)

        lint_out = run_tool(
            [py_exe, str(SVG_RENDER_PY), "lint", "--svg", str(svg_path), "--profile", "pixel", "--compile", "--palette", str(palette_path)],
            f"svg_lint:{oid}",
        )
        render_out = run_tool(
            [
                py_exe,
                str(SVG_RENDER_PY),
                "render",
                "--svg",
                str(svg_path),
                "--palette",
                str(palette_path),
                "--output-dir",
                str(out_dir),
                "--crisp",
                "--zoom",
                "4",
                "--strict-qc",
            ],
            f"svg_render:{oid}",
        )
        meta = json.loads((out_dir / "codeart-meta.json").read_text(encoding="utf-8"))
        qa = meta["qa"]
        summary["obstacles"][oid] = {
            "lint": json.loads(lint_out),
            "render": json.loads(render_out),
            "qa_status": qa["status"],
            "checks": qa["checks"],
            "png": str(out_dir / "base" / f"{oid}.png"),
        }
        for chk in qa["checks"]:
            if chk["status"] == "warn":
                summary["warns"].append({"asset": f"obstacle:{oid}", **chk})
            elif chk["status"] == "fail":
                summary["fails"].append({"asset": f"obstacle:{oid}", **chk})

    # 2. FX (4 animated clips -> Godot SpriteFrames)
    fx_spec_path = FX_SPEC_DIR / "runner_fx.fx.json"
    fx_stage = STAGE_ROOT / "fx" / "runner_fx"
    fx_engine_stage = STAGE_ROOT / "fx" / "runner_fx-engine"
    clean_dir(fx_stage)
    clean_dir(fx_engine_stage)

    fx_out = run_tool(
        [
            py_exe,
            str(FX_BUILD_PY),
            "--spec",
            str(fx_spec_path),
            "--output-dir",
            str(fx_stage),
            "--route",
            "pixel",
            "--build-clips",
            "--strict-qc",
        ],
        "fx_build:runner_fx",
    )
    export_out = run_tool(
        [
            py_exe,
            str(EXPORT_ENGINE_PY),
            "--clips",
            str(fx_stage / "compiled-clips" / "animation-clips.json"),
            "--target",
            "godot-spriteframes",
            "--sampling",
            "nearest",
            "--godot-fps",
            "60",
            "--name",
            "runner_fx",
            "--output-dir",
            str(fx_engine_stage),
        ],
        "export_engine:runner_fx",
    )
    fx_meta = json.loads((fx_stage / "codeart-meta.json").read_text(encoding="utf-8"))
    fx_qa = fx_meta["qa"]
    eng_meta = json.loads((fx_engine_stage / "engine-export.json").read_text(encoding="utf-8"))
    eng_qa = eng_meta.get("qa", {})
    summary["fx"]["runner_fx"] = {
        "build": json.loads(fx_out),
        "export": json.loads(export_out),
        "qa_status": fx_qa["status"],
        "checks": fx_qa["checks"],
        "engine_qa_status": eng_qa.get("status"),
        "engine_checks": eng_qa.get("checks", []),
    }
    for chk in fx_qa["checks"]:
        if chk["status"] == "warn":
            summary["warns"].append({"asset": "fx:runner_fx", **chk})
        elif chk["status"] == "fail":
            summary["fails"].append({"asset": "fx:runner_fx", **chk})
    for chk in eng_qa.get("checks", []):
        if chk["status"] == "warn":
            summary["warns"].append({"asset": "fx:runner_fx-engine", **chk})
        elif chk["status"] == "fail":
            summary["fails"].append({"asset": "fx:runner_fx-engine", **chk})

    # 3. Parallax (6 seam-proven multi-layer biome packs)
    for bid in build_parallax_specs().keys():
        pspec_path = PARALLAX_SPEC_DIR / f"{bid}.parallax.json"
        p_stage = STAGE_ROOT / "parallax" / bid
        clean_dir(p_stage)

        p_out = run_tool(
            [
                py_exe,
                str(PARALLAX_BUILD_PY),
                "--spec",
                str(pspec_path),
                "--output-dir",
                str(p_stage),
                "--validate",
                "--sweep-frames",
                "25",
                "--strict-qc",
            ],
            f"parallax_build:{bid}",
        )
        p_qa = json.loads((p_stage / "parallax-qa.json").read_text(encoding="utf-8"))
        val_rep = json.loads((p_stage / "validate-parallax.json").read_text(encoding="utf-8"))
        summary["parallax"][bid] = {
            "build": json.loads(p_out),
            "qa_status": p_qa["status"],
            "checks": p_qa["checks"],
            "validate_passed": val_rep.get("passed", False),
            "validate_issues": val_rep.get("issues", []),
            "seams": {k: {"seam_over_p95": round(v["seam_over_p95"], 4)} for k, v in p_qa.get("seams", {}).items()},
        }
        for chk in p_qa["checks"]:
            if chk["status"] == "warn":
                summary["warns"].append({"asset": f"parallax:{bid}", **chk})
            elif chk["status"] == "fail":
                summary["fails"].append({"asset": f"parallax:{bid}", **chk})

    write_json(STAGE_ROOT / "task2-build-summary.json", summary)

    if copy_outputs:
        OUT_OBS_DIR.mkdir(parents=True, exist_ok=True)
        OUT_FX_DIR.mkdir(parents=True, exist_ok=True)
        OUT_BIOME_DIR.mkdir(parents=True, exist_ok=True)
        preview_dir.mkdir(parents=True, exist_ok=True)

        # Copy 12 obstacle 1x lossless PNGs
        for oid in OBSTACLE_ORDER:
            shutil.copy2(STAGE_ROOT / "obstacles" / oid / "base" / f"{oid}.png", OUT_OBS_DIR / f"{oid}.png")

        # Copy FX SpriteFrames & atlas
        godot_fx_dir = fx_engine_stage / "godot"
        shutil.copy2(godot_fx_dir / "runner_fx.tres", OUT_FX_DIR / "runner_fx.tres")
        for atlas in sorted(godot_fx_dir.glob("runner_fx-atlas-*.png")):
            shutil.copy2(atlas, OUT_FX_DIR / atlas.name)

        # Copy 6 biome parallax layers (keeping existing _landmark.png & _track.png intact!)
        for bid in build_parallax_specs().keys():
            p_stage = STAGE_ROOT / "parallax" / bid
            for layer_id in ("sky", "clouds", "far", "mid", "fg"):
                shutil.copy2(p_stage / f"{layer_id}.png", OUT_BIOME_DIR / f"{bid}_{layer_id}.png")
            shutil.copy2(p_stage / "sweep-sheet.png", preview_dir / f"parallax_{bid}_sweep.png")

        # Build ALL_OBSTACLES_SHEET.png (4x3 grid, 2x zoom, clean check bg + slide z_min reference line)
        cell_w, cell_h = 160, 168
        cols, rows = 4, 3
        sheet = Image.new("RGBA", (cols * cell_w + 20, rows * cell_h + 20), (226, 232, 240, 255))
        draw = ImageDraw.Draw(sheet)
        for idx, oid in enumerate(OBSTACLE_ORDER):
            r, c = divmod(idx, cols)
            ox = 10 + c * cell_w
            oy = 10 + r * cell_h
            bg = (241, 245, 249, 255) if oid not in {"hanging_vine", "spore_trampoline", "laser_gate", "meteor_roller", "ember_bar", "magma_vent"} else (30, 41, 59, 255)
            draw.rectangle([ox + 4, oy + 4, ox + cell_w - 4, oy + cell_h - 4], fill=bg, outline=(19, 28, 53, 255), width=2)
            im = Image.open(OUT_OBS_DIR / f"{oid}.png").convert("RGBA")
            big = im.resize((128, 128), Image.Resampling.NEAREST)
            sheet.alpha_composite(big, (ox + 16, oy + 12))
            if oid in SLIDE_OBSTACLES:
                # Reference line for visual_bottom_z target (y=36..38 -> scaled 2x: +74)
                draw.line([(ox + 12, oy + 12 + 74), (ox + cell_w - 12, oy + 12 + 74)], fill=(239, 68, 68, 255), width=2)
            draw.text((ox + 10, oy + 144), oid, fill=(248, 250, 252, 255) if bg[0] < 100 else (19, 28, 53, 255))
        sheet.save(preview_dir / "ALL_OBSTACLES_SHEET.png", optimize=False)

        # Build RUNNER_FX_SHEET.png (vertical stack of the 4 review sheets)
        rev_imgs = [
            Image.open(fx_stage / "review" / f"{eid}.png").convert("RGBA")
            for eid in ("dash_burst", "answer_smash", "shield_crack", "dust_puff")
        ]
        max_w = max(im.width for im in rev_imgs)
        tot_h = sum(im.height for im in rev_imgs) + 24
        fx_sheet = Image.new("RGBA", (max_w + 16, tot_h), (19, 28, 53, 255))
        cur_y = 8
        for im in rev_imgs:
            fx_sheet.alpha_composite(im, (8, cur_y))
            cur_y += im.height + 4
        fx_sheet.save(preview_dir / "RUNNER_FX_SHEET.png", optimize=False)

    return summary


def main() -> int:
    parser = argparse.ArgumentParser(description="Build Math Runner v5.1 Task 2 Forge assets")
    parser.add_argument("--emit-only", action="store_true", help="Only write specs without invoking Forge CLIs")
    parser.add_argument("--build", action="store_true", help="Emit specs and run all Forge CLIs")
    parser.add_argument("--copy-outputs", action="store_true", help="Copy published assets into Godot & preview dir")
    parser.add_argument("--preview-dir", default=str(DEFAULT_PREVIEW_DIR), help="Preview output directory")
    args = parser.parse_args()

    emit_specs()
    if args.emit_only and not args.build:
        return 0

    if args.build:
        summary = build_all(sys.executable, args.copy_outputs, Path(args.preview_dir))
        print(
            json.dumps(
                {
                    "obstacles": len(summary["obstacles"]),
                    "fx": list(summary["fx"].keys()),
                    "parallax": len(summary["parallax"]),
                    "warns": summary["warns"],
                    "fails": summary["fails"],
                },
                indent=2,
            )
        )
        return 1 if summary["fails"] else 0

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
