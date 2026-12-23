// The five claims in page order. `buildsOn` names link to entries of related-work.json.
export const claims = [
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
    buildsOn: [
      ['Bellotti and Edwards (2001)', 'seeing-and-correcting-what-the-system-believes-about-you'],
      ['Kay and Kummerfeld (2012)', 'seeing-and-correcting-what-the-system-believes-about-you'],
      ['Kerly and Bull (2008)', 'seeing-and-correcting-what-the-system-believes-about-you'],
    ],
  },
  {
    id: 'games',
    title: 'It has been done before, in games',
    buildsOn: [['Fernández-Vara (2011)', 'adventure-game-interfaces-as-levels-of-abstraction']],
  },
];
