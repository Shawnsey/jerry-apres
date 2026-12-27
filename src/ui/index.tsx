// The app's pixel-art building blocks.
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator, Keyboard, KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Switch, Text,
  TextInput, View, type StyleProp, type TextInputProps, type TextProps, type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import art from '../../avatar/avatar';
import { ButtonFrame, PRESS_SHIFT, PX } from '../pixel/ButtonFrame';
import { buttonPalette } from '../pixel/button';
import { useMotionReduced } from './motion';
import { color, font, space } from './theme';

const NOTCH = 4;
const GRAY = ['#6c6784', '#3f385a', color.surface]; // [lit, base, shaded], like the avatar's SHADES
const RIM = ['#8d86a8', color.edge, '#3b3454'];

/** A solid shape with stepped corners, `t`, `r`, `b` and `l` art pixels in from its parent's sides. */
function Slab({ fill, t, r = t, b = t, l = t }: { fill: string; t: number; r?: number; b?: number; l?: number }) {
  return [[2, 0], [1, 1], [0, 2]].map(([x, y]) => (
    <View key={x} style={{ position: 'absolute', backgroundColor: fill, top: (t + y) * PX, right: (r + x) * PX, bottom: (b + y) * PX, left: (l + x) * PX }} />
  ));
}

/**
 * A shaded pixel frame in the buttons' style. It is plain views rather than Skia,
 * because the avatar screen shows about 50 at once. It holds
 * the panel color, or its own base shade when `solid`.
 */
export function PixelBox({ children, shades = RIM, solid = false, ring, sunk = false, style, padding = space(3) }: {
  children?: ReactNode; shades?: string[]; solid?: boolean; ring?: string; sunk?: boolean; style?: StyleProp<ViewStyle>; padding?: number;
}) {
  const [lit, base, shaded] = shades;
  const o = ring ? 2 : 0;
  // The light comes from above, so a raised box is thick at the bottom and a sunk one is shadowed at the top.
  const top = o + (sunk ? 3 : 2), bottom = o + (sunk ? 2 : 3);
  return (
    <View style={style}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {ring ? <Slab fill={ring} t={0} /> : null}
        <Slab fill={art.PALETTE.z} t={o} />
        <Slab fill={sunk ? lit : shaded} t={o + 1} />
        <Slab fill={sunk ? shaded : lit} t={o + 1} r={o + 2} b={bottom} />
        <Slab fill={base} t={top} r={o + 2} b={bottom} l={o + 2} />
        {solid ? null : <Slab fill={color.surface} t={top + 1} r={o + 3} b={bottom + 1} l={o + 3} />}
      </View>
      <View style={{ flexGrow: 1, margin: NOTCH, padding }}>{children}</View>
    </View>
  );
}

type TxtProps = TextProps & { kind?: 'title' | 'heading' | 'body' | 'muted' | 'error' };

export function Txt({ kind = 'body', style, ...props }: TxtProps) {
  return <Text {...props} accessibilityRole={kind === 'title' || kind === 'heading' ? 'header' : props.accessibilityRole} style={[styles[kind], style]} />;
}

export function Screen({ title, header, children, onRefresh, refreshing = false, edges = ['top', 'left', 'right'] }: {
  title?: string; header?: ReactNode; children: ReactNode; onRefresh?: () => void; refreshing?: boolean; edges?: ('top' | 'bottom' | 'left' | 'right')[];
}) {
  const heading = title ? <Txt kind="title">{title}</Txt> : null;
  // On short screens a pinned header would leave the field being typed in behind the keyboard.
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const subs = [
      Keyboard.addListener('keyboardDidShow', () => setTyping(true)),
      Keyboard.addListener('keyboardDidHide', () => setTyping(false)),
    ];
    return () => subs.forEach((s) => s.remove());
  }, []);
  return (
    <SafeAreaView style={styles.screen} edges={edges}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        {/* A header stays put while the rest scrolls under it. */}
        {header && !typing ? <View style={styles.header}>{heading}{header}</View> : null}
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          refreshControl={onRefresh && <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={color.offWhite} />}
        >
          {header ? null : heading}
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const BUTTONS = {
  primary: { palette: buttonPalette(art.SHADES.yellow), text: color.ink },
  secondary: { palette: buttonPalette(art.SHADES.purple), text: color.offWhite },
  danger: { palette: buttonPalette(art.SHADES.magenta), text: color.ink },
  quiet: { palette: buttonPalette(GRAY), text: color.offWhite },
};

export function Button({ label, onPress, kind = 'primary', busy = false, disabled = false, style, accessibilityLabel }: {
  label: string; onPress: () => void; kind?: keyof typeof BUTTONS; busy?: boolean; disabled?: boolean;
  style?: StyleProp<ViewStyle>; accessibilityLabel?: string;
}) {
  const [pressed, setPressed] = useState(false);
  const reduced = useMotionReduced();
  const look = BUTTONS[kind];
  const off = busy || disabled;
  const sunk = pressed && !reduced;
  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: off, busy }}
      style={style}
    >
      <View style={{ flexGrow: 1, opacity: disabled ? 0.5 : pressed && reduced ? 0.8 : 1 }}>
        <ButtonFrame palette={look.palette} pressed={sunk} />
        <View style={[styles.buttonInner, sunk && { transform: [{ translateY: PRESS_SHIFT }] }]}>
          {/* The label keeps its place while busy, so the button never changes size. */}
          <Text style={[styles.buttonText, { color: look.text, opacity: busy ? 0 : 1 }]}>{label}</Text>
          {busy ? <ActivityIndicator style={StyleSheet.absoluteFill} color={look.text} /> : null}
        </View>
      </View>
    </Pressable>
  );
}

