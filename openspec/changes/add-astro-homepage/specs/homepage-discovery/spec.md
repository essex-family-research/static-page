# homepage-discovery

## ADDED Requirements

### Requirement: Homepage renders the approved sections
The Astro Homepage SHALL render, in order: slim menubar (unchanged logo, Maps, Wills, Learning, Mysteries, Blog, Search), hero with the headline "History, sharpened by research.", supporting copy, two links, surname/parish/place search, and a moderate rotating image frame; "Where researchers are looking now." most-viewed Maps/Wills; four tiles (Maps, Wills, Learning, Mysteries); Blog section; About with Map of the Week and Will of the Week; most popular blog topic; most active member profiles; Call to Action; Contact; footer. Sections SHALL be visually separated by alternating backgrounds or dividers.

#### Scenario: Visitor opens the preview homepage
- **WHEN** a visitor loads the preview homepage on desktop or mobile
- **THEN** all sections render in the approved order without layout breakage, and menubar/tile links point at the correct existing routes

#### Scenario: Dynamic section has no data
- **WHEN** the aggregate API returns an empty or null dynamic section (for example no consented active members)
- **THEN** that section is hidden or shows its designed empty state, and the rest of the homepage renders normally

### Requirement: Logo integrity and placement
The homepage SHALL use the existing `logo-wood.svg` unchanged (no redraw, recolor, or reshape), only in the header/menubar and footer. The hero SHALL NOT contain the logo.

#### Scenario: Logo check
- **WHEN** the rendered homepage is compared with the source logo asset
- **THEN** the logo matches the original file and appears exactly in header and footer

### Requirement: Hero image frame
The hero SHALL show a rotating frame of existing site images served via R2, moderately sized (not full-page), crossfading with a slow zoom, with captions/indicators, a visible keyboard-focusable pause/play control with an accessible label, a fixed aspect ratio that causes no layout shift, and a configuration-driven image list. Under `prefers-reduced-motion`, the hero SHALL be static.

#### Scenario: Reduced motion visitor
- **WHEN** a visitor with `prefers-reduced-motion` loads the homepage
- **THEN** the hero shows a single static image and no title or section animation runs

### Requirement: Per-section title motion
Each large section title SHALL have a distinct per-character entrance animation in solid black text (white only on the dark Call to Action section), replaying when the title enters the viewport. Content SHALL remain visible if JavaScript or animation is unavailable; animation SHALL never leave a title hidden.

#### Scenario: Scrolling through sections
- **WHEN** a visitor scrolls so each section title enters the viewport
- **THEN** each title animates in with its own per-character effect and ends fully visible in black

#### Scenario: JavaScript disabled
- **WHEN** the homepage loads without JavaScript
- **THEN** every title and section is fully visible and readable

### Requirement: Search entry
Hero search SHALL accept a surname, parish, or place and submit to the existing Hetzner search route with the query preserved.

#### Scenario: Visitor searches a surname
- **WHEN** a visitor enters a surname in the hero search and submits
- **THEN** they land on the existing search results for that query

### Requirement: Preview indexing safety
The preview deployment SHALL sit behind Cloudflare Access or equivalent authentication and SHALL be `noindex` via meta tag, `X-Robots-Tag` header, and robots rules, with canonical pointing at the production homepage. Production routing, canonical, and sitemap SHALL NOT change in this change.

#### Scenario: Crawler visits preview
- **WHEN** a search crawler fetches the preview homepage
- **THEN** it receives noindex directives and the production canonical URL

### Requirement: Accessibility and performance gates
The homepage SHALL meet WCAG 2.2 AA for semantics, keyboard use, visible focus, labels, and contrast, and SHALL pass the agreed Lighthouse/performance thresholds on a production build before the change is marked complete. Local results SHALL be recorded separately from preview/staging validation.

#### Scenario: Keyboard-only visitor
- **WHEN** a visitor navigates the homepage by keyboard
- **THEN** every interactive element is reachable in a logical order with a visible focus indicator
