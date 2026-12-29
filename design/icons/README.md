# RankRecs icons

Scripts that generate the app icons as SVG. They are not part of the app build.

| Icon | Output | Script |
|---|---|---|
| Minimal, three R's (current favicon) | `client/public/favicon.svg` | `minimal/build.cjs` |
| Trophy | `client/public/favicon-trophy.svg` | `trophy/build.cjs` |

To swap icons, point `href` in `client/index.html` at the other file.

## Regenerate

```sh
cd design/icons
npm install
npm run minimal   # writes client/public/favicon.svg
npm run trophy    # writes client/public/favicon-trophy.svg
```

## How they work

- **Font:** the R comes from Anton (`@fontsource/anton@4`, which still ships `.woff`), read with opentype.js and stretched sideways so the letter group is as wide as it is tall.
- **Minimal:** three R's stacked left to right: white on top, one in the tile color, and blue at the bottom. The tile-colored one is placed 30% of the way to the blue. The white R's hole and leg gap are filled with the tile color so no blue shows through.
- **Trophy:** the R's form the cup. Corners are rounded and shapes combined with clipper-lib polygon offsets.
  - The cup outline is clipped with a small radius at the top and a big sweep at the bottom.
  - The gap between the R's matches the gap between the white R's legs.
  - An outline in the tile color cuts the handles and stem off evenly.

Tuning: `trophy/build.cjs` reads `R_OUT`, `R_IN`, `HALO`, `GAP`, `HANDLE`, `CUP_TOP`, `CUP_BOT`, `R_VIS` and `DY` (the downward shift, 2.25) from the environment. `minimal/build.cjs` reads `NUDGE`.

## Checking a render

Render a preview with headless Edge or Chrome, for example:

```sh
msedge --headless --screenshot=out.png --window-size=640,640 file:///path/to/preview.html
```

Then `node px.cjs out.png 145 300` prints the color runs along those pixel rows. That is how the handle gaps were checked to be equal.

## Attempts

`*/attempts/` keeps the earlier versions in order, as a record of how each icon got where it is. Some take different arguments, and the font sample scripts in `minimal/attempts/02-04` need more `@fontsource` packages than `package.json` installs.

- `minimal/attempts`:
  - 01 was a first overlap test.
  - 02 to 04 compare blocky fonts.
  - 05 and 06 introduce the three layers.
  - 07 and 08 stretch the letters and nudge them right.
- `trophy/attempts`:
  - 01 added handles and a base.
  - 02 added rounded corners and the outline.
  - 03 made the letters the cup.
  - 04 added sharp corners and a wider gap.
  - 05 evened the outline.
  - 06 cut the handles straight.
