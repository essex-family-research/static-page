import { test, expect, type Page, type Locator } from '@playwright/test'

// GLOSSARY term popovers (approved mockup v5): first occurrence of each
// defined term in the article body gets a dotted burgundy underline plus a
// card below it — open on hover (desktop) or by toggling .open on
// tap/click — while later repeats stay plain text. Term data lives in
// src/data/learning/glossary.json; only Catholic History in Essex has
// approved content so far (the other 20 Learning articles are pending
// editorial sourcing — the mechanism renders nothing without data).

const PATH = '/learning/catholic-history/'

const TERMS = [
  {
    term: 'Act of Uniformity',
    definition:
      'The 1559 law that made the Book of Common Prayer compulsory in every parish church and required everyone to attend church on Sundays, with fines for absence.',
    url: 'https://www.parliament.uk',
  },
  {
    term: 'Quarter Sessions',
    definition:
      'County courts held four times a year, where local magistrates handled minor offences and county business, including fines on people who failed to attend the Anglican church.',
    url: 'https://www.nationalarchives.gov.uk',
  },
  {
    term: 'recusancy',
    definition:
      'Refusing to attend Church of England services at the parish church. After 1581 it was an indictable offence, punished with fines recorded at the Exchequer.',
    url: 'https://www.nationalarchives.gov.uk',
  },
  {
    term: 'Emancipation Act',
    definition:
      'The Roman Catholic Relief Act 1829, which removed most legal restrictions on Catholics and allowed them to sit in Parliament and hold most public offices.',
    url: 'https://www.legislation.gov.uk',
  },
] as const

const BURGUNDY = 'rgb(109, 18, 32)' // #6d1220

const wrapperFor = (page: Page, term: string): Locator =>
  page.locator('.article-body .gloss-term', { hasText: term })

test('first occurrence only: four glossary terms wrapped; the later Quarter Sessions is plain', async ({ page }) => {
  await page.goto(PATH)
  const terms = page.locator('.article-body .gloss-term')
  await expect(terms).toHaveCount(4)
  await expect(page.locator('.article-body .gloss-pop')).toHaveCount(4)
  for (const t of TERMS) await expect(wrapperFor(page, t.term)).toHaveCount(1)
  // popovers render in article order
  await expect(page.locator('.gloss-pop-title')).toHaveText(TERMS.map((t) => t.term))
  // "Quarter Sessions" occurs twice in the body; both textual occurrences
  // survive, but only the first one is wrapped (the popover text interrupts
  // the sentence around it, so match up to the term, never through a card)
  const bodyText = (await page.locator('.article-body').allInnerTexts()).join(' ')
  expect(bodyText).toContain('During the 15 years after 1620, Quarter Sessions')
  expect(bodyText).toContain('are found in Quarter Sessions, land and tax records')
  const repeat = page.locator('.article-body p', { hasText: 'are found in Quarter Sessions' })
  await expect(repeat).toHaveCount(1)
  // that paragraph wraps "recusancy" (its first occurrence) but the later
  // "Quarter Sessions" sentence stays bare text — no underline, no card
  await expect(repeat.locator('.gloss-term', { hasText: 'Quarter Sessions' })).toHaveCount(0)
  await expect(repeat.locator('.gloss-term-text', { hasText: 'Quarter Sessions' })).toHaveCount(0)
  await expect(repeat.locator('a', { hasText: 'Quarter Sessions' })).toHaveCount(0)
  // without per-article data the mechanism renders nothing (other 20 articles)
  await page.goto('/learning/dissenting-voices/')
  await expect(page.locator('.gloss-term')).toHaveCount(0)
  await expect(page.locator('.gloss-pop')).toHaveCount(0)
})

