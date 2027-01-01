// Days are texts such as "2027-01-30". They are counted in UTC, where every day has 24 hours.
const asDay = (date) => date.toISOString().slice(0, 10);
const read = (day) => new Date(`${day}T00:00:00Z`);

export function addDays(day, count) {
  const date = read(day);
  date.setUTCDate(date.getUTCDate() + count);
  return asDay(date);
}

// 31 January plus one month is the last day of February.
export function addMonths(day, count) {
  const date = read(day);
  const wanted = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + count + 1, 0);
  date.setUTCDate(Math.min(wanted, date.getUTCDate()));
  return asDay(date);
}

// Monday is 0.
export const weekdayOf = (day) => (read(day).getUTCDay() + 6) % 7;

// The weeks of the month of this day, from Monday to Sunday. Places outside the month are null.
export function weeksOf(day) {
  const first = `${day.slice(0, 8)}01`;
  const count = Number(addDays(addMonths(first, 1), -1).slice(8));
  const days = [
    ...Array(weekdayOf(first)).fill(null),
    ...Array.from({ length: count }, (_, i) => addDays(first, i)),
  ];
  while (days.length % 7) days.push(null);
  return Array.from({ length: days.length / 7 }, (_, i) => days.slice(i * 7, i * 7 + 7));
}
