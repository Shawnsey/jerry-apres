import brand from '../../brand/colors';

export const color = {
  ...brand,
  surface: '#2e2843', // a raised ink, for panels and inputs
  edge: '#514a70',
  muted: '#c9c3d9',
};

/** Silkscreen stays sharp at multiples of 8; long text uses the system font. */
export const font = { pixel: 'Silkscreen' };
export const space = (n: number) => n * 4;
