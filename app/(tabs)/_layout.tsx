import { Tabs } from 'expo-router';
import { PixelRatio, useWindowDimensions } from 'react-native';

import { pixelSize } from '../../src/pixel/art';
import { Sprite } from '../../src/pixel/PixelArt';
import { ICONS } from '../../src/pixel/sprites';
import { color, font } from '../../src/ui/theme';
import { Canvas, Group } from '@shopify/react-native-skia';

function Icon({ name, tint }: { name: string; tint: string }) {
  const s = pixelSize(24, 12, PixelRatio.get());
  return (
    <Canvas style={{ width: 12 * s, height: 12 * s }}>
      <Group transform={[{ scale: s }]}>
        <Sprite rows={ICONS[name]} palette={{ W: tint }} />
      </Group>
    </Canvas>
  );
}

const TABS = [
  ['index', 'Map', 'map'],
  ['avatar', 'Avatar', 'rider'],
  ['badges', 'Badges', 'medal'],
  ['friends', 'Friends', 'friends'],
  ['settings', 'Settings', 'gear'],
] as const;

const LONGEST = 51; // "Settings" at size 8

export default function TabsLayout() {
  // As big as fits a tab, up to a third over size 8, on whole screen pixels.
  const { width } = useWindowDimensions();
  const density = PixelRatio.get();
  const label = (8 * Math.max(density, Math.floor(density * Math.min(4 / 3, width / TABS.length / LONGEST)))) / density;
  const wide = Math.ceil((LONGEST * label) / 8);
  return (
    // Tabs are peers switched all day: no animation (emil:animate-expo).
    <Tabs
      screenOptions={{
        headerShown: false,
        animation: 'none',
        tabBarAllowFontScaling: false, // five across: scaled labels clip, and the icons carry them
        tabBarActiveTintColor: color.yellow,
        tabBarInactiveTintColor: color.muted,
        tabBarStyle: { backgroundColor: color.ink, borderTopColor: color.edge, borderTopWidth: 4 },
        tabBarLabelStyle: { fontFamily: font.pixel, fontSize: label, width: wide, maxWidth: wide, textAlign: 'center' }, // a set width, or the button's padding cuts "Settings"
      }}
    >
      {TABS.map(([name, title, icon]) => (
        <Tabs.Screen key={name} name={name} options={{ title, tabBarIcon: ({ color: tint }) => <Icon name={icon} tint={String(tint)} /> }} />
      ))}
    </Tabs>
  );
}
