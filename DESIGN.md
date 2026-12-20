---
version: alpha
name: โรงเรียนบ้านคำไผ่
description: Two-surface design system — Frontend (airy green+white) + Backend (solid dark admin)
colors:
  primary: "#157F3C"
  primary-light: "#33AE60"
  primary-pale: "#E5F0E7"
  primary-deep: "#0F5C2C"
  background: "#FFFFFF"
  foreground: "#14291C"
  accent: "#33AE60"
  accent-soft: "#FFD874"
  muted: "#F0F7F1"
  muted-foreground: "#568165"
  border: "#C8DECE"
  destructive: "#DC2626"
  admin-bg: "#F4F6F8"
  admin-surface: "#FFFFFF"
  admin-sidebar: "#1F2937"
  admin-sidebar-fg: "#F3F4F6"
  admin-text: "#1F2937"
  admin-text-muted: "#6B7280"
  admin-border: "#E5E7EB"
  admin-dark-bg: "#0F172A"
  admin-dark-surface: "#1E293B"
  admin-dark-sidebar: "#0B1220"
  admin-dark-text: "#F1F5F9"
  admin-dark-text-muted: "#94A3B8"
  admin-dark-border: "#334155"
typography:
  h1:
    fontFamily: Sarabun
    fontSize: 3rem
    fontWeight: 700
    lineHeight: 1.15
  h2:
    fontFamily: Sarabun
    fontSize: 2.25rem
    fontWeight: 700
    lineHeight: 1.2
  h3:
    fontFamily: Sarabun
    fontSize: 1.5rem
    fontWeight: 600
    lineHeight: 1.3
  h4:
    fontFamily: Sarabun
    fontSize: 1.25rem
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: Sarabun
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.7
  body-sm:
    fontFamily: Sarabun
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.6
  label-caps:
    fontFamily: Sarabun
    fontSize: 0.75rem
    fontWeight: 700
    letterSpacing: 0.1em
rounded:
  sm: 6px
  md: 8px
  lg: 12px
  xl: 16px
  2xl: 20px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  3xl: 64px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#FFFFFF"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: 12px 24px
  button-primary-hover:
    backgroundColor: "{colors.primary-light}"
  button-secondary:
    backgroundColor: "{colors.primary-pale}"
    textColor: "{colors.primary-deep}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: 12px 24px
  card-frontend:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.2xl}"
    padding: 32px
  badge-primary:
    backgroundColor: "{colors.primary-pale}"
    textColor: "{colors.primary-deep}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.full}"
    padding: 4px 12px
  section-label:
    textColor: "{colors.accent}"
    typography: "{typography.label-caps}"
  admin-sidebar-item:
    backgroundColor: "{colors.admin-sidebar}"
    textColor: "{colors.admin-sidebar-fg}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
    padding: 8px 12px
  admin-card:
    backgroundColor: "{colors.admin-surface}"
    textColor: "{colors.admin-text}"
    rounded: "{rounded.lg}"
    padding: 20px
  admin-stat-card:
    backgroundColor: "{colors.admin-surface}"
    textColor: "{colors.admin-text}"
    rounded: "{rounded.lg}"
    padding: 16px
---

## 1. Visual Theme & Atmosphere

โรงเรียนบ้านคำไผ่ใช้ **two-surface design system** ที่แยกบุคลิกของหน้าสาธารณะออกจากหลังบ้านอย่างชัดเจน:

- **Frontend (public site):** "Airy Forest" — โล่ง สดชื่น ใช้พื้นที่ขาวเยอะ ตัดด้วยเขียวสด เหมือนเดินอยู่ในสวนป่าที่แสงส่องลงมา
- **Backend (admin dashboard):** "Quiet Operator" — สีทึบเย็น (slate dark) เน้นข้อมูลตรงไปตรงมา ไม่มีสีฉูดฉาด ลด noise ให้ผู้ใช้โฟกัสกับงาน

Live: https://kampai-school.vercel.app
Font: **Sarabun** (Google Fonts, wght 100-800) สำหรับทั้งภาษาไทยและอังกฤษ

---

## 2. School Brand Identity

| รายการ | ข้อมูล |
|---|---|
| **ปรัชญา** | นัตถิ ปัญญา สมา อาภา |
| **คำแปล** | แสงสว่างเสมอด้วยปัญญาไม่มี |
| **คำขวัญ** | เรียนดี มีคุณธรรม |
| **อัตลักษณ์** | ยิ้มง่าย ไหว้สวย |
| **สีประจำโรงเรียน** | สีขาว และสีเขียว |
| **ผู้อำนวยการ** | นายมกรธวัช แสนสง่า |

---

## 3. Two-Surface Strategy (กฎเหล็ก)

### Frontend = "Airy Forest"
- **โทนหลัก:** ขาว 70%, เขียว 20%, neutral/น้ำตาลอ่อน 10%
- **บรรยากาศ:** โล่ง โปร่ง สบายตา เหมาะกับการอ่านเนื้อหา ดูภาพ
- **สี deco อื่น:** ใส่ได้แต่ต้อง derived จาก green family (sage, mint, olive) หรือ warm-neutral (cream, sand)
- **ห้ามเด็ดขาด:** purple, violet, indigo, fuchsia, pink, magenta, electric-blue, neon-cyan

### Backend = "Quiet Operator"
- **โทนหลัก:** Slate dark (sidebar) + light slate (page bg) + white (cards)
- **บรรยากาศ:** สงบ มืออาชีพ ทึบ ไม่ดึงสายตา ตัวอักษรเด่น
- **Accent:** เขียวเดียว (เฉพาะปุ่ม CTA, active state, link, success badge)
- **ห้าม:** สีฉูดฉาดใดๆ ที่ไม่ใช่ semantic (success/warning/error)

---

## 4. Frontend Color Palette

### Primary green family
| Token | HSL | Hex | Use |
|---|---|---|---|
| `--primary` | `hsl(142 72% 29%)` | `#157F3C` | ปุ่มหลัก, header, badge, link active |
| `--primary-light` | `hsl(142 55% 44%)` | `#33AE60` | Hover state, accent icon |
| `--primary-pale` | `hsl(142 35% 93%)` | `#E5F0E7` | Section bg อ่อน, secondary button bg |
| `--primary-deep` | `hsl(142 75% 22%)` | `#0F5C2C` | Text บน pale bg (contrast pass) |

### Neutral support
| Token | HSL | Hex | Use |
|---|---|---|---|
| `--background` | `hsl(0 0% 100%)` | `#FFFFFF` | Page bg |
| `--foreground` | `hsl(142 35% 12%)` | `#14291C` | Body text หลัก |
| `--muted` | `hsl(142 20% 93%)` | `#F0F7F1` | Quiet bg (alt section) |
| `--muted-foreground` | `hsl(142 20% 42%)` | `#568165` | Secondary text |
| `--border` | `hsl(142 18% 87%)` | `#C8DECE` | Card border, divider |

### Allowed secondary accents (sparingly!)
| Token | Hex | Use |
|---|---|---|
| `--accent-soft` | `#FFD874` | Warm gold เฉพาะ award badge, highlight สำคัญ — ไม่เกิน 5% ของหน้า |
| `--destructive` | `#DC2626` | Error, delete, warning เท่านั้น |

### Forbidden on Frontend
```
❌ purple, violet, indigo, fuchsia, pink, magenta
❌ electric/neon variants ของสีใดๆ
❌ Tailwind: bg-purple-* / text-purple-* / from-purple-* / via-purple-* / to-purple-*
❌ Tailwind: bg-violet-* / bg-indigo-* / bg-fuchsia-* / bg-pink-*
❌ Hex: #6366F1 / #8B5CF6 / #A855F7 / #EC4899 / hardcoded purples
```

---

## 5. Backend (Admin) Color Palette

### Light mode (default admin)
| Token | Hex | Use |
|---|---|---|
| `--admin-bg` | `#F4F6F8` | Admin page background |
| `--admin-surface` | `#FFFFFF` | Cards, panels, table rows |
| `--admin-sidebar` | `#1F2937` | Sidebar (dark always — ตัดกับ content) |
| `--admin-sidebar-fg` | `#F3F4F6` | Sidebar text/icon |
| `--admin-sidebar-active` | `#157F3C` | Active menu item bg |
| `--admin-text` | `#1F2937` | Body text |
| `--admin-text-muted` | `#6B7280` | Secondary text, helper, placeholder |
| `--admin-border` | `#E5E7EB` | Table border, input border, divider |
| `--admin-accent` | `#157F3C` | CTA button, active link, success state ONLY |

### Backend rules
- **Sidebar เป็น dark slate ตลอดเวลา** — เพื่อให้ navigation มีน้ำหนัก แยกชัดจาก content area (เว็บใช้ light mode อย่างเดียว)
- **CTA และ active state ใช้เขียวเดียว** ไม่มีสีอื่นเลย
- **Stat cards ใช้ neutral surface + เขียว accent number** ไม่ใช้ rainbow ของสี
- **ห้าม gradient** ในหน้า admin ใดๆ (ยกเว้น progress bar ที่จำเป็น)

### 3-Bank Semantic Tokens (Light-mode only — v2.9.0)

ประกาศใน `src/index.css` (`:root`) และแมปใน `tailwind.config.ts` ใต้ `colors.bank.*` (ลบ dead `.dark { ... }` block ออกจาก `src/index.css` ถาวรตาม Rule 14.8):

| ธนาคาร | Token หลัก (`HSL`) | Soft / Border / Ink | Tailwind classes |
|---|---|---|---|
| **ธนาคารความดี (Virtue — Deep Navy)** | `--bank-virtue` (`215 68% 30%`) | `213 60% 95%` / `213 44% 80%` / `215 74% 20%` | `bg-bank-virtue`, `text-bank-virtue-foreground`, `bg-bank-virtue-soft`, `border-bank-virtue-border`, `text-bank-virtue-ink`, `border-t-bank-virtue` |
| **ธนาคารขยะ (Waste — Forest Green)** | `--bank-waste` (`152 68% 29%`) | `150 45% 94%` / `150 36% 78%` / `152 75% 19%` | `bg-bank-waste`, `text-bank-waste-foreground`, `bg-bank-waste-soft`, `border-bank-waste-border`, `text-bank-waste-ink`, `border-t-bank-waste` |
| **ธนาคารพอเพียง (Savings — Warm Gold-Bronze)** | `--bank-savings` (`35 88% 34%`) | `42 86% 94%` / `39 62% 77%` / `32 82% 24%` | `bg-bank-savings`, `text-bank-savings-foreground`, `bg-bank-savings-soft`, `border-bank-savings-border`, `text-bank-savings-ink`, `border-t-bank-savings` |

**กฎการใช้งาน 3-Bank Tokens & 5-Pillar Virtue Palette:**
- ใช้ `--bank-*` เฉพาะ **semantic badge, พื้นไอคอนอ่อน (`-soft`), และเส้นขอบบนบาง `border-t-2` (`border-t-bank-*`)** เท่านั้น — ในหน้า Admin ปุ่ม Primary CTA ยังคงใช้ `--admin-accent` สีเขียว และห้าม gradient/rainbow card fills
- **Dual-Wallet Distinction:** แต้มขยะใช้ `--bank-waste` (Forest Green) และคะแนนความดีใช้ `--bank-virtue` (Deep Navy) เสมอ เพื่อไม่ชนกับสีทอง `--bank-savings` ของธนาคารพอเพียง และห้ามนำ 2 กระเป๋ามารวมกัน
- **5-Pillar Virtue Palette (Light-only, `VIRTUE_PILLAR_META` ใน `src/lib/conductHelpers.ts`):** จิตสาธารณะ (Emerald), ความรับผิดชอบ (Sky/Ocean Blue), วินัย (Deep Navy `--bank-virtue`), ซื่อสัตย์ (Warm Amber), น้ำใจ (Warm Terracotta/Orange) — ห้ามใช้สีต้องห้าม (`purple`, `violet`, `indigo`, `pink`, `fuchsia`) โดยเด็ดขาด

---

## 6. Contrast Rules (WCAG AA — strict)

| Element | Min ratio | Example pass |
|---|---|---|
| **Body text on bg** | 4.5:1 | `#14291C` on `#FFFFFF` = 17.7:1 ✅ |
| **Large text (18pt+)** | 3.0:1 | `#157F3C` on `#FFFFFF` = 5.34:1 ✅ |
| **UI element (border, icon)** | 3.0:1 | `#C8DECE` on `#FFFFFF` = 1.27:1 ❌ → ใช้สำหรับ decorative เท่านั้น |
| **Primary text on primary-pale** | 4.5:1 | `#0F5C2C` on `#E5F0E7` = 7.2:1 ✅ — ใช้ primary-deep แทน primary |
| **Sidebar text on sidebar bg** | 4.5:1 | `#F3F4F6` on `#1F2937` = 13.6:1 ✅ |

**Enforcement:** ก่อน commit สีใหม่ ต้องตรวจ ratio ผ่าน `pnpm lint:design` หรือ https://webaim.org/resources/contrastchecker/

---

## 7. Typography Scale (Sarabun)

### Vocabulary Hub category menu exception — 17 September 2026

The English Vocabulary Hub category menu uses a light surface with navy text and gold accents, scoped in `vocab-hub-menu.css` using `--vh-*` custom properties. Gameplay surfaces remain unchanged. Category cards prioritize large images and wrapping Thai/English labels over showing all categories at once; large/standard/compact grids are documented in DESIGN-COMPONENTS.md.

For this user-requested gallery, generated soft 3D raster covers are explicitly permitted instead of the default inline-SVG illustration rule. Store optimized WebP files under `public/games/english/vocab-hub-covers/`; keep titles in HTML, use contain-fit images, and keep source prompts in the accompanying asset manifest. This exception does not extend to other UI illustrations or person avatars.

Vocabulary Hub is teaching media. It opens without student-code lookup, shows only in-session learning feedback, and does not submit game sessions, XP, or leaderboard scores. The shared category order remains an admin-managed setting.

Vocabulary Hub pronunciation starts in the same user gesture as a speaker tap. Every tap, including a repeated word, requests playback. A new request cancels the previous one; delayed callbacks may continue an English–Thai sequence only for the current request. Touch-triggered hover events never start a second reading. Speaker targets are at least 44 × 44 CSS pixels, and synthesis failures show a readable message while a missing selected voice gets one same-language default-voice retry.

| Token | Size | Weight | Line-height | Use |
|---|---|---|---|---|
| `h1` | 3rem (48px) | 700 | 1.15 | Page title (hero) |
| `h2` | 2.25rem (36px) | 700 | 1.2 | Section title |
| `h3` | 1.5rem (24px) | 600 | 1.3 | Card title, sub-section |
| `h4` | 1.25rem (20px) | 600 | 1.4 | Group title |
| `body` | 1rem (16px) | 400 | 1.7 | Paragraph (Thai needs 1.7+ for readability) |
| `body-sm` | 0.875rem (14px) | 400 | 1.6 | Caption, meta |
| `label-caps` | 0.75rem (12px) | 700 | 1, 0.1em letter-spacing, uppercase | Section label |

> **Thai readability tip:** ภาษาไทยต้อง `line-height ≥ 1.6` เพราะวรรณยุกต์เพิ่มความสูงตัวอักษร — ห้าม line-height < 1.5 บน body text

---

## 8. Component Specs + Migration → ดู `DESIGN-COMPONENTS.md`

> **เนื้อหา 5 หัวข้อย้ายไป [`DESIGN-COMPONENTS.md`](./DESIGN-COMPONENTS.md):**
> - Frontend Components specs (Hero/Card/Button/Section label/NavBar)
> - Backend Components specs (AdminSidebar/AdminCard/AdminStatCard/AdminTable)
> - Replacement Mapping (Purple → Green tokens)
> - Migration Checklist (purple offenders)
> - AI Agent Hard Rules (กฎสี/contrast/component/data/a11y/ภาษา/layout)

อ่านไฟล์ companion เมื่อกำลัง implement component, refactor legacy purple, หรือต้องการ AI Hard Rules เต็ม

---

## 13. Theme Manager — Single Source of Truth

ทุกสีของเว็บถูกควบคุมผ่าน **Theme Manager** ที่ `/admin/dashboard/theme`

### Architecture
```
school_settings.theme_colors (JSON, key-value table)
       ↓
useThemeColors() hook (TanStack Query, 5 min staleTime)
       ↓
RuntimeThemeStyles component (mounted at App root)
       ↓
<style id="kampai-runtime-theme">:root { --primary: ... }</style>
       ↓
overrides defaults from src/index.css → all Tailwind tokens reflect
```

### กฎการใช้งาน
17. **ห้ามแก้ CSS vars hardcode ใน `src/index.css`** — ค่าเริ่มต้นเท่านั้น (fallback)
   - User เปลี่ยนสีผ่าน Admin → Theme Manager → DB → runtime override
   - ค่าใน `src/index.css` คือ "ถ้า DB ว่าง ใช้นี้แทน"
18. **ห้ามอ่านสีจาก DB ตรงๆ ใน component** — ใช้ Tailwind class (`bg-primary`, etc.)
   เท่านั้น CSS vars ทำหน้าที่ resolution เอง
19. **DEFAULT_THEME** อยู่ที่ `src/lib/themeDefaults.ts` — ค่าตรงกับ DESIGN.md hex
   ถ้าจะเพิ่ม token ใหม่ ต้องเพิ่มทั้ง 3 ที่:
   1. `src/index.css` (`:root`)
   2. `tailwind.config.ts` (`colors: {...}`)
   3. `src/lib/themeDefaults.ts` (`DEFAULT_THEME` + `THEME_LABELS` + `THEME_GROUPS`)

### Tokens ที่ user แก้ได้ผ่าน Theme Manager
- `primary` + `primary-foreground`
- `secondary` + `secondary-foreground`
- `accent` + `accent-foreground`
- `background` + `foreground`
- `muted` + `muted-foreground`
- `border`
- `destructive`

### Tokens ที่ user แก้ไม่ได้ (ระบบกำหนด)
- `--ring` (always = `--primary`)
- `--input` (always = `--border`)
- `--card` / `--popover` (always = `--background`)
- `--bank-virtue-*`, `--bank-waste-*`, `--bank-savings-*` (3-bank semantic tokens — system-managed, Light-only)
- Sidebar tokens (admin only — separate task)

---

