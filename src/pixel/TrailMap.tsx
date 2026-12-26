import { Canvas, FilterMode, Group, Image, MipmapMode, Rect, useImage } from '@shopify/react-native-skia';
import { useEffect, useRef, useState } from 'react';
import { PixelRatio, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';

import art from '../../avatar/avatar';
import { message } from '../lib/useLoad';
import { ErrorNote } from '../ui';
import { color, font } from '../ui/theme';
import { pixelSize, stackTags } from './art';
import { mapFile, place, type TrailMapRow } from './maps';
import { Sprite } from './PixelArt';

export type Marker = { id: string; lat: number; lng: number; look: unknown; label: string; me?: boolean; stale?: boolean };

const HEAD = art.LAYERS.marker.rows;
const HEAD_W = HEAD[0].length;

/**
 * A resort or region map with riders on whole art pixels. It fits the width at a
 * whole multiple; `zoomed` doubles that and scrolls.
 */
export function TrailMap({ map, markers, zoomed }: { map: TrailMapRow; markers: Marker[]; zoomed: boolean }) {
  const [uri, setUri] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let shown = true;
    setUri(null);
    setError(null);
    mapFile(map).then((u) => shown && setUri(u), (e) => shown && setError(message(e)));
    return () => { shown = false; };
  }, [map.path, attempt]); // eslint-disable-line react-hooks/exhaustive-deps
  const image = useImage(uri);
  const [available, setAvailable] = useState(0);
  const scroller = useRef<ScrollViewInstance>(null);
  const density = PixelRatio.get();
  const fit = pixelSize(available, map.width, density);
  const s = zoomed ? fit * 2 : fit;
  const placed = markers.flatMap((m) => {
    const at = place(map, m);
    return at ? [{ ...m, ...at }] : [];
  });
  // You are drawn last, so nobody hides you.
  placed.sort((a, b) => Number(a.me ?? false) - Number(b.me ?? false) || a.y - b.y);

  const tags = stackTags(placed.map((m) => ({ x: m.x * s, y: m.y * s })));

  const summary = `${map.id === 'region' ? 'Region' : 'Trail'} map. ${placed.length ? placed.map((m) => m.label).join(', ') : 'No riders'} shown.`;

  const drawing = (
    <View style={{ width: map.width * s, height: map.height * s }} accessible accessibilityRole="image" accessibilityLabel={summary}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Group transform={[{ scale: s }]}>
          {image ? (
            <Image image={image} x={0} y={0} width={map.width} height={map.height} fit="fill"
              sampling={{ filter: FilterMode.Nearest, mipmap: MipmapMode.None }} />
          ) : null}
          {placed.map((m) => (
            <Group key={m.id} opacity={m.stale ? 0.55 : 1}>
              {m.me ? <Rect x={m.x - 2} y={m.y - HEAD.length - 4} width={4} height={3} color={color.yellow} antiAlias={false} /> : null}
              <Sprite rows={HEAD} palette={art.paletteFor(m.look)} x={m.x - HEAD_W / 2} y={m.y - HEAD.length} />
            </Group>
          ))}
        </Group>
      </Canvas>
      {placed.map((m, i) => (
        <View key={m.id} pointerEvents="none" style={[styles.tagBox, { left: tags[i].x - 60, top: tags[i].y }]}>
          <Text numberOfLines={1} style={[styles.tag, m.me && { color: color.yellow }]}>{m.label}</Text>
        </View>
      ))}
    </View>
  );

  return (
    <View onLayout={(e) => setAvailable(e.nativeEvent.layout.width)} style={styles.frame}>
      {!available ? (
        <View style={{ aspectRatio: map.width / map.height }} />
      ) : zoomed ? (
        // Open on the middle of the mountain, not the trees at its left edge.
        <ScrollView ref={scroller} horizontal contentContainerStyle={{ minWidth: '100%' }}
          onContentSizeChange={(w) => scroller.current?.scrollTo({ x: (w - available) / 2, animated: false })}>
          {drawing}
        </ScrollView>
      ) : (
        <View style={styles.centered}>{drawing}</View>
      )}
      <ErrorNote error={error && `The map picture didn't load. ${error}`} retry={() => setAttempt((n) => n + 1)} />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { backgroundColor: '#14323a' },
  centered: { alignItems: 'center' },
  tagBox: { position: 'absolute', width: 120, alignItems: 'center' },
  tag: { fontFamily: font.pixel, fontSize: 8, color: color.offWhite, backgroundColor: color.ink, paddingHorizontal: 3, maxWidth: 120 },
});
