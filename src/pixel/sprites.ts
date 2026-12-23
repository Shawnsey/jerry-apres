// Tab icons (12x12), original pixel maps, and the badge art (64x64) that
// tools/make-badges.mjs draws into badges.json.
import badges from './badges.json';

export const BADGE_SIZE = 64;
/** Keyed by `badges.sprite`. */
export const BADGE_ART: Record<string, string[]> = badges.art;
export const PALETTE: Record<string, string> = badges.palette;
/** Unearned badges: same shapes, no color. */
export const LOCKED: Record<string, string> = badges.locked;

export const ICONS: Record<string, string[]> = {
  map: [
    '............', 'WWW....WWW..', 'W..WWWW..WWW', 'W...W....W.W', 'W...W....W.W', 'W...W..W.W.W',
    'W...W...W..W', 'W...W..W.W.W', 'W...W....W.W', 'WWW.WW...WWW', '...WW.WWWW..', '............',
  ],
  rider: [
    '....WWWW....', '...WWWWWW...', '..WWWWWWWW..', '..W......W..', '..WWWWWWWW..', '...W....W...',
    '...W....W...', '....WWWW....', '..WWWWWWWW..', '.WWWWWWWWWW.', '.WWWWWWWWWW.', '............',
  ],
  medal: [
    '.WW......WW.', '..WW....WW..', '...WW..WW...', '....WWWW....', '...WWWWWW...', '..WWW..WWW..',
    '..WW....WW..', '..WW....WW..', '..WWW..WWW..', '...WWWWWW...', '....WWWW....', '............',
  ],
  friends: [
    '............', '..WWW...WWW.', '.WWWWW.WWWWW', '.WWWWW.WWWWW', '..WWW...WWW.', '............',
    '.WWWWW.WWWWW', 'WWWWWWWWWWWW', 'WWWWWWWWWWWW', 'WWWWWW.WWWWW', 'WWWWWW.WWWWW', '............',
  ],
  gear: [
    '.....WW.....', '..WW.WW.WW..', '..WWWWWWWW..', '...WWWWWW...', '.WWWW..WWWW.', 'WWWW....WWWW',
    'WWWW....WWWW', '.WWWW..WWWW.', '...WWWWWW...', '..WWWWWWWW..', '..WW.WW.WW..', '.....WW.....',
  ],
};
