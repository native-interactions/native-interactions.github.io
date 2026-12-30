import essays from './essays.json';

// The five claims in page order. `buildsOn` names link to entries of related-work.json.
// `tried`: Probe 1 tries it. `series`: a whole series of essays explores it; other essays name their claims in essays.json.
type Claim = { id: string; title: string; buildsOn: [name: string, entry: string][]; tried?: boolean; series?: string };
export const claims: Claim[] = [
  {
    id: 'for-someone',
    title: 'Native is always native for someone',
    buildsOn: [
      ['Buxton (1990)', 'natural-language-of-interaction-graded-by-task'],
      ['Raskin (1994)', 'intuitive-means-familiar'],
    ],
  },
  {
    id: 'three-places',
    title: 'Translation can land on you in three places',
    tried: true,
    buildsOn: [
      ['Hutchins, Hollan and Norman (1985)', 'directness-and-the-gulfs'],
      ['Shneiderman (1983)', 'direct-manipulation'],
    ],
  },
  {
    id: 'translation-load',
    title: 'Translation load is the measure',
    buildsOn: [
      ['Hutchins, Hollan and Norman (1985)', 'directness-and-the-gulfs'],
      ['Nielsen (2023)', 'intent-based-outcome-specification-the-articulation-barrier'],
    ],
  },
  {
    id: 'correct-the-guess',
    title: 'A system that guesses must let you correct the guess',
    tried: true,
    buildsOn: [
      ['Bellotti and Edwards (2001)', 'seeing-and-correcting-what-the-system-believes-about-you'],
      ['Kay and Kummerfeld (2012)', 'seeing-and-correcting-what-the-system-believes-about-you'],
      ['Mankoff, Hudson and Abowd (2000)', 'mediating-ambiguous-input'],
    ],
  },
  {
    id: 'games',
    title: 'Games have moved the translating before',
    series: 'adventure-games',
    buildsOn: [['Fernández-Vara (2011)', 'adventure-game-interfaces-as-levels-of-abstraction']],
  },
];

type Essay = { url: string; claims?: number[] };
export const essayId = (url: string) => new URL(url).pathname.split('/').pop()!;
/** the numbers of the claims an essay explores */
export const claimsOf = (series: string, essay: Essay) =>
  [...(essay.claims ?? []), ...claims.flatMap((claim, i) => (claim.series === series ? [i + 1] : []))];
const all = essays.series.flatMap((s) => s.essays.map((essay: Essay) => ({ essay, numbers: claimsOf(s.id, essay) })));
/** in the order of the Essays page */
export const essaysOf = (n: number) => all.filter((each) => each.numbers.includes(n)).map((each) => each.essay);

// these two stop the build
for (const { essay, numbers } of all) for (const n of numbers) if (!claims[n - 1]) throw new Error(`${essay.url} names claim ${n}, which does not exist`);
claims.forEach((claim, i) => { if (!essaysOf(i + 1).length) throw new Error(`No essay explores claim ${i + 1}, ${claim.id}`); });

/** "all five claims", for the first essay, which sets out every one of them */
const word = ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][claims.length - 2];
if (!word) throw new Error(`No word for ${claims.length} claims`);
export const allClaims = `all ${word} claims`;
