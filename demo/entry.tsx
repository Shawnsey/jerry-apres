// The playable demo: the real app under a bar that stands in for the mountain.
import '@expo/metro-runtime';
import { useEffect, useState } from 'react';
import { ExpoRoot } from 'expo-router';
import { ctx } from 'expo-router/_ctx';
import { renderRootComponent } from 'expo-router/build/renderRootComponent';

import { AlertHost } from './alert';
import { moveTo, place, PLACES } from './phone';
import { nextMorning, supabase } from './supabase';

const GROUPS = [...new Set(PLACES.map((p) => p.group))];

function DemoBar() {
  const [signedIn, setSignedIn] = useState(false);
  const [here, setHere] = useState(place);
  const [days, setDays] = useState(0);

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
      <button onClick={() => { nextMorning(); setDays((d) => d + 1); }}>Next day</button>
      <span role="status" className="day">{days ? `Day ${days + 1}, 7 AM` : 'Day 1'}</span>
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