## 14. Frontend UX Rules (กฎเฉพาะที่เคยพลาด — ห้ามทำซ้ำ)

กฎต่อไปนี้สรุปจาก bug ที่เกิดขึ้นจริงในเว็บโรงเรียนหลัง refactor หลายครั้ง
ใส่ไว้เพื่อ AI agent / dev อนาคต ไม่ทำซ้ำ:

### Rule 14.1 — No gradients on nav/header/banner
❌ `bg-gradient-to-*` บน `<nav>`, `<header>`, top bar, announcement banner
✅ Solid color เท่านั้น — `bg-primary`, `bg-foreground`, `bg-accent`

**เหตุผล:** gradient ที่มี hue ต่างกัน (เช่น green→indigo) ทำให้สีเลอะ + ดูไม่เป็นมืออาชีพ
ปัญหา: Vercel screenshot show top bar เป็น green→white→purple bleed

**ข้อยกเว้น:** image overlay (`from-black/60 to-transparent`) สำหรับ legibility ของข้อความบนรูปภาพ — ใช้ได้

### Rule 14.2 — Yellow text contrast
- `text-yellow-300` / `accent-soft` (#FFD874) ใช้ได้เฉพาะบน:
  - `bg-primary` (dark forest green) ✅ contrast ~9.5:1
  - `bg-foreground` (very dark) ✅
- ❌ ห้ามใช้บน:
  - bg-gradient ที่มี white/light area (กลืน)
  - `bg-secondary` / `bg-muted` (contrast fail)
  - `bg-background` (white) — contrast 1.8:1 fail

### Rule 14.3 — Text on white bg minimum
- ❌ `text-gray-400` / `text-gray-500` บน white = อ่านยาก
- ✅ `text-foreground` (#14291C) — body default
- ✅ `text-muted-foreground` (#568165) — minimum สำหรับ secondary/helper

ปัญหา: เมนูในหน้า /documents เคยใช้ `text-gray-700` บนพื้นขาว — เกือบกลืน

### Rule 14.4 — Footer compact spacing
- Container: `py-10` (ไม่ใช่ `py-16` ใหญ่เกิน)
- Column gap: `gap-8` (ไม่ใช่ `gap-12`)
- Item gap: `space-y-1.5` หรือ `space-y-2` (ไม่ใช่ `space-y-3/4`)
- มี subtle divider ใต้ heading (`border-b border-primary-foreground/15`)
- Text size: `text-sm` ในรายการ (ไม่ใช่ default `text-base`)

ปัญหาเก่า: footer มี vertical space เยอะเกิน — ดูโล่ง

### Rule 14.5 — Theme Manager = Single Source of Truth
- สี + token ทั้งหมดควรกำหนดผ่าน `/admin/dashboard/theme`
- `school_settings.theme_colors` (JSON) override CSS vars ผ่าน `RuntimeThemeStyles`
- DESIGN.md hex = default fallback ถ้า DB ว่าง
- ห้าม hardcode สีใน component — ใช้ Tailwind class ที่ map กับ CSS var

### Rule 14.6 — Section header colors admin configurable
- Section header bg/text สามารถ override ผ่าน Theme/Menu Manager
- Default: `bg-primary text-primary-foreground`
- HomepageManager block ที่มี optional `bg_color` + `text_color` → ใช้ override

### Rule 14.7 — Menu items + nav style controlled via Menu Manager
- `/admin/dashboard/menu` — single source of truth สำหรับ navigation
- `school_settings.menu_config` (JSON) เก็บ items + style
- `SiteHeader` / `HomeNavBar` อ่านจาก `useMenuConfig()` hook (`src/hooks/useMenuConfig.ts`)
- `DEFAULT_MENU_CONFIG` (`src/lib/menuDefaults.ts`) = fallback เมื่อ DB ว่าง
- ห้าม hardcode `mainNav` / `serviceNav` array ใน component

### Rule 14.8 — Light mode only (ทั้งระบบ)
- เว็บใช้ light mode อย่างเดียว — ไม่มี theme toggle ทั้ง public/admin/portal
- `next-themes` + `ThemeToggle` ถูกถอดออกแล้ว (v1.9.1)
- เหตุผล: school brand เน้นความสว่าง โล่ง — ผู้ใช้ผู้ปกครอง/ครูส่วนใหญ่ไม่รู้จัก dark mode + ทำให้ contrast แตกบางหน้า

### Rule 14.9 — Documentation Discipline (commit + deploy = ต้อง sync ทุกที่)

ทุกครั้งที่จะ `git commit` + `git push` (deploy) **ต้องบันทึกการแก้ไขในทุกจุดที่เกี่ยวข้องก่อน**:

| ที่ต้อง update | ใน case ไหน |
|---|---|
| **`DESIGN.md`** | เปลี่ยน palette / contrast / typography / UX rules 14.x |
| **`DESIGN-COMPONENTS.md`** | เปลี่ยน component spec / replacement mapping / AI hard rules |
| **`SystemOverview.tsx`** (`versionHistory` array) | feature ใหม่ / refactor ใหญ่ → เพิ่ม version entry หัวบนสุด |

**Workflow:** code changes → update docs ในตาราง → commit atomic (ไม่แยก code/doc) → push → รายงาน user ที่ touched

**เหตุผล:** ป้องกันเอกสารหลุด/ล้าสมัย → session ใหม่อ่าน docs แล้วได้ context ปัจจุบันจริง

### Rule 14.10 — Compact spacing (หน้า public ทุกหน้า)

หน้า public ใช้พื้นที่ vertical ให้น้อยที่สุด — เน้น **"directory"** ไม่ใช่ "showroom":

| ส่วน | กฎ | ห้าม |
|---|---|---|
| Hero | `py-5 md:py-7` หรือ `py-6 md:py-8` (compact pattern เดียวกับ WasteBank.tsx) | `py-16` / `py-20` / `py-24` |
| Hero headline | `text-xl md:text-2xl lg:text-3xl` 1 บรรทัด | `text-4xl/5xl` หรือใส่ `<br>` ขึ้น 2 บรรทัด |
| Description | `text-xs md:text-sm` 1–2 บรรทัด | paragraph ยาว ≥ 3 บรรทัด |
| Section gap | `py-5` หรือ `py-6 md:py-8` (ระหว่าง section) | `py-12` ขึ้นไป |
| List item gap | `gap-2` หรือ `gap-3` | `gap-6` ขึ้นไป |
| Button height | `h-8` (size="sm") บน hero CTA | `size="lg"` ที่กิน vertical space |

**เหตุผล:** หน้า rewards v1 ใช้ `py-16 md:py-20` + headline 4xl/5xl — มือถือต้อง scroll ไกลก่อนเห็น content จริง user feedback ตรงๆ ว่า "ใช้พื้นที่มากเกินไป" — refactor ใน v1.8.7 ลด vertical height ของ above-fold ลงเกิน 50%

**ข้อยกเว้น:** หน้า marketing/landing พิเศษที่ต้องการ "showcase feel" (เช่น Index, About) — ใช้ hero `py-12 md:py-16` ได้

### Rule 14.11 — Container constraint (ห้ามล้นกรอบ)

ทุกหน้า public ที่ render หลัง `<SiteHeader />` **ต้อง wrap content ใน `max-w-7xl mx-auto`** ตาม pattern ของ WasteBank.tsx:

```tsx
<div className="min-h-screen flex flex-col bg-background">
  <SiteHeader />
  <div className="max-w-7xl mx-auto w-full bg-background flex-grow flex flex-col">
    {/* hero + content + sections ทุกอย่างไว้ในนี้ */}
  </div>
  <Footer />
</div>
```

**ห้าม:**
- ❌ ใช้ `container mx-auto` (Tailwind `container` ขยายถึง 1536px ที่ breakpoint `2xl` — ไม่ตรงกับ SiteHeader ที่ใช้ `max-w-7xl` = 1280px)
- ❌ Hero / section อยู่ระดับเดียวกับ `<SiteHeader />` แล้วใช้ full-width gradient (จะล้นเกินกรอบบนจอกว้าง)

**เหตุผล:** หน้า rewards v1 ใช้ `container mx-auto` → จอกว้าง > 1280px เนื้อหาขยายเลยกรอบ SiteHeader → user mark ว่า "ล้นขอบจอ" ใน screenshot v1.8.7

**ตรวจสอบ:** เปิดหน้าใหม่ที่ viewport ≥ 1400px → ขอบเนื้อหาต้องตรงแนวเดียวกับขอบ SiteHeader (logo ซ้าย / menu ขวา)

### Rule 14.12 — ถามก่อนตัดสินใจสิ่งที่นอกเหนือคำสั่ง (AI agent rule)

เวลา user สั่งงานสร้าง/แก้หน้า ถ้า requirement ไม่ครบหรือต้องตัดสินใจสำคัญที่ user ไม่ได้ระบุ — **AI ต้องถามก่อน ห้ามเดาเอง**

**ตัวอย่างที่ต้องถาม:**
- Layout pattern ของ hero (centered / split / asymmetric) ถ้า user ไม่ได้บอก
- Filter dimension (tier vs category vs ทั้งคู่) ถ้า user ไม่ได้ระบุ
- การ remove section ที่มีอยู่ vs เพิ่มใหม่ทับ
- Data source / schema change (เพิ่ม column ใหม่หรือใช้ของเดิม)
- Public vs portal-protected route
- Default values (เช่น list ของ category options ที่มีให้เลือก)
- Spacing/density (compact directory vs spacious showroom) ถ้าไม่ระบุ → default เป็น compact (Rule 14.10)

**ใช้ `AskUserQuestion` tool** ใน Plan Mode (Phase 1 / Phase 3) — ส่ง 1-4 คำถามชัดเจนพร้อม options

**ข้อยกเว้นที่ตัดสินใจเองได้ (ไม่ต้องถาม):**
- Implementation detail (variable name, helper function ordering)
- Bug fix แบบ obvious (typo, missing import)
- Style refactor ที่ไม่กระทบ behavior
- Convention ที่ codebase กำหนดไว้แล้ว (เช่น CLAUDE.md / DESIGN.md rule ระบุชัด)

**เหตุผล:** หน้า rewards v1 AI เลือกใช้ tier-based grouping + emerald gradient hero + 4-col tier overview strip โดยไม่ได้ถาม — user feedback หลังเห็น production ว่า "ไม่ใช่สิ่งที่ต้องการ" → เสีย time + commit cycles แก้ทับ (v1.8.7 refactor) ครั้งหน้าให้ถามก่อน ไม่ตีความเอง

### Rule 14.13 — Name + Photo Co-display (ห้ามแสดงชื่อเดียว)

ทุกที่ที่ render **ชื่อครู / ผู้บริหาร / นักเรียน** ใน UI ต้องมี **รูป (avatar)** คู่กันเสมอ — ห้าม name-only

**บังคับใช้กับ:**
- รายการ / ตาราง (list, table) — score, attendance, conduct, transactions, leaderboard
- Dropdown / Selector — ครู ผอ. นักเรียน (รวมทุก `<SelectItem>` ที่มีชื่อคน)
- Card / Profile header — parent portal "ยอดของ &lt;ชื่อนักเรียน&gt;", widget สรุป
- Comment / Author / Recorder mention — บันทึกโดย, แสดงความเห็น

**ข้อยกเว้น print-only (แคบ):** standalone worksheet ใต้ `public/games/**/*-worksheet.html` สามารถแสดงชื่อครูแบบ name-only ได้เฉพาะ native `<select>`, footer กระดาษ และช่องลงชื่อในเอกสารพิมพ์ เพราะ `<option>`/กระดาษไม่รองรับ `PersonAvatar`; ถ้าเปลี่ยนเป็น React UI, custom dropdown, card หรือตาราง ให้กลับมาใช้ `PersonAvatar` ตามกฎปกติ และ runtime ที่อ่าน staff ยังต้อง select `photo_url` ไว้เสมอ

**วิธีใช้:**
```tsx
import { PersonAvatar } from '@/components/shared/PersonAvatar';

<div className="flex items-center gap-2">
  <PersonAvatar name={s.name} photoUrl={s.photo_url} size="sm" />
  <span>{s.name}</span>
</div>
```

**Size guide:**
- `xs` (24px) — dropdown items, inline mentions
- `sm` (32px) — list rows, table cells (default)
- `md` (40px) — card content
- `lg` (56px) — hero / profile header

**ข้อบังคับ service layer:**
- ทุก service ที่ดึงชื่อคนมาแสดง → **ต้อง SELECT `photo_url`** (สำหรับ staff/teachers/administrators) หรือ `image_url` (student_council) ด้วย
- Type interface ในฝั่ง component ต้องประกาศ `photo_url: string | null` ให้ตรง

**Fallback อัตโนมัติ:** ถ้า `photoUrl` เป็น `null/undefined` → `PersonAvatar` จะ render initials เอง (ใช้ `getInitials` จาก `src/lib/avatars.ts`) ไม่ต้องเขียน fallback ซ้ำ

**ห้าม:**
- ❌ Render `<span>{name}</span>` เดี่ยว ๆ ใน list/dropdown/header
- ❌ ใช้ shadcn `<Avatar>`/`<AvatarImage>` ตรง — ต้องใช้ `<PersonAvatar>` (เพื่อให้ a11y label + initials fallback เป็น single API)
- ❌ Hardcode `<img src={photo}/>` แบบ raw — ไม่มี fallback เมื่อรูปหาย + เสี่ยงรูปบีบถ้าลืม `object-cover`

**กันรูปบีบ/ไม่สมส่วน (บังคับเชิงโครงสร้าง):**
- base `AvatarImage` (`components/ui/avatar.tsx`) ใส่ `object-cover` ถาวร → รูปคนที่ไม่ใช่จัตุรัสจะ crop กึ่งกลางพอดี ไม่ยืดบิด (ข้อยกเว้นที่ตั้งใจของกฎ "ห้ามแก้ ui" — มี comment กำกับ)
- ESLint `no-restricted-imports` ห้าม import `@/components/ui/avatar` ทุกที่ ยกเว้น `PersonAvatar.tsx` → บังคับให้ avatar คนทุกตัวผ่าน `<PersonAvatar>` (จับตอน `pnpm lint`/build)
- ถ้าต้อง render รูปคนด้วย `<img>` raw (เช่น ID card / กรอบพิเศษ) → **ต้องใส่ `object-cover`** (หรือ `object-contain` ถ้าตั้งใจให้เห็นเต็มภาพ) เสมอ

**เหตุผล:** ชื่อไทยซ้ำกันบ่อย (สมชาย, สมหญิง) — รูปช่วย recognition ทันที + สอดคล้องกับ pattern ที่ HallOfFame, HomeRightSidebar leaderboard, Staff directory ใช้แล้ว v1.12.0 audit พบ Scores/Attendance/Conduct/RecorderSelect/ParentViews/TeacherList แสดงชื่อเดียวไม่มีรูป → refactor ผ่าน `<PersonAvatar>` primitive ครั้งเดียวจบ

**ตรวจสอบ:** ทุกหน้าใหม่ที่แสดงชื่อคน → grep หา `<PersonAvatar` ในไฟล์เดียวกัน ถ้าไม่มีคือผิดกฎ

### Rule 14.14 — Game embed contract (เกมการศึกษา เก็บคะแนน)

เกม HTML ใต้ `public/games/{subject}/*.html` ที่ tracked (มี row `educational_hub_items.tracked_game = true` + `game_slug`) ต้องรองรับ **iframe embed mode** เพื่อให้ wrapper `/play/:gameSlug` รับ-ส่งข้อมูลได้:

**Contract:**
1. ตรวจ embed mode ผ่าน 2 เงื่อนไข: `window.parent !== window` **และ** query `?embed=1`
2. เมื่อ embed: รับ `postMessage({type:'init', studentCode})` จาก parent — เก็บไว้ใน scope ของเกม
3. เมื่อจบเกม: `window.parent.postMessage({type:'gameEnd', gameSlug, studentCode, score, mode, metadata}, '*')`
4. CSS class `html.embed-mode` ใช้ซ่อน UI ที่ wrapper ทำให้แทน (input ชื่อ, standalone leaderboard, ปุ่ม restart)
5. **เกมต้องเล่นแบบ standalone ได้ปกติ** — ไม่ใช่ทุกครั้งที่เปิดต้องอยู่ใน wrapper (เก็บ localStorage HighScore ไว้สำหรับโหมดเดี่ยว)

**Server-side enforcement (Migration 066 RPC `record_game_session`):**
- Rate-limit: 1 session/20s per (student_id, game_slug) — กัน accidental double-submit + spam
- Sanity: score ∈ [0, 1,000,000]; duration ≥ 5s ถ้า score > 100
- XP formula: `max(1, floor(score/10)) + sum(badge.xp_bonus)` — clamp & compute server-side
- Badge unlock: ตรวจ threshold หลัง insert session (atomic ใน transaction เดียว)

**Subject linkage (สำคัญ — ตรวจก่อน seed):**
- `educational_hub_items.subject` ต้องเป็นวิชาจริง ๆ ของเกม **ไม่ใช่ folder name** (Pizza อยู่ใน `/games/thai/` แต่เป็นเศษส่วน = คณิตศาสตร์)
- เมื่อ admin/teacher push session เข้า `score_records` → ใช้ subject จากแถวนี้

**ห้าม:**
- ❌ ส่งคะแนนเข้า `score_records` อัตโนมัติทุก session — ต้อง manual gate ที่ Student 360°
- ❌ trust `student_id` จาก iframe โดยตรง — server resolve เองจาก `student_code` ใน RPC
- ❌ INSERT `game_sessions` ตรง ๆ จาก client — ผ่าน SECURITY DEFINER RPC เท่านั้น (RLS ปิด INSERT ทุก policy)

### Rule 14.43 — Game Docs Registry (รายละเอียดเกม — บันทึกทุกครั้งที่สร้าง/แก้)

ทุกเกมต้องมี **รายละเอียดเกม** เก็บใน `game_docs` (migration 168, 1:1 กับ `educational_hub_items`):
**รูปแบบเกม / ฟีเจอร์ / เวอร์ชันบิลด์ / notes** — สเปกเดียวต่อเกม (แก้ทับ ไม่เก็บประวัติทุกแถว;
จด changelog ย่อใน `notes` ได้).

**Visibility model (สำคัญ):**
- เห็นเฉพาะ **เจ้าของเกม (`owner_staff_id`) + ผู้ดูแลระบบ (`is_admin()`)** ผ่าน RLS — **ไม่มี public read**
- ไม่ล็อกอิน / ไม่ใช่เจ้าของ / ไม่ใช่ admin → query คืน 0 แถว
- **ห้ามย้ายรายละเอียดภายใน** (`game_format`, `features`, `notes`, `updated_by`) ไปเป็นคอลัมน์ใน
  `educational_hub_items` — ตารางนั้นมี policy `public_read_ehi` เปิดอ่านทั้งแถวต่อสาธารณะสำหรับเกม published.
- ข้อยกเว้นที่ตั้งใจให้ public เห็น: `build_version` + `build_updated_at` สำหรับป้าย Build บนปกหน้ารวมเกมเท่านั้น;
  trigger กลาง sync จาก `game_docs` และห้ามใส่ changelog/ข้อมูลภายในลงสองช่องนี้.

**UI:** ปุ่ม "รายละเอียด" ในการ์ดเกมที่ `GamesTab.tsx` → `GameDocsDialog` (ดู/แก้). service = `gameDocsService`.

**กฎบันทึก (Documentation Discipline — ผูกกับ Rule 14.9):** ทุกครั้งที่ seed เกมใหม่หรือแก้เกม
ต้อง upsert `game_docs` (`ON CONFLICT (item_id) DO UPDATE`) **ใน migration เดียวกัน** + เด้งเวอร์ชัน
+ `updated_at = now()` (เทมเพลตใน `GAME.md` → "DB Migration Pattern"). เมื่อ version เปลี่ยน ระบบจะประทับ
เวลา server และ sync ป้าย `Build {version} · วันเวลา` ไปมุมล่างซ้ายของปกโดยอัตโนมัติ.

### Rule 14.44 — Student Pet Economy (คู่หูนักเรียน)

ระบบสัตว์เลี้ยงเป็น **ของสะสมและการแสดงตัวตน** ที่ต่อยอดจาก gamification เดิม โดยต้องไม่กระทบความยุติธรรมของคะแนนหรืออันดับ:

- **XP เป็นค่าประสบการณ์ตลอดชีวิต ห้ามหักซื้อของ** — ใช้เลเวล/เหรียญ/อันดับเหมือนเดิม
- เงินที่ใช้ซื้อคือ **เหรียญดาว (`Star Coins`)** แยกจาก XP และคะแนนดิบรายเกม
- รับเหรียญจาก 3 session แรกต่อวัน (จำกัดการปั๊ม) + `daily_quest_days.bonus_points`; ราคาเห็นชัด ไม่มีสุ่ม/กาชา
- สัตว์เลี้ยงและของตกแต่ง **ห้ามเพิ่มคะแนน, พลัง, เวลา หรือสิทธิ์ชนะ** (cosmetic-only)
- ตารางกระเป๋า/ธุรกรรม/คลังสัตว์เปิด RLS และ client ห้ามเขียนตรง; ซื้อ/สวมใส่ผ่าน RPC แบบ atomic เท่านั้น
- ตัวตนนักเรียนในเฟส MVP ใช้ `student_code` ตาม boundary เดียวกับ `record_game_session`; ก่อนเพิ่มของที่มีมูลค่าสูง/เงินจริง ต้องย้ายธุรกรรมไปใช้ student auth/PIN ที่ตรวจสอบฝั่ง server
- `PlayGame` ส่ง `init.pet` + `init.wallet.starCoins` ให้ KAMPAI SDK กลาง เพื่อให้เกมเลือกแสดงคู่หูได้โดยไม่ query Supabase เอง

### Rule 14.45 — Educational Hub Progressive Loading

หน้าคลังสื่อสาธารณะต้องเริ่มด้วยข้อมูลเท่าที่มองเห็น เพื่อไม่ให้คลังของครูที่มีรายการจำนวนมากชะลอทั้งหน้า:

- `ชุดเรียนพร้อมสอน` อยู่ในคลังของผู้สร้างเท่านั้น; หน้ารวมแสดงเพียงแถบสรุปพร้อมชื่อและ `PersonAvatar` ของผู้สร้าง แล้ว deep-link ไปหมวด `lesson-packs`
- หน้าคลังผู้สร้างแสดงครั้งละหนึ่งหมวดตาม chip ที่เลือก และดึงครั้งแรกไม่เกิน 24 รายการ; ปุ่ม “แสดงเพิ่ม” เพิ่มทีละ 24
- ค้นหา/ตัวกรอง/เรียงลำดับต้องส่งไป Supabase ผ่าน service พร้อม `range` และ `count` ห้ามโหลดทั้งคลังแล้วกรองใน component
- การ์ดเกมห้าม query leaderboard แยกรายการตอน render แรก; อันดับรวมอยู่ใน `GamificationHub` หรือโหลดเมื่อผู้ใช้เปิดดูโดยตั้งใจ
- การเปลี่ยนหมวดต้องควบคุมผ่าน URL `?cat=` เพื่อรองรับ deep link และไม่ใช้ `IntersectionObserver` สลับหมวดเอง

### Rule 14.46 — Academic Year Transition & Active Year Integrity (ปีการศึกษาปัจจุบันและมาตรฐาน 2569)

เมื่อระบบเปลี่ยนผ่านเข้าสู่ปีการศึกษาใหม่ (ปัจจุบันคือ **2569**) ข้อมูลและตรรกะทั่วทั้งระบบต้องรักษาความสอดคล้องกันแบบ Atomic:

- **ฐานข้อมูลและหลักสูตร (Database Integrity):** โครงสร้างรายวิชาพื้นฐาน/เพิ่มเติม 63 วิชา, การมอบหมายครูประจำชั้น 3 คู่ 6 ห้องเรียน, และการประเมินของนักเรียน ต้องมีชุดข้อมูลสำหรับปีการศึกษาปัจจุบันใน Supabase เสมอ (ห้ามปล่อยให้ปีใหม่ว่างเปล่า)
- **การตั้งค่าระบบกลาง (Single Source of Truth):** ตาราง `school_settings` ต้องเก็บค่า `academic_year = '2569'` และคอมโพเนนต์ต้องอ่านจาก `settings.academic_year` พร้อม fallback สู่ `'2569'` เสมอ ห้าม hardcode ปีเก่า ('2568') ตกค้าง
- **Service Layer Defaults:** พารามิเตอร์เริ่มต้น `academicYear` ในทุก service (`teacher-class-assignment.service.ts`, `papor-gradebook.service.ts`, `papor-evaluation.service.ts` ฯลฯ) ต้องตั้งค่าเริ่มต้นเป็น `'2569'`
- **Papor & Grading Modules:** แผงควบคุม ปพ.5 - ปพ.6, การวัดผล, การประเมิน 4 ด้าน, และการเลื่อนชั้น ต้องแสดงผลปีปัจจุบันเป็นตัวเลือกหลัก และอนุญาตให้เลือกดูปีย้อนหลังได้
- **Public & Gaming Portals:** ป้ายประกาศรับสมัครนักเรียนใหม่, แบนเนอร์หน้าแรก, กระดานผู้นำเกม (Leaderboard) และหน้ารวมคะแนน ต้องเริ่มต้นปีการศึกษาที่ 2569 โดยอัตโนมัติ

### Rule 14.15 — Color Contrast & Surface-Aware Palette (สีต้องตัดกับพื้นเสมอ)

**บังคับ:** ก่อนเขียน component ใหม่หรือเปลี่ยนสีใดๆ ต้องทำ **Contrast Pre-Check** ทุกครั้ง

#### 14.15.1 — ห้ามใช้ `dark:` prefix ทั้งระบบ
- เว็บนี้เป็น **Light Mode only** (Rule 14.8) — `dark:` class ไม่มีผลใดๆ
- ❌ `dark:text-indigo-300`, `dark:bg-slate-900/40`, `dark:border-slate-800`
- ✅ ใช้สีตรงๆ เช่น `text-slate-700`, `bg-white`, `border-slate-200`
- **เหตุผล:** ใส่ `dark:` แล้วคิดว่าครอบคลุมแล้ว ทำให้ลืมแก้สี light mode จริงๆ ที่ user เห็น

#### 14.15.2 — กฎ 2 พื้นผิว (Two-Surface Rule)
เมื่อ component มีพื้นหลังเข้ม (เช่น hero banner, gradient card) อยู่ในหน้า light:

| พื้นผิว | ฟ้อนท์/ไอคอน ที่ใช้ได้ | ❌ ห้าม |
|---|---|---|
| **พื้นเข้ม** (`bg-slate-900`, `bg-primary`, gradient เข้ม) | `text-white`, `text-white/80`, `text-yellow-300`, `text-emerald-300` | `text-slate-300`, `text-indigo-300`, `text-slate-500` (วรรณะเดียวกัน = กลืน) |
| **พื้นสว่าง** (`bg-white`, `bg-card`, `bg-slate-50`) | `text-slate-800`, `text-slate-700`, `text-foreground`, `text-muted-foreground` | `text-white`, `text-slate-100`, `text-gray-400` (อ่านไม่ออก) |

**วิธีตรวจง่าย:**
- พื้นเข้ม → ฟ้อนท์ต้อง **lightness ≥ 80%** (white, yellow-300, amber-200)
- พื้นสว่าง → ฟ้อนท์ต้อง **lightness ≤ 40%** (slate-800, gray-700, foreground)

#### 14.15.3 — ห้ามสีวรรณะเดียวกัน (Same-Hue Trap)
- ❌ `text-indigo-300` บน `bg-indigo-950` → hue เดียวกัน lightness ใกล้กัน = กลืน
- ❌ `text-slate-400` บน `bg-slate-800` → hue เดียวกัน = contrast ต่ำ
- ✅ ใช้สีที่ **ต่าง hue** หรือ **ต่าง lightness อย่างน้อย 50%** จากพื้นหลัง
- ✅ ทางที่ดีบนพื้นเข้ม ใช้ **ขาวตรงๆ** (`text-white`) แล้วค่อย tone down ด้วย opacity (`text-white/70`)

#### 14.15.4 — Contrast Pre-Check Checklist (ต้องตรวจก่อนทุกครั้ง)

ก่อนสร้างหน้าใหม่ หรือเพิ่ม/เปลี่ยนสี component ใดๆ:

```
☐ 1. ตรวจว่าหน้านี้ใช้ Light/Dark mode? → ตอบ: Light only (Rule 14.8)
☐ 2. component นี้มีพื้นหลังอะไร? → ระบุให้ชัด (เช่น bg-white, bg-slate-900)
☐ 3. ฟ้อนท์/ไอคอนที่เลือก contrast กับพื้นหลังไหม? → ตรวจ Two-Surface Rule (14.15.2)
☐ 4. มี `dark:` prefix ไหม? → ลบออกทั้งหมด (14.15.1)
☐ 5. มีสีวรรณะเดียวกับพื้นไหม? → เปลี่ยนเป็นข้ามวรรณะ (14.15.3)
☐ 6. ตรวจ index.css ว่า CSS var ที่ใช้ค่าตรง/ไม่ conflict กับ context ไหม?
```

#### 14.15.5 — ห้าม `contrast-fix` hack
- ❌ สร้าง utility class แก้สีแบบ patch (`!important`) → ปิดบังปัญหา ไม่แก้ต้นตอ
- ✅ แก้ที่ต้นทาง: ใช้สีที่ contrast ตั้งแต่แรกตาม Two-Surface Rule

**ข้อยกเว้นเดียว:** component ที่ render ทั้งบนพื้นเข้มและพื้นสว่าง (เช่น Badge ที่ reuse) → ใส่ prop `variant="light"|"dark"` เพื่อเลือกสีให้ตรง context

---

### Rule 14.16 — CSS Cascade & Color Overriding Prevention (ระวังการทับกันของกฎสีและสไตล์)

**บังคับ:** ทุกการเขียน Component ต้องระวังเรื่อง **Cascading & Rule Conflicts** เพื่อไม่ให้สไตล์อื่นหรือ CSS global เข้ามาทับจนอ่านไม่ออกหรือเลย์เอาต์พัง

#### 14.16.1 — ห้ามสไตล์ชนกัน (No Tailwind Utility Collisions)
- **ห้ามใส่ Utility Class ชนิดเดียวกันซ้ำใน Component:**
  - ❌ `<div className="bg-white bg-slate-50 text-slate-800 text-gray-700">`
  - **ความเสี่ยง:** บราวเซอร์จะเลือกสไตล์ที่ลำดับโหลดหลังสุด ทำให้สไตล์ทับกันและเพี้ยนในบางเครื่อง
  - ✅ **ใช้ `cn()` จาก `@/lib/utils` เสมอ:** ในการ merge classes หรือ conditional formatting เพื่อตัดคลาสที่ซ้ำซ้อนกันทิ้งโดยอัตโนมัติ

#### 14.16.2 — ระวัง CSS Inheritance จาก Parent (Parent Override Danger)
- **ห้ามปล่อยให้สีตัวอักษรของ Parent ครอบงำ Child ที่มีพื้นหลังต่างกัน:**
  - ❌ กำหนด `text-slate-800` ที่ Parent Div แล้วใส่ `bg-slate-900` ที่ Child Card โดยไม่ระบุสีของ Child
  - **ผลเสีย:** Child จะดึงสี `text-slate-800` มาใช้ ทำให้ตัวหนังสือสีเข้มทับบนพื้นเข้ม (กลืนหายมองไม่เห็น)
  - ✅ **กำกับสีเจาะจงให้ Child เสมอ:** บนพื้นผิวที่เปลี่ยนวรรณะเข้ม/สว่าง ต้องประกาศสีตัวอักษรขององค์ประกอบนั้นโดยตรง (Explicit Colors)

#### 14.16.3 — จัดการสไตล์ทับซ้อนใน Global CSS
- **ห้ามเขียน Custom Selector เปล่าๆ ทับ Tailwind Class ทั่วไปใน `index.css`:**
  - ❌ `h2 { color: #1e293b; }` (โดยไม่ระบุ layer หรือ specificity)
  - **ความเสี่ยง:** จะทำให้ utility อย่าง `text-primary` บน `h2` ทำงานไม่ถูกต้องในบางบราวเซอร์เพราะถูกความจำเพาะ (specificity) ของ CSS เปล่าๆ ทับ
  - ✅ **ใช้ `@layer base` หรือ `@layer components` เสมอ:** เพื่อให้ Tailwind utility classes สามารถระบุทับ (override) ได้อย่างถูกต้องตามมาตรฐาน

---

### Rule 14.17 — Page & Component Creation Pre-flight Rule (การเช็กความพร้อมและความเป็นไปได้ก่อนสร้างหน้าใหม่)

**บังคับ:** ก่อนสร้างหน้าใหม่ (`src/pages/`) หรือ Component ขนาดใหญ่ **ห้าม** ลงมือโค้ดทันที ให้รัน **Pre-flight Check** เพื่อตรวจสอบข้อจำกัดและทิศทางโครงสร้างระบบก่อนว่าสมควรและทำได้จริงไหม

#### 14.17.1 — Checklist 5 ด้านหลัก (ต้องตอบให้ได้ครบทุกข้อก่อนเริ่ม)

1. **โครงสร้างฐานข้อมูล (Database & Schema Check):**
   - *คำถาม:* หน้านี้ใช้ Table/View/RPC หรือ RLS Policy อะไรบ้าง? มีอยู่จริงหรือยัง?
   - *วิธีตรวจสอบ:* รัน queries หรือเปิดดู migration files ก่อน
   - *คำสั่ง:* ถ้ายังไม่มี ห้าม Mock ข้อมูลชั่วคราวใน Component เปล่าๆ ให้เริ่มสร้าง SQL Migration เสนอเข้าแผนก่อน

2. **ระบบสิทธิ์และการป้องกัน (Auth & Portal Protection Guard):**
   - *คำถาม:* หน้าใหม่นี้ใช้กับบทบาทใด? (Admin, Teacher, Parent, Public)
   - *วิธีปฏิบัติ:* ต้องกำหนดการครอบด้วย `<PortalProtectedRoute>` ตั้งแต่เริ่ม เพื่อให้สิทธิ์ความปลอดภัยตรงตามเงื่อนไข (Rule 14.12 & Rule 14.13)

3. **ความซ้ำซ้อนและการประหยัดโค้ด (Redundancy & Reusability):**
   - *คำถาม:* มีหน้าจอหรือ Component ที่ทำงานคล้ายกันอยู่แล้วหรือไม่? สามารถขยาย (extend) จากของเดิมได้ไหม?
   - *เป้าหมาย:* หลีกเลี่ยงการสร้างหน้าเปล่าใหม่ที่มีการทำงานซ้ำ 80% กับหน้าเดิม

4. **การเตรียม Layout และ Palette (Layout Integration):**
   - *คำถาม:* หน้าใหม่นี้อยู่ใน Context ไหน?
     - Frontend (Airy Forest): พื้นสว่าง, brand-green, Sarabun, สะอาดตา
     - Backend (Quiet Operator): พื้นหลัง `--admin-bg` (#F4F6F8), Sidebar เข้มเสมอ, ห้าม gradient บน nav
   - *เป้าหมาย:* ป้องกันการใส่โทนสีสะเปะสะปะหรือการผสมผสานปะปน

5. **สิทธิ์ของ User และ Context (Can it be done?):**
   - *คำถาม:* ฟังก์ชันที่กำลังจะทำ ได้รับความเห็นชอบหรือสอดคล้องกับ Requirement ส่วนอื่นหรือไม่? มีกฎเหล็กใดขวางอยู่หรือไม่?

#### 14.17.2 — Pre-flight Command List
ก่อนเขียนโค้ดหน้าใหม่ ให้รันคำสั่งเหล่านี้เพื่อตรวจสอบสภาพแวดล้อม:
```bash
# 1. ตรวจสอบว่ามี components ที่คล้ายกันในระบบหรือไม่ (เช่น หน้า Dashboard หรือ Table)
grep -rn "Table" src/components/admin/

# 2. ตรวจสอบ types ของ supabase เสมอเพื่อให้มั่นใจว่า schema พร้อมใช้งาน
grep -A 20 "table_name_here" src/integrations/supabase/types.ts
```

---

### Rule 14.18 — Command Palette & Global Search (Ctrl/Cmd+K)

ทุก action ที่ "เปิดหน้า" หรือ "เปิด dialog หลัก" **ควร** เข้าถึงได้จาก Command Palette เพื่อให้ผู้ใช้ขั้นสูง (admin/teacher) ทำงานเร็วโดยไม่ต้อง navigate ผ่านเมนู

- **Registry:** `src/lib/commands/registry.ts` (static commands) — เพิ่ม entry ตอนสร้าง feature ใหม่ พร้อมระบุ `roles?: ('admin'|'teacher'|'parent'|'public')[]`
- **Hotkey:** Ctrl/Cmd+K สงวนไว้สำหรับ Command Palette เท่านั้น — ห้ามใช้กับ shortcut อื่น
- **Fuzzy Search:** ใช้ index จาก `globalSearchService.fetchIndex()` (cache 5 นาทีผ่าน TanStack Query) — แสดงผลแยก group ตาม type (student/staff/news/document)
- **Affordance:** ทุก layout หลัก (AdminLayout) ต้องโชว์ปุ่ม "🔍 ค้นหา... ⌘K" ใน top bar
- **RLS:** Service ที่ดึง index ต้องอาศัย RLS เดิม — ห้ามเปิด policy เพิ่มเพื่อ search

### Rule 14.22 — ปพ. PDF Generation Standards

- **เกรด:** ใช้เกณฑ์ สพฐ. 4-point เท่านั้น — 80=4 / 75=3.5 / 70=3 / 65=2.5 / 60=2 / 55=1.5 / 50=1 / <50=0. **ห้าม** ใช้ระบบเกรดอื่น (เช่น A-F หรือ 100-point) ใน ปพ.
- **ช่วงเทอม:** เทอม 1 = พ.ค.-15 ต.ค. · เทอม 2 = 1 พ.ย.-31 มี.ค. (ปี ค.ศ. ถัดไป) — Hardcoded ใน `termDateRange()` ของ `papor.service.ts`
- **ฟอนต์:** ต้องใช้ Sarabun (Thai weights 400/700) เท่านั้น — ไฟล์อยู่ที่ `public/fonts/Sarabun-{Regular,Bold}.woff`. ห้าม fallback เป็นฟอนต์ระบบ
- **Hyphenation:** ปิด React-PDF hyphenation สำหรับไทยด้วย `Font.registerHyphenationCallback((w) => [w])` — ป้องกัน "การเรียน" ถูกตัดเป็น "การ-เรียน"
- **Bulk download:** ต้องมี `setTimeout(150)` ระหว่างไฟล์เพื่อกัน browser block (Chrome จำกัด <= 10 downloads/sec)
- **Data source:** ดึงจาก score_records + attendance_records + conduct_scores เท่านั้น — **ห้าม** Mock หรือ hardcode ตัวอย่าง
- **Research reports:** ปุ่ม “ดาวน์โหลด PDF จริง” ต้องสร้างไฟล์ด้วย `@react-pdf/renderer` (`pdf().toBlob()`) แยกจากปุ่ม “พิมพ์รายงาน” ที่ใช้ `window.print()` และหน้าปก/ถ้อยคำควรใช้สำนวนทางวิชาการให้สอดคล้องกัน
- **Disclaimer:** ปุ่ม download ต้องมีข้อความเตือน "กรุณาตรวจสอบก่อนส่ง" — ระบบไม่รับผิดชอบความถูกต้องของข้อมูลก่อนส่งราชการ

### Rule 14.34 — i18n (TH default + EN)

- **TH = default + fallback:** `fallbackLng: 'th'` ใน i18next config — string ที่ยังไม่ translate จะ fall back กลับเป็น TH (ไม่ทำ key string โผล่)
- **localStorage key:** `kampai_lang` — สำหรับ language persistence + ห้ามใช้ key อื่น
- **Namespace:** ใช้ `common` เป็น default — namespace ใหม่ต้องเพิ่มทั้ง 2 locale files (`src/i18n/locales/{th,en}/{ns}.json`) พร้อมกัน
- **Locale switcher mandatory:** ทุก layout ที่ public/admin/parent ต้องมี `<LanguageSwitcher />` ที่มองเห็น — portal ครู/ผู้ปกครองใส่ใน `RolePortalLayout` (sidebar + mobile header)
- **No `dark:` prefix:** ยังเหมือนเดิม — Light mode only (Rule 14.8)

### Rule 14.35 — Activity Heatmap

- **Percent intensity:** ไม่ใช่ absolute thresholds — config ผ่าน `thresholds: [a, b, c, d]` ที่ default `[1, 3, 5, 10]`
- **Future dates hidden:** cell ที่ date > today render เป็น `opacity-0` ไม่ใช่ลบออก — รักษา grid alignment
- **Data shape:** `Record<"YYYY-MM-DD", number>` — เก็บ count ต่อวัน (ไม่ใช่ events array)

### Rule 14.36 — Customizable Dashboard

- **Widget catalog เป็น source of truth:** widgets[] prop ของ `<CustomizableDashboard>` — เพิ่ม/ลบ widget ต้องอัป catalog ก่อน (config ใน DB merge auto)
- **Pinned widgets:** ใช้ `pinned: true` สำหรับ widget ที่ user ห้ามซ่อน (e.g. ข้อความสำคัญ)
- **Storage:** per-user via Migration 097 + localStorage fallback — **ห้าม** ลบ user row ตอน logout (อยู่ข้าม session)

### Rule 14.37 — Offline-First Writes (Attendance)

- **IndexedDB DB name:** `kampai-offline` v1 — store `attendance_queue` keyPath id auto-increment. **ห้าม** เปลี่ยน name หรือ schema (เพิ่ม store ใหม่ = bump DB_VERSION)
- **Drop after 5 attempts:** retry-then-drop pattern — ป้องกัน queue blocking สำหรับ payload เสีย
- **Auto-flush triggers:** mount + 'online' event + 30s polling — **ห้าม** flush ใน 'visibilitychange' (อาจถูกเรียกบ่อยเกิน)
- **service contract:** ใช้ `upsertBulkResilient()` แทน `upsertBulk()` ในทุก attendance write path ที่ user-facing (UI shouldn't break offline)
- **Indicator mounted globally:** `<OfflineQueueIndicator />` ใน App.tsx — hide เอง เมื่อคิวว่าง + online

### Rule 14.31 — Survey Builder (M094)

- **Answers as JSONB:** `survey_responses.answers` เก็บ `{question_id: value}` — flexible แต่ requires client knowledge ของ question schema เมื่อ render results
- **Anonymous by default:** `surveys.is_anonymous` default true — `respondent_user_id` ตั้งเป็น NULL เมื่อ anon + ไม่ผูกกับ auth (RLS allows INSERT for anyone)
- **Time window:** ใช้ `starts_at` + `ends_at` ใน policy WITH CHECK — RLS-enforced ไม่ใช่แค่ UI guard
- **Question types:** ห้ามเพิ่มประเภทใหม่ใน client โดยไม่อัพ CHECK constraint + service type union — ทั้งสอง must match
- **Response count:** trigger auto-sync ตอน INSERT — **ห้าม** UPDATE manually

### Rule 14.32 — Alumni Network (M095)

- **Public submit, admin verifies:** `alumni_profiles.is_verified` default false — **ห้าม** show ใน public listing ก่อน verify (RLS enforces)
- **Year range:** CHECK constraint `graduation_year BETWEEN 1900 AND current_year + 5` — ป้องกัน garbage
- **Contact fields:** `contact_email_public` + `contact_phone_public` แสดงสาธารณะ — alumni ยินยอมตอน submit (consent implicit by filling field)
- **Featured:** `is_featured` boolean สำหรับ admin highlight — แสดงด้านบนสุด, ring สี amber
- **Event RSVP:** trigger auto-sum `party_size` เข้า `attendee_count` — **ห้าม** UPDATE manually

### Rule 14.33 — Class Photos + Face Tagging (M096, PDPA-strict)

- **Position as percent:** `x_pct + y_pct + radius_pct` (ไม่ใช่ pixels) — รูป responsive scale ได้ทุก viewport
- **Tag RLS per child:** parent อ่าน tag ได้เฉพาะของลูกตัวเอง (Rule 14.30 + Rule 14.24 PDPA) — **ห้าม** ทำ admin UI public ที่โชว์ทุก tag
- **Photo RLS by class:** parent อ่านรูปทั้งหมดในห้องลูก — แต่ tag เห็นเฉพาะลูก (เห็นว่าลูกอยู่ในรูปนี้, แต่ไม่เห็นว่าใครอีกถูกแท็ก)
- **UNIQUE(photo_id, student_id):** student คนเดียวแท็กได้ครั้งเดียวต่อรูป — re-tag = upsert
- **Storage bucket:** ใช้ `school_images` ที่มีอยู่แล้ว path = `class-photos/{class}/{timestamp}.{ext}`

### Rule 14.28 — Homework Portal (M091)

- **1 submission per (assignment, student):** UNIQUE constraint — re-submit = upsert (overwrite previous body/attachment)
- **Parent submits, never edits after grading:** policy `parent_update_own_submission` blocks UPDATE when `graded_at IS NOT NULL`
- **Class scope:** assignments เก็บ `class` + nullable `room` — parent visibility via parent_student_links → students.class match
- **max_score default 10:** ถ้าครูไม่ระบุจะ default 10 (ป้องกัน null)
- **Archive flag:** ใช้ `is_archived` ลบ soft — **ห้าม** DELETE assignment ที่มี submissions (เก็บประวัติคะแนน)

### Rule 14.29 — Conference Scheduling (M092)

- **UNIQUE slot booking:** `chat_threads.slot_id UNIQUE` — 1 booking ต่อ slot เด็ดขาด (no double-booking)
- **Future-only booking:** RLS policy `parent_book_open_slot` ตรวจ `starts_at > NOW()` — server-side enforcement
- **Cancellation:** ใช้ status='cancelled' + cancelled_reason — **ห้าม** DELETE booking (audit trail)
- **No timezone field:** ทุกอย่างใช้ timestamptz + Asia/Bangkok ในการแสดงผล — สมมุติว่าเฉพาะโรงเรียนเดียวเขต TH
- **Notification:** เมื่อ parent จอง / ยกเลิกนัด → best-effort `send-push` หาครู (หรือ parent เมื่อครูยกเลิก) topic=`conference` URL `/teacher/conferences` หรือ `/parent/conferences` (migration flow ใน `conferences.service` book/cancelBooking)

### Rule 14.30 — Dismissal/Pickup Tracking (M093)

- **Snapshot fields mandatory:** pickup_log.pickup_person_name_snapshot + relation_snapshot — เก็บค่าตอนบันทึก เพราะ pickup_persons อาจ deactivated ทีหลัง (audit needs name)
- **Action enum:** pickup / self_dismiss / bus_board / bus_arrive_home / left_school — **ห้าม** เพิ่มค่านอก enum โดยไม่อัพ CHECK
- **Auto-notify parents:** ทุกครั้งที่ insert pickup_log → fan out send-push + line-send แบบ best-effort (catch errors, ไม่ block)
- **PDPA:** ID 4 หลักท้ายเท่านั้น (`national_id_last4`) — ห้ามเก็บเต็ม 13 หลัก ยกเว้นในตาราง `students.national_id` ที่ใช้สำหรับ DMC export

### Rule 14.25 — Realtime Chat Architecture (M089)

- **1 thread per tuple:** UNIQUE(parent_user_id, teacher_user_id, student_id) — **ห้าม** สร้าง thread ซ้ำสำหรับคู่เดิม. ใช้ `chatService.openThread()` ที่ idempotent
- **Realtime subscription:** `chat.service.subscribeToThread()` ส่ง postgres_changes INSERT events เท่านั้น — UPDATE (mark-read) ไม่ broadcast เพื่อลด traffic
- **Read receipt:** field `read_at` set โดย receiver ผ่าน policy `message_mark_read` — sender แก้ไม่ได้
- **trigger update_thread_on_new_message:** sync `last_message_at` + `last_message_preview` ให้ทุก INSERT — **ห้าม** sync ใน client (race condition)
- **Attachments:** storage bucket `chat-attachments` (migration 446, private, 10MB) · อัปโหลดผ่าน `chatService.uploadAttachment` · ส่งด้วย `sendMessage(threadId, body, { attachment_url, attachment_type })` · UI paperclip ใน `ChatWindow`
- **Working hours hint:** UI แสดง "ตอบกลับช่วง 08:00–17:00" — ไม่บังคับด้วย code (parent อาจส่งนอกเวลา, teacher เห็นใน working hours จริง)

### Rule 14.26 — Emergency Alerts (M088)

- **3 severities:** info (ℹ️), warning (⚠️), critical (🚨) — มี visual + prefix แตกต่าง
- **4 audiences:** all_parents / all_staff / all_users / class_specific — admin เท่านั้นที่ส่งได้
- **Fan-out pattern:** Push (`send-push`) + LINE (`line-send`) พร้อมกันด้วย Promise.all — แต่ละช่องล้มเหลวอย่างเดียวไม่ block
- **Audit mandatory:** ทุก broadcast ต้อง insert emergency_alerts row พร้อม push_sent_count + line_sent_count + total_targets
- **Confirmation dialog:** ต้องมี ก่อนส่งทุกครั้ง — ห้าม one-click ส่งทันที (life-safety, ลด accidental broadcasts)

### Rule 14.27 — Donations & PromptPay (M090)

- **Source of truth:** ใช้ `donation_campaigns.raised_amount` ที่ trigger auto-recalc จาก verified donations — **ห้าม** คำนวณยอดเองใน client
- **Verification flow:** parent บริจาค → donations.is_verified = false → admin ตรวจสลิปจริง → verify → trigger รวมเข้า raised_amount
- **PromptPay QR:** ใช้ lib `promptpay-qr@0.5.0` — `generatePayload(id, { amount })` → render ใน `<QRCode>` (lib react-qr-code)
- **PromptPay ID format:** รองรับเบอร์มือถือ (xxx-xxx-xxxx) และเลขปชช. (x-xxxx-xxxxx-xx-x) — lib parse อัตโนมัติ
- **Tax receipt (Phase 2):** ใบเสร็จเบา: verify → ออกเลข `KP-{พ.ศ.}-{suffix}` · พิมพ์ที่ `/donate/receipt/:id` — e-Donation กรมสรรพากร = next sprint
- **Public read:** anyone อ่าน campaigns ที่ is_active = true + verified donations ได้ — สำหรับ transparency
- **Receipt print:** หน้าใบเสร็จอ่านได้หลัง is_verified (RLS public_read_verified_donations) — ห้ามโชว์สลิปดิบบนหน้าสาธารณะ

### Rule 14.38 — Cmd-K Registry Icon Import Discipline (post-mortem จาก 2ba6903)

**Incident:** `src/lib/commands/registry.ts` มี entry ที่อ้าง icon `ClipboardList` ที่ไม่ได้ import → undefined ที่ object literal value → module load throw `ReferenceError` → React mount ล้ม → **blank screen ทุกหน้า** ทั้งระบบ (รวม `/`, `/admin/*`, `/parent/*`, etc.)

**ทำไม TS ไม่จับ:**
- tsconfig แบบ lenient (`noImplicitAny: false`, `strictNullChecks: false`, `noUnusedLocals: false`)
- การอ้าง symbol ใน object literal value position ไม่ trigger `Cannot find name` consistently เหมือนตอนใช้เป็น expression statement

**กฎเหล็ก (mandatory pre-commit check):**

```bash
# ก่อน commit src/lib/commands/registry.ts ทุกครั้ง — ทุกชื่อต้องอยู่ใน top import block
grep -oE "icon: [A-Z][a-zA-Z]+" src/lib/commands/registry.ts | sort -u
```

**กฎเสริม:**
- เมื่อเพิ่ม entry ใหม่ — **ใส่ import ก่อน** แล้วค่อยใส่ entry (ไม่ใช่ตรงข้าม)
- ใช้ alias ที่ unique เช่น `Image as ImageIcon` เพื่อเลี่ยงชนกับ browser globals
- ถ้าจะใช้ icon ใหม่ — เพิ่ม import block + grep verify ทุกครั้ง

**Defensive layers ที่มีอยู่แล้ว (post-2ba6903):**
- `<ErrorBoundary>` ที่ root ใน `src/main.tsx` — error ก่อน App body render จะถูกจับ ไม่ขาว
- SW kill-switch `?reset_sw=1` (ดู Rule 14.39)

### Rule 14.39 — PWA Service Worker Recovery (kill-switch)

**เมื่อ user รายงานเว็บขาว** (จาก PWA cache poisoned จาก deploy เก่าที่ broken) → ให้เปิด:

```
https://kampai-school.vercel.app/?reset_sw=1
```

ระบบจะ:
1. Unregister ทุก ServiceWorker registration
2. Clear ทุก Cache Storage entry
3. ลบ query param + reload คลีน

Logic อยู่ใน `src/main.tsx` (ก่อน `createRoot`) ที่อ่าน `URLSearchParams.get('reset_sw')`

**ห้าม:**
- ลบ kill-switch logic นี้จาก main.tsx — เป็น safety net ระดับ production
- แก้ SW config ใน `vite.config.ts` หรือ `src/sw.ts` โดยไม่ test incognito + bump cache name ก่อน deploy

**Workflow แจ้ง user:**
- LINE OA / Facebook page ของโรงเรียน: "ถ้าเว็บไม่โหลด ให้กดลิงก์นี้ 1 ครั้ง: kampai-school.vercel.app/?reset_sw=1"
- Admin support — เป็นคำถามแรกก่อน escalate

### Rule 14.42 — Reward Stock = RPC-Managed (No Trigger)

**Architecture:** ตั้งแต่ migration 100 (v1.37.4) — stock mutation **ทำใน RPC ทั้งหมด** ไม่พึ่ง trigger.

| Action | RPC | Stock effect |
|---|---|---|
| แลกรางวัล (public) | `claim_reward(code, reward_id, qty=1)` | `stock -= qty` (inline, atomic) |
| ครูอนุมัติ | `approve_reward_claim(claim_id)` | ไม่เปลี่ยน (pending→approved ไม่กระทบ) |
| ครูปฏิเสธ | `reject_reward_claim(claim_id, reason)` | `stock += qty` ถ้า OLD active (idempotent) |
| Admin reset | `admin_set_reward_stock(reward_id, new)` | `stock = max(0, new)` (admin only) |

**Trigger เก่า `trg_reward_claim_status_change` ถูก DROP แล้ว** (migration 100). Function `handle_reward_claim_status_change()` คงไว้แค่ comment DEPRECATED — ใช้ escape hatch ถ้าต้อง emergency rollback re-attach trigger.

**Incident background:** v1.37.3 พึ่ง trigger เพื่อหัก stock. ใน prod ตรวจพบ trigger หายเงียบๆ (function อยู่ครบ ตรวจสอบ migration 081 รันแล้วแต่ pg_trigger ว่าง) → claim หลายร้อย rows insert โดย stock ไม่ถูกหัก → drift บน "ลูกบอล" stock=6 vs claimed=7. ย้าย logic เข้า RPC = ไม่ต้องพึ่ง trigger reliability อีก

**ห้าม:**
- เขียน `supabase.from('reward_claims').update({status:'...'})` ตรงๆ ใน client — ต้องผ่าน `approve_reward_claim` / `reject_reward_claim` เพื่อให้ stock + audit fields update พร้อมกัน
- DROP function `handle_reward_claim_status_change()` — เก็บไว้เผื่อ rollback emergency
- เพิ่ม trigger ใหม่บน `reward_claims` ที่แตะ stock — จะ double-deduct กับ RPC

**Admin reconcile UI:** หน้า Rewards Management (ตาราง grid) — admin คลิก stock badge → popover ใส่จำนวนใหม่ → `rewardsService.setStock(id, n)`. ปุ่ม "ตั้งเป็นไม่จำกัด" → `rewardsService.update(id, { stock: null })` (admin RLS อนุญาต)

### Rule 14.41 — Reward Claim Quantity (หน้าบ้าน /waste-bank/rewards)

**Source of truth:** RPC `claim_reward(p_code TEXT, p_reward_id UUID, p_quantity INT DEFAULT 1)` — **ห้าม** insert ตรงเข้า `reward_claims` ในโค้ดฝั่ง client. RPC ทำ:
- Lock reward row (FOR UPDATE) → กัน race condition stock/balance
- Validate `available_points >= points_cost * quantity` และ `stock >= quantity` (ถ้า stock NOT NULL)
- Insert ครั้งเดียว 1 row พร้อม `quantity, points_used = points_cost * quantity, balance_after`
- Tag `academic_year, semester` จาก `active_term()` อัตโนมัติ

**Stock trigger:** `handle_reward_claim_status_change()` ใช้ `NEW.quantity` / `OLD.quantity` (ไม่ใช่ ±1) — INSERT หัก stock −qty, status active→rejected คืน +qty, rejected→active หัก −qty, DELETE คืน +qty. การคืน stock ตอน reject ปลอดภัยเพราะ `quantity` ไม่เคยเปลี่ยนหลัง insert

**Frontend (`RewardClaimDialog`):**
- maxQuantity = `min(floor(available_points / points_cost), stock ?? Infinity)` — clamp อัตโนมัติเมื่อ user พิมพ์เกิน
- แสดง total breakdown ใหญ่ + แจ้งแต้มคงเหลือหลังหัก realtime — สีอำพันปกติ, สีกุหลาบเมื่อแต้มไม่พอ
- Pre-fill via props `initialCode` + `initialStudent` (เปิดจาก BalanceCheckDialog → ข้าม lookup ซ้ำ)

**BalanceCheckDialog eligible grid:**
- หลังกรอกรหัสตรวจแต้มสำเร็จ → render "🎁 รางวัลที่คุณแลกได้เลย" mini-grid 2-col แสดงเฉพาะ `is_active && points_cost <= available_points && stock > 0`
- คลิก "แลกเลย" → trigger `onPickReward(reward, code, student)` → parent ปิด balance dialog + เปิด claim dialog ทันที

**ห้าม:**
- เพิ่ม column `quantity` ใน RPC อื่นโดยไม่เพิ่ม validation `quantity > 0` (มี CHECK constraint อยู่แล้ว แต่ controller layer ก็ควรเช็ค)
- เปลี่ยน trigger logic ให้ใช้ค่าคงที่ ±1 — กระทบ accuracy ของ stock อย่างเงียบ

**Incident reference:** ก่อน v1.37.3 นักเรียนแลกได้ครั้งละ 1 ชิ้น ต้องกดซ้ำหลายรอบ + เช็คแต้มแล้วต้องเดาว่าแลกอะไรได้บ้าง

### Rule 14.40 — Shared Quick Menu (เมนูลัดบน dashboard)

**Auth readiness (v1.229.54):** การตัดสินสิทธิ์ต้องรอ session, role และ menu permissions ครบ รวมระหว่าง refresh; โหลดผิดพลาด/ไม่มี role ให้ปิดสิทธิ์ไว้และแสดง “ลองใหม่” ไม่ fallback เป็น admin ไม่เปลี่ยน URL เป้าหมายเพราะ network error และไม่ใช้ผลของบัญชีเก่าหลังเปลี่ยนผู้ใช้ หน้า Page Builder จำกัด role admin ผ่าน guard กลาง ส่วนความปลอดภัยข้อมูลจริงยังอยู่ที่ RLS

**Teacher access (v1.229.53):** `conduct` (ธนาคารความดี) เป็นเมนูพื้นฐานสำหรับ role `teacher` ทุกบัญชี รวมครูใหม่ ไม่ต้องเพิ่ม `allowedMenus` รายคน เงื่อนไขเมนูพื้นฐานครูต้องตรวจ role จริงเสมอ; parent/viewer/unknown ไม่ได้รับสิทธิ์นี้โดยอัตโนมัติ คงรายการ/ลำดับ shared menu และสิทธิ์ RLS เดิม ไม่ยกระดับบัญชีเป็น admin

**Source of truth:** ตาราง `shared_quick_menu` (singleton, id=1) — **ห้าม** อ่าน/เขียน `user_quick_menu_preferences` ใน QuickMenu อีก (deprecated, คงไว้เพื่อ rollback)

**Data flow:**
- แอดมินทุกคนแก้ row เดียวกัน → ครูทุกคนเห็นเหมือนกันทันที (RLS: SELECT = authenticated ทุกคน, INSERT/UPDATE = `public.is_admin()`)
- ครูที่ไม่มีสิทธิ์เมนู (`allowedMenus` ไม่ครอบคลุม) → ปุ่มแสดงเป็นสีเทา + ไอคอน lock + tooltip "คุณยังไม่มีสิทธิ์ใช้เมนูนี้" (ไม่ซ่อน)
- เมนูครูพื้นฐาน (`TEACHER_QUICK_MENU_CATALOG`) ครูเข้าได้เสมอ ไม่ต้องอยู่ใน `allowedMenus`

**การเพิ่มเมนูใหม่:**
- เพิ่ม entry ใน `src/lib/quickMenuCatalog.ts` ในกลุ่ม `ADMIN_QUICK_MENU_CATALOG` — **ไม่ต้องทำอะไรอีก**
- รอบที่แอดมินคนถัดไปเปิด dashboard → `QuickMenu` จะ auto-append ลง `shared_quick_menu.menu_item_ids` + อัปเดต `known_catalog_ids` ให้ตรงกับ catalog ปัจจุบัน
- ครูทุกคนจะเห็นเมนูใหม่ทันทีโดยไม่ต้องให้แอดมินกด "จัดการ"

**ห้าม:**
- เปลี่ยน `id` ของเมนูเดิมใน `quickMenuCatalog.ts` — จะกลายเป็นเมนูใหม่และเมนูเดิมหายจากรายการของทุกคน (ใช้ label เปลี่ยนแทน)
- ลบ migration 098 หรือ drop ตาราง `shared_quick_menu` — ทั้งระบบจะ fallback กลับไปใช้ default 4 เมนู
- เปิด RLS ให้ user ที่ไม่ใช่ admin เขียน row — ทำลายโมเดล "single source of truth"

**Incident reference:** ก่อน v1.37.2 ครูเห็นแค่ 4 เมนู default เพราะ RLS ใน migration 025 (`auth.uid() = user_id`) block ครูไม่ให้อ่าน row ของแอดมิน + ไม่มีกลไก auto-append เมนูใหม่

### Rule 14.24 — Health Records & PDPA (M086 + M087)

- **Health source of truth:** `student_health_records` (1:1) + `student_vaccinations` + `student_growth_measurements` — **ห้าม** เก็บข้อมูลสุขภาพในตารางอื่น
- **น้ำหนัก/ส่วนสูง:** ใช้ view `student_latest_growth` เมื่อต้องการค่าล่าสุด (DMC export, parent dashboard) — view auto-refresh เมื่อเพิ่ม measurement ใหม่
- **BMI:** generated column ใน student_growth_measurements — **ห้าม** คำนวณใน client (เผื่อ inconsistency)
- **DMC export:** ต้องใช้ `dmcExportService.fetchRows()` เท่านั้น — ตาราง schema match สพฐ. — **ห้าม** export field อื่นที่ผู้ปกครองไม่อนุญาต (ตรวจ pdpa_consents.data_sharing_moe ก่อน)
- **PDPA consents:** scope ใหม่ทุกตัวต้องเพิ่มใน CHECK constraint ของ pdpa_consents.scope + SCOPE_LABELS ใน pdpa.service.ts — sync ทั้งคู่
- **Audit log mandatory:** ทุก action ที่อ่าน/แก้ข้อมูลละเอียดอ่อนของนักเรียน (รูป, คะแนน, attendance, health) **ต้อง** call `log_data_access()` RPC — admin จะใช้ตรวจตาม พ.ร.บ.มาตรา 83
- **Erasure SLA:** เมื่อ pdpa_erasure_requests.status = 'approved' → ต้อง execute deletion ภายใน 30 วัน → mark status='completed'
- **Privacy notice link:** footer ของเว็บไซต์โรงเรียน**ต้อง**มี link "นโยบายความเป็นส่วนตัว" (ปัจจุบันยังขาด — ติดตามใน next sprint)
- **DPO contact:** ถ้าโรงเรียนมีนักเรียน > 5,000 คน → ต้องแต่งตั้ง DPO + เปิด contact form สำหรับ data subject

### Rule 14.23 — LINE Official Account Integration (M085)

ทดแทน LINE Notify ที่ปิดไป 1 เม.ย. 2025

- **Schema source of truth:** `line_user_links` — ห้ามเก็บ line_user_id ในตารางอื่น
- **Webhook URL ใน LINE Console:** `https://lkpqssbqxxpasidfqhpb.supabase.co/functions/v1/line-webhook` (verify_jwt=false, ใช้ x-line-signature แทน)
- **Signature verification:** HMAC-SHA256 + base64 + constant-time compare — **ห้าม** skip ในทุกกรณี
- **Required secrets (Supabase Edge Functions):** `LINE_CHANNEL_SECRET`, `LINE_CHANNEL_ACCESS_TOKEN` — ห้าม commit
- **Required Vercel env:** `VITE_LINE_OA_BASIC_ID` (จาก LINE OA Manager → ตั้งค่า → ID) → ใช้สร้าง add-friend URL `https://line.me/R/ti/p/@{basicId}`
- **ส่งข้อความ:** ทุกครั้งต้องผ่าน `line-send` edge function — **ห้าม** call LINE Messaging API ตรงจาก client (access token = secret)
- **Fan-out pattern:** เมื่อมี event ที่ต้อง notify (absence, score, news) → call `send-push` + `line-send` **คู่กัน** แบบขนาน (Promise.all) — parent ที่มีอย่างใดอย่างหนึ่งก็พอ
- **Log audit:** ทุก in/out message ต้องบันทึก `line_message_logs` — admin ใช้ตรวจการส่ง
- **Rate limit:** LINE OA Free plan = 200 messages/month — production ควรอัป plan หรือใช้ broadcast แทน per-user push เมื่อส่ง mass message

### Rule 14.20 — Multi-Child Parent Architecture (M083)

- **Source of truth:** ตาราง `parent_student_links` (many-to-many) — **ห้าม** อ่าน `user_roles.student_id` โดยตรงสำหรับ parent อีกต่อไป
- **Client API:** `useActiveChild()` hook returns `{children, activeChild, setActiveChildId}` — ทุก parent page ใช้ `activeChild` ไม่ใช่ `useLinkedRecord`
- **RPC:** ใช้ `my_children()` (parent) และ `parents_of_student(uuid)` (server-side push trigger) — ทั้งคู่ SECURITY DEFINER
- **Default child:** field `is_primary` ใน parent_student_links → fallback ไป list[0] ถ้าไม่มี
- **localStorage key:** `kampai_active_child_id` — persist across sessions
- **Backward compat:** Backfill migration ดึงข้อมูลเดิมจาก user_roles เข้า parent_student_links ตอน apply M083 (idempotent)

### Rule 14.21 — AI Assistant Boundaries

- **Roles:** admin + teacher เท่านั้น — parent/student/public ห้ามเรียก ai-assist function
- **Logging:** ทุก call ต้อง insert `ai_assist_log` (mode, model, tokens, duration) — admin ใช้ audit cost
- **Prompt caching:** system prompt ต้องใช้ `cache_control: { type: 'ephemeral' }` เสมอ — ประหยัด input tokens ครั้งถัดไป
- **Model selection:** `report_comment` ใช้ MODEL_FAST (haiku), อื่นๆ ใช้ MODEL_SMART (sonnet) — override ผ่าน env ANTHROPIC_MODEL_FAST/SMART ได้
- **Disclaimer:** ผลลัพธ์ AI **ต้อง** มีคำเตือนใน UI ว่า "ปรับแก้ต่อก่อนใช้งานจริง" — AI อาจ hallucinate ข้อมูลตัวเลข
- **Secret:** `ANTHROPIC_API_KEY` ใน Supabase Edge Function — **ห้าม** commit หรือใส่ใน VITE_* env

### Rule 14.19 — Web Push Notifications (PWA)

- **VAPID keys:** Public key อยู่ใน `VITE_VAPID_PUBLIC_KEY` (env), Private key อยู่ใน Supabase Edge Function secret `VAPID_PRIVATE_KEY` — **ห้าม** commit private key
- **Service Worker:** ใช้ InjectManifest strategy + `src/sw.ts` เท่านั้น — ห้ามกลับไปใช้ GenerateSW
- **Subscription table:** `push_subscriptions` (Migration 082) — schema มี `topics` array สำหรับ filter (absence/score/news/emergency)
- **Edge function `send-push`:** ตรวจสิทธิ์ admin ก่อนส่งเสมอ; auto-prune subscription ที่ 404/410
- **iOS support:** ต้องติดตั้ง PWA ผ่าน "Add to Home Screen" + iOS 16.4+ เท่านั้น — แสดง hint นี้ใน PushPermissionBanner ถ้าตรวจพบ Safari iOS ปกติ
- **Banner UX:** `PushPermissionBanner` แสดงเฉพาะเมื่อ `session && permission === 'default' && !dismissedRecently(7d)` — ห้าม spam

### Rule 14.40 — แผนการสอนบูรณาการส่วนตัว

- หน้า `/teacher/integrated-plan` เป็นพื้นที่ light-mode สำหรับครูเจ้าของข้อมูล ใช้ `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground` และ `border-border` เท่านั้น
- Dashboard ต้องแสดงความคืบหน้ารวมก่อน ตามด้วย 8 กลุ่มสาระ ตัวกรอง และรายการหัวข้อ เพื่อให้สถานะงานอ่านได้ในจอเดียว
- สถานะหัวข้อมี 3 ค่าเท่านั้น: ยังไม่สอน → กำลังสอน → สอนแล้ว; การกดไอคอนสถานะต้องย้อนรอบได้และมี `aria-label`
- ทางเข้ากดรูป 5 ครั้งเป็นเพียง hidden affordance; route ต้องมี PortalProtectedRoute, PIN gate และ RLS ตาม `owner_staff_id` เป็นความปลอดภัยจริง
- คำแนะนำบูรณาการต้องแสดงวิชาทั้งสอง เหตุผล/คำสำคัญร่วม และรอครูยืนยันก่อนสร้างหน่วยเสมอ
- หน่วยติดตามของหลักสูตรคือหนึ่งตัวชี้วัดต่อหนึ่งแถว ห้ามรวมหลายตัวชี้วัดในเนื้อหาก้อนเดียว และต้องจัดลำดับแบบ “สาระ → มาตรฐาน → ตัวชี้วัด” ที่พับ/ขยายได้
- แถวสถานะ “สอนแล้ว” ใช้พื้นและกรอบ primary สีเขียว พร้อมไอคอน/ป้ายเขียวทั้งแถว และต้องปรากฏในสรุป “สอนแล้ว” แยก 8 วิชาด้านบนทันที
- ข้อความตัวชี้วัดจากหลักสูตรเป็น read-only; ครูแก้ได้เฉพาะโน้ต และหัวข้อที่เพิ่มเองต้องแยกไว้ท้ายรายวิชา

### Rule 14.41 — ระบบออกข้อสอบพหุรูปแบบ (ปรนัย, เติมคำ, อัตนัย), ตัวชี้วัดหลักสูตร และบริบทสื่อการสอน

- **โครงสร้างพหุรูปแบบ:** ตาราง `exam_questions` รองรับ `question_type IN ('mcq', 'truefalse', 'fillin', 'matching', 'essay')` (Migration 551)
- **การผูกตัวชี้วัดและสื่อ:** ทุกข้อสอบสามารถผูกกับ `indicator_code` (จากตาราง `curriculum_indicators`) และ `media_item_id`/`media_image_url` (จาก `educational_hub_items`) เพื่อให้ข้อสอบเชื่อมโยงกับบทเรียนและสื่อที่ใช้สอนจริงในห้องเรียน
- **AI Generator:** แผง AI รองรับการเลือกรูปแบบข้อสอบ (Mixed 60% ปรนัย : 20% เติมคำ : 20% อัตนัย, หรือแยกชนิด), เลือกระดับความยากง่าย (ง่าย, ปานกลาง, ยาก) และ Bloom's Level (L1 - L6)
- **ระบบสอบออนไลน์ (ExamOnline.tsx):**
  - ข้อสอบเติมคำ (`fillin`) ใช้ Smart Normalization ตัดวรรค/อักขระพิเศษเพื่อตรวจคำตอบอัตโนมัติ เทียบกับ `accepted_answers`
  - ข้อสอบอัตนัย (`essay`) ให้นักเรียนเขียนอธิบาย/แสดงวิธีทำผ่าน Textarea โดยระบบจะตั้งสถานะ `review_status = 'pending_review'` เพื่อรอคุณครูตรวจประเมิน
- **ระบบตรวจข้อสอบอัตนัย (Teacher Essay Grading):**
  - ในแดชบอร์ดผลการสอบ (`TeacherExamManagement.tsx`) มีป้ายสถานะ `รอตรวจอัตนัย` พร้อมหน้าต่างตรวจให้คะแนนรายข้อ เปรียบเทียบคำตอบนักเรียนกับแนวคำตอบและเกณฑ์ Rubric
  - ครูสามารถให้คะแนนรายข้อ (0 ถึงเต็ม) และเขียนข้อเสนอแนะ (Teacher Feedback) ก่อนกดบันทึกเพื่อเปลี่ยนสถานะเป็น `reviewed`
- **การพิมพ์และส่งออก:** ใบพิมพ์ข้อสอบ A4 (`PrintableExamPaper.tsx`) และเอกสาร Word (`examDocxGenerator.ts`) มีรูปแบบการแสดงผลช่องเติมคำและกรอบแสดงวิธีทำของอัตนัยที่คมชัด สวยงาม และประหยัดหมึก คำนวณคะแนนเต็มจริงจากผลรวมคะแนน (`sum(points)`) แทนจำนวนข้อ และรูปภาพสื่อการสอนประกอบโจทย์ (`media_image_url`) ต้องมี `object-cover` กำกับเสมอตาม Rule 14.13
- **จิตวิทยาการวัดผลและสถิติข้อสอบ (Item Analysis & Psychometrics):** ฟังก์ชัน `calculateItemDifficultyAndDiscrimination` ใน `src/lib/exam/itemAnalysis.ts` คำนวณค่าความยากง่าย ($p$) และอำนาจจำแนก ($r$) สำหรับข้อสอบเติมคำและอัตนัยจากสัดส่วนคะแนนจริง (`rubric_scores`) โดยจำกัดการวิเคราะห์ตัวลวง (Distractor Analysis) เฉพาะข้อสอบแบบเลือกตอบ (MCQ) เท่านั้น
- **การวินิจฉัยสมรรถนะการเรียนรู้ (Diagnostic & Bloom Mastery):** ระบบวิเคราะห์ Bloom Competency ใน `src/lib/exam/diagnostic.ts` ประมวลผลข้อสอบพหุรูปแบบได้อย่างสมบูรณ์ โดยไม่ตัดคะแนนข้อสอบเติมคำและอัตนัยเป็น 0
- **กระดาษคำตอบ OMR ไฮบริด (Hybrid OMR & Written Sheet):** กระดาษคำตอบ A4 (`PrintableOMRSheet.tsx`) แยกเป็น ตอนที่ 1 วงกลม OMR สำหรับปรนัย, ตอนที่ 2 เส้นประเขียนคำตอบสั้นสำหรับเติมคำ, และ ตอนที่ 3 กล่องกรอกคะแนนรูบริกสำหรับครูผู้ตรวจข้อสอบอัตนัย พร้อมคำนวณคะแนนเต็มจริงจากผลรวมน้ำหนักคะแนนรายข้อ
- **ตารางเฉลยหลายเวอร์ชัน (Multi-Version Key Matrix):** ฟังก์ชัน `generateAnswerKeyMatrix` ใน `src/lib/exam/multiVersion.ts` แสดงคำตอบที่ยอมรับได้สำหรับเติมคำ และแนวคำตอบสั้นพร้อมเกณฑ์รูบริกสำหรับอัตนัย ป้องกันปัญหาค่า "NaN"
- **คลังข้อสอบแบบเติมคำ 180+ ข้อ อิงคลังสื่อจริง (Bulk Fill-in Architecture - Migration 553):**
  - **ภาษาไทย (60 ข้อ — 6 มิติ):** D1 คำที่มักเขียนผิด (กะเพรา/บังสุกุล/กาลเทศะ), D2 เติมคำในประโยคตามบริบท, D3 ลักษณนาม (ด้าม/แท่ง/โขลง/เชือก), D4 สำนวนสุภาษิต (น้ำขึ้นให้รีบตัก/ขี่ช้างจับตั๊กแตน), D5 คำพ้อง/คำไวพจน์/คำตรงข้าม, D6 หลักภาษา/วรรคตอน/ราชาศัพท์
  - **คณิตศาสตร์ (60 ข้อ — 6 มิติ):** D1 หารสั้นและหารยาว (ผลหาร/เศษเหลือ/ตัวตั้ง), D2 การคูณแนวตั้ง/พหุคูณ, D3 ค่าประมาณใกล้เคียง (เต็มสิบ/ร้อย/พัน/หมื่น), D4 เศษเกินและจำนวนคละ (แปลงไป-กลับและเศษส่วนที่เท่ากัน), D5 ทศนิยมและแบบรูปตัวเลข, D6 เรขาคณิต/พื้นที่/ความยาวรอบรูป/โจทย์ปัญหาประยุกต์
  - **ภาษาอังกฤษ (60 ข้อ — 6 มิติ):** D1 Vocab Hub (Classroom, Body, Animals, Food, Clothes), D2 Sentence Completion, D3 Classroom TPR Commands (Stand up/Sit down/Open book), D4 Phonics & Missing Letters (Magic E, Vowel Digraphs, CVC), D5 Grammar/Past Tenses/Prepositions (in/on/under, went/saw/ate), D6 Everyday Conversations (Where from / How are you)
  - **Smart Acceptance:** ทุกข้อกำหนด `accepted_answers` รองรับตัวเลขอารบิก/เลขไทย, มี/ไม่มีหน่วย, เว้นวรรค, และตัวพิมพ์เล็ก-ใหญ่ ไม่ตัดคะแนนจากความแตกต่างในการพิมพ์
  - **Dedicated Standard Sets:** มีชุดข้อสอบเติมคำล้วน 60 ข้อต่อวิชา พร้อม PIN สอบออนไลน์: `THAIFILL60`, `MATHFILL60`, และ `ENGFILL60`
- **คลังข้อสอบอัตนัยระดับง่าย 110 ข้อ ครบ 11 กลุ่มสาระ (Bulk Easy Essay Architecture - Migration 554):**
  - **ครอบคลุม 11 กลุ่มสาระ:** ภาษาไทย, คณิตศาสตร์, วิทยาศาสตร์, ภาษาอังกฤษ, สังคมศึกษา, ประวัติศาสตร์, สุขศึกษา, ศิลปะ, การงานอาชีพ, เทคโนโลยี, ต้านทุจริต (วิชาละ 10 ข้อ รวมเป็น 117 ข้อทั้งระบบ)
  - **การออกแบบระดับง่าย (Kid-Friendly):** ระดับความเข้าใจและการประยุกต์ใช้ (Bloom L2/L3) ตอบ 2–4 บรรทัด หรือแสดงวิธีคิด 2–3 ขั้นตอน พร้อมภาพสื่อการสอนประกอบโจทย์ (`media_image_url`) ที่มี `object-cover` กำกับ และผูกตัวชี้วัด สพฐ. 2551 ครบ 100%
  - **เกณฑ์รูบริก 5 คะแนน (Transparent 5-Point Rubric):** ทุกข้อมีโครงสร้าง `rubric` กำหนดคะแนนเต็ม 5 คะแนน แบ่งคะแนนย่อย 2–3 เกณฑ์อย่างสมดุล พร้อมชุดคำสำคัญ (`keywords`) และแนวคำตอบ (`answer`) รองรับระบบตรวจอัตนัยของครูใน `TeacherExamManagement.tsx`
  - **Dedicated Standard Sets:** ชุดทดสอบอัตนัยบูรณาการ 11 วิชา `ESSAY11` (11 ข้อ, 55 คะแนน, 45 นาที) และชุดทดสอบอัตนัย 5 วิชาแกน `ESSAYCORE` (10 ข้อ, 50 คะแนน, 40 นาที) พร้อมรหัส PIN และระบบสั่งพิมพ์
- **คลังข้อสอบขยาย 1 เท่าตัว ครบทุกรูปแบบ 3,624 ข้อ (Full 2x Exam Bank Architecture - Migrations 555, 556, 557):**
  - **ยอดรวมคลังข้อสอบทั้งระบบ:** ปรนัย (MCQ) 3,000 ข้อ (เพิ่ม 1,500 ข้อ, วิชาละ 300 ข้อ ครบ 10 วิชาหลัก), เติมคำ (Fill-in) 390 ข้อ (เพิ่ม 195 ข้อ), อัตนัย (Essay) 234 ข้อ (เพิ่ม 117 ข้อ) รวมทั้งสิ้น 3,624 ข้อ
  - **มาตรฐานคุณภาพและความโปร่งใส (No Ambiguity & No Duplication):** ข้อสอบทุกข้อไม่ซ้ำซ้อน ไม่กำกวม ใช้ภาษาเข้าใจง่ายสำหรับนักเรียนประถมศึกษา (ป.4) ระดับ Bloom L1–L3 ผูกภาพปกสื่อการสอนจริงจาก `educational_hub_items` พร้อม `object-cover` และตัวชี้วัด สพฐ. 2551 ครบ 100%
  - **สถาปัตยกรรมตัวเลือกและคำตอบ:** ปรนัยมี 4 ตัวเลือกพร้อมคำอธิบายละเอียด เฉลยระบุ index ใน JSONB (`'0'`, `'1'`, `'2'`, `'3'`), เติมคำมี `accepted_answers` ครอบคลุมทุกการสะกดและรูปแบบตัวเลข, อัตนัยมีรูบริก 5 คะแนนเต็ม เกณฑ์ย่อย 2–3 ด้าน และชุดคำสำคัญสำหรับครูผู้ตรวจ
- **คลังข้อสอบภาษาอังกฤษแนวตอบคำถามจากภาพ 60 ข้อ (Visual English Picture Exam Architecture - Migration 558):**
  - **ภาพประกอบข้อสอบจริง (Visual Stimulus):** ข้อสอบทุกข้อมีภาพจริงขนาด 512×512 WebP จาก `public/games/english/vocab-hub-assets/` ครอบคลุม 6 หมวดคำศัพท์สำคัญ (Colors & Shapes, Classroom Objects, Animals, Food & Fruits, Body & Clothes, Actions, Vehicles & Weather) ผูกตัวชี้วัด สพฐ. ต 1.1 ป.4/3
  - **กฎการไม่สปอยล์เฉลย (Anti-Spoiler Rule H):** ฟิลด์ `media_title` บันทึกเป็นป้ายกำกับกลางทางการศึกษา (เช่น `คลังคำศัพท์ภาษาอังกฤษ ป.4 (Visual English Hub)`) ไม่ใส่คำศัพท์เฉลยลงในชื่อสื่อ เพื่อให้นักเรียนดูภาพและวิเคราะห์คำตอบด้วยตนเอง
  - **ชุดข้อสอบมาตรฐาน ENGPIC60:** ชุดข้อสอบ 60 ข้อพร้อม PIN `ENGPIC60` ใน `exam_sets` เปิดสอบออนไลน์ผ่าน `ExamOnline.tsx` และสั่งพิมพ์ A4 ผ่าน `PrintableExamPaper.tsx` โดยใช้ `object-contain` เพื่อให้ภาพประกอบสมบูรณ์ไม่ถูกตัดขอบ
  - **การแสดงผลในหน้าครู (Teacher UI):** ตาราง Question Bank ใน `TeacherExamManagement.tsx` แสดง Thumbnail ตัวอย่างขนาด 56×56 px ประกอบโจทย์ทันที เพื่อความสะดวกในการกวาดสายตาคัดเลือกข้อสอบของครู
- **สถาปัตยกรรมภาพประกอบข้อสอบจริงและกฎห้ามแปะภาพปกเกมซ้ำ (Exam Question Visual Illustration & Anti-Cover-Spam Architecture - Migration 559):**
  - **ภาพประกอบข้อสอบตรงเนื้อหา 100% (Strict Content-Matching Visual Stimulus):** ข้อสอบที่มี `media_image_url` จะต้องเป็นภาพประกอบที่ตรงกับวัตถุ อุปกรณ์ หรือสถานการณ์ในโจทย์คำถามจริงเท่านั้น เช่น ในวิชาการงานอาชีพ ป.4 ได้สร้างคลังภาพ `public/games/career/illustrations/*.webp` 25 รายการ (ไม้กวาดทางมะพร้าว, ไม้กวาดดอกหญ้า, ไม้ถูพื้น, ล้างจาน, ตากผ้า, ตู้เสื้อผ้า, สายยาง, จอบ, ช้อนปลูก, ถังขยะ 4 สี ฯลฯ) แก้ปัญหาภาพกระสวยด้ายปกเกมซ้ำซากในชุด PIN `1111` ได้อย่างสมบูรณ์
  - **ข้อสอบทฤษฎีต้องไม่มีภาพปกเกมหลอกตา (No Generic Cover Pollution on Conceptual Questions):** ข้อสอบที่เป็นคำถามเชิงทฤษฎีทั่วไป (Text-only conceptual questions) ต้องกำหนดให้ `media_image_url = NULL` เพื่อให้หน้าจอแสดงคำถามและตัวเลือกอย่างกระชับ สะอาดตา และห้ามนำภาพปกเกมรวม (`*-cover.png`) มาใส่ใน `media_image_url` เด็ดขาด
  - **การปรับปรุงระบบจัดทำข้อสอบของครู (Teacher UI Custom Image Attachment):** ใน `TeacherExamManagement.tsx` เพิ่มฟิลด์ควบคุมภาพประกอบข้อสอบ ทั้งการระบุ URL, คำอธิบายภาพ, พรีวิวภาพทันที, ทางลัดเลือกภาพจากคลัง และปุ่ม "ไม่ใช้ภาพประกอบ" เพื่อความยืดหยุ่นและถูกต้องตามหลักสูตร
- **ระบบสอบออนไลน์ PIN-Only และการจัดการประวัติชุดข้อสอบ (PIN-Only Exam Access & Inactive/Deleted Exam Hygiene):**
  - **ระบบเข้าสอบด้วย PIN ล้วน (Strict PIN Access):** ในหน้า `ExamOnline.tsx` ห้ามมีรายการการ์ดเลือกชุดข้อสอบสาธารณะหรือเส้นคั่นเลือกข้อสอบเด็ดขาด นักเรียนทุกคนต้องเข้าสอบผ่านรหัสสอบ PIN ที่คุณครูแจ้งเท่านั้น เพื่อความปลอดภัย ความเป็นระเบียบ และการควบคุมห้องสอบ
  - **การจัดการสถานะและการลบชุดข้อสอบ (Exam Set Lifecycle & Cascade Query Invalidation):** มีปุ่มและ Badge สลับสถานะเปิดสอบ/ยกเลิกสอบด่วน เพื่อให้ครูปิดรับการสอบได้ทันที และเมื่อมีการลบชุดข้อสอบ (`deleteSetMutation`) ต้อง Invalidate แคชของ `exam_sets`, `active_exam_sets`, และ `exam_submissions` พร้อมกันทุกครั้งเพื่อป้องกันข้อมูลค้างในหน่วยความจำ
- **สถาปัตยกรรมประสิทธิภาพความลื่นไหล 60fps และระบบป้องกันข้อสอบปะปน (Exam Management 60fps & Contamination Guard Architecture - v1.229.131):**
  - **การแบ่งหน้าและการเรนเดอร์ใน DOM (Client Pagination & DOM Windowing):** ในหน้าครู `TeacherExamManagement.tsx` เมื่อเลือกดูคลังข้อสอบ "ทุกวิชา" หรือวิชาที่มีข้อสอบหลายร้อยข้อ ระบบจะแบ่งหน้าแสดงผล (Pagination) 25 / 50 / 100 ข้อต่อหน้า (ค่าเริ่มต้น 25 ข้อ) โดยเรนเดอร์ลงใน DOM เพียง 25 การ์ดต่อครั้ง ช่วยลด DOM nodes และ memory footprint ลงมหาศาล ทำให้การเลื่อนดูและติ๊กเลือกข้อสอบลื่นไหลระดับ 60fps ไม่มีอาการกระตุกหรือค้าง
  - **การหน่วงเวลาค้นหา (Debounced Search Query):** แยกสถานะพิมพ์ค้นหากับ query string โดยหน่วงเวลา 300ms ก่อนส่งเข้า `useQuery` ช่วยให้พิมพ์ได้ทันที 0ms ไม่หน่วงแป้นพิมพ์ และลดภาระ query สู่ฐานข้อมูล Supabase กว่า 80% พร้อมปุ่มล้างคำค้นหา (✕)
  - **ระบบป้องกันและเตือนข้อสอบปะปน (Contamination Guard & Dialog):** ตรวจจับการเลือกข้อสอบจากหลายวิชาปะปนกัน (`isCrossSubject`) เมื่อครูกดบันทึกสร้างชุดข้อสอบ ระบบจะเปิด Dialog เตือนและสรุปสัดส่วนข้อสอบแต่ละวิชา พร้อมปุ่ม "กรองเก็บเฉพาะวิชาหลัก" ใน 1 คลิก หรือ "ยืนยันสร้างชุดบูรณาการ" ป้องกันข้อสอบปะปนข้ามวิชาโดยไม่ตั้งใจ
  - **ระบบฟื้นฟูข้อผิดพลาด (Error Boundary & Retry):** ตรวจจับ `isError` ของ Supabase Queries สำหรับคลังข้อสอบ, ชุดข้อสอบ, และผลการสอบ พร้อม Skeleton แสดงผลขณะโหลด และแบนเนอร์แจ้งเตือนพร้อมปุ่ม "ลองใหม่อีกครั้ง (Retry)" แทนการเข้าใจผิดว่าข้อมูลสูญหาย
  - **ชุดข้อสอบมาตรฐาน ป.4 ครบ 10 วิชา (Migration 563):** แก้ไข Typo ชื่อชุดสังคมศึกษา ป.4 (20 ข้อ), เติมข้อสอบศิลปะ PIN 4444 ให้ครบ 20 ข้อ, และสร้างชุดข้อสอบมาตรฐาน 20 ข้อสำหรับ คณิตศาสตร์ (PIN 8888), ภาษาไทย (PIN 9999), และ สุขศึกษา (PIN 1001) ทำให้ ป.4 มีชุดข้อสอบมาตรฐานพร้อมสอบครบทั้ง 10 กลุ่มสาระการเรียนรู้

### Rule 14.42 — ระบบประเมินและเอกสารหลักฐานการศึกษา ปพ.5 - ปพ.6 สพฐ. (OBEC Papor Evaluation & Booklet Standards)

- **การเชื่อมโยงข้อมูลคะแนนและตัดเกรดมาตรฐาน สพฐ.:**
  - รองรับการบันทึกคะแนนระหว่างภาคและปลายภาค (อัตราส่วน 70:30 และ 80:20 ตามธรรมชาติวิชา) ครบ 11 กลุ่มสาระการเรียนรู้ (8 รายวิชาพื้นฐาน + 2 รายวิชาเพิ่มเติม)
  - ตัดผลการเรียน 8 ระดับ (0, 1, 1.5, 2, 2.5, 3, 3.5, 4) และคำนวณเกรดเฉลี่ยสะสมประจำปี (GPA) แบบถ่วงน้ำหนักหน่วยกิตจริง (รวม 24 หน่วยกิต/หน่วยน้ำหนัก) ให้ความแม่นยำเทียบเท่าสูตร Excel ในไฟล์ ปพ.5/ปพ.6 สพฐ.
- **การประเมิน 4 มิติตามหลักสูตรแกนกลาง:**
  - 1. คุณลักษณะอันพึงประสงค์ 8 ประการ (คะแนน 0-3 พร้อมสรุปผล ดีเยี่ยม/ดี/ผ่าน/ไม่ผ่าน)
  - 2. สมรรถนะสำคัญของผู้เรียน 5 ด้าน (คะแนน 0-3 คำนวณสรุปด้วยค่าฐานนิยม Mode)
  - 3. การอ่าน คิดวิเคราะห์ และเขียน 5 ตัวชี้วัด (คะแนน 0-3 คำนวณสรุปด้วยค่าฐานนิยม Mode)
  - 4. กิจกรรมพัฒนาผู้เรียน 4 กิจกรรม (แนะแนว, ลูกเสือ/เนตรนารี, ชุมนุม, สาธารณประโยชน์ — บันทึกเวลาเรียน $\ge 40$ ชม. และสรุป ผ/มผ)
- **เครื่องยนต์ตัดสินผลการเรียนและเลื่อนชั้น (Promotion Decision Engine):**
  - ตรวจสอบเกณฑ์การเลื่อนชั้น 6 ประการของ สพฐ. โดยอัตโนมัติ (ผ่านทุกวิชา, เวลาเรียน $\ge 80\%$, ผ่านการประเมิน 4 มิติ) พร้อมบันทึกความเห็นครูประจำชั้นและผู้ปกครอง
- **สมุด ปพ.6 ดิจิทัล 10 หน้ามาตรฐาน สพฐ. และการสั่งพิมพ์ A4 (Official Booklet & Custom Page Selection):**
  - แสดงผลเล่มสมุดรายงานประจำตัวนักเรียนดิจิทัล 10 หน้าตรงตามแบบ สพฐ. และรองรับการสั่งพิมพ์ A4 สวยงาม ประหยัดหมึก ไม่ล้นขอบ
  - **ระบบเลือกพิมพ์เฉพาะหน้า (Custom Page Selection):** รองรับการเลือกพิมพ์เฉพาะหน้าที่ต้องการสำหรับสมุด ปพ.6 เล่มจริง (Presets: 4 หน้าหลักทางการ `[1, 6, 8, 9]`, เฉพาะผลการเรียน `[5, 6]`, หรือเลือกครบ 10 หน้า) พร้อมสลับโหมดพรีวิวหน้าเดี่ยว (Single Page) และโหมดพิมพ์รวม (Print All Selected)
  - **การซ่อนเกรดในภาคเรียนที่ 1 (Term 1 Grade Suppression):** ระดับประถมศึกษาตามระเบียบ สพฐ. ตัดเกรดและคิด GPA ปลายปีการศึกษา ในเทอม 1 จึงซ่อนเลข 0 และ 0.00 โดยแสดงเป็นช่องว่างหรือขีด (-) อัตโนมัติ เพื่อป้องกันความเข้าใจผิดของผู้ปกครอง
  - **โหมด Admin กรอกสดและล้างค่าว่าง 100% (Live Manual Edit & Clean Blank Default):** สลับโหมดแก้ไขเพื่อกรอก/แก้ไขคะแนน, หมายเหตุ, ผลการประเมินคุณลักษณะครู 12 ข้อ, ผู้ปกครอง 9 ข้อ และความคิดเห็นเพิ่มเติมได้สดๆ บนหน้าพรีวิว โดยค่าเริ่มต้นของเครื่องหมาย ✓ และกล่องความเห็นทั้งหมดต้องเป็นค่าว่าง 100%
  - **การป้องกันข้อความล้นช่อง (Text Overflow & Clipping Prevention):** จัดความกว้างคอลัมน์รายการประเมินที่ 48% พร้อมเปิด Text Wrap และปรับระยะขอบลายเซ็นผู้ปกครอง ป้องกันปัญหาตัวหนังสือถูกตัดขาดในตาราง A4 ทุกหน้า
  - **มาตรฐานข้อมูลโรงเรียนและแบบฟอร์ม ปพ.6 สพฐ. ฉบับทางการ (School Profile & Official Booklet Consistency v1.233.6):**
    - เขตพื้นที่การศึกษาทางการ: **สำนักงานเขตพื้นที่การศึกษาประถมศึกษาอุดรธานี เขต ๒** (ห้ามมีข้อมูลเขตอื่นตกค้างในระบบ)
    - ผู้อำนวยการโรงเรียน: **นายสมพิศ แรงน้อย** (ผู้อำนวยการโรงเรียนบ้านคำไผ่)
    - หัวหน้าวิชาการ: **นางสาวมะลิวัลย์ จรุงพันธ์**
    - ตราประจำโรงเรียน: ตราสัญลักษณ์ทางการของโรงเรียนบ้านคำไผ่ (`/logos/school-logo.webp`) แสดงผลทันทีทุกจุดของเอกสาร ไม่ต้องรออัปโหลด
    - แบบฟอร์ม ปพ.6 รายบุคคล ป.4: 11 รายวิชามาตรฐาน คะแนนเต็มรวม 1,100, คอลัมน์หมายเหตุแสดงคะแนนที่ได้และเกรดเฉลี่ย, กิจกรรมพัฒนาผู้เรียน (ผ่าน/ไม่ผ่าน), สรุปการประเมิน 3 ด้าน (ดีเยี่ยม/ดี/ผ่าน), ลายมือชื่อ 3 ตำแหน่งตรงตามรูปถ่ายต้นฉบับจริง
  - **ระบบแยกการพิมพ์และพอดีหน้าเดียว A4 (Clean A4 Print Isolation & Single-Page Fit v1.233.7):**
    - เมื่อสั่งพิมพ์หรือกด `Ctrl+P`: บังคับซ่อนส่วนควบคุมเว็บ (Navbar, Sidebar, หัวข้อระบบ, บัตรประจำตัวครู, แท็บเมนู 9 โหมด) ด้วย CSS `@media print` 100%
    - ตัวเอกสาร ปพ.6 ล็อกขนาด A4 Portrait ด้วย `@page { size: A4 portrait; margin: 6mm 8mm 6mm 8mm; }` พร้อม `page-break-inside: avoid; break-inside: avoid;`
    - จัดวางสัดส่วนความสูงของ 11 รายวิชา, กิจกรรมพัฒนาผู้เรียน, การประเมิน 3 ด้าน และลายมือชื่อ 3 ตำแหน่ง ให้รวมอยู่บนหน้าเดียวกันพอดี (Full-bleed Single Page) ไม่ล้นหรือแตกกระจายไปหน้าที่ 2 เด็ดขาด
- **ระบบบริหารจัดการรายวิชาหลักสูตรแบบไดนามิก (Dynamic OBEC Curriculum Subjects Hub):**
  - รองรับการเพิ่ม แก้ไข ปรับปรุงรายวิชาตามโครงสร้างหลักสูตรของแต่ละชั้นเรียน (ป.1 - ป.6) แยกรายปีการศึกษา ผ่านตาราง `obec_grade_subjects`
  - กำหนดรหัสวิชา, ชื่อวิชา, กลุ่มสาระ, ประเภทวิชา (พื้นฐาน/เพิ่มเติม), น้ำหนักหน่วยกิต, จำนวนชั่วโมงต่อปี, และอัตราส่วนคะแนนเก็บ:ปลายภาค (70:30, 80:20) ได้อย่างอิสระ
  - จัดการรายวิชามาตรฐาน สพฐ. 63 รายวิชาสำหรับชั้น ป.1 - ป.6 พร้อม KPI สรุปหน่วยกิตรวม (23-24 หน่วยกิต) และชั่วโมงรวม (920-960 ชม./ปี) ต่อชั้นเรียน
- **ระบบเชื่อมโยงและดึงนักเรียนปัจจุบันอัตโนมัติ (1-Click Student Auto-Enrollment):**
  - ฟังก์ชัน `enroll_class_students_to_gradebook` ช่วยดึงข้อมูลนักเรียนที่มีสถานะกำลังศึกษา (`status = 'studying'`) ในตาราง `students` ประจำชั้นเรียนเข้าสู่ระบบตัดเกรดและการประเมินเลื่อนชั้นโดยอัตโนมัติใน 1 คลิก
  - รองรับการกรองแสดงผลนักเรียนตรงตามชั้นที่เลือก ป้องกันข้อมูลปะปนระหว่างชั้นเรียน
- **ระบบสั่งพิมพ์รายงานผลการเรียนมาตรฐาน A4 (Printable A4 Reports Center):**
  - **ใบรายงานผลการเรียนรายบุคคล ปพ.6 (A4 แนวตั้ง):** ประกอบด้วยตราครุฑ/ตราโรงเรียน, ข้อมูลประจำตัวนักเรียน, ตารางรายวิชาและผลการเรียน 8 ระดับพร้อม GPA, ผลการประเมิน 4 มิติ (คุณลักษณะ, สมรรถนะ, อ่านคิดวิเคราะห์, กิจกรรม), การตัดสินเลื่อนชั้น, และช่องลงนาม 3 ตำแหน่ง (ครูประจำชั้น, นายทะเบียน/วิชาการ, ผู้อำนวยการโรงเรียน)
  - **ใบสรุปผลการเรียนประจำชั้นเรียน ปพ.5-ป (A4 แนวนอน):** เมทริกซ์สรุปผลการเรียนนักเรียนทั้งห้องแสดงคะแนนรวม, เกรดเฉลี่ย (GPA), ลำดับที่ในห้อง (Rank), และตารางสถิติการกระจายเกรดตามมาตรฐานวิชาการ สพฐ.
- **ศูนย์ตรวจวินิจฉัยและดีบักระบบออกเกรด (Interactive Diagnostics & Web Debugger):**
  - เครื่องมือตรวจสุขภาพข้อมูล 5 มิติ: 1) ความครบถ้วนของข้อมูลนักเรียน 2) ความถูกต้องของหน่วยกิตและชั่วโมงรายวิชา 3) การตรวจจับคะแนนผิดปกติ/หลุดช่วง 4) ความสมบูรณ์ของการประเมิน 4 มิติ 5) ความสอดคล้องของการตัดสินเลื่อนชั้นตามเกณฑ์ สพฐ.
  - เครื่องมือซ่อมแซมอัตโนมัติ (1-Click Auto-Healing): ซิงค์นักเรียนที่ตกหล่น, เติมผลประเมินมาตรฐาน, คำนวณผลเลื่อนชั้นตามเกณฑ์จริง, และส่งออกไฟล์ JSON รายงานผลการดีบัก
  - Raw Data Inspector สำหรับตรวจสอบโครงสร้างข้อมูลดิบแบบเรียลไทม์รายบุคคล
