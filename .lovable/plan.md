# Public Fuel Stations page and station pop-up sheet

## What you will get

- A new Fuel Stations page at /fuel-stations, laid out like the ATMs page: same page background, standard header with back button, room for the bottom bar, Explore lit in the bottom bar.
- The Fuel Stations card on Explore becomes a real link to it, with the same arrow as the ATMs card. Its second line changes from "Coming Soon" to the live count ("17 Listings"), matching the ATMs card.
- Tapping any station opens a pop-up sheet with its details, Directions and Call.

## What I checked first

- Visitors cannot read fuel stations today: the only access rule is the admin one. ATMs have a second rule letting anyone read active rows; fuel stations need the same.
- All 17 stations are currently active. 5 are in Hoedspruit Town, 12 elsewhere. Every station has a distance and a Maps link. 1 has no location and 3 have no phone, so the "skip the line" and "hide Call" rules will be visible straight away.
- Suggest an Edit can work for fuel stations. The existing form only needs a name to quote and saves the message to the same inbox as listing suggestions, so I will wire it up rather than hide it.

## Page

- No pills, no intro, no footnote. 20px under the header, 16px between groups.
- Two groups, each with the ATMs page area label (12px, #2B2420, 6px above the card) over one white card (16px radius, same shadow, 4px 16px padding, 1px rgba(26,26,26,0.08) dividers):
  1. HOEDSPRUIT TOWN: stations whose area is "Hoedspruit Town"
  2. SURROUNDING AREAS: every other area in one card
- Each group is sorted nearest first; an empty group is hidden.
- Loading, error and "No fuel stations listed yet." use the same white message card as ATMs.

## Row

- Whole row is a button: 12px gap, 12px top and bottom padding.
- Left: 72px tile, full height of the text, 12px radius, #F5F0E8, Fuel icon 22px, #423324, stroke 1.8.
- Right: fixed 102px column, title on top (15px bold, 2 lines then ellipsis), detail lines together at the bottom (12px / 1.4, #5F5E52, 4px apart), each led by an 18px #423324 circle with a white 10px icon (stroke 2.4), 6px gap:
  1. Building2 + brand ("Independent" included)
  2. MapPin + location, one line with ellipsis; left out when empty, with no gap
  3. Navigation + "0.2km from town" (no space, no trailing zeros)
- No rating, reviews, buttons or badges on the row.

## Pop-up sheet

- Bottom sheet over a rgba(26,20,14,0.45) dim; the dim and the X close it (Escape too).
- White, 24px top corners, padding 10px 20px 34px plus the phone's bottom inset, 40x5 #DCD5C3 grab handle.
- Title in Nohemi 22px / 550, wrapping, with a 32px round #F5F0E8 close button on the right.
- Four lines, 10px apart, 15px #2b2420, 24px brown circle with white 12px icon, 10px gap: brand, full location (wraps; skipped if empty), distance, phone (skipped if none).
- 22px below, two 48px pills with an 8px gap:
  - Directions: filled #423324, white text, Navigation icon. Opens the station's Maps link, or a Google Maps search of title plus location when there is none.
  - Call: white, 1.5px #423324 border, brown text, Phone icon, dials the number. Hidden with no phone, and Directions goes full width.
- Centred 13px "Suggest an Edit" link in #5F5E52 underneath. It closes this sheet and opens the existing Suggest an Edit form, naming the station.

## Database change (SQL shown before it runs, as agreed)

```sql
GRANT SELECT ON public.fuel_stations TO anon;

CREATE POLICY "Visitors can read active fuel stations"
  ON public.fuel_stations FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

CREATE INDEX IF NOT EXISTS fuel_stations_is_active_idx
  ON public.fuel_stations (is_active);

REVOKE INSERT, UPDATE, DELETE ON public.fuel_stations FROM anon;
```

The admin rule is left exactly as it is. Visitors get read access to active stations only, and no way to change anything. Note this makes every column of an active station readable by the public, including Google rating and status, although the page will only ask for the fields it shows.

## Technical details

- `src/lib/fuelStations.ts`: public row type, `fuelStationGroups` (town / surrounding split, distance sort, empty groups dropped), `fuelDistanceLabel`, `fuelStationMapsHref` (valid http(s) link, else Maps search of title + location), `fuelStationTelHref`. Tests beside it for grouping, order, distance wording, the Maps fallback and the missing-phone case.
- `src/hooks/useActiveFuelStations.ts`: active rows ordered by distance, plus an exact count for the Explore card; query keys include the column list.
- `src/pages/FuelStations.tsx`: page, row and sheet, reusing PageHeader, Seo, GuideLabelled and type tokens. Seo: title "Fuel Stations", path /fuel-stations.
- `src/App.tsx`: /fuel-stations route. `BottomNav.tsx`: /fuel-stations counts as Explore. `Categories.tsx`: placeholder becomes a link.
- Suggest an Edit: move the existing form out of the listing page file into a shared component with an optional subject label ("Listing" by default, "Fuel station" here). The listing page keeps identical behaviour and wording; this is the only edit to it.
- AGENTS.md: one rule pointing to fuelStations for grouping, distance wording and directions links.
- Memory: fuel stations are now public on Explore; active stations only.
- Not touched: admin Fuel Stations page, ATMs page, ATMs data.

## Checks before I report back

- Signed out, phone size: both groups in distance order, row heights equal, the station with no location shows two lines at the bottom, sheet opens and closes by dim and X, Call hidden for a station with no phone, Directions and Call links correct, Suggest an Edit sends.
- Inactive station does not appear for a visitor.
- Explore card opens the page. Nothing published.
