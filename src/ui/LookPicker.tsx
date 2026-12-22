// Ski or snowboard and the outfit colors. Used by onboarding and the avatar tab.
import art from '../../avatar/avatar';
import { Choices } from '.';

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

export function LookPicker({ value, onChange }: { value: Look; onChange: (l: Look) => void }) {
  return (
    <>
      {PARTS.map(([part, label]) => (
        <Choices key={part} label={label} value={value[part]} onChange={(v) => onChange({ ...value, [part]: v })}
          options={Object.keys(art.SHADES).map((name) => ({ value: name, label: `${label} ${COLOR_NAMES[name]}`, swatch: art.SHADES[name] }))} />
      ))}
      <Choices label="Skin" value={value.skin} onChange={(v) => onChange({ ...value, skin: v })}
        options={Object.keys(art.SKINS).map((name) => ({ value: name, label: `Skin ${SKIN_NAMES[name]}`, swatch: art.tones(art.SKINS[name]) }))} />
    </>
  );
}