- **ระบบนำทางแป้นพิมพ์ระดับ Excel และการป้องกันข้อมูลสูญหาย (Excel-like Keyboard Navigation & Crash-Proof Local Draft):**
  - รองรับการกรอกคะแนนด้วยแป้นพิมพ์ลูกศร (↑, ↓, ←, →), ปุ่ม `Enter` (เลื่อนลงคนถัดไปในวิชาเดิมทันที) และ `Tab`
  - ระบบ Range Enforcer: ตรวจจับคะแนนเกินค่าน้ำหนักจริง (เช่น สัดส่วน 70:30 คะแนนเก็บห้ามเกิน 70) พร้อมเตือนด้วยกรอบสีแดงแบบเรียลไทม์
  - ระบบ LocalStorage Draft Manager: บันทึกข้อมูลร่างในเครื่องอัตโนมัติ ป้องกันข้อมูลสูญหาย 100% กรณีเน็ตหลุดหรือปิดแท็บบราวเซอร์ พร้อมแถบสถานะการบันทึกชัดเจน
- **การนำเข้าและส่งออก Excel สองทาง (Two-Way Excel Sync):**
  - อัปโหลดไฟล์ `.xlsx` / `.xlsm` เพื่ออ่านข้อมูล แปลงผล และบันทึกลง Supabase (`student_grades`, `student_obec_evaluations`, `student_term_promotion_records`) ใน 1 คลิก พร้อมส่งออกเป็นไฟล์ Excel มาตรฐานกลับคืนได้

