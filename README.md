# Actyra Desktop Widgets — World Clock

An always-on-top, frameless desktop widget showing the current time and date in
three zones at once:

| Row | IANA zone          | Notes                                          |
| --- | ------------------ | ---------------------------------------------- |
| EST | `America/New_York` | Label switches to EDT automatically during DST |
| CST | `America/Chicago`  | Label switches to CDT automatically during DST |
| PHT | `Asia/Manila`      | No DST; UTC+8 year-round                       |

The Manila row carries a `+1` chip whenever the Philippines is already on the
next calendar day relative to Eastern time.

## Stack

Tauri 2 (Rust shell) + React 19 + TypeScript + Vite.

## Behaviour

- **Frameless and transparent** — only the rounded card paints; there is no
  titlebar and no taskbar entry.
- **Always on top** — stays visible above other windows.
- **Drag anywhere** — the whole card is a `data-tauri-drag-region`.
- **Position remembered** — `tauri-plugin-window-state` restores where you left
  it on the next launch.
- **12h/24h toggle and close button** — hidden until you hover the widget;
  the 12/24h choice persists in `localStorage`.

## Running it

```bash
npm install
npm run tauri:dev      # launches the widget window
```

## Building an installer

```bash
npm run tauri:build    # produces an MSI under src-tauri/target/release/bundle/
```

MSI is chosen over NSIS deliberately: NSIS `setup.exe` output reliably trips
Windows Defender real-time scanning during the link step on this toolchain.

## Checks

```bash
npm run typecheck      # tsc --noEmit
npm test               # behaviour checks for the time-zone logic
```

`npm test` transpiles `src/clock.ts` with esbuild and runs `tests/clock.check.mjs`
against it, pinning four fixed instants that cover the cases most likely to
regress: US daylight-saving labels in July vs January, the Manila day rollover,
a same-calendar-day morning, and 24-hour zero padding.

## Layout

```
src/
  clock.ts     pure time-zone formatting (no React, no Tauri) — the logic under test
  App.tsx      minute-aligned tick, rendering, hover controls
  App.css      transparent window + frosted card styling
src-tauri/
  src/lib.rs   Tauri builder, window-state plugin registration
  tauri.conf.json   window: transparent, decorations false, alwaysOnTop, skipTaskbar
  capabilities/default.json   permits window dragging and closing from the frontend
tests/
  clock.check.mjs
```

## Changing the zones

Edit the `ZONES` array in `src/clock.ts`. Each entry is an IANA zone id plus an
optional label override:

```ts
{ id: "lon", timeZone: "Europe/London", label: null }
```

Leave `label` as `null` to derive the abbreviation from the platform's ICU data
(so it tracks DST). Set it to a string only where ICU has no useful short name —
that is why Manila is pinned to `"PHT"`; V8 renders it as `GMT+8` otherwise.

Adding rows means growing the window: bump `height` in
`src-tauri/tauri.conf.json` by roughly 30px per row. The current width (296px)
is sized to the widest possible row — a 12-hour time with a two-digit hour
(`12:38 AM`), an 11-character date (`Sat, Jan 10`), and the `+1` chip — so a
zone with a longer abbreviation may need a few px more.

## Troubleshooting the Rust build on Windows

If `cargo check`/`cargo build` fails at the link step with:

```
LINK : fatal error LNK1104: cannot open file ...build_script_build-<hash>.exe
```

this is antivirus real-time scanning holding newly linked, unsigned executables
just long enough to break the link/copy step. It is not always transient —
retrying and relocating `CARGO_TARGET_DIR` may both fail identically.

Quick control test: `cargo new` a hello-world and `cargo build --release` it. If
that links fine, the toolchain and MSVC are healthy and the cause is external.

The fix is to exclude the Rust build directories from real-time scanning in
whichever antivirus is active on the machine — `src-tauri/target` and
`%USERPROFILE%/.cargo`. Both contain only generated artifacts. Note that on a
host where a third-party AV is active, Windows Defender runs in passive mode and
`Add-MpPreference` exclusions have no effect; the exclusion has to be set in the
active product.

## Notes

- Transparency on macOS additionally needs the `macos-private-api` Cargo feature
  and `app.macOSPrivateApi: true`. Not enabled — this targets Windows.

## License

Copyright © Actyra. All rights reserved.

This source is published for reference. No license to use, copy, modify or
distribute it is granted.

---

Actyra · hello@actyra.com · +1 (407) 222-5432 · https://actyra.com
