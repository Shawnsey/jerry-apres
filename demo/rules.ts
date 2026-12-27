// public.earned_by_rule for the demo, on this device's clock instead of the mountain's.
export type Rule = {
  id: string; days?: number | null; starts_on?: string | null; ends_on?: string | null;
  from_time?: string | null; to_time?: string | null; kind?: string | null; mountains?: string[] | null;
};
export type Visit = { mountain: string; kind: string; created_at: string };

const two = (n: number) => String(n).padStart(2, '0');

export const earnedByRule = (rules: Rule[], visits: Visit[]) => rules.filter((b) => {
  if (!b.days) return false;
  const match = visits.map((v) => {
    const d = new Date(v.created_at);
    return { ...v, day: `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`, time: `${two(d.getHours())}:${two(d.getMinutes())}` };
  }).filter((v) => (!b.starts_on || v.day >= b.starts_on) && (!b.ends_on || v.day <= b.ends_on)
    && (!b.from_time || !b.to_time || (v.time >= b.from_time && v.time <= b.to_time))
    && (!b.kind || v.kind === b.kind) && (!b.mountains || b.mountains.includes(v.mountain)));
  return new Set(match.map((v) => v.day)).size >= b.days
    && (!b.mountains || new Set(match.map((v) => v.mountain)).size === b.mountains.length);
}).map((b) => b.id);