test('at rest: dotted burgundy underline, card hidden below the term (opacity/transform/pointer-events)', async ({ page }) => {
  await page.goto(PATH)
  await page.mouse.move(5, 5)
  const terms = page.locator('.article-body .gloss-term')
  await expect(terms).toHaveCount(4)
  for (let i = 0; i < 4; i++) {
    const term = terms.nth(i)
    const text = term.locator('.gloss-term-text')
    await expect(text).toHaveCSS('border-bottom-width', '2px')
    await expect(text).toHaveCSS('border-bottom-style', 'dotted')
    await expect(text).toHaveCSS('border-bottom-color', BURGUNDY)
    await expect(text).toHaveCSS('cursor', 'help')
    const pop = term.locator('.gloss-pop')
    await expect(pop).toHaveCSS('opacity', '0')
    await expect(pop).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 6)')
    await expect(pop).toHaveCSS('pointer-events', 'none')
    await expect(pop).toHaveCSS('position', 'absolute')
  }
  // card geometry: 430px desktop, 82vw cap on phones; white, 14px radius,
  // mockup shadow, 20px 22px padding, z-index 27, .22s transition
  const pop = page.locator('.article-body .gloss-pop').first()
  await expect(pop).toHaveCSS('border-radius', '14px')
  await expect(pop).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await expect(pop).toHaveCSS('padding', '20px 22px')
  await expect(pop).toHaveCSS('z-index', '27')
  await expect(pop).toHaveCSS('transition-duration', '0.22s, 0.22s')
  const geometry = await pop.evaluate((el) => {
    const cs = getComputedStyle(el)
    return { width: parseFloat(cs.width), shadow: cs.boxShadow }
  })
  const vw = await page.evaluate(() => window.innerWidth)
  expect(Math.abs(geometry.width - Math.min(430, vw * 0.82))).toBeLessThan(1)
  expect(geometry.shadow).toMatch(/0\.22|22%/)
  // the card sits BELOW its term (top: calc(100% + 8px))
  const termBox = (await page.locator('.article-body .gloss-term').first().boundingBox())!
  const popBox = (await pop.boundingBox())!
  expect(popBox.y).toBeGreaterThanOrEqual(termBox.y + termBox.height + 6)
})

test('hover opens the GLOSSARY card with label, definition and Read more for all 4 terms', async ({ page }) => {
  await page.goto(PATH)
  for (const t of TERMS) {
    const term = wrapperFor(page, t.term)
    const text = term.locator('.gloss-term-text')
    const pop = term.locator('.gloss-pop')
    // hidden without hover
    await expect(pop).toHaveCSS('opacity', '0')
    await text.hover()
    await expect(pop).toHaveCSS('opacity', '1')
    await expect(pop).toHaveCSS('pointer-events', 'auto')
    await expect(pop).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)')
    // anatomy: GLOSSARY label / term name / approved definition / Read more
    const label = pop.locator('.gloss-pop-label')
    await expect(label).toHaveText('GLOSSARY')
    await expect(label).toHaveCSS('font-size', '12px')
    await expect(label).toHaveCSS('font-weight', '700')
    await expect(label).toHaveCSS('letter-spacing', '1.44px')
    await expect(label).toHaveCSS('color', BURGUNDY)
    await expect(pop.locator('.gloss-pop-title')).toHaveText(t.term)
    await expect(pop.locator('.gloss-pop-title')).toHaveCSS('font-size', '21px')
    await expect(pop.locator('.gloss-pop-title')).toHaveCSS('font-weight', '600')
    const def = pop.locator('.gloss-pop-def')
    await expect(def).toHaveText(t.definition)
    await expect(def).toHaveCSS('font-size', '15.5px')
    const ratio = await def.evaluate((el) => {
      const cs = getComputedStyle(el)
      return parseFloat(cs.lineHeight) / parseFloat(cs.fontSize)
    })
    expect(Math.abs(ratio - 1.55)).toBeLessThan(0.01)
    const more = pop.locator('.gloss-pop-more')
    await expect(more).toHaveText('Read more →')
    await expect(more).toHaveAttribute('href', t.url)
    await expect(more).toHaveAttribute('target', '_blank')
    await expect(more).toHaveAttribute('rel', 'noopener')
    await expect(more).toHaveCSS('color', BURGUNDY)
    await expect(more).toHaveCSS('font-weight', '600')
    await expect(more).toHaveCSS('font-style', 'italic')
    await expect(more).toHaveCSS('text-decoration-line', 'underline')
    // mouse-leave closes it (the .22s fade)
    await page.mouse.move(5, 5)
    await expect(pop).toHaveCSS('opacity', '0', { timeout: 2500 })
  }
})

