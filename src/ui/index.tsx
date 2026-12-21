// The app's pixel-art building blocks.
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator, Keyboard, KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Switch, Text,
  TextInput, View, type StyleProp, type TextInputProps, type TextProps, type ViewStyle,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EASE_OUT, useMotionReduced } from './motion';
import { color, font, space } from './theme';

const NOTCH = 4;

/** A frame with notched corners, built from rectangles so it stays crisp at any size. */
export function PixelBox({ children, fill = color.surface, edge = color.edge, style, padding = space(3) }: {
  children?: ReactNode; fill?: string; edge?: string; style?: StyleProp<ViewStyle>; padding?: number;
}) {
  return (
    <View style={style}>
      <View style={[styles.wide, { backgroundColor: edge }]} />
      <View style={[styles.tall, { backgroundColor: edge }]} />
      <View style={{ flexGrow: 1, margin: NOTCH, padding, backgroundColor: fill }}>{children}</View>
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
  primary: { fill: color.yellow, edge: '#e0a800', text: color.ink },
  secondary: { fill: color.purple, edge: '#9260f2', text: color.offWhite },
  danger: { fill: color.magenta, edge: '#b8146a', text: color.ink },
  quiet: { fill: color.surface, edge: color.edge, text: color.offWhite },
};

export function Button({ label, onPress, kind = 'primary', busy = false, disabled = false, style, accessibilityLabel }: {
  label: string; onPress: () => void; kind?: keyof typeof BUTTONS; busy?: boolean; disabled?: boolean;
  style?: StyleProp<ViewStyle>; accessibilityLabel?: string;
}) {
  const [pressed, setPressed] = useState(false);
  const reduced = useMotionReduced();
  const look = BUTTONS[kind];
  const off = busy || disabled;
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
      <Animated.View
        style={{
          transform: [{ scale: pressed && !reduced ? 0.97 : 1 }],
          opacity: disabled ? 0.5 : pressed && reduced ? 0.8 : 1,
          transitionProperty: ['transform', 'opacity'],
          transitionDuration: 120,
          transitionTimingFunction: EASE_OUT,
        }}
      >
        <PixelBox fill={look.fill} edge={look.edge} padding={space(2)}>
          <View style={styles.buttonInner}>
            {/* The label keeps its place while busy, so the button never changes size. */}
            <Text style={[styles.buttonText, { color: look.text, opacity: busy ? 0 : 1 }]}>{label}</Text>
            {busy ? <ActivityIndicator style={StyleSheet.absoluteFill} color={look.text} /> : null}
          </View>
        </PixelBox>
      </Animated.View>
    </Pressable>
  );
}

export function Input({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={styles.gap}>
      <Txt kind="muted">{label}</Txt>
      <PixelBox padding={0}>
        <TextInput accessibilityLabel={label} placeholderTextColor={color.edge} {...props} style={[styles.input, props.style]} />
      </PixelBox>
    </View>
  );
}

/** One choice out of a few. */
export function Choices<T extends string | number>({ label, value, options, onChange }: {
  label: string; value: T | null; options: { value: T; label: string; swatch?: string }[]; onChange: (v: T) => void;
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
                // Light frame over a dark inner ring, so selection shows on every swatch color.
                <PixelBox fill={o.swatch} edge={on ? color.offWhite : color.edge} padding={0}>
                  <View style={[styles.swatch, on && styles.swatchOn]}>{on ? <Text style={styles.tick}>✓</Text> : null}</View>
                </PixelBox>
              ) : (
                <PixelBox fill={on ? color.purple : color.surface} edge={on ? color.yellow : color.edge} padding={space(2)}>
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
    <PixelBox edge={color.magenta}>
      <Txt kind="error" accessibilityLiveRegion="polite">{error}</Txt>
      {retry ? <Button label="Try again" kind="quiet" onPress={retry} /> : null}
    </PixelBox>
  );
}

const styles = StyleSheet.create({
  wide: { position: 'absolute', top: NOTCH, bottom: NOTCH, left: 0, right: 0 },
  tall: { position: 'absolute', top: 0, bottom: 0, left: NOTCH, right: NOTCH },
  screen: { flex: 1, backgroundColor: color.ink },
  content: { padding: space(4), gap: space(4), paddingBottom: space(10) },
  header: { paddingHorizontal: space(4), paddingTop: space(4), paddingBottom: space(2), gap: space(2) },
  title: { fontFamily: font.pixel, fontSize: 24, color: color.yellow },
  heading: { fontFamily: font.pixel, fontSize: 16, color: color.offWhite },
  body: { fontSize: 16, lineHeight: 22, color: color.offWhite },
  muted: { fontSize: 14, lineHeight: 20, color: color.muted },
  error: { fontSize: 14, lineHeight: 20, color: color.offWhite },
  buttonInner: { minHeight: 32, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space(2) },
  buttonText: { fontFamily: font.pixel, fontSize: 16, textAlign: 'center' },
  input: { minHeight: 48, paddingHorizontal: space(3), color: color.offWhite, fontSize: 16 },
  gap: { gap: space(2) },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space(2) },
  swatch: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  swatchOn: { borderWidth: 3, borderColor: color.ink },
  tick: { fontSize: 20, color: color.ink, fontWeight: '900' },
  choice: { fontFamily: font.pixel, fontSize: 16, color: color.offWhite, minHeight: 24, paddingHorizontal: space(1) },
  row: { flexDirection: 'row', alignItems: 'center', gap: space(3) },
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: color.ink, minHeight: 120 },
});
