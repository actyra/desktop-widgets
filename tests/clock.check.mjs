/**
 * Behaviour checks for src/clock.ts.
 *
 * Run with `npm test`. The npm script transpiles src/clock.ts to
 * tests/.build/clock.js with esbuild first, so this exercises the real
 * source rather than a hand-copied duplicate of the logic.
 *
 * These instants are chosen to pin down the three things that are easy to get
 * wrong: DST-dependent labels, the Manila day rollover, and 24-hour padding.
 */
import { ZONES, readZones } from "./.build/clock.js";

const opts = (hour12 = true) => ({ hour12, referenceZone: "America/New_York" });

const cases = [
  {
    name: "July (US DST active) - Manila already on the next day",
    instant: "2026-07-24T19:42:00Z", // 3:42pm EDT
    expect: [
      { label: "EDT", time: "3:42 PM", dayOffset: 0 },
      { label: "CDT", time: "2:42 PM", dayOffset: 0 },
      { label: "PHT", time: "3:42 AM", dayOffset: 1 },
    ],
  },
  {
    name: "January (US standard time) - labels fall back to EST/CST",
    instant: "2026-01-15T19:42:00Z", // 2:42pm EST
    expect: [
      { label: "EST", time: "2:42 PM", dayOffset: 0 },
      { label: "CST", time: "1:42 PM", dayOffset: 0 },
      { label: "PHT", time: "3:42 AM", dayOffset: 1 },
    ],
  },
  {
    name: "Late evening ET - Manila on the following morning",
    instant: "2026-07-25T03:30:00Z", // 11:30pm EDT Jul 24
    expect: [
      { label: "EDT", time: "11:30 PM", dayOffset: 0 },
      { label: "CDT", time: "10:30 PM", dayOffset: 0 },
      { label: "PHT", time: "11:30 AM", dayOffset: 1 },
    ],
  },
  {
    name: "Morning ET - all three share the same calendar day",
    instant: "2026-07-24T13:00:00Z", // 9:00am EDT
    expect: [
      { label: "EDT", time: "9:00 AM", dayOffset: 0 },
      { label: "CDT", time: "8:00 AM", dayOffset: 0 },
      { label: "PHT", time: "9:00 PM", dayOffset: 0 },
    ],
  },
];

let failures = 0;

for (const c of cases) {
  const got = readZones(new Date(c.instant), ZONES, opts());
  console.log(`\n${c.name}  [${c.instant}]`);
  c.expect.forEach((want, i) => {
    const g = got[i];
    const ok =
      g.label === want.label &&
      g.time === want.time &&
      g.dayOffset === want.dayOffset;
    if (!ok) failures++;
    console.log(
      `  ${ok ? "pass" : "FAIL"}  ${g.label} ${g.time} ${g.date} (offset ${g.dayOffset})` +
        (ok ? "" : `  -- expected ${want.label} ${want.time} offset ${want.dayOffset}`),
    );
  });
}

console.log("\n24-hour mode");
const want24 = ["15:42", "14:42", "03:42"];
readZones(new Date("2026-07-24T19:42:00Z"), ZONES, opts(false)).forEach((g, i) => {
  const ok = g.time === want24[i];
  if (!ok) failures++;
  console.log(
    `  ${ok ? "pass" : "FAIL"}  ${g.label} ${g.time}` +
      (ok ? "" : ` -- expected ${want24[i]}`),
  );
});

console.log(failures === 0 ? "\nAll checks passed." : `\n${failures} check(s) FAILED.`);
process.exit(failures === 0 ? 0 : 1);
