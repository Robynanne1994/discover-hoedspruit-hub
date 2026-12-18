# Wider search, an All tab and a Home search bar

## What I confirmed first

- Search today matches listing titles and category names only. "pizza" matches 0 active listing titles, and 21 active listings mention it in the other fields you listed.
- Every field you named exists. Most of the listing ones (cuisine, foods, meal, vibe, good to know, services, treatments, product categories) and the specials tags are lists, not plain text, so a simple filter cannot search them. That is why I recommend database functions.
- Sizes today: 799 active listings, 116 active specials, 207 active events. A full scan of these is instant, so no new indexes are needed.
- The search term is not kept in the web address today, only the tab is. That stays as it is.
- The four categories with the most listings today are Accommodation, Shopping, Trades & Services and Building & Renovation.

## 1. Home: full search bar

- Remove the round search button from the masthead. The notifications bell stays exactly where it is for signed-in users.
- Add a full-width bar between the masthead and the 8-tile grid. It is a link to /search (the input there already takes focus on arrival).
- Style: 48px high, white, 24px radius, shadow 0 1px 2px rgba(0,0,0,0.05), padding 0 16px, Search icon 18px #423324 stroke 1.8, 10px gap, "Search places, food & events" in Helvetica Neue 16px regular, hsl(25 8% 42%). Accessible name "Search places, food & events".
- Spacing: 18px above, 16px below, 20px inset each side. This replaces today's 24px gap between masthead and grid. The 44px gap before Active Specials is untouched.

## 2. Search page: All tab and pills

- New first pill "All" with the LayoutGrid icon, and it is the default. Order: All, Listings, Specials, Events, People, Local Channels.
- ?tab= behaviour kept. Arriving from a profile still defaults to People.
- Pills become 44px high with 13px text.
- Placeholder becomes "Search places, food & events".
- With a search term, the All, Listings, Specials and Events pills show a count ("Listings 21"). All shows the sum of every group shown on the All tab. A zero shows in muted grey. People and Local Channels pills show no count, as asked.
- Typing waits 250ms before searching, so each keystroke does not fire a search.

## 3. Wider matching

Listings (active only): the current space-insensitive title match and category match stay, plus the term in description, long description, card primary subcategory, cuisine, foods, meal, vibe, good to know, specialities, services offered, services, treatments, product categories, primary product categories and location.

Order: title matches, then other-field matches, then category matches. No duplicates. Featured first inside each group.

Specials (active, not expired, as now): also description, business name, card deal text, tag, sub tag 1, sub tag 2, tags.

Events (active, upcoming, as now): also description, location, tag, sub tag 1, sub tag 2, hosted by name.

People and Local Channels keep today's matching.

Two small rules I am adding, tell me if you disagree:
- The extra fields are searched from 2 characters. One letter still matches titles only, otherwise "a" would return nearly everything.
- Each tab lists the first 100 matches in rank order. The count on the pill is always the true total.

## 4. Result rows

- Listing rows: second line "Category · location" in 13px muted, using the listing's primary category. If one is missing, the other shows alone.
- Reason chip under the second line, only when the listing matched outside its title: "Menu: Pizza" (foods), "Cuisine: Italian" (cuisine), or the subcategory name. If several fields match, foods wins, then cuisine, then subcategory. No chip for title, description or any other field.
- Chip: #F5F0E8, #423324 text, 12px medium, 3px 8px padding, fully rounded.
- Special rows: "Special · business name". This drops today's "Until 20 Dec" from the row, as your wording asks.
- Event rows: date and location line unchanged.

## 5. All tab layout

