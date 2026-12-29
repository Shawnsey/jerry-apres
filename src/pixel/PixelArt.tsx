import { Canvas, Group, Path } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { PixelRatio, View } from 'react-native';

import { pixelSize, runs } from './art';

export type ArtLayer = { rows: string[]; x?: number; y?: number; dx?: number; dy?: number; palette?: Record<string, string> };

/** One path per color for a layer, in art pixels; the parent scales the whole drawing. */
export function Sprite({ rows, palette, x = 0, y = 0 }: { rows: string[]; palette: Record<string, string>; x?: number; y?: number }) {
  // A detailed avatar is thousands of runs, so draw them as ~60 paths rather than thousands of rects.
  const paths = useMemo(() => {
    const byKey: Record<string, string> = {};
    for (const r of runs(rows)) byKey[r.key] = (byKey[r.key] ?? '') + `M${r.x} ${r.y}h${r.w}v1h${-r.w}Z`;
    return Object.entries(byKey);
  }, [rows]);
  return (
    <Group transform={[{ translateX: x }, { translateY: y }]}>
      {paths.map(([key, d]) => (
        <Path key={key} path={d} color={palette[key]} antiAlias={false} />
      ))}
    </Group>
  );
}

type Props = {
  layers: ArtLayer[];
  palette: Record<string, string>;
  width: number; // art pixels
  height: number;
  /** Target size on screen; the art snaps down to a whole multiple. */
  size: number;
  /** Art pixels of room around the drawing for layers that move; takes no space in the layout. */
  bleed?: number;
  label: string;
};

export function PixelArt({ layers, palette, width, height, size, bleed = 0, label }: Props) {
  const s = pixelSize(size, Math.max(width, height), PixelRatio.get());
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label}>
      <Canvas style={{ width: (width + 2 * bleed) * s, height: (height + 2 * bleed) * s, margin: -bleed * s }}>
        <Group transform={[{ scale: s }, { translateX: bleed }, { translateY: bleed }]}>
          {layers.map((l, i) => (
            <Sprite key={i} rows={l.rows} palette={l.palette ? { ...palette, ...l.palette } : palette} x={(l.x ?? 0) + (l.dx ?? 0)} y={(l.y ?? 0) + (l.dy ?? 0)} />
          ))}
        </Group>
      </Canvas>
    </View>
  );
}
