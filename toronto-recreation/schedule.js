export const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const clock = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Toronto",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
export function now(date = new Date()) {
  const p = Object.fromEntries(
    clock.formatToParts(date).map(({ type, value }) => [type, Number(value)]),
  );
  return {
    day: Date.UTC(p.year, p.month - 1, p.day) / 86400000,
    minute: p.hour * 60 + p.minute,
  };
}
export function dateLabel(day, weekday = false) {
  return new Date(day * 86400000).toLocaleDateString("en-CA", {
    month: "short",
    day: "numeric",
    weekday: weekday ? "short" : undefined,
    timeZone: "UTC",
  });
}
const timeLabel = (n) =>
  (Math.floor(n / 60) % 12 || 12) +
  ":" +
  String(n % 60).padStart(2, "0") +
  (n >= 720 && n < 1440 ? " pm" : " am");
export function schedule([first, start, end, last, mask]) {
  const days = weekdays.filter((_, i) => mask & (1 << i)).join(", ");
  const dates = mask
    ? days + " · " + dateLabel(first) + " – " + dateLabel(last)
    : dateLabel(first, true);
  return (
    dates +
    " · " +
    (start < 0
      ? "Check times with City"
      : timeLabel(start) + " – " + timeLabel(end))
  );
}
export function matches(
  [first, start, end, last, mask],
  { day, minute },
  when = "",
  time = "",
) {
  if (last < day || (last === day && end >= 0 && end <= minute)) return false;
  if (
    time !== "" &&
    (start < 0 || Number(time) !== (start < 720 ? 0 : start < 1020 ? 1 : 2))
  )
    return false;
  if (!when) return true;
  if (!mask) return first === Number(when);
  return !!(mask & (1 << Number(when)));
}
export function distance([x, y], [a, b]) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((y - b) * rad) / 2) ** 2 +
    Math.cos(y * rad) * Math.cos(b * rad) * Math.sin(((x - a) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
