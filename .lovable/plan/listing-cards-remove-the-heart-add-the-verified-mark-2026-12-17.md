# Listing cards: remove the heart, add the Verified mark

## Confirmed up front

- The heart removal is **not** behind the business features switch. It applies to everyone as soon as you publish.
- The Verified mark **is** behind the switch. While business features are off, the corner stays empty for everyone, admins and testers included.
- Nothing is published as part of this work, and the real switch is not touched.

## 1. Remove the heart from category page cards

- Take the heart button off the listing cards on category pages. The top-right corner of the picture is then empty unless the listing is Verified.
- Unchanged: the heart on the listing's own page, event cards, the Saved lists and all favourites data. Listings people have already saved stay saved.
- The admin photo crop tool currently draws the heart in that corner as a guide. It will draw the Verified mark there instead, so the guide still matches the live card.

## 2. Verified mark on listing cards

A white circle holding the lucide BadgeCheck, filled dark brown #423324 with a white tick. No word. It is a plain picture: not a link, not a button, no tap action of its own, and screen readers hear "Verified". Listings that are not Verified show nothing.

```text
Category card (4:3 picture)          Home carousel card (square)
+---------------------------+        +-----------------+
| [★ 4.6 (120)]        (✓)  |        |            (✓)  |
|                           |        |                 |
|                           |        |                 |
+---------------------------+        +-----------------+
 26px circle, 18px icon,              22px circle, 15px icon,
 8px from top and right,              6px from top and right
 same shadow as the old heart
```

### Where it goes

| Card | Where it appears | Size |
|---|---|---|
| Category page cards | Category pages | 26px circle, 18px icon, 8px in |
| Home carousel cards | Where to Eat, What to Do etc. | 22px circle, 15px icon, 6px in |
| Tourists Corner listing tiles | Shuttles, Taxis, Where to Buy rows | 22px circle, 15px icon, 6px in (same square tile as Home) |
| Explore quick filter results | Explore, after picking a quick filter | 22px circle, 15px icon, 6px in (112px square picture) |
| Explore search results | Explore, while searching | 20px circle, 14px icon, 5px in (88px wide picture) |
| Saved listings | My Profile, Saved | 22px circle, 15px icon, sitting just left of the existing remove heart |

### Cards I found but suggest leaving without the mark

- Home search results: the picture is a 42px round thumbnail, so a corner mark would cover most of it.
- Saved lists on other people's profiles: 56px thumbnails, same problem.

Tell me if you want a tiny version on either and I will add it.

### Two overlaps to settle

- **Featured chip.** On category cards and Home carousel cards, the paid "Featured" chip already sits in the same top-right corner. A featured listing is always paid up, so it will always be Verified too. My plan: the Verified mark keeps the corner and the Featured chip moves to sit just left of it, on the same line. The alternative is to move Featured to the bottom-left of the picture.
- **Saved cards.** The remove heart on your own saved cards stays where it is (you asked for saved lists to be left alone), so the mark sits beside it rather than replacing it.

## 3. The rule

Exactly the listing page rule: an approved claim and a plan that is active or cancelling and still inside its paid period. Awaiting payment, past due, locked, cancelled or ended means no mark.

Each page asks once for its whole list of listings and gets back only the ones that are Verified. Visitors and guests learn a yes or no per listing and nothing else: no managers, no plan, no billing.

The same screens serve the phone app and the web, so both get the change.

## 4. Checks before I call it done

- Rule tests: the batched answer only counts listings the backend explicitly returns; an error, an empty answer or a malformed answer shows no marks.
- The existing Verified rule tests stay and keep passing.
- Browser checks with browser-only test answers (real switch untouched), on phone and desktop:
  - category cards have no heart; event card hearts and the listing page heart are still there and still work
  - with a "yes" for one listing, the mark shows on that card on every surface in the table, at the stated size and position, and on no other card
  - with no "yes" or an error, no marks anywhere
  - one request per list, not one per card
  - the mark is not a link or button and does not sit on top of the Featured chip
- A live check that the real answer for guests today is an empty list.

## Technical details

**Database (I will show this SQL again and wait before running it):**

```sql
CREATE OR REPLACE FUNCTION public.verified_listing_ids(_listings uuid[])
RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT DISTINCT m.listing_id
    FROM public.listing_managers m
    JOIN public.business_subscriptions s
      ON s.listing_id = m.listing_id AND s.owner_id = m.user_id
   WHERE public.business_features_enabled()
     AND m.listing_id = ANY (_listings)
     AND s.status IN ('active', 'cancelling')
     AND s.current_period_end IS NOT NULL
     AND s.current_period_end >= public.feature_today()
$$;

REVOKE ALL ON FUNCTION public.verified_listing_ids(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verified_listing_ids(uuid[]) TO anon, authenticated;
```

Same conditions as `listing_paid_up`, set-based so a list costs one query. No table policies change; `listing_managers` and `business_subscriptions` stay unreadable to visitors.

**Code:**

- `src/lib/listingVerified.ts`: add `verifiedIdSet(data, error)` (pure, tested) and `useVerifiedListingIds(ids)`, one call per list, keyed on the sorted ids, 5 minute cache, empty set while loading or on error.
- `src/components/VerifiedBadge.tsx`: add `VerifiedCardMark` taking a size preset; `pointer-events: none`, `role="img"`, `aria-label="Verified"`.
- `src/lib/cardChrome.ts`: replace the category card `heart` entry with a `verified` entry (26/18/8, existing chip shadow) and add the 22/15/6 and 20/14/5 presets; `imageSlotGuides.ts` draws its category guide from it.
- `CategoryPage.tsx`: delete `CardHeart` and its now-unused imports; render the mark; shift `FeaturedLabel` when both show.
- `HomeListings.tsx`, `GuideBlocks.tsx` (listing tiles only), `Categories.tsx` (quick filter and search rows), `SavedCard.tsx` via `MyProfile.tsx`: one `useVerifiedListingIds` call per list, mark on matching cards.
- Not touched: `FavouriteButton`, `EventCard`, `ListingDetail` heart, favourites hooks and tables, the business features switch.

**AGENTS.md:** replace the current Verified rule with: Verified rule lives in listingVerified (mirrors listing_is_verified and verified_listing_ids, follows the switch only); lists ask once through useVerifiedListingIds, never per card; the card mark's sizes live in cardChrome; never a link.

**Memory:** update the Verified Badge note (cards now carry the icon-only mark, word stays on the listing page) and the Favourites note (listings are saved from their own page only).
