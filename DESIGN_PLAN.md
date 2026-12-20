# Design plan

## Critique pass (before coding)
Initial risk: this can easily become a generic marketplace with coral buttons and rounded cards. To avoid that, the UI will use Apple-like typographic restraint (large quiet headlines, hairline separators, grouped surfaces) and keep Airbnb patterns functional rather than decorative: the search pill is the only orchestrated motion; listing cards have no border/shadow; content (food/menu/place) carries the visual weight. The map is secondary to the list on mobile. Prices and times use tabular numerals for calm scanning.

## Principles
1. **Quiet chrome, loud content.** Food, place and people carry colour. UI is white/grey with one accent.
2. **One memorable moment.** The expanding search pill on home is the only elaborate motion. Everything else answers an action.
3. **Typography does the structure.** Hierarchy comes from size, weight, spacing; not boxes, borders, labels.

## Palette (tokens)
| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#FFFFFF` | `#000000` | page |
| `--bg-subtle` | `#F5F5F7` | `#1C1C1E` | grouped sections, inputs |
| `--surface` | `#FFFFFF` | `#1C1C1E` | sheets, popovers |
| `--surface-raised` | `#FFFFFF` | `#2C2C2E` | menus above sheets |
| `--text` | `#1D1D1F` | `#F5F5F7` | primary text |
| `--text-secondary` | `#6E6E73` | `#A1A1A6` | secondary text |
| `--text-tertiary` | `#86868B` | `#8E8E93` | hints, disabled |
| `--separator` | `#D2D2D7` | `#38383A` | hairlines |
| `--accent` | `#D63A52` | `#D63A52` | primary action (Reserve/Publish) |
| `--accent-pressed` | `#BF2F46` | `#BF2F46` | pressed |
| `--accent-text` | `#C42F47` | `#FF6B7F` | accent as text/icon on bg |
| `--link` | `#0071E3` | `#2997FF` | links/focus ring |
| `--success` | `#248A3D` | `#30D158` | confirmed |
| `--warning` | `#B25000` | `#FF9F0A` | pending/late-cancel |
| `--danger` | `#D70015` | `#FF453A` | errors/destructive |

Accent is coral for one primary action per screen. Focus ring is Apple blue.

## Type scale
- Display 56/60 (40/44 mobile), 600, -0.03em — home hero only
- Title 1 34/40, 600 — page titles
- Title 2 28/34, 600 — section titles
- Title 3 22/28, 600 — card group/sheet titles
- Headline 17/24, 600 — list titles/buttons
- Body 17/26, 400 — paragraphs
- Callout 16/24, 400 — form fields
- Subhead 15/22, 400 — secondary
- Footnote 13/18, 400 — metadata

Font stack: `-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Inter", system-ui, sans-serif` (Inter loaded via next/font). Tabular numerals for money/times/counts.

## Key screen layouts

### Home
```text
[ translucent header: BlaBlaDinner |  Where · When · Seats (o)  | Host  theme  account ]
                        Find a table near you.                     (display)
                 Home-cooked dinners hosted by neighbours.          (body)
                 [ Where | When | Seats            (o) ]           (large pill)
Dinners near you                                                    (title-2)
[ photo card ] [ photo card ] [ photo card ] [ photo card ]  ->     (no borders)
  title  ★4.8    neighbourhood · 2 km    Sun 10 Jan · ₹1,200 per seat
```

### Search
```text
[ compact pill header ]
[ cuisine chips row ............................................. Filters ]
38 dinners within 10 km                              Sort: Distance v
[card][card][card]   |  sticky map
[card][card][card]   |   ₹1,200  ₹950
[card][card][card]   |      ₹1,500
                     |  [Search this area]
Mobile: list + floating "Map" pill toggles map view.
```

### Dinner detail
```text
Title / rating / neighbourhood / date-time
[ image / neutral cuisine surface ]
Host row (avatar, name, verified)
Menu (courses > dishes + dietary/allergen chips)
Where (approx area map + "Exact address shared after confirmation.")
House rules / cancellation / reviews / host card
                                   [ sticky booking card ]
                                   ₹1,200 per seat
                                   Seats [- 2 +]  5 seats left
                                   2 seats x ₹1,200   ₹2,400
                                   Service fee          ₹240
                                   Tax                  ₹120
                                   Total              ₹2,760
                                   Pay at the dinner
                                   [ Reserve ]
Mobile: fixed bottom bar -> Reserve opens booking sheet.
```

### Reserve / booking confirmation
```text
Sheet/page: Dinner summary
Seats + guest details (names/dietary notes) + note to host
Price breakdown (API quote/bill lines)
Cancellation policy / Pay at the dinner
[ Reserve ] -> polls booking status -> Confirmed / Request sent / booking page on timeout
```

### Host menu editor
```text
Deccan home feast                               [Draft] [Activate]
⠿ Starters  (Starter)                               [+ Add dish]
   ⠿ Mirchi bajji   vegan · gluten-free · contains sesame
   ⠿ Dahi ke kabab  vegetarian · contains dairy, gluten
⠿ Mains                                             [+ Add dish]
[+ Add course]
Footnote: published dinners keep the menu they were published with.
```

### Reviews sheet
```text
Review by 24 Jan                                [Dinner][Host][Menu]
Overall rating   ☆ ☆ ☆ ☆ ☆   Good
Food             ☆ ☆ ☆ ☆ ☆
[Title]
[What stood out?]                                        12/2000
[ Submit review ]                                       [ Cancel ]
```
Reviewer-specific tabs matter here: a guest judges three separate parts of the evening, while a host judges one guest. Star labels sit next to the control instead of using colour, and the deadline stays visible in the sheet footer. This is not a generic star form: it maps the multi-party dinner contract into one compact sheet.

### Account and admin
```text
Account                                                       Security
Guest profile                                                 [Home city]
  [Display name] [Country code]                                [Region]
  [Home city]    [Region]                                     Dietary preferences: veg, Jain
  [Bio]                                                        Allergies: sesame
  [Dietary preferences] [Allergies]                            [Save guest profile]
  [Save guest profile]                                        This session
Host profile                                                  Signed out everywhere [Sign out everywhere]
  [Display name] [Home city] [Languages] [Cuisines]
Reviews from hosts
```
The profile split keeps identity separate from trust signals. Home base is city/region only, so no exact address leaks into public surfaces. Admin tools sit on a separate page with explicit IDs and reason fields; each action names the object it changes and confirms with a toast using the same word.

## Motion/material decisions
- Translucent sticky header/tab bar with blur + hairline on scroll.
- Bottom sheets on mobile for filters/booking/reviews; centered modal on desktop.
- Easing `cubic-bezier(0.32,0.72,0,1)`, 120/240/360ms durations.
- Press feedback scale 0.98 on buttons/cards. No scroll-fade/parallax.
- Reduced motion: opacity-only replacements.
