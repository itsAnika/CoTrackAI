# coTrack AI: UI style guide

How every page in `client/` should look and behave. Use the shared pieces below instead of writing new styles, so all pages feel like one app.

All code lives in `client/src/`. Paths below are relative to that folder.

---

## 1. Colours

Colours are defined once in `index.css` (the `@theme` block) and used as Tailwind classes, e.g. `bg-forest`, `text-muted`, `border-line`.
Never type a hex code in a page: dark mode only works if you use these names.

| Name | Light | Use it for | Example class |
|---|---|---|---|
| `ink` | #1f2d27 | Main text | `text-ink` |
| `ink-2` | #44564d | Secondary text, labels | `text-ink-2` |
| `muted` | #5e6f66 | Small grey text, hints | `text-muted` |
| `line` | #e3e9e4 | Borders | `border-line` |
| `canvas` | #fafbf9 | Page background, inputs | `bg-canvas` |
| `surface` | #ffffff | Cards | `bg-surface` |
| `forest` | #3b6b52 | Primary buttons, links, "good" numbers | `bg-forest`, `text-forest` |
| `forest-deep` | #2c5240 | Button hover, strong green text | `hover:bg-forest-deep` |
| `sage-50` / `sage-100` | #eef5f0 / #dcebe2 | Soft green backgrounds | `bg-sage-50` |
| `danger` | #c8634b | Errors, "went up" numbers | `text-danger` |
| `sky-50`, `lav-50`, `cream`, `coral-50` | soft tints | Card and chip backgrounds | `bg-sky-50` |

### One colour per category (always the same)

| Category | Colour | Chart / bar class | Chip tone |
|---|---|---|---|
| Transport | #5b9a78 (green) | `bg-cat-transport` | `sage` |
| Electricity | #6fafd8 (blue) | `bg-cat-electricity` | `sky` |
| Food | #e2b14f (yellow) | `bg-cat-food` | `cream` |

Use the helpers in `components/app/styles.js` instead of picking by hand:

```jsx
import { CATEGORY_CHIP, CAT_BG } from '../../components/app/styles'

<Chip tone={CATEGORY_CHIP[row.category]}>{app.categories[row.category]}</Chip>
<Bar pct={40} color={CAT_BG.food} />
```

### Dark mode
`index.css` has a second set of the same names under `:root[data-theme="dark"]`. Because pages use names, not hex codes, dark mode works automatically. The sun/moon button (`ThemeToggle`) switches it.

---

## 2. Text and fonts

| Font | Class | Used for |
|---|---|---|
| Inter (Hind Siliguri for Bangla) | `font-sans` (default) | Body text |
| Plus Jakarta Sans | `font-display` | Headings, big numbers, buttons |

| What | How |
|---|---|
| Page title | `<PageHead title=… lead=… />` (30px, extra bold) |
| Card title | `<CardTitle>` (17px, bold) |
| Small grey line under a title | `<CardSub>` (13.5px, muted) |
| Big number | `<Stat value=… unit="kg CO₂e" />` (26px) |
| Numbers in tables | add `tabular-nums` so digits line up |

Bangla text is a bit taller, so components use the `bn:` prefix (e.g. `bn:leading-[1.35]`). You only need it if you write a new heading style.

---

## 3. Buttons

Use `btn(variant, size)` from `components/app/styles.js`, or `BtnLink` for a button that opens another page.

| Variant | Looks like | Use for |
|---|---|---|
| `primary` | Solid green | The main action: Save, Add activity |
| `soft` | Light green | Second action: Edit, Download |
| `ghost` | Outline only | Cancel, Back |
| `ghostSurface` | Outline on white | Outline button inside a coloured area |

Sizes: `md` (default, 44px tall) and `sm` (36px).