### Rule 14.43 — ระบบรายงานผลการเรียนมาตรฐาน A4 ครบวงจรและ Gradebook UX ระดับโลก (v1.232.0)

- **สมุดบันทึกคะแนน ปพ.5 ยกระดับ UX/UI:**
  - **Live Analytics Header:** แสดงค่านิยมสถิติสด Mean, Max/Min, Pass Rate (%) และจำนวนที่กรอกแล้วทันทีที่พิมพ์คะแนน
  - **Grade Distribution Capsule Pills:** แถบแคปซูลแสดงจำนวนนักเรียนที่ได้เกรด 8 ระดับ (0 - 4) พร้อมคลิกเพื่อกรองดูเฉพาะกลุ่มนักเรียนนั้นๆ
  - **Smart Search & Filter Toolbar:** ค้นหาตามชื่อ/เลขที่ + ตัวกรองด่วน: ทั้งหมด / ยังไม่กรอก / กลุ่มเสี่ยง (<50) / ดีเยี่ยม (≥3.5)
  - **Distraction-Free Zen / Focus Mode:** ปุ่ม Toggle ขยายตารางเต็มจอ ซ่อนเมนูข้าง เพิ่มพื้นที่แนวตั้งและแนวนอนสูงสุด
  - **Batch Actions & Quick Fill:** เมนูกรอกคะแนนเก็บเท่ากันทั้งห้องใน 1 คลิก พร้อมปุ่ม Export ตารางคะแนนเป็น Excel (.xlsx) ประจำวิชาทันที
  - **Safe Score Editing:** ฟังก์ชันแก้ไขคะแนนผูกด้วย Student ID ป้องกัน index mismatch เมื่อมีการกรองหรือค้นหาข้อมูล
