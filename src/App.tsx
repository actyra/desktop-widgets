import { useCallback, useEffect, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { ZONES, readZones, type ClockOptions } from "./clock";
import "./App.css";

const HOUR12_KEY = "widget.hour12";
const REFERENCE_ZONE = ZONES[0].timeZone;

/**
 * Re-renders once per wall-clock minute rather than once per second, since the
 * widget only shows minute precision.
 *
 * The timeout is re-armed against the real clock each tick instead of running a
 * fixed 60s interval, so it never accumulates drift. Aligning on the UTC minute
 * boundary is correct for every zone shown here: all of them are offset from
 * UTC by a whole number of minutes, so their minutes flip at the same instant.
 */
function useMinuteTick(): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let timeoutId = 0;

    const schedule = () => {
      const msUntilNextMinute = 60_000 - (Date.now() % 60_000);
      timeoutId = window.setTimeout(() => {
        setNow(new Date());
        schedule();
      }, msUntilNextMinute + 20);
    };
    schedule();

    // Waking from sleep or unhiding the window can leave the pending timeout
    // stale; resync immediately so the widget is never briefly wrong.
    const resync = () => setNow(new Date());
    document.addEventListener("visibilitychange", resync);
    window.addEventListener("focus", resync);

    return () => {
      window.clearTimeout(timeoutId);
      document.removeEventListener("visibilitychange", resync);
      window.removeEventListener("focus", resync);
    };
  }, []);

  return now;
}

function App() {
  const now = useMinuteTick();
  const [hour12, setHour12] = useState<boolean>(
    () => localStorage.getItem(HOUR12_KEY) !== "false",
  );

  useEffect(() => {
    localStorage.setItem(HOUR12_KEY, String(hour12));
  }, [hour12]);

  const options: ClockOptions = { hour12, referenceZone: REFERENCE_ZONE };
  const readings = readZones(now, ZONES, options);

  const close = useCallback(() => {
    void getCurrentWindow().close();
  }, []);

  return (
    // data-tauri-drag-region makes the whole card the window's drag handle,
    // which is what replaces the titlebar removed by decorations: false.
    <div className="widget" data-tauri-drag-region>
      <div className="controls">
        <button
          type="button"
          className="control"
          title={hour12 ? "Switch to 24-hour" : "Switch to 12-hour"}
          onClick={() => setHour12((v) => !v)}
        >
          {hour12 ? "24h" : "12h"}
        </button>
        <button type="button" className="control" title="Close" onClick={close}>
          &#10005;
        </button>
      </div>

      <ul className="zones">
        {readings.map((zone) => (
          <li key={zone.id} className="zone">
            <span className="zone-label">{zone.label}</span>
            <span className="zone-time">{zone.time}</span>
            <span className="zone-date">
              {zone.date}
              {zone.dayOffset !== 0 && (
                <span className="zone-offset">
                  {zone.dayOffset > 0 ? "+1" : "−1"}
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default App;
