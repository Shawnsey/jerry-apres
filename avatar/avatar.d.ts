type Layer = { x: number; y: number; rows: string[] };
type Part = 'helmet' | 'goggles' | 'jacket' | 'pants' | 'mittens' | 'boots' | 'board' | 'skin';
declare const avatar: {
  W: number;
  H: number;
  KEYS: Record<string, string>;
  PALETTE: Record<string, string>;
  LAYERS: Record<string, Layer>;
  ORDER: string[];
  IDLE: { fps: number; frames: Record<string, number>[] };
  SHADES: Record<string, string[]>;
  SKINS: Record<string, string[]>;
  DEFAULT_LOOK: Record<Part, string>;
  normalizeLook(look: unknown): Record<Part, string>;
  tones(shades: string[]): string[];
  paletteFor(look: unknown): Record<string, string>;
  orderFor(riderType?: string): string[];
};
export = avatar;
