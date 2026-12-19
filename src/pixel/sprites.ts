// Badge art (16x16) and tab icons (12x12). Original pixel maps.
import brand from '../../brand/colors';

export const PALETTE: Record<string, string> = {
  K: brand.ink, M: brand.magenta, T: brand.teal, P: brand.purple, Y: brand.yellow,
  B: brand.blue, W: brand.offWhite, N: '#8b5434', G: '#c9c3d9',
};

/** Unearned badges: same shapes, no color. */
export const LOCKED: Record<string, string> = {
  K: '#14101f', M: '#5a5570', T: '#6c6784', P: '#484360', Y: '#7d7897', B: '#565170', W: '#8d88a6', N: '#3c3852', G: '#6c6784',
};

export const BADGE_ART: Record<string, string[]> = {
  chair: [
    '................', '.WWWWWWWWWWWWWW.', '................', '.......WW.......', '.......WW.......',
    '.......WW.......', '...WWWWWWWWWW...', '...WM......MW...', '...WM......MW...', '...WMMMMMMMMW...',
    '..WWWWWWWWWWWW..', '..WYYYYYYYYYYW..', '..WWWWWWWWWWWW..', '....WW....WW....', '....WTW...WTW...', '................',
  ],
  sun: [
    '.......YY.......', '.......YY.......', '..YY........YY..', '..YY..KKKK..YY..', '.....KYYYYK.....',
    '....KYYYYYYK....', 'YY.KYYWYYYYYK.YY', 'YY.KYWYYYYYYK.YY', '...KYYYYYYYYK...', '....KYYYYYYK....',
    'KKKKKKKKKKKKKKKK', 'KMMMMMMMMMMMMMMK', 'KPPPPPPPPPPPPPPK', 'KBBBBBBBBBBBBBBK', 'KKKKKKKKKKKKKKKK', '................',
  ],
  star: [
    '.......KK.......', '......KYYK......', '......KYYK......', '.....KYWYYK.....', 'KKKKKKYWYYKKKKKK',
    'KYYYYYYYYYYYYYYK', '.KYYYYKYYKYYYYK.', '..KYYYKYYKYYYK..', '...KYYYYYYYYK...', '...KYYYYYYYYK...',
    '..KYYYYYYYYYYK..', '..KYYYYKKYYYYK..', '.KYYYKK..KKYYYK.', '.KYKK......KKYK.', '.KK..........KK.', '................',
  ],
  pine: [
    '.......KK.......', '......KWWK......', '.....KTTTTK.....', '....KTTWTTTK....', '...KKKTTTTKKK...',
    '.....KTTTTK.....', '....KTTTWTTK....', '...KTWTTTTTTK...', '..KKKKTTTTKKKK..', '....KTTTTTTK....',
    '...KTTTTWTTTK...', '..KTTWTTTTTTTK..', '.KKKKKKKKKKKKKK.', '.......NN.......', '.......NN.......', '.....KKKKKK.....',
  ],
  lodge: [
    '................', '...........KK...', '.......KK..KK...', '......KMMKKKK...', '.....KMMMMKKK...',
    '....KMMMMMMKK...', '...KMMMMMMMMK...', '..KMMMMMMMMMMK..', '.KKKKKKKKKKKKKK.', '..KNNNNNNNNNNK..',
    '..KNYYNNNNYYNK..', '..KNYYNKKNYYNK..', '..KNNNNKKNNNNK..', '..KNNNNKKNNNNK..', 'WWKKKKKKKKKKKKWW', 'WWWWWWWWWWWWWWWW',
  ],
  peak: [
    '................', '.......KMMM.....', '.......KMMM.....', '.......K........', '......KWK.......',
    '.....KWWWK......', '....KWWWWWK.....', '....KWBWWBKKK...', '...KWBBBWBBKWK..', '..KBBBBBBBBKWWK.',
    '..KBBBBBPBBBKBK.', '.KBBBBBPPPBBBKPK', '.KBBBBPPPPPBBBPK', 'KBBBPPPPPPPPPPPK', 'KKKKKKKKKKKKKKKK', '................',
  ],
  mug: [
    '................', '...KKKKKKKK.....', '..KWWWKWWWWK....', '..KWWWWWWWWK....', '..KKKKKKKKKKKK..',
    '..KYYYYYYYYKWWK.', '..KYWYYYYYYKK.WK', '..KYWYYYYYYKK.WK', '..KYWYYYYYYKK.WK', '..KYYYYYYYYKKWWK',
    '..KYYYYYYYYKKKK.', '..KYYYYYYYYK....', '..KYYYYYYYYK....', '..KKKKKKKKKK....', '................', '................',
  ],
};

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
