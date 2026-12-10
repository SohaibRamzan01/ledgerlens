# Lab Kit design system

The user's brief fixes the dark visual direction and page structure. The Echo page combines a short introduction with a usable automation demo; interaction clarity takes precedence over decoration.

## Tokens

`app/globals.css` holds one overrideable `:root` block. Background is cool near-black, cards are one step lighter, borders use low alpha and `--brand` is violet. All shared component colours resolve through tokens. `--ok`, `--warn`, `--bad` and `--info` accompany icons and text labels.

Inter Variable is the interface and heading face. JetBrains Mono Variable is reserved for JSON and measurements. Fonts ship from installed Fontsource packages.

## Layout and components

Sections cap at 1200px with 20px mobile / 40px desktop gutters and 64px / 100px vertical spacing. The header is sticky with a translucent background and blur. The hero has a right-side input/output preview at desktop widths and stacks on mobile. The demo groups input, pipeline and result into a bordered workspace. Sample choices use native radios. The pipeline becomes vertical below 640px. Before/after panels stack below 768px.

Controls have at least 44px touch targets and visible focus. Results use polite live regions. A labelled Sheet exposes selectable JSON and a copy action. Empty, running, success, offline and error states use explicit language.

## Motion

Shared ease is `cubic-bezier(0.2,0,0,1)` with 120/240/400ms duration tokens. The pipeline fills connectors with transform/opacity; activity icons rotate and pulse. Word reveal is about 30ms per word. Reduced motion disables animation and sample delays. Sample replay lasts 2.5–6 seconds without changing displayed source timings.
