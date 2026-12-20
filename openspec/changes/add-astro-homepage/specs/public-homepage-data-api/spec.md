# public-homepage-data-api

## ADDED Requirements

### Requirement: Public aggregate endpoint
The Hetzner application SHALL expose one public, read-only GET endpoint returning the homepage aggregate: `schemaVersion`, `generatedAt`, `stale`, `mostViewedMaps`, `mostViewedWills`, `mapOfWeek`, `willOfWeek`, `popularBlogTopic`, and `activeMembers`. Each item SHALL include its canonical URL, title, and image/alt where applicable. The endpoint SHALL NOT return member-only, draft, or otherwise non-public data.

#### Scenario: Astro homepage fetches aggregates
- **WHEN** the Astro homepage requests the aggregate endpoint
- **THEN** it receives schema-valid JSON with a generation timestamp and only public data

### Requirement: Most-viewed window
Most-viewed Maps and Wills SHALL both use the same trailing 30-day window from ViewStats data, ranked by recorded views, with ties broken deterministically.

#### Scenario: Ranking check
- **WHEN** the endpoint computes most-viewed Maps/Wills
- **THEN** both lists cover exactly the last 30 days and match the underlying ViewStats counts

### Requirement: Weekly picks, popular topic, active members
Map of the Week, Will of the Week, most popular blog topic, and most active members SHALL be nullable/empty until their definitions are confirmed with Michael. `activeMembers` SHALL include only members with explicit consent for public display; without consent data it SHALL be empty. The API SHALL NOT fabricate values for unconfirmed metrics.

#### Scenario: No consent data yet
- **WHEN** no member has recorded public-display consent
- **THEN** `activeMembers` is empty and the homepage hides that section

### Requirement: Caching and stale fallback
Responses SHALL be cacheable at the edge with a TTL and `stale-while-revalidate`. If aggregation fails, the endpoint or the Astro layer SHALL serve the last-good snapshot marked `stale: true` rather than erroring the homepage. Freshness age SHALL be observable from `generatedAt`.

#### Scenario: Hetzner aggregation failure
- **WHEN** aggregate computation fails after a successful snapshot exists
- **THEN** the homepage still renders with the last-good data and the response indicates staleness

### Requirement: Contract stability
The contract SHALL be framework-independent (no Hono or Astro-specific types leak into it) and versioned via `schemaVersion`; breaking changes require a new schema version and a coordinated Astro update.

#### Scenario: Unknown schema version
- **WHEN** the Astro homepage receives a `schemaVersion` it does not support
- **THEN** it falls back to the last-good snapshot instead of rendering malformed sections

### Requirement: CORS and endpoint protection
The endpoint SHALL allow cross-origin GET only from the allowlisted preview origin, without credentials or cookies, and SHALL be rate-limited or served cache-only. Payloads SHALL contain only public URLs, titles, and images.

#### Scenario: Disallowed origin
- **WHEN** a browser origin outside the allowlist requests the endpoint
- **THEN** no CORS allowance is granted

### Requirement: Snapshot ownership and priority
Hetzner SHALL store and serve its last-good snapshot with `stale: true` on aggregation failure; the Astro layer SHALL keep its own last-good snapshot for total Hetzner outages. Priority SHALL be fresh > Hetzner stale > Astro snapshot > hidden dynamic sections, with a maximum stale age after which dynamic sections hide.

#### Scenario: Total Hetzner outage
- **WHEN** Hetzner is unreachable and an Astro snapshot exists within the maximum stale age
- **THEN** the homepage renders dynamic sections from the Astro snapshot