- **ศูนย์ออกรายงานและสั่งพิมพ์ทางการ 6 รูปแบบ (Papor Reports Center):**
  - **1. ปพ.6 รายบุคคล (`PrintableStudentReportCard.tsx`):** แบบรายงานรายบุคคลมาตรฐาน สพฐ. A4 แนวตั้ง
  - **2. รวมพิมพ์ ปพ.6 ทั้งห้อง 1-Click (`PrintableBatchStudentReportCards.tsx`):** สั่งพิมพ์ใบ ปพ.6 ของนักเรียนทุกคนในห้องพร้อมกันในคำสั่งเดียว คั่นหน้าระหว่างนักเรียนด้วย `page-break-after: always;` / `break-after: page;` อัตโนมัติ
  - **3. ปพ.5-ป สรุปทั้งชั้น (`PrintableClassSummaryReport.tsx`):** แบบรายงานสรุปผลการประเมินประจำชั้นเรียน A4 แนวนอน
  - **4. สลิปแจ้งผลการเรียนสำหรับผู้ปกครอง (`PrintableParentGradeSlip.tsx`):** สลิปผลการเรียนขนาดกะทัดรัด (Half-A4) สำหรับวันประชุมผู้ปกครอง สรุปผลการเรียน เกรดเฉลี่ย ผลประเมิน 4 มิติ ช่องเซ็นชื่อผู้ปกครองรับทราบ และ QR Code ยืนยันผล
  - **5. ใบรับรองผลการศึกษา ปพ.7 (`PrintableAcademicCertificate.tsx`):** หนังสือรับรองผลการเรียนและสภาพการเป็นนักเรียนทางการ พร้อมตราโรงเรียน หัวหนังสือราชการ และลายมือชื่อผู้อำนวยการ
  - **6. แดชบอร์ดวิเคราะห์ผลสัมฤทธิ์ทางการเรียน (`PaporAcademicAnalyticsDashboard.tsx`):** แดชบอร์ด Recharts วิเคราะห์ Bar Chart คะแนนเฉลี่ยแต่ละวิชา, Grade Distribution Bar Chart, Radar Chart สมรรถนะ 5 ด้าน และตัวชี้วัด KPI สพฐ.
  - **Print Customizer Toolbar:** แถบสวิตช์เปิด/ปิด ตราโรงเรียน, รูปถ่ายนักเรียน, ช่องลายมือชื่อ, และ QR Code ตรวจสอบผลดิจิทัลแบบ WYSIWYG
  - **Digital QR Verification:** แสตมป์ QR Code (ขับเคลื่อนด้วย `react-qr-code`) ตรวจสอบความถูกต้องของเอกสารผ่านสมาร์ตโฟนได้ทันที

