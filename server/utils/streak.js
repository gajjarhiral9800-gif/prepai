/**
 * Daily streak calculation and date-key utilities.
 * Uses UTC calendar date keys ('YYYY-MM-DD') to match ISO timestamps across DB backends.
 */

const MS_PER_DAY = 86400000;
const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function toDateKey(dateInput = new Date()) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

export function diffCalendarDays(dateKeyA, dateKeyB) {
  if (!dateKeyA || !dateKeyB) return Infinity;
  const [yA, mA, dA] = dateKeyA.split('-').map(Number);
  const [yB, mB, dB] = dateKeyB.split('-').map(Number);
  if (!yA || !mA || !dA || !yB || !mB || !dB) return Infinity;

  const utcA = Date.UTC(yA, mA - 1, dA);
  const utcB = Date.UTC(yB, mB - 1, dB);
  return Math.round((utcB - utcA) / MS_PER_DAY);
}

export function shiftDateKey(dateKey, deltaDays) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const utc = Date.UTC(y, m - 1, d + deltaDays);
  return new Date(utc).toISOString().slice(0, 10);
}

function mergeActiveDates(existingDates, dateKey) {
  const set = new Set(Array.isArray(existingDates) ? existingDates.filter(Boolean) : []);
  if (dateKey) set.add(dateKey);
  return Array.from(set).sort().slice(-60);
}

/**
 * Compute updated { streakCount, lastActiveDate, activeDates, changed } when a user is active today.
 */
export function computeUpdatedStreak(user, todayKey = toDateKey()) {
  const prevCount = Number(user?.streakCount) || 0;
  const lastDate = typeof user?.lastActiveDate === 'string' ? user.lastActiveDate : '';
  const prevActiveDates = Array.isArray(user?.activeDates) ? user.activeDates : [];
  const nextActiveDates = mergeActiveDates(prevActiveDates, todayKey);
  const datesChanged = nextActiveDates.length !== prevActiveDates.length || !prevActiveDates.includes(todayKey);

  if (lastDate === todayKey) {
    const normalized = Math.max(prevCount, 1);
    return {
      streakCount: normalized,
      lastActiveDate: todayKey,
      activeDates: nextActiveDates,
      changed: normalized !== prevCount || datesChanged
    };
  }

  const dayDiff = diffCalendarDays(lastDate, todayKey);

  if (dayDiff === 1) {
    return {
      streakCount: prevCount + 1,
      lastActiveDate: todayKey,
      activeDates: nextActiveDates,
      changed: true
    };
  }

  // Guard against minor clock skew where lastActiveDate is ahead of todayKey
  if (dayDiff < 0) {
    return {
      streakCount: Math.max(prevCount, 1),
      lastActiveDate: lastDate,
      activeDates: prevActiveDates,
      changed: false
    };
  }

  // First recorded activity or missed one or more days -> reset to 1
  return {
    streakCount: 1,
    lastActiveDate: todayKey,
    activeDates: nextActiveDates,
    changed: true
  };
}

/**
 * Compute a user's current active streak without mutating state.
 * Falls back to consecutive session dates if the user has no lastActiveDate yet.
 */
export function getActiveStreak(user, sessions = [], todayKey = toDateKey()) {
  const lastDate = typeof user?.lastActiveDate === 'string' ? user.lastActiveDate : '';

  if (lastDate) {
    const diff = diffCalendarDays(lastDate, todayKey);
    if (diff === 0 || diff === 1) {
      return Math.max(Number(user?.streakCount) || 0, 1);
    }
    return 0;
  }

  if (!Array.isArray(sessions) || sessions.length === 0) {
    return 0;
  }

  const activeDays = new Set(
    sessions.map((s) => toDateKey(s?.timestamp)).filter(Boolean)
  );

  const yesterdayKey = shiftDateKey(todayKey, -1);
  let cursor = activeDays.has(todayKey)
    ? todayKey
    : activeDays.has(yesterdayKey)
      ? yesterdayKey
      : '';

  if (!cursor) return 0;

  let streak = 0;
  while (activeDays.has(cursor)) {
    streak += 1;
    cursor = shiftDateKey(cursor, -1);
  }
  return streak;
}

/**
 * Build a 7-day activity strip (oldest -> today) for Dashboard visualization.
 */
export function getWeeklyActivity(user, sessions = [], todayKey = toDateKey()) {
  const activeSet = new Set(
    Array.isArray(user?.activeDates) ? user.activeDates.filter(Boolean) : []
  );
  if (user?.lastActiveDate) activeSet.add(user.lastActiveDate);
  if (Array.isArray(sessions)) {
    for (const s of sessions) {
      const k = toDateKey(s?.timestamp);
      if (k) activeSet.add(k);
    }
  }

  const days = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    const dateKey = shiftDateKey(todayKey, offset);
    const [y, m, d] = dateKey.split('-').map(Number);
    const dayOfWeek = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    days.push({
      date: dateKey,
      label: offset === 0 ? 'Today' : DAY_LABELS[dayOfWeek],
      active: activeSet.has(dateKey),
      isToday: offset === 0
    });
  }
  return days;
}
