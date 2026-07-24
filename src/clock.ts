/**
 * Time-zone formatting for the desktop clock widget.
 *
 * Everything here is pure: it takes a `Date` (the single instant "now") plus a
 * zone spec, and returns display strings. Keeping it free of React/Tauri makes
 * the DST and day-rollover behaviour easy to reason about and test.
 */

export type ZoneSpec = {
  /** Stable key for React lists. */
  id: string;
  /** IANA zone id. Handles DST transitions automatically. */
  timeZone: string;
  /**
   * Label override. When null the label is derived from the zone at render
   * time, so America/New_York reads "EST" in winter and "EDT" in summer.
   *
   * V8 has no short abbreviation for Asia/Manila and renders it "GMT+8", so
   * that zone pins an explicit "PHT" instead.
   */
  label: string | null;
};

export const ZONES: ZoneSpec[] = [
  { id: "est", timeZone: "America/New_York", label: null },
  { id: "cst", timeZone: "America/Chicago", label: null },
  { id: "pht", timeZone: "Asia/Manila", label: "PHT" },
];

export type ZoneReading = {
  id: string;
  /** e.g. "EDT", "CDT", "PHT" */
  label: string;
  /** e.g. "3:42 PM" or "15:42" */
  time: string;
  /** e.g. "Fri, Jul 24" */
  date: string;
  /**
   * Calendar-day offset from the reference zone: +1 when this zone is already
   * on tomorrow, -1 when still on yesterday, 0 when the same day.
   */
  dayOffset: number;
};

/** ISO-style YYYY-MM-DD for `instant` as observed in `timeZone`. */
function isoDateIn(instant: Date, timeZone: string): string {
  // en-CA formats as YYYY-MM-DD, which sorts and subtracts cleanly.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant);
}

/** Whole-day difference between two YYYY-MM-DD strings. */
function dayDiff(isoA: string, isoB: string): number {
  const msPerDay = 86_400_000;
  return Math.round((Date.parse(isoA) - Date.parse(isoB)) / msPerDay);
}

/** The zone's short abbreviation as the platform's ICU data reports it. */
function shortZoneName(instant: Date, timeZone: string): string {
  const part = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "short" })
    .formatToParts(instant)
    .find((p) => p.type === "timeZoneName");
  return part?.value ?? timeZone;
}

export type ClockOptions = {
  /** false renders a 24-hour clock. */
  hour12: boolean;
  /** Zone whose calendar day the `dayOffset` chips are measured against. */
  referenceZone: string;
};

export function readZones(
  instant: Date,
  zones: ZoneSpec[],
  options: ClockOptions,
): ZoneReading[] {
  const referenceDay = isoDateIn(instant, options.referenceZone);

  return zones.map((zone) => {
    const time = new Intl.DateTimeFormat("en-US", {
      timeZone: zone.timeZone,
      hour: "numeric",
      minute: "2-digit",
      hour12: options.hour12,
    }).format(instant);

    const date = new Intl.DateTimeFormat("en-US", {
      timeZone: zone.timeZone,
      weekday: "short",
      month: "short",
      day: "numeric",
    }).format(instant);

    return {
      id: zone.id,
      label: zone.label ?? shortZoneName(instant, zone.timeZone),
      time,
      date,
      dayOffset: dayDiff(isoDateIn(instant, zone.timeZone), referenceDay),
    };
  });
}