### Rule 14.44 — ระบบจัดครูประจำชั้นและตัดเกรดจำกัดสิทธิ์รายห้องเรียน (Teacher-Scoped Homeroom Grading & Multi-Grade Teaching v1.233.0)

- **การจัดครูประจำชั้นและครูสอนควบชั้น (Multi-Grade Teaching Architecture):**
  - จัดเก็บข้อมูลในตาราง `teacher_class_assignments` (Migration 575) โดยผูก `academic_year`, `class_name`, และ `teacher_id` (FK to `staff.id`)
  - รองรับกรณีครู 1 คน สอนควบหลายห้องเรียน (เช่น สอนทั้ง ป.1 และ ป.2) โดยเปิด flag `is_multi_grade = true`
  - มีเฉพาะผู้ดูแลระบบ (Admin) เท่านั้นที่สามารถมอบหมาย ปรับเปลี่ยน หรือลบการมอบหมายครูประจำชั้นได้ (ผ่านแท็บ "จัดครูประจำชั้น" `TeacherClassAssignmentManager.tsx`)
- **การจำกัดสิทธิ์การออกเกรดของครูผู้สอน (Teacher Scoping in Teacher Portal):**
  - เมื่อครูเข้าสู่ระบบผ่าน `/teacher/scores` รายการตัวเลือกระดับชั้นจะถูกกรองอัตโนมัติให้แสดงเฉพาะห้องเรียนที่ตนเองได้รับมอบหมายเท่านั้น (เช่น `['ป.1', 'ป.2']`)
  - ระบบไม่อนุญาตให้ครูเข้าถึงหรือแก้ไขคะแนนของห้องเรียนอื่นที่ตนเองไม่ได้รับผิดชอบ
  - ในกรณีที่เป็นครูสอนควบ ระบบจะแสดงป้าย `[สอนควบ ป.1 + ป.2]` บนแถบควบคุมด้านบน
  - หากยังไม่ได้รับการมอบหมายชั้นเรียน จะแสดงกล่องข้อความเตือนให้ติดต่อ Admin โดยไม่ทำให้หน้าจอพัง
