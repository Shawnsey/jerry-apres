import { Canvas, Group } from '@shopify/react-native-skia';
import { useMemo, useState } from 'react';
import { PixelRatio, StyleSheet, View } from 'react-native';

import { PRESS, buttonRows } from './button';
import { Sprite } from './PixelArt';

// About 2 points, the size of the button font's pixels, in whole screen pixels.
const density = PixelRatio.get();
export const PX = Math.round(2 * density) / density;
export const PRESS_SHIFT = PRESS * PX;

/** Fills its parent with a shaded pixel frame, sized once the parent is laid out. */
export function ButtonFrame({ palette, pressed }: { palette: Record<string, string>; pressed: boolean }) {
  const [size, setSize] = useState({ cols: 0, rows: 0 });
  const { cols, rows } = size;
  const map = useMemo(() => buttonRows(cols, rows, pressed), [cols, rows, pressed]);
  return (
    <View
      style={styles.frame}
      pointerEvents="none"
      onLayout={({ nativeEvent: { layout } }) => setSize({ cols: Math.round(layout.width / PX), rows: Math.round(layout.height / PX) })}
    >
      {cols ? (
        <Canvas style={{ width: cols * PX, height: rows * PX }}>
          <Group transform={[{ scale: PX }]}><Sprite rows={map} palette={palette} /></Group>
        </Canvas>
      ) : <View style={[styles.waiting, { backgroundColor: palette.c }]} />}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: StyleSheet.absoluteFill,
  waiting: { flex: 1, margin: 4 }, // plain color for the first frame
});
