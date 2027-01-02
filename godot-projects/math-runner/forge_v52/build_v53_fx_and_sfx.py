#!/usr/bin/env python3
"""
Math Runner v5.3.0 — PixelFX (patch-gg/pixelfx, MIT) & Studio WAV SFX (owoevan-dev/sfx-skill) Builder.

Art & Audio Provenance:
  - VFX: code-drawn by pixelfx (https://github.com/patch-gg/pixelfx, MIT, Copyright Patch & Hugo Duprez)
  - SFX: synthesized via sound-effects skill (https://github.com/owoevan-dev/sfx-skill, MIT)
"""

from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import wave
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[3]
GODOT_ROOT = REPO_ROOT / "godot-projects" / "math-runner"
STAGE_DIR = GODOT_ROOT / "forge_v52" / "_stage_v53"
FX_OUT_DIR = GODOT_ROOT / "assets" / "sprites" / "fx"
SFX_OUT_DIR = GODOT_ROOT / "assets" / "audio" / "sfx"

PIXELFX_DIR = Path(os.environ.get("PIXELFX_DIR", r"C:\Users\Admin\.tools\pixelfx"))
BUILD_CLIPS_PY = REPO_ROOT / ".agents" / "skills" / "generate2dsprite" / "scripts" / "build_animation_clips.py"
EXPORT_ENGINE_PY = REPO_ROOT / ".agents" / "skills" / "generate2dsprite" / "scripts" / "export_engine.py"
SFX_PY = REPO_ROOT / ".agents" / "skills" / "sound-effects" / "scripts" / "sfx.py"

FX_CELL = 80

# 7 Math Runner VFX clips mapped to hand-crafted patch-gg/pixelfx effects
FX_SPECS: list[tuple[str, str, int, int]] = [
    # (clip_name, pixelfx_id, target_frames, tick_per_frame)
    ("dash_burst",     "impacts/hit-spark",      6, 3),
    ("answer_smash",   "pickups/collect-burst",  6, 4),
    ("shield_crack",   "ice/ice-shatter",        6, 4),
    ("dust_puff",      "impacts/blunt-hit",      6, 4),
    ("slam_shockwave", "impacts/ground-slam",    6, 4),
    ("boss_hit_burst", "impacts/crit-hit",       6, 3),
    ("coin_sparkle",   "pickups/power-star",     6, 4),
]


def run_cmd(cmd: list[str], cwd: Path) -> str:
    env = os.environ.copy()
    env["PYTHONUTF8"] = "1"
    proc = subprocess.run(cmd, cwd=str(cwd), env=env, capture_output=True, text=True)
    if proc.returncode != 0:
        raise RuntimeError(f"Failed ({proc.returncode}): {' '.join(cmd)}\nSTDOUT:\n{proc.stdout}\nSTDERR:\n{proc.stderr}")
    return proc.stdout


def fit_frame_to_cell(im: Image.Image, cell: int = FX_CELL) -> Image.Image:
    """Scale proportionally to fit inside cell x cell and center, preserving crisp alpha."""
    w, h = im.size
    scale = min((cell - 4) / max(1, w), (cell - 4) / max(1, h), 1.0)
    nw = max(1, int(round(w * scale)))
    nh = max(1, int(round(h * scale)))
    resized = im.resize((nw, nh), Image.Resampling.NEAREST if scale >= 0.99 else Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (cell, cell), (0, 0, 0, 0))
    ox = (cell - nw) // 2
    oy = (cell - nh) // 2
    canvas.alpha_composite(resized, (ox, oy))
    return canvas