- **การดึงข้อมูลครูประจำชั้นลงเอกสารทางการและรูปภาพบุคคล (Rule 14.13 Compliance):**
  - ทุกรายงานทางการ (ปพ.5-ป, ปพ.6 รายบุคคล, ปพ.6 รวมทั้งห้อง, ปพ.7, และสลิปผู้ปกครอง) จะดึงชื่อและตำแหน่งของครูประจำชั้นที่แท้จริงจาก `teacher_class_assignments` ไปใส่ในช่องลงนามโดยอัตโนมัติ
  - การแสดงผลครูประจำชั้นบนหัวตารางต้องใช้ `<PersonAvatar name=... photoUrl=... size="xs" />` เสมอ โดย service ต้อง SELECT ฟิลด์ `photo_url` ควบคู่เสมอ
- **การเข้าถึงและจุดเชื่อมโยงในระบบหลังบ้าน (Backoffice Navigation & Entry Points v1.233.1):**
  - Admin Sidebar: จัดวางเด่นชัดในหมวด **ฝ่ายวิชาการ** ป้ายชื่อ "ระบบตัดเกรด & ปพ.5-6" (Path: `/admin/dashboard/papor`, Icon: `FileSpreadsheet`)
  - Teacher Portal Menu: เมนูป้ายชื่อ **ตัดเกรด & ปพ.5/ปพ.6** (Path: `/teacher/scores`, Icon: `FileSpreadsheet`)
  - Quick Menu & Command Palette: บรรจุเข้า Quick Menu Catalog ทั้งฝั่ง Admin และครู พร้อมค้นหาด่วนผ่าน `Cmd+K` / `Ctrl+K` ด้วยคีย์เวิร์ดภาษาไทย (เกรด, ตัดเกรด, ปพ5, ปพ6, สมุดพก, ผลการเรียน)
