// The few Skia parts the app draws with, as SVG. Real Skia opens one WebGL
// context per Canvas, and iPhones allow far fewer than a screen of buttons needs.
import { Asset } from 'expo-asset';
import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

type Transform = { scale?: number; translateX?: number; translateY?: number }[];

export const Canvas = ({ style, children }: { style?: StyleProp<ViewStyle>; children?: ReactNode }) => (
  <View style={style}>
    <svg width="100%" height="100%" shapeRendering="crispEdges" aria-hidden style={{ position: 'absolute', inset: 0 }}>{children}</svg>
  </View>
);

export const Group = ({ transform = [], opacity, children }: { transform?: Transform; opacity?: number; children?: ReactNode }) => (
  <g opacity={opacity} transform={transform.map((t) => (t.scale !== undefined ? `scale(${t.scale})` : `translate(${t.translateX ?? 0} ${t.translateY ?? 0})`)).join(' ') || undefined}>
    {children}
  </g>
);

export const Path = ({ path, color }: { path: string; color: string }) => <path d={path} fill={color} />;

export const Rect = ({ x, y, width, height, color }: { x: number; y: number; width: number; height: number; color: string }) => (
  <rect x={x} y={y} width={width} height={height} fill={color} />
);

export const useImage = (source: number) => Asset.fromModule(source).uri;

export const Image = ({ image, x, y, width, height }: { image: string; x: number; y: number; width: number; height: number }) => (
  <image href={image} x={x} y={y} width={width} height={height} preserveAspectRatio="none" style={{ imageRendering: 'pixelated' }} />
);

export const FilterMode = { Nearest: 0 };
export const MipmapMode = { None: 0 };
