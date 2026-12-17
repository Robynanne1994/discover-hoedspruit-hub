# Verified badge for claimed, paid-up businesses

Nothing is built yet. Nothing will be published, and the real business features switch is not touched.

## What visitors will see

A small tick and the word "Verified" on the listing detail page only, directly under the business title and above the info card. It is plain text with an icon: not a link, not a button, no tap action.

Phone:

```text
+--------------------------------------+
|  Restaurants · Cafes                 |   category line (unchanged)
|  The Business Name That Can          |   title (unchanged)
|  Wrap Onto Two Lines                 |
|  (✓) Verified                        |   new, 8px under the title
|  +--------------------------------+  |
|  |  info card (unchanged)         |  |   still 16px below
|  +--------------------------------+  |
+--------------------------------------+
```

Desktop / web:

```text
+----------------------------------------------------------+
|  Restaurants · Cafes                                     |
|  The Business Name                                       |
|  (✓) Verified                                            |
|  +----------------------------------------------------+  |
|  |  info card (unchanged)                             |  |
+----------------------------------------------------------+
```

Why under the title rather than beside it: titles often wrap to two lines, and a badge beside a wrapped title jumps around or gets orphaned on its own line. Under the title it sits in the same place on every listing and every screen width.

Style, all from the existing design system:
- Icon: lucide BadgeCheck, 14px, outline, 1.75 stroke, dark brown #423324.
- Word: Helvetica Neue 12px, weight 600, #423324, 5px to the right of the icon.
- No pill, no background, no border, no new colour. Dark brown rather than the tan #715A3D so it does not read as a link or blend into the category line.
- Not shown on listing cards, search, saves, the info card or anywhere else.

## The rule

A listing is Verified only when all of these are true:
1. Business features are switched on.
2. The listing has an approved claim (a listing_managers row).
3. That manager has a plan for this listing with status active or cancelling.
4. Today (Johannesburg date) is on or before the plan's paid-until date.

No badge for awaiting_payment, past_due, locked, cancelled or ended, for a plan with no paid-until date, or for an active plan whose paid-until date has passed but has not yet been moved to past_due.

Note: this is deliberately stricter than portal access, which still lets a past_due business into its portal during the 7 retry days. The badge drops on the first missed payment and returns as soon as it is paid.

While the switch is off the answer is always "no" for everyone, including admins and testers, because the check follows the switch itself and not the admin/tester allowance. So nothing changes on the front end until you switch business features on.

## Safe public access

Guests and normal users cannot read listing_managers or business_subscriptions today (confirmed: only managers see their own rows, owners and admins see plans). That stays exactly as it is. Instead, two small database functions:

- An internal one that works out the rule for one listing. Nobody outside the database can call it.
- A public one that takes a listing id and returns only true or false, and returns false whenever the switch is off.

Nothing about who the managers are, plan type, price, dates or status ever leaves the database. The only thing a visitor can learn is the same yes/no the badge shows.

SQL to be run when building (shown here first, as agreed):

```sql
CREATE OR REPLACE FUNCTION public.listing_paid_up(_listing uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1
      FROM public.listing_managers m
      JOIN public.business_subscriptions s
        ON s.listing_id = m.listing_id AND s.owner_id = m.user_id
     WHERE m.listing_id = _listing
       AND s.status IN ('active', 'cancelling')
       AND s.current_period_end IS NOT NULL
       AND s.current_period_end >= public.feature_today())
$$;

CREATE OR REPLACE FUNCTION public.listing_is_verified(_listing uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT public.business_features_enabled() AND public.listing_paid_up(_listing)
$$;

REVOKE ALL ON FUNCTION public.listing_paid_up(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.listing_is_verified(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.listing_is_verified(uuid) TO anon, authenticated;
```

No tables, columns or existing policies change.

## Phone app and web

The badge shows in both. The existing "Own this business?" option stays web-only; the badge uses its own check, so it is not hidden in the phone app. It carries no link, no route to /business and no payment wording.

## Optional explainer line (my recommendation: leave it out)

A tap or long-press showing "This business manages its own listing on Hello Hoedspruit." is possible, but I would not add it now:
- It turns a plain label into something tappable, which is the one thing you want to avoid for the app stores.
- Long-press is undiscoverable and clashes with text selection on phones.
- "Verified" next to a tick is already understood.

If you later want it, a quiet line on the About tab is safer than a tappable badge. Off by default in this plan.

## Build steps

1. Run the SQL above.
2. Add the rule and the check in one place (see Technical details).
3. Add the badge under the title on the listing detail page.
4. Tests for the rule.
5. Browser checks with browser-only fixtures on phone and desktop: badge shown when the fixture answers yes; hidden when it answers no, while loading and on error; not a link or button; not present on cards, search or saves; and against the real backend (switch off) the badge is absent for the one currently claimed, active listing.
6. Add the AGENTS.md rule, a roadmap entry (existing entries kept), and commit. No publish.

## Technical details

- `src/lib/listingVerified.ts`: pure `isListingVerified({ featuresEnabled, hasManager, status, periodEnd, today })` mirroring the SQL, plus `useListingVerified(listingId)` calling `listing_is_verified` through React Query (key `["listing-verified", id]`, 5 minute stale time). Returns true only on an explicit true; loading, error and native all fall through to the server answer, never to a client guess.
- `src/components/VerifiedBadge.tsx`: a `<span>` with the icon (aria-hidden) and text; no role, no handlers, no title attribute.
- `src/pages/ListingDetail.tsx`: render the badge between the `<h1>` and the info card wrapper, `marginTop: 8`. No other change to the page.
- `src/lib/listingVerified.test.ts`: active inside period yes; cancelling inside period yes; last paid day yes; day after no; awaiting_payment, past_due, locked, cancelled, ended no; no manager no; null paid-until no; switch off always no.
- Database rule check without touching the switch: read-only call of the internal `listing_paid_up` for the existing claimed listing (expected true) and for an unclaimed one (expected false), and `listing_is_verified` returning false for both while the switch is off.
- AGENTS.md rule: "Keep the Verified rule in listingVerified (mirroring listing_is_verified, which follows business_features_enabled); the badge renders on ListingDetail only and is never a link."

## Optional ideas (not in this plan)

- The explainer line described above.
- Showing the badge on listing cards later would need a batched version of the check; not needed for the detail page.
