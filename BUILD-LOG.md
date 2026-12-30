# Build log

Built on 2026-12-23 from the handoff in the research folder (`site/build-handoff/`), in one pass without questions.

Commands: `npm install`, `npm run build`, `npm run preview`, `npm run check` (needs Google Chrome).

## When a new probe goes live

Raise `builds` in `src/pages/index.astro`. The status line and the count follow.

## Steps, one commit each

1. Trial commit: `git status` was clean, a git name and email are set, the commit went through.
2. Setup: Astro 7 with TypeScript, tokens, states, self-hosted fonts, pictures lifted from the boards, one shared layout.
3. Front page.
4. Related work (54 entries, 7 groups) and Essays (24 essays, 4 series) from the data files.
5. Imprint, footer links, icons, share picture, titles and descriptions.
6. Self-review and checks: every page next to its board, light and dark, wide and phone; four broken source links fixed; check script and this log added.

## Choices the handoff left open

- **Several sources for one name.** Six "who" lines name people with more than one source (Weiser & Brown, Nielsen 2023, Blackler, Prensky's critics, Card et al., Schwarz et al.). The name links to the first source and the years of the others follow as links, for example "Schwarz et al. 2010, 2011, 2015". The years come from the data file. This is the only text on the page that is not word for word in `page-copy.md`, the data or the boards.
- **No arrow after the linked names.** The copy marks them with an outward arrow, the board shows them underlined without one, and the kit says underlined links have none. Followed the board and the kit.
- **"Builds on" links.** The boards point to addresses such as `#buxton-1990` that do not exist. They go to the entry ids in the data file. The three names under claim 4 share one entry.
- **Ids.** Claims use the ids from the data file's `claims` field; single essays use the last part of their Substack address.
- **Titles and descriptions.** No text was given, so descriptions are the lead or intro of each page and titles are the page name with "Native Interactions".
- **Opening picture.** Uses the board's 400 by 300 drawing of the door. `kit/cover-door.svg` is the same scene in a wide format.
- **Between phone and desktop.** The boards show 390 and 1280. The phone layout starts below 720 pixels; the three game panels stack below 1041, before their arrows would wrap.
- **Fonts.** DM Sans 400 and 600, Pixelify Sans 400, from the Fontsource packages 5.3.1. Both are under the SIL Open Font License 1.1; the licence texts are in `public/fonts/`.

## Differences from the boards

- Those named in the handoff: last sentence of claim 2, no "How to read this page", counts 54 and 19, the key for the adventure games series, no grey fill in the count strip, the real imprint text.
- The front page headline is the `h1`; the parts are `h2` and the claims `h3` (one level lower on the board).
- "An editor, mid-cut." and "A first visit." have a full stop, and so do Express, Steer and Correct on the phone, as in the copy.
- Imprint labels are in DM Sans, not pixel type: they are long, and "§ 5" was not readable in pixel type.
- Dark version: the text strip in the first two game panels stays black. The board turns it light, but the written rule says pictures are not redrawn. The key for the steps keeps a white edge for the same reason.
- The three tiles and the big question mark cover stop at their drawn size (340 and 520 wide), a few pixels narrower than on the board, so their dots stay whole.
- Not whole-number scaled, as on the boards: the two pictures of claim 3, the game panels, the small question mark cover on Essays, and most pictures on a phone. Their edges are hard, but the dots can look slightly uneven.
- Top row: each label keeps room for its bold form, so nothing moves when the current part changes. The gaps are a few pixels wider.
- Phone: footer, jump row and back links are taller, about 44 pixels, as the states board asks. The text strips in the game panels grow with their text; on the board the last line was cut close.

## Checks

| Check | Result |
|---|---|
| Build and type check | Pass |
| Text against `page-copy.md` and the data, string by string | Pass, except the added years above |
| Internal links and anchors | Pass |
| Outside links (121) | 63 opened. 55 answered with a bot check or refusal (mostly ACM, IEEE and other publishers; the DOIs do resolve). 3 did not answer in three tries, see below |
| No request to another server on load | Pass |
| No review marks or working labels in the output | Pass |
| Counts 5, 54, 24, 1 against data and pages | Pass |
| One `h1`, heading levels, ids | Pass |
| Text alternatives | Pass |
| Contrast at least 4.5 to 1, light and dark | Pass |
| No sideways scrolling at 1280, 360 and 320 | Pass |
| Tap targets at least 24 by 24 (links inside imprint sentences left out) | Pass |
| Scripts switched off | Pass |
| Keyboard: every link reached in order with a visible ring | Pass |
| Hover, pressed and focus values for 11 kinds of link, light and dark | Pass |

The check script was tested with planted faults and reported them.

**Fixed on the way.** Four source links in the handoff's data file were cut off at a bracket and led to a 404: Blackler, Popovic & Mahar (2003), Moran (1981), Howes & Payne (1990), Hart & Staveland (1988). The full DOIs were confirmed with Crossref and the research folder. Both the repo's copy and the handoff's file are fixed now.

**Did not answer:** `openlibrary.org/works/OL8321158W`, `openlibrary.org/works/OL9153869W` (other Open Library pages opened, so probably a block after many requests) and `eprints.qut.edu.au/19116/`.

**Not tested:** Safari, Firefox, a real phone, a screen reader.

**Known and left:** `npm audit` reports weaknesses in packages Astro uses while building (svgo and what it needs). The site does not use them and nothing of them is in the output.

## Changes, round 1 (`changes-01.md`)

- **0. Two sentences.** "N1" is now "the first essay" in two entries of Related work. The data file is identical to the handoff's again.
- **1. Outside links in a new tab.** All links that leave the site carry `target="_blank"`, `rel="noopener noreferrer"` and the hidden words "(opens in a new tab)". They share one component, `src/components/Out.astro`. Check: the script now tests both directions, outside with and inside without; the pages look the same as before.
- **2. Top row, one mark at a time.** The thick bar is the only line under a label; the pointer only turns the text to ink. All pointer rules sit in one block for real pointers. A part someone chooses, by a label, the count strip, the footer or an address such as `/#essays`, keeps the bar until they scroll on. Before, a short part near the end of the page lost it to its neighbour in a tall window. Check: mouse at 1280, keyboard, touch emulation at 390, each also in a tall window except the keyboard; the same test on the old code reports the fault. After Enter on a label the browser moves the focus on to the part, so the ring leaves the label.
- **3. Switch between light and dark.** A button after "Lab", set apart by a thin line. The choice is kept in `localStorage` under `ni-theme`, read by a short script in the `head` before the first paint. The imprint has the new sentence. Check: all four pages, from a light and from a dark device: first visit, switch, reload, change of page, switch back; the paper colour is right from the first frame; no cookie; contrast in both versions; focus ring; target size; no button with scripts off. The switched version looks the same as the one from the device setting.
  - **Room on a phone (my choice).** Mark, four parts and the switch do not fit in one line at 16px. Below 430 pixels the top row is 14px, one line down to 360. Below 360 the four parts get a line of their own under the mark and the switch.
- **4. Footer, copyright line.** The last line reads "© 2026 Felix Kalkuhl. ..." on every page, with the name linked to the portfolio as an outside link. This is the one place where the portfolio is linked. Check: exactly one such link per page, in that line.
- **5. Related work, linked titles.** 53 titles are links, plain at rest, underlined under the pointer and on focus; "Counting repair" has no source and keeps a plain title. Entry addresses such as `/related-work/#do-what-i-mean` still work. Check: every title leads to the same address as the first author link of its entry.
  - **Two entries where rule and check disagree (my choice).** In "Situated action and breakdown" and "Mediating ambiguous input" the first source in the data file is not the first author named. Their titles follow the first author (Winograd & Flores; Mankoff, Hudson & Abowd), as the check asks. The data file is unchanged.
- **`test.txt` removed.** Dropped from the local history with its commit "test", on Felix's word; the other commits keep their content and messages. That commit had already been pushed; Felix force-pushed the new history on 2026-12-23.

Results after round 1: build and type check pass, every check of `npm run check` passes. Still not tested: Safari, Firefox, a real phone, a screen reader. The outside links were not opened again; their addresses did not change.

## Changes, round 2 (`changes-02.md`)

- **1. Related work, the whole row is the link.** The title's link stretches over its row; the author links sit above it and keep their own addresses. The ring goes around the row. "Counting repair" has no row link. Check: real clicks on tag, title, sentence, both edges and every author link of all 54 rows, at 1280 and 390; no link inside a link; title before names in the tab order.
  - The row leads where the first author link leads, as decided in round 1; this differs from the first source in the data file for the same two entries.
  - The text under the stretched link cannot be selected by dragging; the pattern does not allow it.
- **2. Front page, the three rows under "Related work".** Each row is one link to its entry, in the same tab, with the pointer and focus behaviour of the other rows. The addresses come from the same list as the "Builds on" names, and the build stops if a name is missing there. Check: each row and its "Builds on" name have the same address.
- **3. Arriving at an entry.** Entries and group headings stop 12 pixels further below the top row than before. The page already kept anchors clear of the top row (`scroll-padding-top`), so `scroll-margin-top` only adds the air; the full height would have counted twice. The entry jumped to has a 3px ink line, 14 pixels left of its text, so the text does not move. Check: the three rows of the front page opened at 1280, 390 and 320; each entry is fully visible and is the only one with the line.

## Deploy

- Felix pushed, made the repo public and added GitHub's Astro workflow on 2026-12-23. From then on every push to `main` publishes the site. The first two runs failed while building: the workflow used Node 20, Astro needs 22.23.4 or newer. It now uses Node 24. Check: the workflow's install and build commands in a fresh copy give the same files as the checked build.

## Sources, after going live (2026-12-23)

- **Three links removed for now,** on Felix's word, since neither he nor the check could open them: Suchman (1987) and Kaptelinin & Nardi (2006) at Open Library, Blackler & Hurtienne (2007) at QUT. The names stay; "Activity theory" has no link left and keeps a plain title. The handoff's data file still has the three. Later the same evening Blackler & Hurtienne came back with the address of the German Informatics Society's library, which Felix opened.
- **Open Library was down as a whole that evening** (its home page too). Nine more links point there and were left in.
- **The five open source checks.** Teitelman (1972) describes DWIM under its own heading. Steele & Gabriel (1993) describe it in section 2.3 and report the joke "Do What Teitelman Means". Kreminski et al. (2020) use "player intent language" in section 4.2 and cite Martens & Hammer for it. Bull & Pain (1995): abstract read in an archived Edinburgh record, full text not online. Dimitrova (2003): the record exists, its HAL page blocks automated readers, but opens for Felix. No wording changed.

## Changes, round 3 (`changes-03.md`)

- **1. New entry on Related work.** "Wireframes as designers' native language" (Yuan et al., 2024) is the last entry of the group `"Native" itself`, worded as given. Check: its source link opens; its address `/related-work/#wireframes-as-designers-native-language` leads to it at 1280, 390 and 320; both halves of the sentence are in the paper's full text.
- **2. Counts.** 55 on the strip and on the button, 32 "Nearby" in the legend, 6 in the group. All follow from the data, in the check script too, so nothing was changed by hand. Every check of `npm run check` passes.

## Changes, round 4 (`changes-04.md`)

- **1. The imprint also covers the probes.** New block "What this imprint covers" on `/imprint/`, between "Responsible for the content of this site" and "Liability for links", without a link. Check: label and text match `page-copy.md` word for word; one `h1`, then `h2` throughout; build and type check pass, every check of `npm run check` passes.

## Changes, round 5 (`changes-05.md`, 2026-12-25)

- **1. Probe 1 in the Lab part.** The dashed box "First build coming" is now the probe: the kit window with the drawn thumbnail (copied unchanged), beside it label, name, line, the two claim links and "Open Probe 1", below it "More builds will follow." Window and button lead to `https://native-interactions.github.io/probe1-steering/` in a new tab. No frame.
- **2. Count strip.** "1 build to try". The check script now counts the probes, not the dashed boxes.
- **3. Checks.**

| Check | Result |
|---|---|
| Build, type check, every check of `npm run check` | Pass |
| Text of the Lab part and the text alternative against `page-copy.md`, word for word | Pass |
| Only one link to `native-interactions.github.io`, Probe 1, as an outside link (new rule in the script) | Pass |
| Thumbnail at 640 (1280 wide), 480 (1024), 320 (390 and 360), 160 (320), never stretched (new in the script) | Pass |
| Light and dark at 1280 and 390, by eye on screenshots: sharp, side by side and stacked, no sideways scrolling | Pass |
| Keyboard: window, claim 2, claim 4, button, each with a ring | Pass |
| The claim links land on claim 2 and claim 4 | Pass |
| `https://native-interactions.github.io/probe1-steering/`, asked on 2026-12-25 at 21:23 CET | Answered, 200. Only the address was asked; the build behind it was not looked at |

Fixed on the way: the two claim links were 21 pixels high; they now have the padding of the "Builds on" names.

My choices:
- The window is as wide as its picture, at most four times (646 with its lines), not the full column.
- The title bar stays black on white in the dark version, like a picture; the window's lines follow the ink, like every frame.
- The window gets a 3px ink line under the pointer, as on the board.
- Up to 365 wide the window stands 3 pixels out on each side, so a 360 phone shows the picture at twice its size. At 320 it is 160 by 90, small but whole.

Not tested: Safari, Firefox (the width uses CSS `round()`), a real phone, a screen reader.

## Changes, round 6 (`changes-06.md`, 2026-12-25)

- **One rule for both parts.** `.halves` in `site.css` (two equal columns, gap 64, each at least 440, so they stack below 944 of content) is used by Essays and Lab. The Lab's own measures (3 to 2, gap 48) are gone. The window stands at the left edge of its column.
- **Left edges, measured** (now a check in `npm run check`):

| Window width | Series list in Essays | Lab text | Thumbnail |
|---|---|---|---|
| 1512 | 788 | 788 | 640 x 360 (4 times) |
| 1280 | 672 | 672 | 480 x 270 (3 times) |
| 1040 (stacked) | 56 | 56 | 640 x 360 (4 times) |
| 390 (stacked) | not measured | not measured | 320 x 180 (2 times) |

- **Checks.** Build, type check, every check of `npm run check` pass. No sideways scrolling at 1280, 390, 360, 320. Essays and Lab by eye on screenshots, light and dark, at 1512, 1280, 1040, 390.
- **Other two-column places on the front page**, both left as they are because the H6 board shows them so: the opening (text from 480, picture up to 400, gap 64) and the Related work rows (name column 320, gap 32). Theory has no two-column part of this kind; its claims are untouched.

My choice: the thumbnail stays at most four times. Without that limit it would be five times at 1040 (stacked) and on very wide screens, larger on a narrower screen than at 1512.

Not tested: Safari, Firefox, a real phone, a screen reader.

## Changes, round 7 (`changes-07.md`, 2026-12-25)

- **One width rule.** The class `.pic` (`max-width: 520px`, otherwise the full column) sizes the Essays picture and the Lab window. The window's title bar spans it, the thumbnail fills it (`width: 100%; height: auto`). Removed: the `round(down, …)` rule, its container query and the 3px stand-out up to 365 wide. Columns, gap, stacking and text are unchanged.
- **This replaces** the whole-number steps of round 5 and the "at most four times" choice of round 6.
- **Measured** (outer widths and left edges in px; now a check in `npm run check`, in place of the multiple-of-160 one):

| Window width | Essays picture | Lab window | Left edge, both | Series list | Lab text | Thumbnail |
|---|---|---|---|---|---|---|
| 1512 | 526 | 526 | 56 | 788 | 788 | 520 x 292.5 |
| 1280 | 526 | 526 | 56 | 672 | 672 | 520 x 292.5 |
| 1100 | 462 | 462 | 56 | 582 | 582 | 456 x 256.5 |
| 960 (stacked) | 526 | 526 | 56 | 56 | 56 | 520 x 292.5 |
| 820 (stacked) | 526 | 526 | 56 | 56 | 56 | 520 x 292.5 |
| 390 (stacked) | 350 | 350 | 20 | 20 | 20 | 344 x 193.5 |

- **Checks.** Build, type check, every check of `npm run check` pass. Essays and Lab on screenshots at the six widths, light and dark: no sideways scrolling, thumbnail whole and 16 to 9.

Not tested: Safari, Firefox, a real phone, a screen reader.

## Changes, round 8 (`changes-08.md`, 2026-12-26): the mint window

Four commits: colours and pictures, the window, the animations, the checks.

**Colours and pictures**
- All values as in the table. `--ni-dark` and `--ni-mint` are the two fixed colours, ink and paper trade them in the dark version.
- The 13 pictures that move are now in `src/pictures/` and stand in the HTML (`Picture.astro`), each with pattern ids of its own. Their moving parts have names (`leaf`, `yours`, `system`, `sign` ...), so nothing is found by its size.
- Share picture and icons were recoloured pixel by pixel to exactly two colours. The letters on the share picture therefore have hard edges too.
- Three tiles and `favicon.svg` carry a signed origin note (C2PA) from the tool that delivered them. It is not copied into the HTML, and after the recolouring its signature no longer matches the files.

**The window**
- Limits: it scrolls inside from 720 wide and 500 high. They stand in `site.css` and in `src/lib/view.ts`.
- The place in the window is kept in the history entry (`history.state`), for reload, back and forward.
- Keys pressed outside the content are answered by a small script, because browsers only scroll what was clicked.

**The animations**: `src/scripts/pictures.ts`; menu in `window.ts`, light and dark in `Page.astro` and `states.css`. Switches: `src/config/motion.ts`.

**My choices, and what differs from the sketch**
- The window is centred exactly above 1280 (2px off in the sketch).
- The space below the window (58px) is as in the sketch, where the bar was. On a phone the pattern below is 16px in place of 60px: that room was only for the bar.
- From 720 to 799 wide the mark stands without the name: the name broke into two lines there.
- Up to 359 wide the mark is hidden, as in the sketch. On the other pages "Front page" above the title still leads back.
- The 44px headings also apply to the titles of Related work, Essays and Imprint, which always shared one rule. The footer follows the new 48px edge (56px in the sketch).
- The text strips in claim 5 grow if their text ever needs more room, in place of a fixed height.
- The door opens when most of it is in view. That is on loading, except on small phones, where it is further down.
- Claim 5 plays panel by panel wherever the panels are stacked (up to 1040 wide), not only on a phone. A picture also counts as in view when it fills half the screen, or on low screens some would never play.
- The header blinks on all four pages. The new part is marked at once and blinks from there.
- With reduced motion a click on a picture does nothing and there is no crosshair. In the sketch the door still jumped.
- "open the door" in claim 4 is in the HTML, hidden, also from screen readers.
- The window has no name and no tab stop of its own ("Page content" in the sketch): that would be new text, and Tab would skip the header.
- Keys scroll at once, without gliding.
- Printed pages are always dark on light.

**Checks changed because the rule changed** (`scripts/check.mjs`)

| Check | Change |
|---|---|
| Light and dark | New paper colours; it waits for the raster to finish |
| Mark in the header | Inverted field in place of the bar; a 3px line under the pointer; at once after a click the part has to be marked, the field is read after the blink |
| Links to the portfolio | Two, header and last line |
| Keyboard and rings, arriving at an entry | Measured in the window, not the document |
| Sideways scrolling | Also inside the window, and at 1920, 1040, 768 too |
| Tap targets | Links hidden at a width are left out |
| Text alternatives | Drawings in the HTML are checked too |
| All | Run with visible scrollbars, because the window's takes 19px |

**New checks**: old colours; window size, centring, 844 by 390, print; anchors with and without scripts; keys, wheel, reload, back, forward; and `scripts/check-motion.mjs`: every picture moves at 1280 and 390, ends exactly as with reduced motion, and each of the ten switches alone. It builds each case into a temporary folder and never touches `motion.ts`. `npm run check` runs both.

| Check | Result |
|---|---|
| Build, type check, `npm run check` | Pass |
| Visible text against the version before, all four pages | Same, plus the header link |
| Planted faults (old colour, 1400 wide, wrong `#top`, broken key) | All reported |
| Four pages at 1280 and 390, light and dark, front page at 1920, by eye | Pass |
| WebKit, the engine of Safari, by a separate script: scrolling, anchors, reload, back, all animations, door, menu, raster | Pass, after one fix: at an address with an anchor a reload went back to the anchor |

Not tested: Firefox (the copy on this Mac does not start: "Could not find profile folder"), Safari itself, a real phone, a screen reader. With scripts off the keys scroll the window only after a click into it.

## Changes, round 9 (`changes-09.md`, 2026-12-26): the second window

Two commits: the window, the checks. On the front page every link to Related work and Essays opens it (`src/scripts/second.ts`). The script makes the window itself, so with scripts off nothing of it is in the page. The limits (1024 wide, 600 high, a real pointer) stand in that file.

**My choices, and what differs from the sketch**
- The ids of the loaded page become `data-id`, and its jumps get their full address. So no id can exist twice, and a jump opened in a new tab leads to the right page.
- A series in Essays gets the 3px line too, along its whole height. The sketch and the page itself mark only entries of Related work.
- The focus goes to the entry the window opens at (to the content without an anchor), so Tab goes on from there. In the sketch it always went to the content, and Tab started at the top.
- After a second link the focus goes back to that second link, the last place in the text. In the sketch it went to the first one.
- Closed and opened again, the window is where it was left, until a reload (as in the sketch).
- If the browser window gets smaller than the limits while it is open, it closes.
- If loading takes longer than 5 seconds, the page opens instead.
- `all: false` in `motion.ts` switches this window off too, because it says "everything below".
- The Alt key counts as a modifier too. The window is not printed.
- A press on its bar gives it the focus, so the keys scroll it and not the main window.

**Checks**: one existing check changed: "arriving at an entry" opens the address itself, because at 1280 the click now opens the window. New: six for the second window in `scripts/check.mjs`, two for its switch in `scripts/check-motion.mjs`.

| Check | Result |
|---|---|
| Build, type check, both check scripts | Pass |
| Planted faults (5px steps, a jump on closing, Cmd ignored) | All reported |
| Planted fault: ids kept | Not reported: no id of the two pages equals one of the front page today |
| 1280 by 800, light and dark, at an entry, a series and without an anchor, by eye against the sketch | Pass |
| WebKit, the engine of Safari, by a separate script: opening, keys, moving, smaller browser window, closing | Pass |

Not tested: Firefox, Safari itself, a real touch device (only emulated), a screen reader.

## Changes, round 10 (`changes-10.md`, 2026-12-26): stronger contrast

Colours of text and lines only. Running text, descriptions, pixel labels, tags and the words in the strip of counts stand in ink; the quiet green and the hairlines are darker (`tokens.css`). The second window takes the same styles.

**Where the file was open**
- The part numbers of essays ("1", "Part I") are in the pixel font but not `.px`: they stay quiet, because they stand beside the title.
- "in your words" and "I took that as" in claim 4 stay quiet: they stand beside what is said.
- The line above "Back to the top" keeps the old quiet `#45564D`, written into `site.css`: the footer stays as it is.

**Checks**: the contrast check asks 8 to 1 of quiet text; new: ink and quiet by colour, on all four pages, light and dark. Build and `npm run check` pass. Four pages at 1280 and 390 and the second window at 1280 (it does not open below 1024), light and dark, by eye: pass.

Not tested: Firefox, Safari, a real phone or screen.

## Changes, round 11 (2026-12-26): before the new look goes live

1. Thumbnail of Probe 1 in the two colours of the site. This replaces the exception for this file in `changes-08.md` and `changes-10.md`; it is gone from `check.mjs` too.
2. Share picture: `share-neu-1200x630.png`, unchanged, under the old name. Soft letter edges and grey-green dots are on purpose. Its check now asks for 1200 by 630 and no #111, no #fff; the two icons still have to be exactly two colours.
3. `404.astro` builds `dist/404.html`, with `noindex`, no canonical and no `og:url`.

**Where it was open**
- The thumbnail carries C2PA provenance data (`c2pa:manifest`). It is left in place; after the recolour its signature very likely no longer matches (not verified).
- The 404 head has no "← Front page" link above the heading: the button does that.
- `astro preview` shows its own notice for a wrong address with no slash and no file extension. GitHub Pages does not, so the check uses `/no-such-page/` and `/no/such/page.html`.

**Checks**: the 404 page joins contrast, tones, widths, light and dark, the switch, keyboard and links; new: no page links to it, and wrong addresses one and three levels deep show it with styles and fonts. Build and `npm run check` pass. Lab part and 404 page at 1280 and 390, light and dark, and the share picture, by eye: pass.

Not tested: GitHub Pages itself, Firefox, Safari, a real phone.

After round 11 (2026-12-26): on a tall screen the footer of the 404 page now sits at the bottom of the window (a 320px strip stood below it at 1440 by 1100); new check at 1440 by 1100 and 1920 by 1200.

## For Felix, by hand

1. Look at the points for Safari, Firefox and the phone in the reports of rounds 8 and 9, then push.
2. Paste the address into a messenger after the push and look at the new share picture. Services keep the old one for a while.
3. Try the Open Library links again in a day or two, then put the two back or choose other addresses.
4. Have the imprint text checked if you want legal certainty. It is used as given.

## Changes, round 12 (2026-12-27): copy

- The copy changes Felix approved, on the front page, Related work (page and three sentences in the data) and the imprint. The data file now differs from the handoff's in those three sentences.
- The line beside "Read the first essay" and the fourth count both follow `builds` in `index.astro`. It is typed as `number`: without that the type check stops the build at 2.
- **Checks.** Build and `npm run check` pass, no check quoted an old sentence. With `builds` at 2 for a moment the line and the count read right. Front page at 1280 and 390, light and dark, by eye; at 1280 the line stands beside the button on one line, at 390 it takes two lines below it.

## Changes, round 13 (2026-12-27): claims, essays and the Lab linked

- Claims: "Explored in N essays" under each, "Tried in Probe 1" under 2 and 4. Two corrections (claim 2's evidence line; Mankoff et al. in place of Kerly and Bull on claim 4).
- Which essays explore which claim: `claims` and `on` in `essays.json`, `series` in `claims.ts` for claim 5. `tried` there serves both the claim line and the Lab line. The build stops on a claim that does not exist and on a claim without an essay.
- Series and essay rows are built like a Related work entry. Claim links in the second window close it and go to the claim. No arrow on links inside a line.
- The adventure games essays are marked for `/essays/#adventure-games` whoever leads there to the Essays page itself: the address cannot tell claim 5 from the series row. In the second window the series row still marks the series.
- **Checks.** `.series` is now its title link; the ring is read from the title's cover; a claim link expects exactly its essays marked, the first at the top and focused; new: Essays page marking and a claim link from the window. Build and `npm run check` pass, both build stops tried by hand. Front page and Essays page at 1280 and 390, light and dark, by eye; every new link clicked at both widths. Not tested: Firefox, Safari, a real phone.

## Changes, round 14 (2026-12-27): the first essay links to the theory

- "Sets out all five claims" on the front page, with "all five claims" leading to `#theory`; the same line, new, on the "Start here" card of the Essays page. The number is `claims.length` as a word (`allClaims` in `claims.ts`); the build stops if it has no word (two to ten).
- Both cards are built like the series and essay rows: the title is the link and covers the card, the claim link lies above it. In the second window the existing rule for claim links closes it; `second.ts` is unchanged.
- **Checks.** The two ring lookups in `check.mjs` also name the card titles. Build and `npm run check` pass. Both cards at 1280 and 390, light and dark, by eye; the claim link clicked on both pages and in the second window, and the card beside it, opens the essay in a new tab. Not tested: Firefox, Safari, a real phone.

## Changes, round 15 (2026-12-29): Probe 1 text, series lines on Essays, drawings on the switch

- Probe 1: a second, small paragraph on the two fixed directions.
- A series header on the Essays page says what the series works on, where no essay in it has `on`. The line is `SeriesLine.astro`, used by the front page too. Its links are as high to tap as the other claim links and the header line keeps its height; the rows on the front page are as before.
- The switch shows a moon or a sun (`Icon.astro`), with `title` "Dark" or "Light". The rule that held the width of the longer word is gone; the pointer gets a 3px line at the lower edge.
- **Checks.** The switch check reads which drawing is visible, the tooltip and that no word is left. Build and `npm run check` pass. Lab part, both series headers and the header row at 1280 and 390, light and dark, by eye; both new links clicked on the Essays page at both widths and in the second window at 1280. Not tested: Firefox, Safari, a real phone, a screen reader.

## Changes, round 16 (2026-12-30): proofreading

- Claim 5 is called "Games have moved the translating before"; its id stays `games`.
- Each claim heading starts with "Claim n: " for screen readers only, since links speak of "claim 4". The visible number is as it was.
- "Works toward"; "One genre per essay"; a new intro on the Essays page (also its description); the sentence on GitHub's logs in the imprint.
- Curly quotation marks and apostrophes in all text a visitor can read. In the data that is `group`, `name` and `sentence`; ids, `who`, `sources`, `long_name` (not shown) and code keep straight ones.
- Related work: a new `sentence` for all 55 entries. The one for `learned-idioms` reads as before. The data file now differs from the handoff's in every sentence.
- **Checks.** Build and `npm run check` pass, no check quoted an old wording. A one-off search of the five built pages (text, `alt`, `title`, `aria-label`, `meta`) found no straight quote or apostrophe. Claim 5 at 1280 and 390, light and dark, and Related work at both widths in part of each version, by eye. Not tested: Firefox, Safari, a real phone, a screen reader.