```jsx
import { btn } from '../../components/app/styles'
import { BtnLink } from '../../components/app/ui'

<button type="submit" className={btn('primary')}>Save</button>
<button type="button" className={btn('ghost', 'sm')} onClick={onCancel}>Cancel</button>
<BtnLink to="/transport" variant="soft">Log a trip</BtnLink>
```

Only **one** `primary` button per card. Public pages (Landing, Sign-in) use `buttonClass()` from `components/buttonStyles.js` instead.

---

## 4. Cards and building blocks

All from `components/app/ui.jsx`.

| Component | What it is | Example |
|---|---|---|
| `Card` | White rounded box with a soft shadow. `tone`: `surface`, `sky`, `lav`, `coral`, `sage` | `<Card tone="sage">…</Card>` |
| `CardHead`, `CardTitle`, `CardSub` | Card header row with title and small text | see section 9 |
| `Stat` | Number tile: label, big value, unit, change | `<Stat icon="leaf" label="This month" value="42.1" unit="kg" />` |
| `Chip` | Small coloured pill. `tone`: `sage`, `coral`, `lav`, `sky`, `cream` | `<Chip tone="coral">Spike</Chip>` |
| `List`, `Li`, `LiTitle`, `LiSub`, `LiEnd` + `IconTile` | List rows with an icon | Recent activities |
| `Bar` | Progress bar (0–100) | `<Bar pct={65} />` |
| `Legend` | Colour key for a chart | `<Legend items={CAT_LEGEND} />` |
| `TableWrap`, `Th`, `Td` | Tables (`right`, `num` props for numbers) | Factors table |
| `ResultBox` | Live "≈ X kg CO₂e" result | Activity forms |
| `WeeklyBars`, `Donut` | Charts, from `components/app/charts.jsx` | Dashboard |

---

## 5. Forms

| Piece | Use |
|---|---|
| `Field` | Label + input + hint, linked by `id` |
| `Input` | Text/number input (`num` for numbers) |
| `inputCls` | Same style for a `<select>` or `<textarea>` |
| `FormGrid` | Two columns on wider screens, one on phones |
| `SegGroup` | Big tap-to-select tiles (transport mode, food type) |
| `Tabs` | Pill tabs (Day / Month) |
| `FormActions` | Button row at the bottom, aligned right |

```jsx
<FormGrid>
  <Field id="km" label="Distance" hint="One way, in km">
    <Input id="km" type="number" num min="0" value={km} onChange={(e) => setKm(e.target.value)} />
  </Field>
</FormGrid>
<FormActions>
  <button type="submit" className={btn('primary')}>Save</button>
</FormActions>
```

Rules: every input has a `label`. Show a wrong value with `aria-invalid="true"` (the border turns red) and an error `Notice` under it.

---

## 6. Spacing and screen sizes

| Rule | Value |
|---|---|
| Gap between cards and rows on a page | `gap-4 md:gap-5` (16px, 20px on wider screens) |
| Inside a card | `p-[22px]` (built into `Card`) |
| Card corners | `rounded-[20px]` (built in) |
| Gap inside a grid of cards | `gap-4 md:gap-5`, same as the page |

`AppPage` (in `components/app/AppLayout.jsx`) already puts the gap between everything you place inside it, so do **not** add `mt-…` or `mb-…` between cards.

Screen sizes (`index.css`):

| Prefix | From | Think of it as |
|---|---|---|
| (none) | 0px | Phone |
| `sm:` | 641px | Large phone / small tablet |
| `md:` | 961px | Tablet / small laptop |
| `lg:` | 1181px | Laptop (the illustration moves to the side) |

Start with the phone layout, then add `sm:` / `md:` for more columns, e.g. `grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5`.

---

## 7. Loading, error and empty states

Every page that loads data must handle all three.

```jsx
import { errorText, useApi } from '../../lib/useApi'

const { data, error, loading } = useApi('/activities')

{error && <Notice kind="error">{errorText(error, app)}</Notice>}
{loading && !data && <CardSub>{app.common.loading}</CardSub>}
{data && data.items.length === 0 && <EmptyState />}
```

