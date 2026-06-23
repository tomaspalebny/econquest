# MOBILE_AUDIT.md — EconQuest Mobile UX Audit

> Audited: 2026-06-23
> Task: T5 — Mobilní UX audit (touch targety, viewport, PWA)

---

## Performance Budget

| Metric | Current | Target | Status |
|--------|---------|--------|--------|
| index.html | 9.6 KB | < 20 KB | ✅ |
| CSS (4 files) | 22.8 KB | < 50 KB | ✅ |
| JS (10 files) | ~35 KB est. | < 100 KB | ✅ |
| Images total | 11 MB | — | ⚠️ |
| Largest JPG | 492 KB (board-illustrated-1024) | < 500 KB | ✅ borderline |
| Largest WebP | 380 KB (board-illustrated) | < 300 KB | ⚠️ |
| Total page weight (initial load) | ~1.1 MB (HTML+CSS+JS+hero+board) | < 2 MB | ✅ |

### Image Inventory (top 10 by size)

| File | JPG size | WebP size | Recommendation |
|------|----------|-----------|----------------|
| board-illustrated-1024.jpg | 492K | 356K | Already has WebP; consider reducing quality to 80 |
| board-illustrated.jpg | 468K | 380K | Full resolution, rarely loaded on mobile |
| black-friday.jpg | 372K | 264K | Used in event modal only — consider lazy loading |
| board-illustrated-768.jpg | 332K | 256K | Tablet breakpoint |
| central-bank.jpg | 304K | 200K | Lazy load for event modal |
| blockchain-socks.jpg | 292K | 192K | Lazy load for event modal |
| loc-zelnak.jpg | 272K | 200K | Checkpoint image — below the fold |
| inflation-monster.jpg | 268K | 180K | Lazy load for event modal |
| loc-svobodak.jpg | 260K | 192K | Checkpoint image — below the fold |
| loc-spilberk.jpg | 260K | 164K | Checkpoint image — below the fold |

---

## Changes Implemented

### 1. Viewport Meta (index.html)
- **Before**: `width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no`
- **After**: `width=device-width, initial-scale=1.0, viewport-fit=cover`
- **Impact**: Pinch-zoom now works (accessibility). Notched device support with `viewport-fit=cover`.
- **Added**: `theme-color`, `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`

### 2. Touch Targets (components.css + responsive.css)
- **Before**: `.tile-circle` = 26px desktop / 20px mobile (well below WCAG 44px minimum)
- **After**: `.tile-circle` = 36px desktop / 30px mobile + 7–9px invisible padding on `.tile-marker` = effective 44px+ hit area
- **Scaled**: checkpoint (44px), start (46px), finish (50px), player tokens (24px mobile)
- **Buttons**: `.btn-dice`, `.btn-choice`, `.btn-continue` now have `min-height: 44px` on mobile

### 3. iOS Safari Fixes (responsive.css)
- `@supports(-webkit-touch-callout:none)` block:
  - `.board-area {-webkit-overflow-scrolling: touch}` — momentum scrolling
  - `.dice-cube {will-change: transform}` — GPU acceleration for 3D dice
  - `input,select,textarea {font-size: 16px}` — prevents iOS zoom on focus

### 4. "Pass the Phone" Screen (game-engine.js + components.css + index.html)
- Added overlay between turns in multiplayer mode (2+ players)
- Shows player avatar, name, and "Podej telefon tomuto hráči" prompt
- Player must tap "Jsem připraven!" to continue — prevents accidentally seeing next player's screen
- Animated fade-in with `passPhoneIn` keyframe

### 5. PWA Setup
- **manifest.json**: name, short_name, icons, theme_color (#0000DC), background_color (#0a0a1a), display=standalone
- **sw.js**: Cache-first for static assets (CSS, JS, images), network-first for HTML
- **index.html**: `<link rel="manifest">` + service worker registration in main.js

---

## Remaining Recommendations

### Critical
- [ ] **Dedicated PWA icons**: Currently using `econquest-hero.webp` as icon — create proper 192×192 and 512×512 PNGs with transparent background
- [ ] **Test on real iOS device**: `preserve-3d` and `backface-visibility` are historically buggy on iOS Safari
- [ ] **Add `<picture>` element back**: The board background previously had responsive srcset with WebP fallback — T1/T4 removed it during restructuring

### Recommended
- [ ] **Lazy loading**: Add `loading="lazy"` to checkpoint and event images (below the fold)
- [ ] **Image compression**: Several images still exceed 300 KB — run `scripts/optimize_images.py`
- [ ] **Lighthouse audit**: Run in Chrome DevTools with mobile preset + 3G throttling
- [ ] **Add `touch-action: manipulation`** to interactive elements to eliminate 300ms tap delay on older browsers
- [ ] **Test breakpoints**: 375px (iPhone SE), 390px (iPhone 14), 412px (Android), 768px (iPad)

### Nice to Have
- [ ] **Splash screen**: Add `apple-touch-startup-image` for iOS PWA
- [ ] **Offline leaderboard**: Queue leaderboard submissions when offline (background sync)
- [ ] **Tap highlight**: Add `-webkit-tap-highlight-color: transparent` to tiles for cleaner touch feedback

---

## Verification

Open in browser and check with Chrome DevTools device emulation:
1. **Touch targets**: Right-click any tile → inspect → check computed size ≥ 44px
2. **Viewport**: Pinch-zoom should work on mobile
3. **Pass the phone**: Start multiplayer game → after a turn, verify overlay appears
4. **PWA**: Open DevTools → Application → Manifest (should show ECONQUEST)
5. **Service Worker**: Application → Service Workers (should show "econquest-v1" active)
6. **Console**: Check for no errors
7. **Lighthouse**: Run PWA audit — target 90+