export function Input({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={styles.gap}>
      <Txt kind="muted">{label}</Txt>
      <PixelBox sunk padding={0}>
        <TextInput accessibilityLabel={label} placeholderTextColor={color.edge} {...props} style={[styles.input, props.style]} />
      </PixelBox>
    </View>
  );
}

/** One choice out of a few. */
export function Choices<T extends string | number>({ label, value, options, onChange }: {
  label: string; value: T | null; options: { value: T; label: string; swatch?: string[] }[]; onChange: (v: T) => void;
}) {
  return (
    <View style={styles.gap} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Txt kind="muted">{label}</Txt>
      <View style={styles.wrap}>
        {options.map((o) => {
          const on = o.value === value;
          return (
            <Pressable
              key={o.value}
              onPress={() => onChange(o.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={o.label}
              hitSlop={4}
            >
              {o.swatch ? (
                // Light ring over the box's dark outline, so selection shows on every swatch color.
                <PixelBox solid shades={o.swatch} ring={on ? color.offWhite : undefined} padding={0}>
                  <View style={styles.swatch}>{on ? <Text style={styles.tick}>✓</Text> : null}</View>
                </PixelBox>
              ) : (
                <PixelBox solid shades={on ? art.SHADES.purple : GRAY} ring={on ? color.yellow : undefined} sunk={on} padding={space(2)}>
                  <Text style={styles.choice}>{o.label}</Text>
                </PixelBox>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** One choice out of a list that can grow long: closed, it shows only what's picked. It opens in place, so a pinned header stays in view. */
export function Dropdown<T extends string>({ label, value, options, onChange }: {
  label: string; value: T | null; options: { value: T; label: string }[]; onChange: (v: T) => void;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value)?.label ?? 'Pick one';
  return (
    <View style={styles.gap}>
      <Txt kind="muted">{label}</Txt>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${current}`}
        aria-expanded={open}
      >
        <PixelBox solid shades={GRAY} sunk={open} padding={space(2)}>
          <View style={styles.row}>
            <Text style={[styles.choice, styles.fill]}>{current}</Text>
            <View style={[styles.arrow, open && { transform: [{ scaleY: -1 }] }]}>
              {[7, 5, 3, 1].map((w) => <View key={w} style={{ width: w * PX, height: PX, backgroundColor: color.offWhite }} />)}
            </View>
          </View>
        </PixelBox>
      </Pressable>
      {open ? (
        <PixelBox padding={0}>
          <View accessibilityRole="radiogroup" accessibilityLabel={label}>
            {options.map((o) => {
              const on = o.value === value;
              return (
                <Pressable
                  key={o.value}
                  onPress={() => { onChange(o.value); setOpen(false); }}
                  accessibilityRole="radio"
                  aria-checked={on}
                  accessibilityLabel={o.label}
                  style={({ pressed }) => [styles.option, (on || pressed) && { backgroundColor: art.SHADES.purple[1] }]}
                >
                  <Text style={[styles.choice, styles.fill]}>{o.label}</Text>
                  {on ? <Text style={[styles.tick, { color: color.offWhite }]}>✓</Text> : null}
                </Pressable>
              );
            })}
          </View>
        </PixelBox>
      ) : null}
    </View>
  );
}

export function Toggle({ label, hint, value, onChange, disabled }: {
  label: string; hint?: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.fill}>
        <Txt>{label}</Txt>
        {hint ? <Txt kind="muted">{hint}</Txt> : null}
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ true: color.teal, false: color.edge }}
        thumbColor={color.offWhite}
      />
    </View>
  );
}

export const Loading = () => (
  <View style={styles.center}>
    <ActivityIndicator color={color.yellow} size="large" accessibilityLabel="Loading" />
  </View>
);

export function ErrorNote({ error, retry }: { error?: string | null; retry?: () => void }) {
  if (!error) return null;
  return (
    <PixelBox shades={art.SHADES.magenta}>
      <Txt kind="error" accessibilityLiveRegion="polite">{error}</Txt>
      {retry ? <Button label="Try again" kind="quiet" onPress={retry} /> : null}
    </PixelBox>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.ink },
  content: { padding: space(4), gap: space(4), paddingBottom: space(10) },
  header: { paddingHorizontal: space(4), paddingTop: space(4), paddingBottom: space(2), gap: space(2) },
  title: { fontFamily: font.pixel, fontSize: 24, color: color.yellow },
  heading: { fontFamily: font.pixel, fontSize: 16, color: color.offWhite },
  body: { fontSize: 16, lineHeight: 22, color: color.offWhite },
  muted: { fontSize: 14, lineHeight: 20, color: color.muted },
  error: { fontSize: 14, lineHeight: 20, color: color.offWhite },
  buttonInner: { minHeight: 56, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space(5), paddingTop: space(2.5), paddingBottom: space(3.5) },
  buttonText: { fontFamily: font.pixel, fontSize: 16, textAlign: 'center' },
  input: { minHeight: 48, paddingHorizontal: space(3), color: color.offWhite, fontSize: 16 },
  gap: { gap: space(2) },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space(2) },
  swatch: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  tick: { fontSize: 20, color: color.ink, fontWeight: '900' },
  choice: { fontFamily: font.pixel, fontSize: 16, color: color.offWhite, minHeight: 24, paddingHorizontal: space(1) },
  arrow: { alignItems: 'center', paddingHorizontal: space(1) },
  option: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingHorizontal: space(2) },
  row: { flexDirection: 'row', alignItems: 'center', gap: space(3) },
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: color.ink, minHeight: 120 },
});
