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
| Start time | start_time | not offered | start_time |
| End time | end_time | not offered | end_time |
| Price | price | price | price |
| Booking link | booking link column | special link column | booking_links[1] |
| Contact phone | contact phone | contact phone | contact_phone |
| Contact email | contact email | contact email | contact_email |
| Location | location | not offered (specials have no location) | location |
| Poster (optional) | stored on submission only | same | same |

Column names above are confirmed against the live schema.

## Changes requested
A submission with status Changes Requested shows the admin's message in the portal list with an Edit and Resubmit button. The manager can change the same fields and replace the poster; resubmitting returns it to Waiting for Approval and keeps its original billing and month.

## 2. Server rules
Limits: title 120, description 2000, location 200, price 60, link 500, email 254, phone 30 characters. Links must start with http:// or https://; phones use digits, spaces, + ( ) - only; end date not before start date. The form mirrors these in a shared library with tests.

## 3. Monthly allowance
Calendar month in Johannesburg time, resetting on the 1st. Per listing: 1 included event slot, 1 included special slot. An occasion takes the event slot if free, otherwise the special slot, otherwise it is extra. Pending, changes requested and approved count; rejected and withdrawn do not. Nothing is charged or blocked.

## 4. Admin /admin/submissions
Menu item "Submissions" after Listing Edits, admin only. Tabs Waiting for Approval, Changes Requested, Approved, Rejected. Table rows open a details modal like Claims, with the poster preview. Approve creates an inactive draft (no image columns, linked to the listing) and shows "Open in Editor". Reject and Ask for Changes require a message using the Claims dialogs. Rejecting deletes the poster (and a replaced poster is deleted when resubmitted); approved ones get "Delete Poster".

## 5. Notifications
None added (see what I checked).

## 6. CSV imports
- None of the three imports deletes rows missing from a file.
- They match by title, so a CSV row with the same title as an approved portal draft would update that draft. My recommendation: leave imports alone; just avoid reusing a portal item's title in a sheet, or later add a "portal" marker that imports skip. I will not change imports unless you ask.

