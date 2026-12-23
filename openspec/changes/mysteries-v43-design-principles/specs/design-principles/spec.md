# design-principles

## ADDED Requirements

### Requirement: Page rhythm and gutters
Page sections SHALL use the homepage rhythm: vertical section padding `clamp(72px, 9vw, 120px)` on desktop and `clamp(56px, 10vw, 80px)` on mobile (≤760px), equal top and bottom. The hero SHALL sit 26px below the header at its top edge so the breadcrumb lands in the homepage position, left-aligned (Home › page). Page horizontal padding SHALL be `0 24px` from header to footer; content wraps in `.wrap` at `max-width: 1120px`; body paragraphs span the full wrap width equally on both sides.

#### Scenario: Comparing section spacing
- **WHEN** a page built to this spec is measured at 1440px and 390px wide
- **THEN** each section's top and bottom padding are equal and match the clamp above, and the hero's top padding is 26px

### Requirement: Typography and colour scale
The type scale SHALL be: page H1 `clamp(32px, 6vw, 58px)` weight 700, centred; section H2 `clamp(27px, 5vw, 56px)` weight 700; article-style section subtitles use `clamp(24px, 4vw, 34px)` left-aligned; body text 17px/1.65. Text colour SHALL be ink `#1d1d1f`; burgundy `#8b071c` is the sole accent colour (links, core chart fill, CTA panels, dotted term underlines). No second accent colour is introduced.

#### Scenario: Reading a page and its accents
- **WHEN** a reader scans any page built to this spec
- **THEN** headings and body match the scale above and every accent element is the one burgundy

### Requirement: Section backgrounds
Adjacent sections SHALL be clearly distinguishable yet harmonious: flat modern desaturated neutrals differing by lightness and temperature only (mockup v43 palette as the worked example: `#fbfbfd`, `#e9ebef`, `#f4f0e9`, `#e8e3df`, `#f0f1f3`). Section boundaries SHALL be by background colour only — no border lines, rules, or dividers between sections; transitions between adjacent tones stay smooth.

#### Scenario: Section boundary check
- **WHEN** two adjacent sections are compared visually
- **THEN** the boundary is legible from the colour change alone and no border or divider line is drawn

### Requirement: Image popovers
An illustrative image carries a title-only caption on the image (serif title, bottom of the image); its details live in a white "IMAGE DETAILS" card popover placed BELOW the image with a 12px gap, shown on hover, keyboard focus and touch (tap/focus). The card carries title, description and the sourced credit line verbatim. A broken or missing image or popover SHALL NEVER be "fixed" by deleting it: keep the figure and its popover, and flag the asset as unverified until a real hosted image exists.

#### Scenario: Inspecting an image's provenance
- **WHEN** a reader hovers, focuses or taps a figure
- **THEN** the IMAGE DETAILS card appears below the image (never overlapping it) with the title, description and source line

#### Scenario: Asset not yet hosted
- **WHEN** an approved mockup image has no existing repo/R2 URL
- **THEN** the figure and popover remain with the mockup's honest source note and the item is reported unverified — no invented credit and no hotlinked URL

### Requirement: Term and place popovers
Explanatory terms and places SHALL be marked with a dotted burgundy underline at their FIRST occurrence in a page only; later occurrences are plain text. Activating one (hover/focus/touch) shows a white "TERM"/"PLACE" card below the term with the sourced definition text. Popover content SHALL be sourced and verbatim; credits are never invented; popovers SHALL never overflow the viewport.

#### Scenario: Repeated term
- **WHEN** a term that already appeared earlier on the page occurs again
- **THEN** it renders as plain text with no underline and no popover

### Requirement: Cards and calls to action
Card components (tiles, tool cards, report cards) SHALL be whole-clickable — the anchor wraps the entire card, not just its button. Every button and section SHALL justify itself in the content: no decorative or redundant CTAs, no clutter. Editorial image cards use a glass eyebrow pill, serif title, and a single cream pill CTA.

#### Scenario: Clicking a card anywhere
- **WHEN** a reader clicks anywhere on a card, including its title, image or CTA pill
- **THEN** the card's single destination opens

### Requirement: Minimal charts
Charts SHALL carry only a title, a legend, and the data columns/bars themselves — no decorative divider text or chrome. Each column shows name and value in a hover/focus popover; columns are keyboard focusable with per-column aria labels, and the chart summary is exposed to assistive technology. Core data uses the burgundy accent; other data uses neutral grey. Popovers SHALL stay inside the viewport at every width.

#### Scenario: Reading a value off the chart
- **WHEN** a reader hovers or focuses a chart column
- **THEN** a small white card shows that column's name and value only

### Requirement: On-this-page navigation
The in-page contents block SHALL use the Learning "IN THIS ARTICLE" `.toc` component style exactly (same markup and shared styles), titled "ON THIS PAGE", with its link list centred. Anchor links point at the page's own section ids.

#### Scenario: Jumping to a section
- **WHEN** a reader activates a contents link
- **THEN** the page scrolls to that section (with scroll-margin so the sticky header does not cover it)

### Requirement: Content provenance — principles, not structure-copying
Pages SHALL be built around their own content: approved content, names and data are reproduced verbatim from the approved mockup/source; names are never inferred (for example a person known only by given name keeps only that given name), and nothing is invented — no fabricated surnames, sources, licences, credits, links, or report text. Design principles transfer between pages; page structure and wording do not. Download links marked placeholder ("#") stay "#" unless the repository already has a real route for that exact item; any deviation is reported explicitly.

#### Scenario: Unknown surname
- **WHEN** the source content gives a person only a given name
- **THEN** the rendered name is that given name alone

#### Scenario: Placeholder download link
- **WHEN** a report's mockup download link is "#"
- **THEN** the shipped link stays "#" unless a real repository route for that exact report exists, and any change is listed in the delivery report

### Requirement: Images are real hosted assets
Shipped pages SHALL reference images only as real https URLs from the project's media host (public-media.essexfr.org) or URLs already present in repository data. No base64, data-URI or inline-embedded images ship in the repository, and no random web URL is hotlinked.

#### Scenario: Image audit
- **WHEN** the built pages and repository sources are scanned for `data:image/`
- **THEN** no occurrences are found and every image `src` is an https URL from the allowed set

### Requirement: CUA Driver visual verification
Every visual fix SHALL be verified with CUA Driver in Safari (muse-agent account, Safari only) against the approved mockup before it is sent to Michael: open the built site on a fresh port (never a stale dev server), screenshot each section top-to-bottom, and exercise hover/focus of one chart column, one image popover, one term popover and the card links. Playwright desktop/tablet/mobile screenshots and axe runs are additional evidence, never a substitute. If CUA verification cannot run, the delivery SHALL say so explicitly and mark visual verification accordingly — a CUA PASS is never claimed without it.

#### Scenario: Visual fix delivered
- **WHEN** a visual change is proposed for delivery
- **THEN** CUA Safari screenshots of the affected sections (cua- prefixed, saved as evidence) accompany it, and any unverified area is stated

### Requirement: Mockup production lessons
Mockups SHALL be a standalone HTML file whose visible content does not depend on a CDN or JavaScript (images embedded or inlined), each revision gets a NEW filename so preview caches cannot serve a stale revision, and the author self-checks screenshots at desktop/tablet/mobile widths before delivery, stating what was not visually verified.

#### Scenario: Revising a mockup
- **WHEN** a mockup is revised after review
- **THEN** the revision is saved under a new filename and self-checked with desktop/tablet/mobile screenshots before it is sent
