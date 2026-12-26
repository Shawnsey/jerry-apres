// Tab icons (12x12), original pixel maps. Badge art (64x64) comes from Supabase
// (`badges.art`, drawn by tools/make-badges.mjs).
export const BADGE_SIZE = 64;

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