test('click toggles .open; the card below shows, and its own Read more link never toggles it closed', async ({ page }) => {
  await page.goto(PATH)
  const term = wrapperFor(page, 'Act of Uniformity')
  const text = term.locator('.gloss-term-text')
  const pop = term.locator('.gloss-pop')
  await text.scrollIntoViewIfNeeded()
  // first click toggles the .open class on (visible below the hover rule too)
  await text.click()
  await expect(term).toHaveClass(/open/)
  await expect(pop).toHaveCSS('opacity', '1')
  await expect(pop).toHaveCSS('pointer-events', 'auto')
  // second click toggles it back off
  await text.click()
  await expect(term).not.toHaveClass(/open/)
  // reopen, then activate the card's own link: the card must stay open
  await text.click()
  await expect(term).toHaveClass(/open/)
  await pop.locator('.gloss-pop-more').evaluate((link) => {
    link.addEventListener('click', (e) => e.preventDefault(), { once: true })
  })
  await pop.locator('.gloss-pop-more').click()
  await expect(term).toHaveClass(/open/)
  await expect(pop).toHaveCSS('opacity', '1')
  expect(page.url()).toContain('/learning/catholic-history/')
  // Escape clears every open term; move the pointer off it so the CSS :hover
  // rule releases the card (pointer-events: none again) before the next click
  await page.keyboard.press('Escape')
  await expect(term).not.toHaveClass(/open/)
  await page.mouse.move(5, 5)
  await expect(pop).toHaveCSS('opacity', '0', { timeout: 2500 })
  // clicking another term closes this one (outside-click behaviour): open
  // Quarter Sessions while nothing else is showing (its card would sit over
  // the Act of Uniformity term below), then click Act of Uniformity
  const other = wrapperFor(page, 'Quarter Sessions')
  await other.locator('.gloss-term-text').click()
  await expect(other).toHaveClass(/open/)
  await expect(term).not.toHaveClass(/open/)
  await text.click()
  await expect(term).toHaveClass(/open/)
  await expect(other).not.toHaveClass(/open/)
  await page.keyboard.press('Escape')
  await expect(term).not.toHaveClass(/open/)
})

test.describe('coarse pointer (touch) glossary behaviour', () => {
  test.use({ hasTouch: true })
  test('tap toggles .open and shows the card; tapping the term again closes it', async ({ page, hasTouch }) => {
    test.skip(!hasTouch || (page.viewportSize()?.width ?? 1280) > 760, 'phone touch viewport only')
    await page.goto(PATH)
    const term = wrapperFor(page, 'recusancy')
    const text = term.locator('.gloss-term-text')
    const pop = term.locator('.gloss-pop')
    await text.scrollIntoViewIfNeeded()
    await expect(pop).toHaveCSS('opacity', '0')
    const box = (await text.boundingBox())!
    // first tap: .open toggles on and the card is visible below the term
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
    await expect(term).toHaveClass(/open/)
    await expect(pop).toHaveCSS('opacity', '1')
    const termBox = (await term.boundingBox())!
    const popBox = (await pop.boundingBox())!
    expect(popBox.y).toBeGreaterThanOrEqual(termBox.y + termBox.height + 6)
    // the card's own link must NOT toggle it closed (navigation neutralised
    // for the assertion; the href/target are checked in the hover test)
    await pop.locator('.gloss-pop-more').evaluate((link) => {
      link.addEventListener('click', (e) => e.preventDefault(), { once: true })
    })
    // tap the Read more link itself
    const moreBox = (await pop.locator('.gloss-pop-more').boundingBox())!
    await page.touchscreen.tap(moreBox.x + moreBox.width / 2, moreBox.y + moreBox.height / 2)
    await expect(term).toHaveClass(/open/)
    expect(page.url()).toContain('/learning/catholic-history/')
    // tapping the term again toggles .open back off
    const box2 = (await text.boundingBox())!
    await page.touchscreen.tap(box2.x + box2.width / 2, box2.y + box2.height / 2)
    await expect(term).not.toHaveClass(/open/)
  })
})