- **ความปลอดภัยและการตรวจสอบการนำเข้าฟังก์ชัน Utility (Import Integrity & Verification v1.233.2):**
  - ทุกคอมโพเนนต์ที่เรียกใช้ `cn(...)` ต้อง `import { cn } from '@/lib/utils'` เสมอ ห้ามเรียกใช้โดยไม่มีการนำเข้า ตรวจสอบความถูกต้องอัตโนมัติผ่านสคริปต์ `node scripts/verify-cn-imports.mjs` ป้องกันปัญหา `ReferenceError: cn is not defined` บน Production
- **มาตรฐานความสมบูรณ์ของเอกสารทางการและข้อมูลเชื่อมโยง (Official Booklet & Printable Token Standard v1.233.3):**
  - สมุดพก 10 หน้า (`PaporSixViewer.tsx`) และเอกสารพิมพ์ (`Printable*.tsx`) ต้องเชื่อมโยงชื่อและตำแหน่งของครูประจำชั้นที่แท้จริงจาก `teacher_class_assignments` อัตโนมัติ พร้อมแสดง `<PersonAvatar>` คู่ชื่อนักเรียนบนหน้าปก
  - ทุกองค์ประกอบในเอกสารพิมพ์สำหรับแสดงบนเว็บต้องใช้ CSS variables (`bg-card`, `text-foreground`, `border-border`) เพื่อรองรับระบบธีมและป้องกันปัญหาคอนทราสต์ โดยอนุญาตให้มี `print:bg-white print:text-black` เฉพาะสำหรับขั้นตอนการส่งออกหน้ากระดาษพิมพ์จริง
- **มาตรฐานการจัดครูประจำชั้นและครูสอนควบ (Homeroom & Multi-Grade Consistency Standard v1.233.4):**
  - **Zero Contradictory State:** ป้ายสถานะสอนควบ (Multi-Grade) ต้องคำนวณจากจำนวนห้องที่ครูรับผิดชอบจริง หากครูสอน $\ge 2$ ห้อง ต้องแสดงป้ายสีม่วง Indigo "สอนควบชั้น" เสมอ ห้ามแสดงป้าย "ประจำชั้นหลัก" ขัดแย้งกับแบนเนอร์หรือข้อมูลจริง
  - **Single Primary Homeroom Rule:** แต่ละห้องเรียน (ป.1 - ป.6) มีครูประจำชั้นหลักได้เพียง 1 ท่านต่อปีการศึกษาเท่านั้น เมื่อมีการมอบหมายใหม่ ระบบต้องแทนที่ครูคนเดิมอัตโนมัติ ห้ามเกิดแถวซ้ำซ้อนในฐานข้อมูล (รับประกันด้วย Unique Index `uq_primary_homeroom_per_class`)
  - **Multi-Class Bulk Assignment:** หน้าต่างจัดการมอบหมายต้องรองรับการเลือกครูและติ๊กเลือกหลายห้องเรียนพร้อมกันในคลิกเดียว (Multi-Class Selection) พร้อมอัปเดตหมายเหตุและสิทธิ์ของครูทุกห้องที่เกี่ยวข้องอัตโนมัติ
- **มาตรฐานการเกลี่ยระยะช่องไฟและการพิมพ์ ปพ.6 พอดี 1 หน้า A4 (A4 Vertical Distribution & Spacing Standard v1.233.8):**
  - **Full Canvas Balance:** ปรับความสูงของแถวตาราง 11 รายวิชา (`h-7`, `py-1`, `text-[12px]`), กิจกรรมพัฒนาผู้เรียน (`h-7`, `py-1`), และสรุปการประเมิน 3 ด้าน (`h-7`, `py-1`) ให้เกลี่ยกระจายครอบคลุม ~81-86% ของพื้นที่พิมพ์จริง A4 ไม่กระจุกอยู่เฉพาะด้านบน
  - **Signature & Stamp Breathing Room:** เว้นระยะห่างระหว่างส่วน (`mb-3.5`, `mb-4`) และบล็อกลายมือชื่อทางการ 3 ตำแหน่ง (`pt-3`, `pt-5`, `space-y-1.5`) เพื่อให้มีพื้นที่เซ็นชื่อด้วยปากกาและประทับตราโรงเรียนได้ชัดเจน
  - **Zero Overflow & Strict Single-Page:** กำหนดระยะขอบกระดาษพิมพ์ `@page { size: A4 portrait; margin: 6mm 10mm 6mm 10mm; }` พร้อมคงคำสั่ง `page-break-inside: avoid` และ `break-inside: avoid` รับประกันว่าเอกสาร ปพ.6 พิมพ์ออก 1 แผ่นพอดีเสมอ ไม่แตกเป็นหน้า 2 และตารางไม่ล้นกรอบกระดาษ
- **มาตรฐานหน้าปกสมุด ปพ.6 แบบรายงานประจำตัวนักเรียน (Papor 6 Cover Page Standard v1.233.9):**
  - **Single Crest & Regal Heading:** แสดงเฉพาะตราประจำโรงเรียนบ้านคำไผ่ (`/logos/school-logo.webp`) จัดกึ่งกลางเดี่ยวขนาด `w-32 h-32` ไม่ใส่ตรา สพฐ. ซ้อน เพื่อความเป็นเอกลักษณ์ของสถานศึกษา หัวเรื่องใช้ฟอนต์เด่นชัด (`text-2xl sm:text-3xl font-bold`)
  - **Strict Thai Numerals on Cover:** ทุกตัวเลขบนหน้าปกต้องแปลงเป็นตัวเลขไทย 100% ผ่านฟังก์ชัน `toThaiNumerals()` (เลขประจำตัว, เลขที่, ปีการศึกษา, ชั้น, เขต ๒)
  - **Single Homeroom Line:** บรรทัดครูประจำชั้นระบุเป็น "ครูประจำชั้น" บรรทัดเดียว ตัดแถว ๒ ออก
  - **Vertical Balance & Space Distribution:** กำหนด `min-h-[265mm] flex flex-col justify-between py-6` พร้อมขยายฟอนต์และระยะช่องไฟ ครอบคลุมพื้นที่ ~88% ของกระดาษ A4 ไม่กระจุกตัวช่วงบน

### Rule 14.47 — Multi-Image Storyboard & Sequential Visual Narratives for Metaphors and Idioms (ภาพเรื่องราวสำนวนไทยมีคติ)

สำนวน สุภาษิต และคำพังเพยไทยมีความเป็นนามธรรมสูง การใช้ภาพนิ่งเพียงภาพเดียวมักไม่เพียงพอต่อการสื่อความหมายเชิงเปรียบเทียบ จึงต้องใช้มาตรฐานชุดภาพเรื่องราวต่อเนื่อง (Multi-Image Storyboard Panels):

- **โครงสร้างภาพต่อเนื่อง 2–3 ตอน (2–3 Sequential Panels):**
  - ลำดับการเล่าเรื่องต้องเป็นไปตามขั้นตอน: 1. จุดเริ่มต้น/ที่มา ➔ 2. การกระทำ/พอกพูน/วิกฤต ➔ 3. ผลลัพธ์/คติสอนใจ
  - แต่ละตอนต้องมีภาพประกอบ, ลำดับขั้นตอน (`step`), ชื่อช่วง (`phase`), คำอธิบายสำหรับ Screen Reader (`alt`), และคำบรรยายการเรียนรู้ที่กระชับ (`caption`)
- **สัดส่วนภาพและขนาด (16:9 Aspect Ratio & Resolution):**
  - ภาพทุกตอนต้องผลิตในสัดส่วนมาตรฐานจอกว้าง **16:9** (เช่น 1280×720 หรือ 640×360 px) รูปแบบ WebP คุณภาพสูง เพื่อให้พอดีกับจอแสดงผล ไม่ถูกตัดขอบ และแสดงผลร่วมกันในกรอบขนาดเท่ากันได้อย่างกลมกลืน
- **การออกแบบ Light-Only & Contrast:**
  - ยึดหลัก Light mode only (Rule 14.8 & Rule 14.15) — ใช้โทนสีสดใส อบอุ่น เป็นมิตรกับนักเรียนประถม ขอบและกรอบใช้สีมาตรฐาน `border-border` หรือ `border-amber-200/60`
  - ห้ามใช้ `dark:` class และรักษาคอนทราสต์ข้อความคำบรรยายบนพื้นหลังให้อ่านง่ายชัดเจนเสมอ
- **โหมดการแสดงผลคู่ (Dual Viewing Modes):**
  - **1. โหมดสไลด์ (Slide View):** ฉายภาพเดี่ยวขนาดใหญ่ เหมาะกับการสอนหน้าชั้นเรียนและการกดเลื่อนลำดับทีละตอน มีปุ่มนำทางขนาดใหญ่ $\ge 48\text{px}$ พร้อมตัวนับลำดับตอน (Step Badge/Chips)
  - **2. โหมดกระดานเรื่องราว/การ์ตูนช่อง (Comic Strip View):** แสดงภาพเรียงต่อกันเป็นช่องการ์ตูนแบบแถวหรือตาราง เหมาะสำหรับการกวาดสายตาเปรียบเทียบลำดับเหตุการณ์ทั้งหมดในคราวเดียว
- **Classroom Projector & Responsive Fit:**
  - ออกแบบให้รองรับการฉายผ่านโปรเจกเตอร์และ Smartboard ความละเอียด $1280\times 720$ ขึ้นไป ตัวอักษรคำบรรยายและปุ่มกดขนาดใหญ่พอที่จะมองเห็นและสัมผัสได้จากระยะห่าง 3–5 เมตร
  - บนหน้าจอมือถือ ($360\times 800$) ต้องจัดวางในแนวตั้งที่เลื่อนลงได้อย่างสะดวกสบาย ปุ่มกดกว้างเต็มจอ และไม่มีองค์ประกอบใดล้นขอบจอ (No Horizontal Overflow)
- **ระบบเสียงและสิ่งอำนวยความสะดวก (TTS & Accessibility):**
  - มีปุ่มสังเคราะห์เสียงอ่านชื่อสำนวนและความหมาย/คำบรรยายทีละตอนผ่าน Web Speech API
  - รองรับการควบคุมด้วยคีย์บอร์ด (ลูกศรซ้าย/ขวา เพื่อเลื่อนสไลด์, Escape เพื่อปิด Modal) และคืนโฟกัสกลับไปยังปุ่มเดิมที่กดเปิด (Focus Restoration)
- **ความสอดคล้องกับใบงานพิมพ์ (Printable A4 Worksheet Alignment):**
  - ชุดภาพเรื่องราวต้องสามารถดึงไปจัดวางลงในใบงาน A4 สไตล์การ์ตูนช่อง (Comic Strip Worksheet) พร้อมช่องว่างสำหรับให้นักเรียนเขียนอธิบายข้อคิดและเฉลยสำหรับครูผู้สอน

### Rule 14.48 — Consonant Mask-Off Studio & Irregular Spelling Decoding (โรงละครถอดหน้ากากตัวสะกดไม่ตรงมาตรา)

การเรียนรู้คำที่มีตัวสะกดไม่ตรงมาตรา (แม่กด, แม่กน, แม่กบ, แม่กก) ต้องอาศัยการเชื่อมโยงระหว่างรูปเขียนจริงกับเสียงแม่ตรง โดยใช้นวัตกรรมโรงละครถอดหน้ากาก 3 ขั้นตอน (3-Step Consonant Mask-Off Theater Studio):

- **สถาปัตยกรรม 3 ขั้นตอน (3-Step Theater Progression):**
  - **Step 1 (คำรูปจริง ตัวสะกดสวมหน้ากาก):** แสดงคำศัพท์ตามรูปเขียนจริง ไฮไลต์ตัวสะกดไม่ตรงมาตราด้วยขอบเส้นประและไอคอนหน้ากากปริศนา 🎭 (`.mask-surface-char`)
  - **Step 2 (แว่นสแกนเสียง X-Ray):** ลำแสงแว่นสแกนเสียง X-Ray เคลื่อนที่ตรวจจับคลื่นเสียงแม่ตรง พร้อมป้ายเฉลยเสียงแม่ตรงเรืองแสงสีฟ้า (`.mask-scan-xray`)
  - **Step 3 (ถอดหน้ากากแปลงร่าง! ✨):** ถอดหน้ากากแปลงร่างเป็นเสียงแม่ตรงสีทองเปล่งประกาย (`.mask-unmasked-sound`) พร้อมคำอ่านในวงเล็บและเสียงสังเคราะห์อ่านสะกดแจกลูกคำ
- **สถาปัตยกรรมเวที Classroom-First 220px:**
  - ตัวอักษรบนเวทีแสดงผลด้วยขนาดใหญ่พิเศษ `clamp(100px, 18vw, 220px)` น้ำหนัก 800 ชัดเจนแม้นั่งมองจากระยะ 5–8 เมตรในห้องเรียน
  - รองรับการปรับขนาดอัตโนมัติตามขนาดหน้าจอ Zero Horizontal Overflow บนหน้าจอมือถือ ($360\times 800$)
- **ระบบเสียงสังเคราะห์ (Web Audio & Web Speech API):**
  - เสียงประกอบ Whoosh และ Scanner Chirp ขณะสลับขั้นตอน และระฆังเวทมนตร์ (Magic Sparkle Chime) ในจังหวะถอดหน้ากาก
  - เสียงอ่านแจกลูกคำภาษาไทยผ่าน Web Speech API (`th-TH`, rate 0.85) พร้อมปุ่มเปิด/ปิดเสียง
- **การควบคุมและการเข้าถึง (Keyboard & Touch Navigation):**
  - ปุ่มก้าวต่อไปรองรับการกด Spacebar หรือลูกศรขวาเพื่อความสะดวกในการสาธิตหน้าชั้นเรียน
  - ขนาด Touch Targets ของปุ่มควบคุม $\ge 44\times 44\text{px}$ รองรับการแตะบนหน้าจอสัมผัส

---

## 15. Spacing & Layout

- **Container:** `container mx-auto px-4` หรือ `.container-school` (max-w-7xl)
- **Section padding:** `.section-padding` = `py-16 md:py-20 lg:py-24`
- **Responsive breakpoints:** sm=640, md=768, lg=1024, xl=1280, 2xl=1536
- **Grid gap:** ใช้ Tailwind `gap-4` (mobile) / `gap-6 md:gap-8` (desktop)

---

## 16. Verification Commands

```bash
# Validate DESIGN.md syntax
pnpm lint:design

# Find purple offenders
grep -rn "purple\|violet\|indigo\|fuchsia\|pink-[0-9]" src/ | grep -v ".test."

# Find hardcoded white/black
grep -rn "bg-white\|text-black\|bg-black\|text-white" src/

# Build check
pnpm build
```


### ปกเกม สื่อ และใบงานในคลัง
ใช้ภาพนักเรียนจิบิทำกิจกรรมตรงกับบทเรียนและชื่อเรื่องสั้นที่อ่านออกเมื่อย่อเหลือ 180 px หลีกเลี่ยงปกที่มีเพียงข้อความ ไอคอน หรือพื้นไล่สี ตรวจภาพรวมแบบกริดเพื่อหาปกซ้ำ ชื่อผิด และตัวอักษรถูกตัด ตรวจไฟล์ 1280×720 และทดสอบการ์ดจริงบนมือถือและจอห้องเรียนก่อนเผยแพร่

ปุ่มเปิดสื่อที่มีลิงก์ในคลังเปิดแท็บใหม่โดยคงตำแหน่งและตัวกรองของหน้าคลังเดิม
