# Business portal: one shared included post per month

Everything stays hidden behind the existing business features switch. Nothing is published.

## The rule
- Each listing gets 1 included post per calendar month (Africa/Johannesburg), of any type: event, special or occasion.
- The month is the month the post is sent (billing_month), not the date of the happening.
- Posts that are Waiting, Needs changes or Live use the included post. Rejected and Withdrawn posts free it up again.
- Every other post that month is Extra (R50). A post's billing is fixed when sent and never changes, including on resubmit.
- Resets on the 1st. No carry-over. Existing rows keep their billing (they are only test data).

## Add Posts card
- Top block when unused: bold "1 included post left this month", then "Use it on an event, special or occasion. Resets 1 Jan."
- Top block when used: bold "Included post used", then "Used on {title} ({event/special/occasion}). Extra posts are R50 each until 1 Jan."
- Small muted note under both: "Posts count in the month you send them, not the month they happen."
- Three rows, each with a hairline divider above: 36px cream icon tile (10px corners, tan icon: CalendarDays / Tag / Wine), name in 15px bold with a muted hint ("Markets, live music, quizzes" / "Deals and discounts" / "Set lunches, menus, bookings"), and a dark-brown "+ Add" pill on the right (13px, 8px 14px padding, never shrinks, labelled "Add Event" etc). Same action as today.
- The old "Used this Month" line and the row of three buttons go.

## Add / Edit form
- Above Send: "This uses your included post for December." or "This is an extra post: R50."
- When editing a Needs changes post, the line uses that post's own billing and month.

## Post card billing tag
- Included: "Included · Dec" (green tag). Extra: "Extra · R50 · Dec" (tan tag). Rejected or Withdrawn: "Not charged".
- The month is the post's billing_month.

## Check
- At about 375px wide, signed in as the manager of Robyns Trading Test: send an event (Included), send a special (Extra · R50), withdraw the event, send an occasion (Included again), confirm the special still shows R50. Then delete those test submissions.

## Technical details
New migration `portal_single_included_post` (0053 untouched). The return types change, so the three functions are dropped and recreated; `_slot` on old rows is left alone and still stripped from my_portal_posts.

