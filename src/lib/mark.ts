/** Marks every essay of a claim with the line and gives them back in page order. */
export const mark = (root: ParentNode, claim: string) => {
  const essays = [...root.querySelectorAll<HTMLElement>('.essay')].filter((essay) => essay.dataset.claims?.split(' ').includes(claim));
  for (const essay of essays) essay.dataset.hit = '';
  return essays;
};