| State | What to show |
|---|---|
| Loading | Short grey text, or keep the old data visible (`useApi` does this for you) |
| Error | `<Notice kind="error">` with `errorText(error, app)`, so the message is in the user's language |
| Empty (new user) | A friendly card saying what to do next, with a `BtnLink` to the page that adds data |
| Saved | `<Notice kind="ok">` (green) |
| Important message | `<Alert tone="cream" | "coral" icon=… title=…>` |
| Sample data | `<PreviewNotice />` from `components/app/preview.jsx` at the top of a page that still shows sample numbers |

---

## 8. English and Bangla

Never type text straight into a page. Every word comes from the translation files, so the EN / বাংলা switch works.

| File | Holds |
|---|---|
| `i18n/app.js` | Signed-in pages: menu, titles, page text, errors |
| `i18n/preview.js` | Sample-data pages (Forecast, Anomalies…) |
| `i18n/translations.js` | Public pages (Landing, Sign-in) |

Each file has an `en` object and a `bn` object with the **same keys**. To add text, add the key to both:

```js
// i18n/app.js
en: { myPage: { title: 'My page', lead: 'What this page is for.' } }
bn: { myPage: { title: 'আমার পাতা', lead: 'এই পাতাটি কীসের জন্য।' } }
```

Read it in a page:

```jsx
const { t, lang } = usePreferences()
const p = t.app.myPage
<PageHead title={p.title} lead={p.lead} />
```

For numbers, use `num(value, lang, decimals)` from `lib/format.js`, so Bangla shows Bangla digits.

---

## 9. Adding a page (step by step)

1. **Path:** add it to `APP_ROUTES` in `components/app/appRoutes.js`, e.g. `myPage: '/my-page'`.
2. **Text:** add `nav.myPage`, `titles.myPage` and the page's text to both `en` and `bn` in `i18n/app.js`.
3. **Page file:** create `pages/app/MyPage.jsx` from the template below.
4. **Route:** add one line to **your own** file in `pageRoutes/` (e.g. `pageRoutes/anika.jsx`). Never edit someone else's.
5. **Sidebar link:** the menu lives in `components/app/AppLayout.jsx`; ask Anika before changing it.
6. **Fake data:** if the page needs data, make sure `api/mock.js` answers that path, so it works without the backend.
7. **Check:** `npm run dev`, then look at it on a phone width, in dark mode and in Bangla.

### Page template

```jsx
import { AppPage } from '../../components/app/AppLayout'
import { Card, CardHead, CardSub, CardTitle, Notice, PageHead } from '../../components/app/ui'
import { usePreferences } from '../../context/PreferencesContext'
import { errorText, useApi } from '../../lib/useApi'

export default function MyPage() {
  const { t } = usePreferences()
  const app = t.app
  const p = app.myPage
  const { data, error } = useApi('/my-endpoint')

  return (
    <AppPage art="app-dashboard" artTitle={p.artTitle} artText={p.artText}>
      <PageHead title={p.title} lead={p.lead} />
      {error && <Notice kind="error">{errorText(error, app)}</Notice>}
      <Card>
        <CardHead>
          <div>
            <CardTitle>{p.cardTitle}</CardTitle>
            <CardSub>{p.cardSub}</CardSub>
          </div>
        </CardHead>
        {/* page content */}
      </Card>
    </AppPage>
  )
}
```

---

## 10. Checklist before opening a pull request

- [ ] Only shared components and colour names, no hex codes or new CSS files
- [ ] Gaps come from `AppPage` / `gap-4 md:gap-5`, no extra margins between cards
- [ ] Loading, error and empty states handled
- [ ] All text in `i18n` (both `en` and `bn`)
- [ ] Looks right on a phone width, in dark mode and in Bangla
- [ ] `npm run build` and `npm run lint` pass
