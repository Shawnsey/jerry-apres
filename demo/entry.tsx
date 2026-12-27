// The playable demo: the real app under a bar that stands in for the mountain.
import './clock';
import '@expo/metro-runtime';
import { useEffect, useState } from 'react';
import { ExpoRoot } from 'expo-router';
import { ctx } from 'expo-router/_ctx';
import { renderRootComponent } from 'expo-router/build/renderRootComponent';

import { refreshCatalog } from '../src/lib/catalog';
import { AlertHost } from './alert';
import { jumpTo, nextMorning } from './clock';
import { moveTo, place, PLACES } from './phone';
import calendar from './seasons.json';
import { supabase } from './supabase';

const GROUPS = [...new Set(PLACES.map((p) => p.group))];

const events = (season: { id: string; ends_on: string }) => calendar.badges.filter((b) => b.season === season.id && b.ends_on !== season.ends_on);
const short = (day: string) => new Date(`${day}T12:00`).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
function jump(value: string) {
  const event = calendar.badges.find((b) => b.id === value);
  // The hour an event opens, or 10 in the morning.
  if (event) jumpTo(event.starts_on, event.from_time ?? '10:00');
  else jumpTo(value);
}

function DemoBar() {
  const [signedIn, setSignedIn] = useState(false);
  const [here, setHere] = useState(place);
  const [now, setNow] = useState(() => new Date());
  // New seasons and gear open by date, so ask for them again.
  const moved = () => { setNow(new Date()); refreshCatalog(); };

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)));
    supabase.auth.onAuthStateChange((_event, next) => setSignedIn(Boolean(next)));
  }, []);

  if (!signedIn) return <aside className="bar"><p>Test version. Make up any email and any 6-digit code. Nothing is sent.</p></aside>;
  return (
    <aside className="bar">
      <label htmlFor="place">Pretend you&apos;re at</label>
      <select id="place" value={here} onChange={(e) => { setHere(e.target.value); moveTo(e.target.value); }}>
        {GROUPS.map((g) => (
          <optgroup key={g} label={g}>
            {PLACES.filter((p) => p.group === g).map((p) => <option key={p.id} value={p.id}>{g === 'Away' ? p.name : `${p.name}, ${g}`}</option>)}
          </optgroup>
        ))}
      </select>
      <button onClick={() => { nextMorning(); moved(); }}>Next day</button>
      <select aria-label="Jump to a date" value="" onChange={(e) => { jump(e.target.value); moved(); }}>
        <option value="" disabled>Jump to an event...</option>
        {calendar.seasons.map((s) => (
          <optgroup key={s.id} label={`${s.name}, ${s.id}`}>
            <option value={s.starts_on}>{`Season start, ${short(s.starts_on)}`}</option>
            {events(s).map((b) => <option key={b.id} value={b.id}>{`${b.name}, ${short(b.starts_on)}`}</option>)}
          </optgroup>
        ))}
      </select>
      <span role="status" className="day">{now.toLocaleString([], { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric' })}</span>
    </aside>
  );
}

function Demo() {
  return (
    <>
      <DemoBar />
      <main><ExpoRoot context={ctx} location="/" /></main>
      <AlertHost />
    </>
  );
}

renderRootComponent(Demo);