```sql
DROP FUNCTION IF EXISTS public.portal_submission_quota(uuid);
DROP FUNCTION IF EXISTS public.portal_month_usage(uuid, date);
DROP FUNCTION IF EXISTS public.my_portal_posts(uuid);

CREATE FUNCTION public.portal_month_usage(_listing_id uuid, _month date)
RETURNS TABLE(included_used int, used_on_title text, used_on_kind text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH s AS (
    SELECT 'event'::text AS kind, payload->>'title' AS title, created_at FROM events_pending
      WHERE listing_id=_listing_id AND billing_month=_month AND billing='included' AND status IN ('pending','changes_requested','approved')
    UNION ALL SELECT 'special', payload->>'title', created_at FROM specials_pending
      WHERE listing_id=_listing_id AND billing_month=_month AND billing='included' AND status IN ('pending','changes_requested','approved')
    UNION ALL SELECT 'occasion', payload->>'title', created_at FROM occasions_pending
      WHERE listing_id=_listing_id AND billing_month=_month AND billing='included' AND status IN ('pending','changes_requested','approved'))
  SELECT (SELECT count(*)::int FROM s),
         (SELECT title FROM s ORDER BY created_at DESC LIMIT 1),
         (SELECT kind FROM s ORDER BY created_at DESC LIMIT 1)
$$;

CREATE FUNCTION public.portal_submission_quota(_listing_id uuid)
RETURNS TABLE(included_used int, included_limit int, next_billing text, resets_on date, used_on_title text, used_on_kind text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE m date := date_trunc('month', (now() AT TIME ZONE 'Africa/Johannesburg'))::date; u record;
BEGIN
  IF NOT public.business_can_manage(_listing_id) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT * INTO u FROM public.portal_month_usage(_listing_id, m);
  RETURN QUERY SELECT u.included_used, 1,
    CASE WHEN u.included_used < 1 THEN 'included' ELSE 'extra' END,
    (m + interval '1 month')::date, u.used_on_title, u.used_on_kind;
END $$;

CREATE OR REPLACE FUNCTION public.submit_portal_post(_listing_id uuid, _kind text, _payload jsonb, _poster_path text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE m date := date_trunc('month', (now() AT TIME ZONE 'Africa/Johannesburg'))::date;
        used int; bill text; new_id uuid;
BEGIN
  IF NOT public.business_access_allowed() OR NOT public.business_can_manage(_listing_id) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  PERFORM public.portal_post_validate(_kind, _payload);
  IF NOT public.portal_poster_ok(_poster_path) THEN RAISE EXCEPTION 'Invalid poster path'; END IF;
  PERFORM 1 FROM listings WHERE id=_listing_id FOR UPDATE;
  SELECT u.included_used INTO used FROM public.portal_month_usage(_listing_id, m) u;
  bill := CASE WHEN used < 1 THEN 'included' ELSE 'extra' END;
  IF _kind='event' THEN
    INSERT INTO events_pending(owner_id, listing_id, payload, billing, billing_month, poster_path)
    VALUES (auth.uid(), _listing_id, _payload, bill, m, _poster_path) RETURNING id INTO new_id;
  ELSIF _kind='special' THEN
    INSERT INTO specials_pending(owner_id, listing_id, payload, billing, billing_month, poster_path)
    VALUES (auth.uid(), _listing_id, _payload, bill, m, _poster_path) RETURNING id INTO new_id;
  ELSE
    INSERT INTO occasions_pending(owner_id, listing_id, payload, billing, billing_month, poster_path)
    VALUES (auth.uid(), _listing_id, _payload, bill, m, _poster_path) RETURNING id INTO new_id;
  END IF;
  RETURN new_id;
END $$;

CREATE FUNCTION public.my_portal_posts(_listing_id uuid)
RETURNS TABLE(kind text, id uuid, status text, billing text, billing_month date, payload jsonb, admin_note text, poster_path text, created_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.business_can_manage(_listing_id) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  RETURN QUERY
    SELECT 'event'::text, e.id, e.status, e.billing, e.billing_month, e.payload - '_slot', e.admin_note, e.poster_path, e.created_at FROM events_pending e WHERE e.listing_id=_listing_id AND e.billing IS NOT NULL
    UNION ALL SELECT 'special'::text, s.id, s.status, s.billing, s.billing_month, s.payload - '_slot', s.admin_note, s.poster_path, s.created_at FROM specials_pending s WHERE s.listing_id=_listing_id AND s.billing IS NOT NULL
    UNION ALL SELECT 'occasion'::text, o.id, o.status, o.billing, o.billing_month, o.payload - '_slot', o.admin_note, o.poster_path, o.created_at FROM occasions_pending o WHERE o.listing_id=_listing_id
    ORDER BY 9 DESC;
END $$;

REVOKE EXECUTE ON FUNCTION public.portal_month_usage(uuid,date) FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.portal_submission_quota(uuid), public.my_portal_posts(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.portal_submission_quota(uuid), public.my_portal_posts(uuid) TO authenticated;
```

resubmit_portal_post is unchanged: it never touches billing or billing_month, and keeps any old `_slot`.

Frontend:
- src/lib/portalPosts.ts: `Quota` becomes `{ included_used, included_limit, next_billing, resets_on, used_on_title, used_on_kind }`; `billingFor(q)` returns `q.next_billing`; remove `usageLine`; add `quotaHeadline(q)` / `quotaDetail(q)`, `formBillingLine(billing, month)` and a month-aware `postBillingTag(status, billing, billingMonth)`. Tests updated with the brief's exact wording.
- PortalPostsSection.tsx: new Add Posts top block and three rows; form line passes the edited post's own billing and billing_month; `Post` type gains `billing_month`.
- types.ts refreshes automatically after the migration.
- The memory note for the allowance changes to "1 included post a month, any type, extras R50".
