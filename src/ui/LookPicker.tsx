// Ski or snowboard, the outfit colors and gear. Used by onboarding and the avatar tab.
import { Fragment } from 'react';

import art from '../../avatar/avatar';
import type { Gear } from '../lib/gear';
import { Choices, Dropdown } from '.';

export type Rider = 'ski' | 'snowboard';
export type Look = ReturnType<typeof art.normalizeLook>;

const COLOR_NAMES: Record<string, string> = {
  magenta: 'Magenta', blue: 'Blue', purple: 'Purple', teal: 'Teal', yellow: 'Yellow', offWhite: 'White',
};
const SKIN_NAMES: Record<string, string> = { light: 'Light', tan: 'Tan', brown: 'Brown', deep: 'Deep' };
const PARTS = [
  ['helmet', 'Helmet'], ['goggles', 'Goggles'], ['jacket', 'Jacket'], ['pants', 'Pants'],
  ['mittens', 'Mittens'], ['boots', 'Boots'], ['board', 'Board or skis'],
] as const;

export function RiderPicker({ value, onChange }: { value: Rider; onChange: (r: Rider) => void }) {
  return (
    <Choices label="You ride" value={value} onChange={onChange}
      options={[{ value: 'snowboard', label: 'Snowboard' }, { value: 'ski', label: 'Skis' }]} />
  );
}

/** What the rider wears: gear id by slot. */
export type Worn = Record<string, string>;

function GearRow({ slot, label, none, gear, worn, onWear }: { slot: string; label: string; none: string; gear: Gear[]; worn: Worn; onWear: (w: Worn) => void }) {
  const mine = gear.filter((g) => g.slot === slot);
  if (!mine.length) return null;
  const { [slot]: _off, ...rest } = worn;
  return (
    <Dropdown label={label} value={worn[slot] ?? ''} onChange={(id) => onWear(id ? { ...rest, [slot]: id } : rest)}
      options={[{ value: '', label: none }, ...mine.map((g) => ({ value: g.id, label: g.name }))]} />
  );
}

/** `gear` is what the rider owns; rows for slots they have nothing in are left out. */
export function LookPicker({ value, onChange, gear = [], worn = {}, onWear = () => {} }: {
  value: Look; onChange: (l: Look) => void; gear?: Gear[]; worn?: Worn; onWear?: (w: Worn) => void;
}) {
  const wear = { gear, worn, onWear };
  return (
    <>
      <GearRow slot="back" label="On your back" none="Nothing" {...wear} />
      <GearRow slot="neck" label="Around your neck" none="Nothing" {...wear} />
      {PARTS.map(([part, label]) => (
        <Fragment key={part}>
          <GearRow slot={part} label={label} none="Standard" {...wear} />
          <Choices label={gear.some((g) => g.slot === part) ? `${label} color` : label} value={value[part]} onChange={(v) => onChange({ ...value, [part]: v })}
            options={Object.keys(art.SHADES).map((name) => ({ value: name, label: `${label} ${COLOR_NAMES[name]}`, swatch: art.SHADES[name] }))} />
        </Fragment>
      ))}
      <Choices label="Skin" value={value.skin} onChange={(v) => onChange({ ...value, skin: v })}
        options={Object.keys(art.SKINS).map((name) => ({ value: name, label: `Skin ${SKIN_NAMES[name]}`, swatch: art.tones(art.SKINS[name]) }))} />
    </>
  );
}
