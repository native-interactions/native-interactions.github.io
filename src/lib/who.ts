export interface Source { label: string; url: string }
export interface Name { text: string; links: { text: string; url: string }[] }

// Entries whose `who` line is not simply split by semicolons.
const splits: Record<string, string[]> = {
  'the-critique-of-natural': ['Norman 2010', '; ', 'Norman & Nielsen', ', ', 'Malizia & Bellucci'],
  'the-critique-of-the-native-speaker': ['Paikeday', ', ', 'Holliday', '; ', 'Davies'],
  'the-digital-natives-myth': ['Prensky', ' and ', 'its critics'],
  'seeing-and-correcting-what-the-system-believes-about-you': [
    'Bellotti & Edwards', ', ', 'Kay & Kummerfeld', ', ', 'Bull & Pain', ', ', 'Dimitrova', ', ', 'Kerly & Bull', '; ', 'Kerly 2009', ', ', 'SOVITE', ', ', 'ShapeTalk',
  ],
};

const year = (label: string) => label.match(/\((\d{4}[a-z]?)\)$/)?.[1] ?? '';

/**
 * Links each name in an entry's `who` line to its source. A name with several sources links to the
 * first; the years of the others follow as links of their own. Fails the build when a source has no name.
 */
export function linkNames(id: string, who: string, sources: Source[]): Name[] {
  const pieces = splits[id] ?? who.split(/(; )/);
  if (pieces.join('') !== who) throw new Error(`${id}: the split no longer matches "${who}"`);
  const names = pieces.map((text, i) => ({ text, isName: i % 2 === 0, sources: [] as Source[] }));
  const people = names.filter((n) => n.isName);

  for (const source of sources) {
    const author = source.label.replace(/ \([^)]*\)$/, '');
    const first = author.split(/[ ,]/)[0]!;
    const own = (n: { text: string }) => n.text.match(/ (\d{4})$/)?.[1];
    const match =
      people.find((n) => n.text === `${author} ${year(source.label)}`) ??
      people.find((n) => n.text === author) ??
      people.find((n) => n.text.startsWith(first) && (!own(n) || year(source.label).startsWith(own(n)!))) ??
      (people.length === 1 ? people[0] : undefined) ??
      people.find((n) => n.text === 'its critics');
    if (!match) throw new Error(`${id}: no name for the source "${source.label}"`);
    match.sources.push(source);
  }

  return names.map(({ text, sources: own }) => {
    if (own.length < 2) return { text, links: own.map((s) => ({ text, url: s.url })) };
    const [head, ...rest] = own;
    const base = text.replace(/ \d{4}$/, '');
    return {
      text,
      links: [{ text: `${base} ${year(head!.label)}`, url: head!.url }, ...rest.map((s) => ({ text: year(s.label) || s.label, url: s.url }))],
    };
  });
}
