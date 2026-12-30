// The whole text. Every line is read twice a year: once on the way up, once on the way down.
// So every line, and the order they come in, has to make sense in both directions.
// `f` is the page number where a line begins (page -44 is the December solstice, +44 the June one).
// Pages beyond +/-44 are out of the sun's reach. Only the moon gets there.
export const FIRST = -56, LAST = 56, SUN = 44;
export const LINES = [
  [-56, 'HERE IS AN AEROPLANE,', 'FAST ASLEEP.'],
  [-51, 'UNDER THE FLOOR, NAILS.', 'SOMEBODY LANDED HERE.'],
  [-44, 'THE SHORTEST DAY.', 'THE LAMP IS ENOUGH.'],
  [-40, 'NOBODY KNOCKS.', 'SHE DOES NOT MIND.'],
  [-36, 'SHE KNOWS EVERY PLANK', 'BY ITS FIRST NAME.'],
  [-32, 'THE ROOF TALKS ALL NIGHT', 'ABOUT THE WIND.'],
  [-28, 'A BIRD ON THE SILL.', 'IT HAS SEEN THINGS.'],
  [-24, 'THE DOOR IS IN HER HANDS.', 'IT WEIGHS ALMOST NOTHING.'],
  [-20, 'A DOOR IS NEARLY A WING.', 'A WING IS NEARLY A DOOR.'],
  [-16, 'SHE SLEEPS IN THE OPEN', 'AND COUNTS THE PIECES.'],
  [-12, 'NEIGHBOURS ASK WHICH WAY', 'IT GOES. SHE SAYS: BOTH.'],
  [-8, 'NOTHING IS LOST.', 'IT IS ALL JUST ELSEWHERE.'],
  [-3, 'HALF HOUSE, HALF PLANE.', 'DAY AND NIGHT THE SAME.'],
  [3, 'THE ROOF WANTS TO BE', 'SOMEWHERE ELSE.'],
  [7, 'TWO NAILS LEFT OVER.', 'NOBODY MENTIONS IT.'],
  [11, 'THE BIRD LOOKS IT OVER', 'AND OFFERS NO OPINION.'],
  [15, 'THE ENGINE KNOWS ONE WORD', 'AND SAYS IT ALL MORNING.'],
  [19, 'THE ROAD IS LONG ENOUGH.', 'IT ALWAYS WAS.'],
  [23, 'EVERYTHING SHE OWNS', 'IS SHAKING.'],
  [26, 'ONE WHEEL ON THE ROAD.', 'ONE WHEEL NOT.'],
  [29, 'HER SHADOW IS SMALL', 'AND RUNS TO KEEP UP.'],
  [33, 'FROM HERE THE WHOLE PLACE', 'FITS UNDER HER THUMB.'],
  [37, 'NOBODY KNOCKS.', 'SHE DOES NOT MIND.'],
  [41, 'THE LONGEST DAY.', 'THE SKY IS ENOUGH.'],
  [45, 'HIGHER THAN THE SUN GOES,', 'SOMEBODY LEFT A LAMP ON.'],
  [51, 'HERE IS A HOUSE,', 'WIDE AWAKE.'],
];
export function lineAt(f) { let r = LINES[0]; for (const l of LINES) if (f >= l[0]) r = l; return r; }
