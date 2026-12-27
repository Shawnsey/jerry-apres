// Five years of seasons and their badges, by date. `node tools/make-seasons.mjs`
// draws the art and writes the migration.
//
// A season runs November 15 to November 14, so there is always one on. Its badges stay
// hidden until it starts. A badge is earned by checking in on `days` different days
// (1 if left out) that match everything it lists:
//   from, to     first and last date, in the mountain's own time
//   hours        ['16:00', '23:59'], in the mountain's own time
//   kind         only 'base', 'lodge' or 'summit' spots
//   mountains    only these, and each of them at least once
// Without dates, a badge runs the whole season.

export const SEASONS = [
  {
    id: '2026-27', name: 'First Tracks', tagline: 'Fresh snow, first season. Make your mark.', frame: 'circle', color: 'blue',
    badges: [
      { id: 'ft-warm-up', name: 'Warming Up', days: 3, text: 'Checked in on 3 days in the First Tracks season.' },
      { id: 'ft-carver', name: 'Carving In', days: 10, text: 'Checked in on 10 days in the First Tracks season.' },
      { id: 'ft-local', name: 'Lift Line Local', days: 20, text: 'Checked in on 20 days in the First Tracks season.' },
      { id: 'ft-tour', name: 'Two-State Tour', mountains: ['blue', 'loon'], text: 'Rode Blue and Loon in the First Tracks season.' },
      { id: 'ft-fresh-start', name: 'Fresh Start', from: '2026-12-31', to: '2027-01-03', text: 'Rang in 2027 on the mountain.' },
      { id: 'ft-groomer', name: 'Corduroy Club', from: '2027-01-16', to: '2027-01-18', hours: ['05:00', '11:00'], text: 'Checked in before 11 am on the January long weekend.' },
      { id: 'ft-shadow', name: 'Shadow Day', from: '2027-01-30', to: '2027-02-02', text: 'Six more weeks of winter? Yes please.' },
      { id: 'ft-hearts', name: 'Powder Hearts', from: '2027-02-12', to: '2027-02-15', text: 'In love with snow, Valentine’s weekend 2027.' },
      { id: 'ft-lucky', name: 'Lucky Line', from: '2027-03-13', to: '2027-03-17', text: 'Found some luck on the hill for St. Patrick’s Day.' },
      { id: 'ft-pond-skim', name: 'Pond Skim', from: '2027-04-03', to: '2027-04-11', kind: 'base', text: 'Came down to the base for splash season.' },
      { id: 'ft-wildflower', name: 'Wildflower Summit', from: '2027-07-01', to: '2027-08-31', kind: 'summit', text: 'Reached a summit with no snow on it.' },
      { id: 'ft-leaf-peeper', name: 'Leaf Peeper', from: '2027-09-25', to: '2027-10-17', text: 'Saw the hills turn red and gold.' },
    ],
  },
  {
    id: '2027-28', name: 'Night Riders', tagline: 'The lights are on. The snow is glowing.', frame: 'moon', color: 'purple',
    badges: [
      { id: 'nr-dusk', name: 'Dusk Patrol', days: 3, text: 'Checked in on 3 days in the Night Riders season.' },
      { id: 'nr-owl', name: 'Night Owl', days: 10, text: 'Checked in on 10 days in the Night Riders season.' },
      { id: 'nr-moonlighter', name: 'Moonlighter', days: 20, text: 'Checked in on 20 days in the Night Riders season.' },
      { id: 'nr-tour', name: 'Midnight Run', mountains: ['blue', 'loon'], text: 'Rode Blue and Loon in the Night Riders season.' },
      { id: 'nr-turkey', name: 'Turkey Tracks', from: '2027-11-25', to: '2027-11-28', text: 'Worked off Thanksgiving dinner.' },
      { id: 'nr-longest-night', name: 'Longest Night', from: '2027-12-18', to: '2027-12-22', hours: ['16:00', '23:59'], text: 'Checked in after 4 pm around the winter solstice.' },
      { id: 'nr-disco', name: 'Disco Ball Drop', from: '2027-12-31', to: '2028-01-02', text: 'Danced into 2028 in ski boots.' },
      { id: 'nr-wolf-moon', name: 'Wolf Moon', from: '2028-01-08', to: '2028-01-17', hours: ['16:00', '23:59'], text: 'Checked in after 4 pm under January’s full moon.' },
      { id: 'nr-leap-day', name: 'Leap Day', from: '2028-02-29', to: '2028-02-29', text: 'Checked in on February 29. Next chance: 2032.' },
      { id: 'nr-glow', name: 'Glow Sesh', from: '2028-03-11', to: '2028-03-19', text: 'Lit up the hill in glow week.' },
      { id: 'nr-firefly', name: 'Firefly Summit', from: '2028-07-01', to: '2028-08-31', kind: 'summit', text: 'Reached a summit on a summer trip.' },
      { id: 'nr-harvest', name: 'Harvest Moon', from: '2028-09-23', to: '2028-10-15', text: 'Visited the mountain in pumpkin season.' },
    ],
  },
  {
    id: '2028-29', name: 'Wild Mountain', tagline: 'Who else is out there? Meet the locals.', frame: 'shield', color: 'pine',
    badges: [
      { id: 'wm-footprint', name: 'Big Footprint', days: 3, text: 'Checked in on 3 days in the Wild Mountain season.' },
      { id: 'wm-sighting', name: 'Yeti Sighting', days: 10, text: 'Checked in on 10 days in the Wild Mountain season.' },
      { id: 'wm-yeti-friend', name: 'Yeti’s Best Friend', days: 20, text: 'Checked in on 20 days in the Wild Mountain season.' },
      { id: 'wm-tour', name: 'Migration Route', mountains: ['blue', 'loon'], text: 'Rode Blue and Loon in the Wild Mountain season.' },
      { id: 'wm-acorn', name: 'Squirrel Stash', from: '2028-11-23', to: '2028-11-26', text: 'Stocked up over Thanksgiving weekend.' },
      { id: 'wm-blue-moon', name: 'Once in a Blue Moon', from: '2028-12-30', to: '2029-01-01', text: 'New Year’s Eve 2028 came with a blue moon.' },
      { id: 'wm-moose', name: 'Moose Crossing', from: '2029-01-13', to: '2029-01-15', text: 'Gave way to the biggest local in January.' },
      { id: 'wm-fox', name: 'Fox Trot', from: '2029-02-10', to: '2029-02-19', text: 'Quick and quiet through February.' },
      { id: 'wm-hawk-watch', name: 'Hawk Watch', from: '2029-03-10', to: '2029-03-18', mountains: ['blue'], text: 'Looked up at Blue Mountain in March.' },
      { id: 'wm-loon-call', name: 'Loon Call', from: '2029-04-07', to: '2029-04-15', mountains: ['loon'], text: 'Heard the call at Loon Mountain in April.' },
      { id: 'wm-bear', name: 'Bear Awake', from: '2029-07-01', to: '2029-08-31', text: 'Up from a long nap, just in time for summer.' },
      { id: 'wm-owl', name: 'Wise Old Owl', from: '2029-09-22', to: '2029-10-14', text: 'Knew the mountain is good in fall, too.' },
    ],
  },
  {
    id: '2029-30', name: 'Retro Rewind', tagline: 'Neon suits, long skis, high scores.', frame: 'ticket', color: 'magenta',
    badges: [
      { id: 'rr-side-a', name: 'Side A', days: 3, text: 'Checked in on 3 days in the Retro Rewind season.' },
      { id: 'rr-side-b', name: 'Side B', days: 10, text: 'Checked in on 10 days in the Retro Rewind season.' },
      { id: 'rr-gold-record', name: 'Greatest Hits', days: 20, text: 'Checked in on 20 days in the Retro Rewind season.' },
      { id: 'rr-tour', name: 'World Tour ’90', mountains: ['blue', 'loon'], text: 'Rode Blue and Loon in the Retro Rewind season.' },
      { id: 'rr-player-one', name: 'Player One', from: '2029-11-22', to: '2029-11-25', text: 'Pressed start on Thanksgiving weekend.' },
      { id: 'rr-sweater', name: 'Ugly Sweater', from: '2029-12-15', to: '2029-12-24', text: 'Wore it with pride in December.' },
      { id: 'rr-new-decade', name: 'New Decade', from: '2029-12-31', to: '2030-01-02', text: 'Dropped into the thirties.' },
      { id: 'rr-high-score', name: 'High Score', from: '2030-01-19', to: '2030-01-21', kind: 'summit', text: 'Reached the top on the January long weekend.' },
      { id: 'rr-podium', name: 'Podium Finish', from: '2030-02-09', to: '2030-02-18', text: 'Went for gold in February.' },
      { id: 'rr-hot-dog', name: 'Hot Dogger', from: '2030-03-09', to: '2030-03-17', text: 'Showed off a little in March.' },
      { id: 'rr-popsicle', name: 'Brain Freeze', from: '2030-07-01', to: '2030-08-31', text: 'Found the only cold thing on the hill in summer.' },
      { id: 'rr-flannel', name: 'Flannel Season', from: '2030-09-21', to: '2030-10-14', text: 'Dressed right for a fall lap.' },
    ],
  },
  {
    id: '2030-31', name: 'Legends', tagline: 'Five winters in. Time to become one.', frame: 'gem', color: 'yellow',
    badges: [
      { id: 'lg-squire', name: 'Snow Squire', days: 3, text: 'Checked in on 3 days in the Legends season.' },
      { id: 'lg-knight', name: 'Snow Knight', days: 10, text: 'Checked in on 10 days in the Legends season.' },
      { id: 'lg-royalty', name: 'Mountain Royalty', days: 20, text: 'Checked in on 20 days in the Legends season.' },
      { id: 'lg-tour', name: 'Two Kingdoms', mountains: ['blue', 'loon'], text: 'Rode Blue and Loon in the Legends season.' },
      { id: 'lg-feast', name: 'Great Hall Feast', from: '2030-11-28', to: '2030-12-01', kind: 'lodge', text: 'Took a seat in a lodge on Thanksgiving weekend.' },
      { id: 'lg-black-cat', name: 'Unlucky Friday', from: '2030-12-13', to: '2030-12-13', text: 'Rode on Friday the 13th and lived to tell it.' },
      { id: 'lg-dragon', name: 'Frost Dragon', from: '2031-01-18', to: '2031-01-20', kind: 'summit', text: 'Climbed to the dragon’s lair in January.' },
      { id: 'lg-sword', name: 'Sword in the Snow', from: '2031-02-14', to: '2031-02-17', text: 'Pulled it free on Presidents’ Day weekend.' },
      { id: 'lg-pot-of-gold', name: 'Pot of Gold', from: '2031-03-14', to: '2031-03-17', text: 'Followed the rainbow to the hill.' },
      { id: 'lg-phoenix', name: 'Phoenix Thaw', from: '2031-04-05', to: '2031-04-13', text: 'Rose again for one last spring lap.' },
      { id: 'lg-thunder', name: 'Thunder Summit', from: '2031-07-01', to: '2031-08-31', kind: 'summit', text: 'Reached a summit in storm season.' },
      { id: 'lg-golden', name: 'Golden Bough', from: '2031-09-27', to: '2031-10-13', text: 'Found the last treasure of the fall.' },
    ],
  },
];

/** Not in a season, so riders can see it and work toward it from the start. */
export const LIFETIME = [
  { id: 'hall-of-legends', name: 'Hall of Legends', from: '2026-11-15', to: '2031-11-14', days: 50, text: 'Checked in on 50 days across all five seasons.' },
];

/** November 15 to November 14 of the next year. */
export const span = ({ id }) => ({ starts_on: `${id.slice(0, 4)}-11-15`, ends_on: `${+id.slice(0, 4) + 1}-11-14` });
