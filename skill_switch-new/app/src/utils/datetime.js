/**
 * Calculates the valid window for joining a session and checks if the session is currently live.
 * A session is considered live from 15 minutes before its scheduled start time
 * until its duration ends (or 60 minutes after start time, whichever is longer).
 *
 * @param {Object} sessionOrBooking - The session or booking object to check.
 * @returns {Object} { start: number, end: number, now: number, isLive: boolean }
 */
export function getSessionTimeWindow(sessionOrBooking) {
  if (!sessionOrBooking) return { start: 0, end: 0, now: Date.now(), isLive: false };

  // Resolve session if it's a booking
  const session = sessionOrBooking.session || sessionOrBooking;

  // Demo sessions are always live and joinable anytime
  if (session.isDemo) {
    return { start: 0, end: Infinity, now: Date.now(), isLive: true };
  }

  if (!session.date || !session.startTime) {
    return { start: 0, end: 0, now: Date.now(), isLive: false };
  }

  // Format date to YYYY-MM-DD in client local timezone representation
  const dateObj = new Date(session.date);
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  const dateStr = `${year}-${month}-${day}`;

  // Construct local Date at the start time
  const startStr = `${dateStr}T${session.startTime}:00`;
  const startDate = new Date(startStr);
  const startTimeMs = startDate.getTime();

  // Determine duration
  const durationMins = Number(session.duration || 60);
  const durationMs = Math.max(durationMins, 60) * 60 * 1000;

  // Start window: 15 minutes before session starts
  const startWindowMs = startTimeMs - 15 * 60 * 1000;
  // End window: duration or 60 minutes (whichever is greater) after start
  const endWindowMs = startTimeMs + durationMs;
  const now = Date.now();

  const isLive = now >= startWindowMs && now <= endWindowMs;

  return {
    start: startWindowMs,
    end: endWindowMs,
    now,
    isLive
  };
}