With a search term:
- One group per type that has results, in the order Listings, Specials, Events, Local Channels, People.
- Each group: the existing uppercase eyebrow on the left, "21 found" on the right in 12px muted, then the usual white card.
- At most 4 rows. If there are more, a final 48px row "See All 21 Listings" (#F5F0E8, brown bold 14px, chevron right) switches to that tab with the term kept.

With no search term:
- "POPULAR SEARCHES" eyebrow and a wrapping row of chips: Pizza, Coffee, Pharmacy, Car Wash, Game Drives, Kids Activities. 44px high, transparent, 1.5px #423324 border, brown 13px medium, small search icon. Tapping one fills the box and searches on All. The list lives in one constant.
- Below it, today's "SUGGESTED" listings card and "Discover More" link (to Explore), unchanged.

The other five tabs keep their current layout.

## 6. Nothing found

On the All tab, when every group is empty:
- White centred card: 44px #F5F0E8 square (12px radius) with a brown search icon, title "Nothing for "term" yet" (16px bold), and "We looked in listings, events, specials and local channels. Check the spelling or try a simpler word." (15px).
- "TRY A CATEGORY" eyebrow and up to 4 white 44px pill chips for the categories with the most active listings, counted live, each opening its category page.
- Full-width 48px brown pill "Browse All Categories" to /categories.
- Centred 13px line "Know a place we are missing? Tell us about it". The link opens https://hellohoedspruit.co/submissions/listing in a new tab, the same way the "suggest a channel" link on Local Channels does.

On single-type tabs the title stays and the second line becomes "Try a different word, or switch to All above."

## 7. Kept as is

24-hour times, title casing, active-only rules, bottom nav, Explore search and every other page. No business portal or claim information is read or shown by the new search.

## Files I will touch

- New database migration: three search functions and one top-categories function (SQL shown to you for approval before it runs)
- `src/integrations/supabase/types.ts` (regenerated automatically, not hand-edited)
- `src/pages/Search.tsx`
- `src/lib/smartSearch.ts` and `src/lib/smartSearch.test.ts` (three-group ranking added; the existing two-group function Explore uses is not changed)
- New `src/lib/searchResults.ts` and `src/lib/searchResults.test.ts` (popular searches constant, chip wording, 4-row cap and "See All" wording, pill counts)
- New `src/components/home/HomeSearchBar.tsx`
- `src/components/home/HomeMasthead.tsx`
- `src/pages/Index.tsx` (the spacer between masthead and grid only)
- `src/lib/appLinks.ts` (the submissions address)
- `roadmap.md` (new Done entry, nothing removed) and my notes on Search and the Home layout

Not touched: `Categories.tsx`, `BottomNav.tsx`, `type.ts`, any admin or business page.

## Technical details

- Functions, all `language sql stable security invoker` with `set search_path = public`, so the existing "active rows only" row-level rules still apply, plus an explicit `is_active` filter. Execute granted to `anon` and `authenticated`.
  - `search_listings(_term text, _category_ids uuid[], _limit int default 100)` returns id, title, title_override, location, is_featured, the image columns search rows need, category_title, match_group (1 title, 2 field, 3 category), match_field, match_value (the list entry that contains the term), total_count (`count(*) over ()`).
  - `search_specials(_term, _limit)` and `search_events(_term, _limit)` return today's row columns plus total_count, with today's date and expiry filters and today's ordering (featured first, then newest for specials, soonest for events).
  - `search_top_categories(_limit int default 4)` returns id, title, listing_count.
- Safety: the term is only ever a bound parameter. Inside the function `\`, `%` and `_` are escaped before `ILIKE ... ESCAPE '\'`. The title pattern is built inside the function from the term stripped to letters and digits, mirroring `titleSearchRegex`, so no pattern is ever accepted from the browser. Term trimmed and capped at 80 characters.
- Category matching stays in `smartSearch` (the stemming rule Explore shares). The page works out the matching category ids from the categories list and passes them in; the function covers both the primary category and the `listing_categories` links, as today.
- Queries are keyed by the debounced term, so the pill counts and the All tab reuse the same three results as the single tabs. People and Local Channels queries are lifted into small hooks so All can show their first four.
- The SearchAction `?q=` address in Home's structured data is not read by the page today and stays unread.

## Checks before I report back

- Unit tests for ranking, chip wording, the row cap and counts.
- Read-only database checks: "pizza" returns 21 listings, and terms such as `50%`, `o'brien`, `a_b`, `(` and `\` return safely.
- In the app at 393px and 320px as a guest and signed in: Home bar spacing and tap; All default; profile arrival on People; pill counts; chips; "See All" keeps the term; popular chips; nothing-found card and its four links; single-tab empty text; tab restored on back; no sideways overflow; 44px targets.
- Full test suite and a clean build. Nothing published.

## Optional ideas (not in this plan)

- Reason chips for the other fields ("Service: ...", "Treatment: ...", "Vibe: ...").
- Keeping the search term in the web address so Back from a result restores it.
