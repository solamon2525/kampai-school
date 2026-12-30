# Math Runner — Art Direction Brief (Style Bible v5.0)

## 1. Technical Frame
- **Engine:** Godot 4.4.1 (`GL Compatibility`, Web export `.pck <= 1.8 MB`, shared WASM).
- **View / Projection:** Side-scrolling 2.5D 4-lane runner (`x`, `lane_y`, `altitude_z`).
- **Native Resolution:** `640×360` (`canvas_items` stretch, `expand` aspect).
- **Texture Filtering:** Nearest-neighbor (`default_texture_filter=0`, crisp pixel art, zero blur).
- **Transparency:** Straight-alpha RGBA PNGs for all actors, props, parallax cutouts, hazards, and bosses; opaque RGB sky plates for background gradients.
- **Texture Budget:** Entire `assets/sprites/` pack stays compact (`<= 450 KB` compressed in `.pck`) using clean quantized Hi-bit palettes.

## 2. Visual Identity — Hi-bit 16-bit Bright Adventure
- **Shape Language:** Chunky, readable toybox silhouettes with exaggerated proportions (large expressive eyes, bright headgear/scarves/wings, wide clean lane lanes) so kids can parse every hero, obstacle, and answer gate instantly at `640×360` and on narrow `360px` phones.
- **Line / Edge Treatment:** Crisp **1 px `#131C35` deep-indigo ink outline** around every foreground actor, boss, hazard, pickup, and answer gate. Distant parallax layers omit dark outlines so actors pop forward with strong figure-ground separation.
- **Lighting & Shading:** Warm **top-left sunlit key light** with 3–4 tone ramps (deep shadow, base fill, bright mid-highlight, specular rim glint) and selective pixel-art dither/cluster highlights. Never flat single-color rectangles.
- **Value Structure:**
  - **Sky / Far / Mid parallax:** Soft atmospheric values, lower contrast, desaturated edges.
  - **Lanes / Track strips:** Mid-value textured ground bands with crisp alternating lane borders and subtle depth separation.
  - **Actors / Bosses / Hazards / Gates:** High saturation, high value contrast, `#131C35` ink edge, grounded dark contact shadow.

## 3. Biome Palette Table
| Biome ID | Thai Name | Sky Top → Horizon | Track A / B | Accent | Landmark |
|---|---|---|---|---|---|
| `windmill_meadow` | ทุ่งกังหันสายลม | `#38bdf8` → `#bae6fd` | `#84cc16` / `#65a30d` | `#fef08a` | Wooden Windmill |
| `luminous_mushroom` | ป่าเห็ดเรืองแสง | `#1e1b4b` → `#312e81` | `#334155` / `#27354a` | `#2dd4bf` | Giant Glow Mushroom |
| `sun_pyramid` | ทะเลทรายพีระมิด | `#f59e0b` → `#fde68a` | `#d97706` / `#c26a0a` | `#fef3c7` | Golden Sun Pyramid |
| `crystal_glacier` | แดนหิมะผลึกแก้ว | `#0ea5e9` → `#e0f2fe` | `#7dd3fc` / `#38bdf8` | `#ffffff` | Crystal Ice Arch |
| `molten_caldera` | ภูเขาไฟหลอมทอง | `#450a0a` → `#991b1b` | `#292524` / `#3b2f2f` | `#fbbf24` | Active Caldera Peak |
| `starlight_cosmos` | ห้วงอวกาศดวงดาว | `#020617` → `#172554` | `#1e293b` / `#252f4f` | `#fde047` | Ringed Star Planet |

## 4. Gameplay Readability & Pedagogy Locks
- **No-Spoiler Answer Gates:** All lane gates render `answer_gate_neutral.png` identically before collision with bold `#131C35` digits on a warm bright cream plaque (`#fef9c3`). Emerald (`answer_gate_ok.png`) and coral (`answer_gate_wrong.png`) states appear **only after** collision resolution.
- **Action Signifiers:**
  - `jump` hazards sit low on the lane (`y=24..62` baseline).
  - `slide` hazards hang overhead with a visible clear gap beneath them (`y=0..38`).
  - `dash`-breakable hazards display bright diagonal fracture cracks across their center.
  - `beneficial` pads (`spore_trampoline`) glow teal with sparkle rims.
- **WCAG 2.3.1 & Reduced Motion:** Hit-flash, `speed_lines.gdshader`, `boss_shield.gdshader`, `biome_tint.gdshader`, and atmospheric particles honor `KampaiJuice.reduce_flash` and `KampaiJuice.reduce_shake`.
- **Custom Character Studio Bridge:** `KAMPAI_BRIDGE_IN.customSprites` PNGs (4×4 grid or 8×1 strip) override hero sheets safely via `CustomSpriteLoader` with zero-error fallback to built-in Hi-bit sheets.

## 5. Animation & Pivot Conventions
- **Hero Strips (`512×64`):** 8 frames × `64×64` — `idle, run0, run1, run2, jump, slide, dash, happy`. Pivot at `(32, 58)` ground contact.
- **Boss Strips (`256×128`):** 2 frames × `128×128` — `idle/hover, charge/attack`. Pivot at `(64, 114)`.
- **Obstacles (`64×64`):** Ground/overhead aligned cleanly to `RunnerController` hurtbox heights.
- **Props:** `answer_gate_*.png` (`64×96`), `powerup_sheet.png` (`224×32`, 7×`32×32`), `coin_sheet.png` (`96×24`, 4×`24×24`), `shield_aura.png` (`64×64`).

## 6. Provenance
All raster assets in `godot-projects/math-runner/assets/sprites/` are generated deterministically by `godot-projects/math-runner/tools/generate_hibit_assets.py` (original in-repo Pillow pipeline, MIT-compatible Kampai School internal asset). Previews live outside the Godot project in scratch so `.pck` stays lean.
