import { useEffect, useMemo, useState } from 'react';

import art from '../../avatar/avatar';
import { useMotionReduced } from '../ui/motion';
import { PixelArt } from './PixelArt';

type Props = { look?: unknown; riderType?: string; size: number; animate?: boolean; label: string };

export function Avatar({ look, riderType, size, animate = false, label }: Props) {
  const reduced = useMotionReduced();
  const [frame, setFrame] = useState(0);
  const moving = animate && !reduced;

  useEffect(() => {
    if (!moving) return;
    const timer = setInterval(() => setFrame((f) => (f + 1) % art.IDLE.frames.length), 1000 / art.IDLE.fps);
    return () => clearInterval(timer);
  }, [moving]);

  const palette = useMemo(() => art.paletteFor(look), [look]);
  const offsets = art.IDLE.frames[moving ? frame : 0];
  const layers = art.orderFor(riderType).map((name) => ({ ...art.LAYERS[name], dy: offsets[name] ?? 0 }));

  return <PixelArt layers={layers} palette={palette} width={art.W} height={art.H} size={size} label={label} />;
}
