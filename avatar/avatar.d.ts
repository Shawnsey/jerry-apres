type Layer = { x: number; y: number; rows: string[] };
type GearArt = Layer & { palette?: Record<string, string>; ski?: Layer };
type Part = 'helmet' | 'goggles' | 'jacket' | 'pants' | 'mittens' | 'boots' | 'board' | 'skin';
declare const avatar: {
  W: number;
  H: number;
  KEYS: Record<string, string>;
  PALETTE: Record<string, string>;
  LAYERS: Record<string, Layer>;
  ORDER: string[];
  MOVES: Record<string, { fps: number; frames: Record<string, [number, number]>[] }>;
  REACH: number;
  SHADES: Record<string, string[]>;
  SKINS: Record<string, string[]>;
  DEFAULT_LOOK: Record<Part, string>;
  SLOTS: string[];
  gearOf(look: unknown): Record<string, string>;
  layersFor(look: unknown, riderType?: string, gear?: { id: string; slot: string; art: GearArt }[]): (Layer & { name: string; palette?: Record<string, string> })[];
  normalizeLook(look: unknown): Record<Part, string>;
  tones(shades: string[]): string[];
  paletteFor(look: unknown): Record<string, string>;
  randomMove(last?: string): string;
  orderFor(riderType?: string): string[];
};
declare namespace avatar {
  export type { GearArt };
}
export = avatar;
