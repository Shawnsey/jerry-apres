import { useEffect, useMemo, useState } from 'react';

import art from '../../avatar/avatar';
import { useCatalogState } from '../lib/catalog';
import { useMotionReduced } from '../ui/motion';
import { PixelArt } from './PixelArt';

type Props = { look?: unknown; riderType?: string; size: number; animate?: boolean; move?: string; label: string };

export function Avatar({ look, riderType, size, animate = false, move = 'nod', label }: Props) {
  const reduced = useMotionReduced();
  const gear = useCatalogState().data?.gear; // not loaded yet on a first launch
  const [frame, setFrame] = useState(0);
  const moving = animate && !reduced;
  const { fps, frames } = art.MOVES[move];

  useEffect(() => {
    setFrame(0);
    if (!moving) return;
    const timer = setInterval(() => setFrame((f) => (f + 1) % frames.length), 1000 / fps);
    return () => clearInterval(timer);
  }, [moving, fps, frames]);

  const palette = useMemo(() => art.paletteFor(look), [look]);
  const offsets = frames[moving ? frame : 0] ?? {};
  const layers = art.layersFor(look, riderType, gear).map((l) => {
    const [dx, dy] = offsets[l.name] ?? [0, 0];
    return { ...l, dx, dy };
  });

  return <PixelArt layers={layers} palette={palette} width={art.W} height={art.H} size={size} bleed={animate ? art.REACH : 0} label={label} />;
}
