import { Canvas, Group, Rect } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { PixelRatio, View } from 'react-native';

import { pixelSize, runs } from './art';

export type ArtLayer = { rows: string[]; x?: number; y?: number; dy?: number };

/** Rects for one layer, in art pixels; the parent scales the whole drawing. */
export function Sprite({ rows, palette, x = 0, y = 0 }: { rows: string[]; palette: Record<string, string>; x?: number; y?: number }) {
  const list = useMemo(() => runs(rows), [rows]);
  return (
    <Group transform={[{ translateX: x }, { translateY: y }]}>
      {list.map((r) => (
        <Rect key={`${r.x},${r.y}`} x={r.x} y={r.y} width={r.w} height={1} color={palette[r.key]} antiAlias={false} />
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
  label: string;
};

export function PixelArt({ layers, palette, width, height, size, label }: Props) {
  const s = pixelSize(size, Math.max(width, height), PixelRatio.get());
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label}>
      <Canvas style={{ width: width * s, height: height * s }}>
        <Group transform={[{ scale: s }]}>
          {layers.map((l, i) => (
            <Sprite key={i} rows={l.rows} palette={palette} x={l.x} y={(l.y ?? 0) + (l.dy ?? 0)} />
          ))}
        </Group>
      </Canvas>
    </View>
  );
}
