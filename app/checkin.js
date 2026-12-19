// Check-in logic. shortcut: saved on this device only; write to Supabase's
// check_ins table (ADR-0001) once login exists.
(function (root) {
  const KEY = 'jerry.checkins';

  function load(storage) {
    try {
      const list = JSON.parse(storage.getItem(KEY));
      return Array.isArray(list) ? list.filter(c => c && typeof c.mountain === 'string' && c.at) : [];
    } catch {
      return [];
    }
  }

  // One check-in per mountain per day, so a double tap with gloves does nothing.
  function checkIn(storage, input, now = new Date()) {
    const mountain = input.trim().replace(/\s+/g, ' ').slice(0, 60);
    if (!mountain) return { ok: false, message: 'Type a mountain name first.' };
    const list = load(storage);
    const again = list.some(c => c.mountain.toLowerCase() === mountain.toLowerCase() &&
      new Date(c.at).toDateString() === now.toDateString());
    if (again) return { ok: false, message: `You already checked in at ${mountain} today.` };
    try {
      storage.setItem(KEY, JSON.stringify([...list, { mountain, at: now.toISOString() }]));
    } catch {
      return { ok: false, message: 'Could not save your check-in on this device.' };
    }
    return { ok: true, message: `Checked in at ${mountain}!` };
  }

  const api = { KEY, load, checkIn };
  if (typeof module !== 'undefined') module.exports = api;
  else root.CheckIn = api;
})(this);