def build_pixelfx_pack() -> dict[str, Any]:
    if not (PIXELFX_DIR / "tools" / "render.mjs").exists():
        raise FileNotFoundError(f"pixelfx checkout not found at {PIXELFX_DIR}")

    fx_stage = STAGE_DIR / "fx"
    if fx_stage.exists():
        shutil.rmtree(fx_stage)
    frames_dir = fx_stage / "frames"
    frames_dir.mkdir(parents=True, exist_ok=True)

    frame_entries: list[dict[str, str]] = []
    clips_manifest: dict[str, Any] = {}
    contact_rows: list[tuple[str, list[Image.Image]]] = []
    idx = 0

    for clip_name, pfx_id, target_n, tick_dur in FX_SPECS:
        run_cmd(["node", "tools/render.mjs", pfx_id, "--sheet"], cwd=PIXELFX_DIR)
        rec_dir = PIXELFX_DIR / "records" / pfx_id
        short_name = pfx_id.split("/")[-1]
        sheet_png = rec_dir / f"{short_name}.png"
        sheet_json = rec_dir / f"{short_name}.json"
        meta = json.loads(sheet_json.read_text(encoding="utf-8"))
        sheet_img = Image.open(sheet_png).convert("RGBA")

        raw_frames: list[Image.Image] = []
        frames_obj = meta.get("frames", {})
        if isinstance(frames_obj, dict):
            frame_list = list(frames_obj.values())
        else:
            frame_list = list(frames_obj)

        for entry in frame_list:
            fr = entry["frame"]
            crop = sheet_img.crop((fr["x"], fr["y"], fr["x"] + fr["w"], fr["y"] + fr["h"]))
            arr = np.array(crop)
            # Keep only frames with visible pixels (build_animation_clips refuses empty frames)
            if int(np.sum(arr[:, :, 3] > 16)) >= 12:
                raw_frames.append(crop)

        if len(raw_frames) < target_n:
            chosen = raw_frames
        else:
            # Sample evenly across the active visible lifecycle of the effect
            picks = np.linspace(0, len(raw_frames) - 1, target_n).round().astype(int).tolist()
            chosen = [raw_frames[i] for i in picks]

        clip_indices: list[int] = []
        clip_imgs: list[Image.Image] = []
        for fi, cimg in enumerate(chosen):
            fitted = fit_frame_to_cell(cimg, FX_CELL)
            fname = f"{clip_name}_{fi:02d}.png"
            fitted.save(frames_dir / fname)
            frame_entries.append({"name": f"{clip_name}_{fi:02d}", "file": f"frames/{fname}"})
            clip_indices.append(idx)
            clip_imgs.append(fitted)
            idx += 1

        clips_manifest[clip_name] = {
            "frames": clip_indices,
            "ticks": [tick_dur] * len(clip_indices),
            "loop_policy": "oneshot",
            "role": "fx",
            "events": [],
        }
        contact_rows.append((clip_name, clip_imgs))

    manifest = {
        "schema": "generate2dsprite.animation_clips.v2",
        "art_source": "code",
        "placeholder": False,
        "pixel_art": True,
        "sampling": "nearest",
        "anchor_px": [FX_CELL // 2, FX_CELL // 2],
        "frames": frame_entries,
        "clips": clips_manifest,
        "states": {c: c for c, _, _, _ in FX_SPECS},
    }
    manifest_path = fx_stage / "clips.json"
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")

    clips_out = fx_stage / "clips_pkg"
    run_cmd([
        sys.executable, str(BUILD_CLIPS_PY),
        "--manifest", str(manifest_path),
        "--output-dir", str(clips_out),
        "--no-reviews",
        "--near-duplicate-mae", "0.2",
    ], cwd=REPO_ROOT)

    export_out = fx_stage / "godot_export"
    run_cmd([
        sys.executable, str(EXPORT_ENGINE_PY),
        "--clips", str(clips_out / "animation-clips.json"),
        "--target", "godot-spriteframes",
        "--output-dir", str(export_out),
        "--name", "runner_fx",
        "--sampling", "nearest",
        "--padding", "2",
        "--extrude", "1",
    ], cwd=REPO_ROOT)

    # Copy exported runner_fx.tres + atlas + MIT CREDITS.txt into Godot project
    FX_OUT_DIR.mkdir(parents=True, exist_ok=True)
    for f in (export_out / "godot").iterdir():
        if f.suffix in (".tres", ".png"):
            shutil.copy2(f, FX_OUT_DIR / f.name)

    credits_txt = (
        "Math Runner VFX (runner_fx.tres / runner_fx-atlas-00.png)\n"
        "Code-drawn pixel art effects rendered from pixelfx (v0.3.1, MIT License):\n"
        "  https://github.com/patch-gg/pixelfx\n"
        "  Copyright (c) 2026 Patch\n"
        "  Copyright (c) 2026 Hugo Duprez\n"
        "Effects included:\n"
        + "\n".join(f"  - {c} <- {pid}" for c, pid, _, _ in FX_SPECS)
        + "\n"
    )
    (FX_OUT_DIR / "CREDITS.txt").write_text(credits_txt, encoding="utf-8")

    # Build visual preview contact sheet
    scale = 2
    cell = FX_CELL * scale
    cols = max(len(imgs) for _, imgs in contact_rows)
    sheet = Image.new("RGBA", (160 + cols * (cell + 6) + 6, len(contact_rows) * (cell + 6) + 6), (16, 22, 38, 255))
    from PIL import ImageDraw
    draw = ImageDraw.Draw(sheet)
    for ri, (cname, imgs) in enumerate(contact_rows):
        y = 6 + ri * (cell + 6)
        draw.text((10, y + cell // 2 - 6), f"{cname} ({len(imgs)}f)", fill=(248, 250, 252, 255))
        for ci, im in enumerate(imgs):
            x = 160 + ci * (cell + 6)
            draw.rectangle([x, y, x + cell, y + cell], fill=(28, 38, 62, 255))
            sheet.alpha_composite(im.resize((cell, cell), Image.Resampling.NEAREST), (x, y))
    preview_path = fx_stage / "runner_fx_preview.png"
    sheet.save(preview_path)

    return {"clips": len(FX_SPECS), "frames": idx, "preview": str(preview_path)}


def downsample_wav_22k_mono(wav_path: Path, target_rate: int = 22050) -> int:
    """Compact WAV to 22050 Hz mono 16-bit PCM to keep Godot .pck lean and crisp."""
    with wave.open(str(wav_path), "rb") as wf:
        ch = wf.getnchannels()
        sw = wf.getsampwidth()
        sr = wf.getframerate()
        raw = wf.readframes(wf.getnframes())
    if sw != 2:
        return wav_path.stat().st_size
    data = np.frombuffer(raw, dtype=np.int16).astype(np.float32)
    if ch > 1:
        data = data.reshape(-1, ch).mean(axis=1)
    if sr != target_rate and len(data) > 1:
        new_len = max(1, int(round(len(data) * target_rate / sr)))
        x_old = np.linspace(0.0, 1.0, len(data))
        x_new = np.linspace(0.0, 1.0, new_len)
        data = np.interp(x_new, x_old, data)
    out_i16 = np.clip(np.round(data), -32768, 32767).astype(np.int16)
    with wave.open(str(wav_path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(target_rate)
        wf.writeframes(out_i16.tobytes())
    return wav_path.stat().st_size


def build_sfx_bank() -> dict[str, Any]:
    sfx_stage = STAGE_DIR / "sfx"
    if sfx_stage.exists():
        shutil.rmtree(sfx_stage)
    sfx_stage.mkdir(parents=True, exist_ok=True)

    # All 16 Math Runner SFX tuned to C-major / pentatonic scale (C5=523.25, D5=587.33, E5=659.25, G5=783.99, A5=880, C6=1046.5)
    recipes = [
        "lane_whoosh=ui.open,base_hz=587.33,seconds=0.10",
        "jump=retro.jump,base_hz=329.63,sweep=12,duty=0.5,seconds=0.17",
        "land=retro.hit,base_hz=196.0,noise_index=10,seconds=0.08",
        "fast_fall=scifi.zap,start_hz=1174.66,end_hz=261.63,seconds=0.18",
        "slide=ui.toggle_off,base_hz=659.25,sweep=9,seconds=0.14",
        "dash=scifi.zap,start_hz=1567.98,end_hz=523.25,seconds=0.20",
        "coin=retro.coin,base_hz=1046.5,duty=0.25,seconds=0.24",
        "answer_ok=magic.pickup_chime,base_hz=783.99,seconds=0.38",
        "answer_wrong=ui.error,base_hz=220.0,roughness=0.65,seconds=0.18",
        "boss_warn=scifi.console_beep,base_hz=880.0,beeps=3,seconds=0.32",
        "boss_hit=retro.hit,base_hz=392.0,noise_index=13,seconds=0.14",
        "boss_defeat=retro.explosion,start_index=3,end_index=13,seconds=0.65",
        "shield_break=scifi.shield_hit,base_hz=659.25,seconds=0.36",
        "powerup=retro.powerup,base_hz=329.63,rise=12,seconds=0.45",
        "fever=magic.cast,base_hz=523.25,seconds=0.55",
        "ui_click=ui.select,base_hz=1046.5,seconds=0.05",
    ]
    out_log = run_cmd([sys.executable, str(SFX_PY), "make", *recipes, "--into", str(sfx_stage)], cwd=REPO_ROOT)

    SFX_OUT_DIR.mkdir(parents=True, exist_ok=True)
    total_bytes = 0
    wav_count = 0
    for f in sorted(sfx_stage.iterdir()):
        if f.suffix == ".wav":
            dst = SFX_OUT_DIR / f.name
            shutil.copy2(f, dst)
            total_bytes += downsample_wav_22k_mono(dst, 22050)
            wav_count += 1
        elif f.name == "origin.json":
            shutil.copy2(f, SFX_OUT_DIR / f.name)

    return {"wav_count": wav_count, "total_bytes": total_bytes, "log_tail": out_log.strip().splitlines()[-4:]}


def main() -> None:
    fx_res = build_pixelfx_pack()
    sfx_res = build_sfx_bank()
    print(json.dumps({"fx": fx_res, "sfx": sfx_res}, ensure_ascii=True))


if __name__ == "__main__":
    main()
