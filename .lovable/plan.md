# Business Portal Step 3: Events, Specials and Occasions (hidden, web only)

Everything sits behind BusinessGate and business_can_manage(). The off switch stays false. Nothing public, no admin editor, no CSV import and no read policy changes.

## What I checked
- events_pending and specials_pending exist, are empty (0 rows), and still have owner INSERT and UPDATE policies. Only the admin user tools reference them.
- Events link to a listing through business_id and hosted_by_listing_id; specials through business_id; occasions through linked_listing_id.
- Every notify trigger on events and specials (new, batch, update) returns early when is_active is false. Occasions have no notify triggers. So an inactive draft notifies nobody. Switching it on later in your editor behaves exactly as today.

## 1. Portal section on /business/listing/:id
Heading "Events, Specials and Occasions", buttons Add Event, Add Special, Add Occasion, the usage line "Used this month: X of 1 events, Y of 1 specials", and a list of submissions (type, title, dates, status, Included or Extra, Withdraw while pending).

Each form shows "Included in your plan" or "Extra post: R50" before Submit. Location and contacts prefill from the listing.

| Form field | Event column | Special column | Occasion column |
|---|---|---|---|
| Title (required) | title | title | title |
| Description | description | description | description |
| Start date | start_date | valid_from | start_date |
| End date | end_date | valid_until | end_date |
| Start time | start_time | n/a | start_time |
| End time | end_time | n/a | end_time |
| Price | price | price | price |
| Booking link | booking link column | special link column | booking_links[1] |
| Contact phone | contact phone | contact phone | contact_phone |
| Contact email | contact email | contact email | contact_email |
| Location | location | location | location |
| Poster (optional) | stored on submission only | same | same |

Exact event and special column names are confirmed against the schema as step one of building and listed back to you; any field without a matching column is dropped, not invented.

## 2. Server rules
Limits: title 120, description 2000, location 200, price 60, link 500, email 254, phone 30 characters. Links must start with http:// or https://; phones use digits, spaces, + ( ) - only; end date not before start date. The form mirrors these in a shared library with tests.

## 3. Monthly allowance
Calendar month in Johannesburg time, resetting on the 1st. Per listing: 1 included event slot, 1 included special slot. An occasion takes the event slot if free, otherwise the special slot, otherwise it is extra. Pending, changes requested and approved count; rejected and withdrawn do not. Nothing is charged or blocked.

## 4. Admin /admin/submissions
Menu item "Submissions" after Listing Edits, admin only. Tabs Waiting for Approval, Changes Requested, Approved, Rejected. Table rows open a details modal like Claims, with the poster preview. Approve creates an inactive draft (no image columns, linked to the listing) and shows "Open in Editor". Reject and Ask for Changes require a message using the Claims dialogs. Rejecting deletes the poster; approved ones get "Delete Poster".

## 5. Notifications
None added (see what I checked).

## 6. CSV imports
- None of the three imports deletes rows missing from a file.
- They match by title, so a CSV row with the same title as an approved portal draft would update that draft. My recommendation: leave imports alone; just avoid reusing a portal item's title in a sheet, or later add a "portal" marker that imports skip. I will not change imports unless you ask.

## Technical details (full SQL, run only after approval)

```sql
-- occasions_pending, same shape
CREATE TABLE public.occasions_pending (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  occasion_id uuid REFERENCES public.occasions(id) ON DELETE SET NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  feature_requested boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'pending',
  admin_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.occasions_pending TO authenticated;
GRANT ALL ON public.occasions_pending TO service_role;
ALTER TABLE public.occasions_pending ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage occasions pending" ON public.occasions_pending
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- new columns on all three
ALTER TABLE public.events_pending    ADD COLUMN billing text, ADD COLUMN poster_path text, ADD COLUMN billing_month date;
ALTER TABLE public.specials_pending  ADD COLUMN billing text, ADD COLUMN poster_path text, ADD COLUMN billing_month date;
ALTER TABLE public.occasions_pending ADD COLUMN billing text, ADD COLUMN poster_path text, ADD COLUMN billing_month date;
-- status values used: pending, changes_requested, approved, rejected, withdrawn

-- remove owner write policies (owner SELECT kept; read policies untouched)
DROP POLICY "Owners create own events pending" ON public.events_pending;
DROP POLICY "Owners update own pending events" ON public.events_pending;
DROP POLICY "Owners create own specials pending" ON public.specials_pending;
DROP POLICY "Owners update own pending specials" ON public.specials_pending;
```

Functions (all SECURITY DEFINER, search_path public, execute granted to authenticated only):
- `portal_submission_quota(_listing_id)` returns events_used, specials_used and the billing the next event, special or occasion would get. Checks business_can_manage.
- `submit_portal_post(_listing_id, _kind text, _payload jsonb, _poster_path text) returns uuid`: checks business_access_allowed() and business_can_manage; rejects unknown kinds and any key outside the whitelist (title, description, start_date, end_date, start_time, end_time, price, booking_link, contact_phone, contact_email, location); runs the validation above; locks the listing row, computes billing for the current Johannesburg month, inserts into the matching pending table.
- `withdraw_portal_post(_kind, _id)`: owner, status pending only, sets withdrawn.
- `my_portal_posts(_listing_id)`: returns the listing's submissions across the three tables.
- `admin_resolve_portal_post(_kind, _id, _action, _note) returns uuid`: admin only; approve inserts an is_active=false row with only the mapped columns and the listing link, stores its id on the submission; reject and changes_requested require a note.

Storage: private bucket `portal-submissions`, JPG/PNG, 10 MB. Policies on storage.objects: authenticated users insert and read only under their own `{auth.uid()}/` folder; admins read and delete all.

Files: new `src/lib/portalPosts.ts` (+ test for validation and billing), `src/components/business/PortalPostsSection.tsx`, `src/pages/admin/AdminSubmissions.tsx`; edits to `BusinessListing.tsx`, `AdminLayout`/`adminNav.ts`, `App.tsx` route, AGENTS.md, roadmap.md (added to, nothing removed). Switch confirmed false at the end. Not published.
