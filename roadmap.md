# Roadmap

## Pending
- Listing detail More options sheet: replace the remaining Suggest an Edit cards and gate the claim link with browser-only switch fixtures.
- Specials gallery import: add the special target, SQL wrapper and log column; verify detail galleries and CSV preservation, then deploy the edge function.
- Business portal step 5 payments: waiting on the Paystack test secret key and the webhook URL being added in Paystack, then a test payment.

## Done
- Admin Events Recurring Events is now limited to undated entries whose Date text describes the recurrence, such as "Last Friday of Every Month". Fixed start, end and performance dates keep recurring events out of this tab without changing their Upcoming or Past membership. The count and search use the same narrowed rule. All 1,293 tests and the typecheck pass; signed-in browser-only fixtures confirmed the exact example, exclusions, navigation and search. No real events changed. Not published.
- Admin Events: a Recurring Events tab and matching sidebar link immediately before Event Hosts now show every recurring event, upcoming or past, with its own count, search wording and empty state. Recurring events remain in their usual Upcoming or Past views. Recurrence labels, structured rules and legacy date text are recognised; blank and None stay out. All 1,292 tests and the typecheck pass. Signed-in desktop checks used browser-only event fixtures and confirmed tab navigation, sidebar order, filtering and unchanged Upcoming/Past membership; no real events changed. Not published.
- Three small fixes: Event, Occasion and Special action bars now inherit the listing component's first-action filled brown style while preserving every action, order, label, destination and disabled state. All Home listing, event and special rails share HOME_RAIL_GAP = 8 in appLayout, with card sizes, 20px insets and next-card peeks retained. Guest Profile and signed-in Settings now place Local Channels and Tourists Corner in a new Around Hoedspruit card directly above Support, leaving Help Centre in Support and the external Local Channels submission unchanged. Browser checks passed at 320px, 393px and 1280px across six events, four occasions, six specials, every Home rail and both Profile layouts. All 1,252 tests and the final typecheck pass. No content changed. Not published.
- Explore's first category sort pill now reads Suggested while retaining the default value, initial selection and admin category order. Category listing rating pills and Saved listing rating chips now share an inset 1px rgba(26,26,26,0.14) outline plus CHIP_SHADOW, with unchanged outer dimensions, padding, typography and insets; the admin category and Saved crop guides use the same values. Explore results and Tourists Corner have no such rating pill and are unchanged. Browser checks passed at 320px, 393px and 1280px for sort order restoration, unchanged Filter & Sort Default wording, white-logo visibility, exact geometry, Saved and both admin guides. All 1,252 tests pass. Browser-only image fixtures and an unsaved admin form were used; no content changed. Not published.
- Three small fixes: Tourists Corner and all its sub-pages highlight Home instead of Profile; individual event pages show Today on their Johannesburg calendar dates without replacing Happening Now or Event has Passed; occasion pages use the same Today wording; Explore's All Categories heading now uses the shared 24px section title with its count and Grid/List switch unchanged. Thirty-three focused tests and all 1,252 tests pass. Browser checks passed at 320px and 393px for navigation, every event status, occasion Today, the loaded Explore count, alignment and overflow, using browser-only event fixtures with no data changes. Not published.
- Wider search: four read-only database functions (approved SQL) search listings, specials and events across their extra fields; Search has an All tab (default) with capped groups and "See All", counts on the All, Listings, Specials and Events pills, 44px pills, reason chips, popular searches and a nothing-found card. A guest's All tab leaves People out because looking people up needs an account. Checked as a guest at 320 and 393px; signed-in People group on All not checked. Not published.
- Home search bar: the masthead search button is replaced by a full-width "Search places, food & events" bar above the shortcut grid (18px above, 16px below, 20px insets), opening Search with the input focused. Checked at 320, 393 and 1280px. Not published.
- Individual Event, Occasion, Special and Local Channel pages now use the listing pages' solid white bottom action bar instead of floating actions above the bottom nav. Their existing actions and primary-action rules remain, the bottom nav is hidden on every individual page (including loading and not-found states), and measured page clearance keeps the last content 20px above the bar. Shared DetailActionBar presentation also covers listings. Real-page keyboard, layout and clearance checks passed at 320px, 393px and 1280px; list pages keep the nav. Not published.
- Bottom navigation: five equal tabs now show 11px labels beneath 21px icons. The active tab uses a 56 × 30px brown pill behind the icon only, inactive labels are muted grey, the current page is marked for screen readers, and Reduce Motion disables the pill transition. Bar height, safe-area padding, routes and page clearance are unchanged. Browser checks passed at 1280px, 393px and 320px, including every destination, Explore and listing clearance, and hidden navigation screens. Not published.
- Weather What to Pack: new intro and three icon-headed packing cards (All Year Round, Winter Extras and Summer Extras), with the exact 15 items. Other Weather sections and shared ChecklistCard unchanged. All 20 guide tests and phone/desktop browser checks passed. Not published.
- Fuel station images: each station has its own image field, Image column and shared crop control in admin; the public row uses the 72 × 102px (12:17) portrait crop, with Fuel icon fallback. CSV imports preserve images. Seventeen tests and admin/guest phone/desktop browser-only fixtures passed for cropping, upload, save, reopen, removal, display and fallback. No real station data or photos changed. Not published.
- Listing cards: the Featured chip is removed everywhere, independent of the business features switch; featured ordering and placement plus event and special chips are unchanged, and the Verified mark owns the top-right corner. Only category and Home carousel cards used it; Tourists Corner and Explore did not. Guest phone/desktop browser-only fixture checks passed across all four surfaces, with no real switch or data changes. Not published.
- ATMs page: bank pills show full active counts in brackets; rows show ATM name in bold, bank, address and the matching admin bank image on the left. Bank images are publicly readable with admin-only changes. Eleven tests and guest phone/desktop checks passed for counts, decoded images, bank filtering, Maps links and unchanged Money & Tips. Not published.
- Explore ATM and Fuel Stations cards plus public /atms page: active count, non-interactive Coming Soon card, bank chips and shared area/Maps rows. Five ATM tests and guest desktop/phone checks passed for search/quick-filter visibility, count, filters, Back, Explore active, Maps new tab, empty state and Place ID fallback. Not published; Money & Tips, admin and ATM table unchanged.
- Money & Tips ATMs: active ATM records replace bank listing tiles, grouped Hoedspruit first then areas A–Z, with address/bank sorting, Maps and Place ID actions, safety note and intro-only empty state. Guests can read active ATMs only and have no write privileges; admin management is unchanged. Twenty-one tests and live guest desktop/phone, new-tab, empty and fallback checks passed.
- ATM bank images: one auto-saving image slot per bank above the admin table, with case-insensitive bank matching and a thumbnail on every ATM row. Signed-in upload, four-ATM matching, reload, phone layout and removal checks passed; temporary image and storage file removed.
- ATM admin section: sidebar link, searchable table, add/edit/delete, Active switches and CSV template/import/export. 23 tests and signed-in desktop/phone checks passed; temporary ATM removed and original 10 inactive ATMs unchanged.
- Public profile empty Saves tabs now name the selected tab: "No Listings saved yet", "No Deals saved yet", "No Events saved yet" or "No Resources saved yet".
- Public profile saves: Deals lists active deals only and Events lists upcoming or happening events and occasions only, with the status pills removed and the Saved total and tab counts using those same visible items.
- Profile residency badge: another person's profile reads just "LOCAL" or "VISITOR"; your own profile keeps the longer "HOEDSPRUIT LOCAL". Signed-in preview check on both pages.
- Listings editor subcategories: one checkbox per name within each category, preserving selected saved IDs and clearing duplicate aliases when unticked. Six tests and signed-in preview checks passed without saving real listing changes.
- Gallery importer accepts submission images from the new Hub host c--6c170973-fc58-4e80-912c-625cc1480720-prod.lovable.cloud, restricted to /storage/v1/object/ under the submission-uploads bucket; the old astdcqcnbdnecalgqps.supabase.co host is unchanged. Applies to listing, event and special. Twelve gallery tests passed and the function was redeployed; no real import was run.
- Specials gallery import: target "special" with special_id, specials storage paths, append/replace updates and gallery_import_log.special_id; service-only request_special_gallery_import matches the event wrapper. Edge function deployed. SpecialDetail's existing Gallery tab and lightbox verified on a real special; CSV updates leave gallery_images untouched. Nine gallery tests passed, including unchanged listing/event paths; no real keyed import was run.
- Listing detail More options: third round button in both headers, data-driven cream sheet, Suggest an edit opens the existing form, and Own this business? opens /business/claim only with the global switch on. Old tab cards removed, admin pencil unchanged. Nine business-access tests and phone/desktop browser checks passed using browser-only fixtures; the real switch stayed off and untouched.
- By Appointment hours now use neutral labels on cards and listing pages, stay outside Open Now and Closed Now, and work with mixed, additional and special-date schedules. 64 hours tests and phone/desktop preview checks passed; editors and listing data unchanged. Existing sorting retained because no open-status sort exists.
- Business portal step 5: Paystack payments (test mode). Plans R299/R199 monthly or R2,990/R1,990 yearly, paid R50 extra posts and R250/week featuring before approval, automatic refunds on reject/withdraw/expiry, daily renewals with 7 daily retries then lock, 90-day lock ends the claim, Update Card, cancel with yearly unused-month refunds, started-featuring partial refunds, receipt emails, admin Payments page. Hidden behind the switch.
- New Events notification settings: the Art option is worded "Arts & Crafts"; the stored value and backend matching stay "Art" so existing selections keep working. Test and signed-out screen check passed.
- Listings editor: Wellness & Beauty treatment filters can be chosen from shared saved options or added as custom values; accommodation free breakfast and free airport shuttle depend on their parent service being Yes; every category subcategory is offered A–Z down three columns. Nine tests and signed-in editor checks passed without saving listing changes.
- Business portal step 4: featuring. Weekly R250 bookings from next Monday for listings, live events, specials and occasions; 10 paid places per place plus up to 2 manual picks; admin Featuring page with requests and weekly bookings; automatic start, end and expiry; hidden behind the switch.
- Business portal: one shared included post a month across events, specials and occasions; new Add Posts card and month-aware billing tags.
- Business portal posts: Add Happening heading, clearer active-tab underline and quieter inactive labels, more space around the tabs, and submission titles without type prefixes.
- Business portal posts: Events, Specials and Occasions tabs use the Events page treatment, with matching listing-style My Events, My Specials and My Occasions headings and one card per submission.
- Business portal posts: removed the repeated heading, matched the three Add buttons to the shared dark-brown primary buttons, and moved each submission into its own card below.
- Business portal: the listing name and "Edit Listing Details" line are gone from the Events, Specials & Occasions page, and the "Events, Specials & Occasions" link is gone from the Manage Listing page.
- Business editor: Contacts includes labelled company emails with instant saving; business admin emails stay approval-only and remain the claim-verification emails. Save/reload, multiple contacts, server rejection and listing Contact display verified on a hidden test listing, then removed.
- Business editor: tapping Add Another with an empty entry briefly replaces the button with a red error, then restores the button; phone, WhatsApp, socials and email share the behaviour.
- Business editor: Open Hours has an Always Open tickbox at the top right, setting all weekdays to Always Open and locking hours until unticked.
- Business editor: the Facebook, Instagram and other social link fields now say "Facebook Link", "Instagram Link" and "Social Media Link"; a signed-in screen check confirmed all three.
- Business editor: each hours day now shows its name on its own line with the OPEN and CLOSE pickers underneath, for the main week and every extra set; signed-in screen check confirmed all seven days.
- Business editor: the Add Another buttons show by default and only explain themselves after one is tapped while the box above is still empty.
- Business editor: the Email row shows the address on its own line with the label box underneath, saying "Email Address Label ie: Bookings".
- Business editor: the "Opening Hours" card title is removed; the hours week now starts the card.
- Business editor: Other Socials now shows the link on its own row with the label box underneath, saying "Name of Social Platform ie: TikTok".
- Business editor: more space between the cards, now 12px instead of 4px; a signed-in screen check measured each gap.
- Business editor: the phone label box says "Phone Number Label" and the WhatsApp label box says "WhatsApp Number Label". Four tests and a signed-in screen check passed.
- Business editor: the Website row is one bar with the placeholder "Website Link" and no label box; extra website links and the website label are no longer edited there.
- Business editor: Phone and WhatsApp now have a dialling code box and a number box side by side, with the label under each. Nine tests and a signed-in save, reload and restore check passed.
- Business editor: OPEN and CLOSE use scrollable time selectors, with Closed and Always Open choices and existing hours preserved.
- Business editor: the About card title now sits on the same cream bar as Opening Hours, Contacts and Website & Socials, and tapping it moves the cursor into the About box.
- Business editor: Opening Hours, Contacts and Website & Socials card titles; hours days in bold with separate Opens and Closes boxes. Four tests and a signed-in screen check passed.
- Business portal step 3: managers submit events, specials and occasions for approval with a monthly included-or-extra count; admin Submissions page creates hidden drafts (switch still off).
- Occasion editor: Business and Tags & Occasion headings added; multiple menu links and custom titles use pipe-separated menu_link and menu_link_label CSV cells. Thirteen tests and signed-in save/reopen, CSV download and menu display checks passed; temporary data removed.
- Occasions detail page (/occasions/:id, hidden): added occasion image/gallery columns, auto_activate_on_image trigger, linked_listing_id backfill and CSV matching, occasion favourites support, admin Images editor dialog, and the /occasions/:id page matching EventDetail with Menu tab and booking-closed states.
- Occasions: Upcoming and Past admin tabs and sidebar links use an inclusive Johannesburg Show Until cutoff. Past occasions are inactive and cannot be reactivated; backend policies hide them immediately and a daily midnight check switches them off. Sixteen tests plus signed-in import, tab and reactivation checks passed; temporary rows were removed.
- Business portal step 2 (hidden): portal home, listing edit page, admin Listing Edits, import skips claimed listings, proof document deletion. Tests and browser checks passed with no saves or approvals made.
- Accommodation: Wheelchair-Friendly added to the editor, public Accessibility details and Amenities filters. Seven tests passed; signed-in editor and live details checked, desktop/phone filters both show 69 matches.
- Wellness & Beauty: treatment_filters is a pipe-separated category sheet column and editor field; the Treatments filter offers Any plus counted treatments. Tests, signed-in save/reopen/export and browser filter checks passed; temporary data removed.
- Shopping: Any resets Shopping Options only; Shop In-Store, Order Online and Delivery remain available with refinement-aware counts. Added nullable TRUE/FALSE shop_in-store immediately before order_online on category sheets without changing existing data. Twenty-six tests and real shopping CSV download plus desktop/phone filter checks passed.
- Accommodation: Exclusive Use and Self-Catering moved from subcategories into dedicated fields after min_nights on the category sheet. Existing tags migrated (16 Exclusive Use, 35 Self-Catering), old CSV subcategories cannot recreate them, and the editor supports yes/no plus TRUE/FALSE/BOTH. Amenities now includes Exclusive Use; Food & Drinks has counted All, Self-Catering, Has Bar and Has Restaurant options with refinement-aware counts. Thirty-one tests passed; live individual/combined filters, phone editor layout, real export, CSV import/save/reopen and temporary-data cleanup passed.
- Admin Upcoming Events table: drafts (not yet active) sit on top newest-added first, then live events soonest date first with undated recurring events last. Six ordering tests and a signed-in check passed with a temporary draft added and removed.
- Event Hosts: CSV download, template and confirmed upload added with ID-first/name matching and no deletion of omitted hosts. Eighteen tests passed; signed-in create/update/reload/export and desktop/mobile checks passed, temporary host removed and all 25 original hosts unchanged.
- Listing contacts: primary and added email, phone and WhatsApp rows have bin controls; value and label removals save together, including the final remaining contact. Four component tests and a signed-in create/save/remove/reopen check passed; the temporary listing was deleted.
- Reported Users and Moderated Users: branded headings, searchable status views, refresh controls, clearer report details and desktop moderation rows. Signed-in real pages are empty; search/filter and desktop/mobile checks passed, with populated layouts and action dialogs checked using preview-only samples. No moderation actions were submitted.
- (2026-11-17) Admin sidebar: the App Updates group is now a collapsible "Updates & Notifications" (Notifications, App Updates) and Homepage plus Search Suggestions moved under App Content. The group label fits on one line on desktop and phone. Seven navigation checks and signed-in desktop/mobile flows passed; build OK.
- (2026-11-17) Admin navigation now groups Active Specials and Past Specials under Specials, with the page tabs following those URLs, and groups App Store and FAQs under App Content. Six navigation checks and signed-in desktop/mobile browser flows passed; build OK.
- (2026-11-17) Universal listings CSV: is_featured moved out of the middle of the sheet to sit immediately before is_active, so the sheet ends google_place_id, is_featured, is_active. Template, export and import all read the new order; category sheets still carry neither column. Verified on real downloads (705 rows, 10 featured) and 782 passing tests.
- (2026-11-17) Events, Local Channels, Specials and Listings now have Active switches in their editors and admin tables. Existing records stayed active; new image-free records are drafts, first-image activation works, deliberate FALSE stays false, public queries and new/update/reminder notifications are active-gated, and the requested CSV columns and table layouts are live. Verified real downloads, signed-in draft/create/toggle/delete, isolated first-image rules, desktop/phone layouts and 782 passing tests; temporary data and notifications are absent.
- (2026-11-16) Events, Specials, Local Channels and Listings admin tables now save Featured directly from a per-row switch. One real row per table was toggled, refreshed and restored successfully; build OK.
- Custom-label controls have no underline; Shopping has half-width Shop Type with click-to-open Add input and a Products Categories banner.
- Wellness Treatments now reuse the compact Good to Know chip input; custom-label links across business, event and special editors are darker, semibold and underlined. Signed-in add/remove and label-opening checks passed without saving content changes; build OK.
- (2026-11-15) Restaurant Price Level, Meal, Vibe, Cuisine, Foods, Seating and Service Type headings match Amenities and Drinks. Add Hours sits right; Primary, Secondary and Other hours title chips match event hosts; title boxes align with the first time column and remove controls sit at the far right of each heading row. Signed-in desktop and phone checks passed, including adding and removing sets; build OK.
- (2026-11-15) Listings editor: the "Detail Page" banner heading is removed, and "Gallery Images"
  now sits about 32px below the image grid above it (was 12px). Verified live in the signed-in
  editor: Detail Page banner count 0, gap above the chip measured 32px; build OK.
- (2026-11-15) Listings editor: "Gallery Images" now heads the gallery with the events editor's
  Host-chip treatment (dark brown #423324 fill, cream bold text, rounded chip) instead of a plain
  label. Verified live in the signed-in editor: listings chip and events "Host 1" chip report
  identical computed styles (background rgb(66,51,36), colour rgb(251,250,249), radius 14px,
  18px/700, padding 4px 12px, no border); build OK.
- (2026-11-12) Specials editor: Redemption Note moved up into the Discount Type row as column 2,
  labels and boxes level; the Percent Off / Amount off value box now sits beside Freebie Text in
  the row below. Verified live in the signed-in editor (both labels 853.2, both boxes 889.3,
  40px tall); build OK.
- Specials editors: Booking Type starts blank instead of "Website Link" when nothing is set (shared editor and add-new form), and the Title box now takes three quarters of its row with a bigger Featured toggle beside it on the same line. Live signed-in checks passed (title 782px of a 1094px dialog, toggle 50x29 same row, booking select blank and still selectable/clearable); build OK.
- Events CSV: single pipe-separated tag column replaces sub_tag_1/sub_tag_2; existing tags combine on export, unlimited tags read back in editor and shared filters. 13 tests and signed-in four-tag import/readback passed; temporary event removed.
- Event editors: host link types are capitalised, Listing / Link is labelled and disabled under No Link, booking fields align, and an unset booking type starts blank. Three tests and live signed-in editor checks passed; build OK.
- Event editor: Start Time and End Time now share column 1 at quarter width, with Performances beside them in column 2; Price and What's Included label-and-box groups are aligned. Live layout assertions and screenshots passed; build OK.
- Universal listings CSV: details_display_mode column removed from downloads, imports and the reference row; the field stays editable in the backend editor. All 694 listings already hold {}, so no data changed; 760 tests passed.
- Accommodation: sleeps_children removed from the editor, the listing page and both CSV sheets; the database column is left untouched. Verified on Ujabule Lodge (adults 8, children 4) reading "Sleeps 8 People" and on its editor showing only the adults field; 748 tests passed.
- Events and Specials: replaced preset pills with Filters, Clear All and same-row removable chips; faceted counts and independent category/validity selections verified with 24 tests and real desktop/phone selection, removal and clearing.
- Specials: optional Who's it For audiences added to both editors, CSV and individual Details card before social link; signed-in save/reopen/export and empty hiding verified, 12 tests passed.
- Event-page editor: added shared gallery uploads with cropping, removal and events storage paths; signed-in upload/save/reopen and removal readback verified. Existing editor mobile overflow is unchanged.
- Backend-only event gallery import: migration applied and import-gallery-images deployed; six regression tests passed, schema and service-only permissions checked, live missing-key rejection checked; original listing SQL wrapper unchanged. Real keyed imports were not run because the read-only tools cannot invoke service-only wrappers.
- Local Channels: searchable Associated Business selector, exact-title CSV column after meta_2 and linked Business card on Details; signed-in selection/save/navigation, export and invalid-match protection verified; 17 tests passed.
- Local Channels: CSV sort_order removed; Order dialog saves drag-and-drop order; featured-first preserved across All, home, search and saved channels; desktop save/readback and phone controls verified.
- (2026-11-06) Specials CSV: New Only, Active and Passed choices before upload; separate downloads and ID matching; no deletion; signed-in cross-scope protections verified and 38 tests passed.
- (2026-11-06) Events CSV: Past, Upcoming and New Only choices before upload; separate scoped downloads; no deletion; cross-scope guards verified signed-in and 27 tests passed.
- (2026-11-04) Events page: Filters button moved inline at the head of the pill row with a
  count badge and Clear all; both clear buttons now write the address once.
- (2026-11-04) Events page: active date pill's brown count badge checked on a phone screen.
- (2026-11-04) Events page: listed event cards' date, time and location rows tightened to a
  5px gap and 12.5px text, all on shared constants; the two carousels were left alone.
- (2026-11-12) Event editor: title is now a single-line box; Tags / Categories rows sit 6px
  apart; a brown "Description" banner heads the write-up (small duplicate label removed);
  Link Type and Listing / Link label-to-box gaps match host Name at 6px. Verified live.
- (2026-11-12) Event editor: Title box takes three quarters of its row with the bigger
  Featured toggle beside it in the last quarter; "Use the title exactly as typed" stays on
  its own row below. Verified live (title 820px of a 1150px dialog, toggle 53x31, same row).
- (2026-11-13) Listing editor: Title box takes three quarters of its row with the bigger
  Featured toggle beside it in the last quarter, matching the events and specials editors.
  Verified live (title 823.5px of a 1152px dialog, toggle 52.8x30.8, same row, toggles on/off).
- (2026-11-15) Event editor: the "Host 1 / Host 2 / Host 3" title chip fill now matches the
  contacts Add button fill (var(--filter-ink), #423324) instead of the lighter tan primary.
  Verified live (host chip rgb(66, 51, 36), Add buttons rgb(66, 51, 36)).
- (2026-11-15) Listing editor: full-width "Description" and "Good to Know" banners added
  above their blocks in the same style as "Custom Detail Rows"; the small duplicate labels
  above those two fields were removed. Verified live (banners rgb(63,63,70) with rgb(24,24,27)
  border, 20px/700, full width, sitting above the write-up box and the good-to-know input).
- (2026-11-15) Listing editor: every remove control is now a bare X in a brown filled circle
  (28px, rounded-full, bg-primary) — extra opening-hours sets, custom detail rows and
  treatment / product-category rows. No "Remove" word or trash icon left in the editor.
  Verified live (hours set X rgb(113,84,61), 28x28, radius 9999px, no text; custom row X
  identical; 10 treatment rows on NatureAllied all show the same control).
- (2026-11-15) Listing editor Open Hours: every hours-name box is now headed "Open Hours
  Title" and is half width (first set box 551px of a 1152px dialog; extra set box 515px plus
  its brown X inside the same half), and the extra set's weekday names are bold like the
  first set (all 14 spans weight 600, rgb(26,26,26)). Verified live.
- (2026-11-15) Listing editor Restaurants & Cafés pills (Meal, Vibe, Cuisine, Foods,
  Seating, Service Type incl. Drive-Through) now match the Drinks controls: unselected
  rgb(255,255,255) fill, rgb(26,26,26) text, rgb(113,84,61) border; hover rgb(235,233,229);
  selected rgb(113,84,61) fill with rgb(251,250,249) text. Verified live against the Drinks
  option (identical resting and hover values). Build OK.
- (2026-11-15) Listing editor Open Hours (2+ sets): chips now read "Primary Open Hours",
  "Secondary Open Hours", "Other Open Hours" (word "Title" dropped), and each is followed by
  a bold "Title" label in front of the name box, lined up exactly with the weekday rows
  underneath. Verified live: Title label left 367 = Monday 367; box left 475 / right 902 /
  height 40 identical to the Monday box on all three sets; 14px weight 600 rgb(26,26,26).
- (2026-11-15) Accommodation editor: Pricing groups Price Range and both average-price fields;
  Capacity groups Sleeps and Number of Rooms on the same row. Shared tri-state and details
  display controls now separate options with brown vertical dividers. Checked on a populated listing.
- (2026-11-16) Listings admin table: bulk edit removed entirely (button, action bar, the
  /admin/listings/bulk-edit page and its route), and the row/header selection checkboxes are
  gone. Table now starts at Title with 4 columns. Verified signed in: 0 checkboxes, 0 Bulk
  Edit buttons, headers Title/Categories/Featured/actions, old bulk-edit URL renders 404.
- (2026-11-16) Events admin tabs: past events now sit in "Passed", not "Active". The table's
  own date check (which treated recurrence "None" as a recurrence and ignored end times) is
  replaced by isEventPassedForAdmin in src/lib/eventLive.ts, the same rule the public cards use
  for "Event has Passed". Verified signed in: Active (37) / Passed (140), and Morning Start Yoga
  Flow and Goodbye Game Ranger Talk now appear under Passed. Five new tests in eventLive.test.ts.
- (2026-11-17) Reports admin page: the report cards are now one table in the same style as the
  listings/events tables (Report, Description, Status, action column; brown Download CSV button per
  row). Progress, exported-row counts and errors live in the Status cell. Verified signed in: 9 rows,
  and two reports downloaded real files (listings-missing-descriptions.csv 0 rows,
  external-images.csv 3 rows) with the Status cell reading the same counts.
- (2026-11-17) Categories admin table: the "Type" column (Quick/Featured) is removed from the
  header and every row; the drag handle stays fixed at 32px and Title, Listings and Actions now
  split the rest of the width evenly (measured 289px each). The Quick/Featured switch is still in
  the category editor dialog.
- (2026-11-17) Reports admin table: new first "Type" column (Listings / Events / Specials /
  External) taken out of the report names; report names now start with a capital and carry no
  dash; Description wraps instead of truncating and is narrower (32%), Status narrower (14%).
- (2026-11-17) Homepage admin editor: every card's title row is now a full-width header strip on
  the warm primary-tint fill (rounded top corners, hairline below) so it reads apart from the
  white body, and the section-title pencil is a solid dark-brown circle with a white icon.
  Verified signed in: all five cards measured band rgb(246,241,234) against a white body,
  spanning the card edges, with the edit button at rgb(66,51,36).
- (2026-11-17) App Updates admin page: rebuilt for readability. Bold page and section headings,
  a "Compose Update" card with a tinted header strip, live 0/120 and 0/500 character counts,
  hairline-separated send row, a proper empty state, and broadcast history as bordered cards with
  the sent count. Verified signed in: headings at weight 700 (30px page, 18px sections), send
  button disabled until a title is typed, counter tracked 18/120 then back to 0/120, and no
  broadcast was sent during the check.
- (2026-11-17) FAQs admin page: section headers made prominent. Each section card has a warm sand
  header strip with a bold 20px heading, a "N questions" count plus hidden count, bolder 15px
  question text, centred empty state, and the page heading on the shared heading treatment.
  Verified signed in on desktop and phone: five sections, band rgb(246,241,234) on white cards,
  headings 20px/700, buttons wrap inside the strip on phone.
- (2026-11-17) Search Suggestions admin page: rebuilt into two cards (Suggested Listings, Add Listings)
  on the shared admin treatment with tinted header strips, a dark-brown "N of 15" badge, white row tiles
  with hairline borders, a search box with a clear button and result count, dashed empty and full states,
  and an auto-save footer. Ordering is now drag-and-drop (dnd-kit, keyboard operable) instead of tiny
  up/down arrows. Curated or addable listings that are not active show a "Not live" chip plus a warning
  that users will not see them. Verified signed in: 10 rows, add then remove round trip 10 to 11 to 10,
  29 results for "ca", row fill rgb(255,255,255), no phone overflow.
- Done: Business portal Events, Specials & Occasions moved to their own page /business/listing/:id/posts, with links both ways and a second button on /business.
- Done: Business portal payments updated for SA consumer law (no yearly auto-renew, year-end email, move to monthly, new yearly cancel and admin end refunds, cooling-off tick box, rules on Plan & Billing). Test mode.
- Done: "Something out of date?" card on listing pages keeps only its title and the Suggest an Edit button; the middle sentence is removed on every tab.
- Done: "Something out of date?" card drops its flag icon, and the card is removed from the listing Location tab.
- Done: Profile page "SAVED" stat now counts the same items as the "All" pill below it, instead of every row in the favourites table.
- Done: Profile page All tab holds every saved item in one list with no "Show Past" drop down, and every finished item (event, deal or occasion) wears the same red "N Days Ago" bar the Events past tab uses.
- Done: Listing page info card between the title and the tabs (Hours, Rating, Location rows) replaces the status line, holiday note, rating/Favourited line and distance line; public holiday state asks on WhatsApp or Call; the favourite-count hook stays in the page for the heart button.
- Grouped notification titles now read "& 11 Others" with a capital O.
- Done: Connections page redesign: pill tabs, search, Following/Requested/Follow Back buttons, unfollow bottom sheet for everyone with Undo on public accounts only, "Follows you" tag, remove a follower, new list card and bottom cards. No database changes.
- Done: Another user's profile card avatar now uses the shared Connections avatar: initials on that person's flat warm tint in dark ink, no gradient.
- Done: Another person's profile page redesigned to the brief: round top-bar buttons with no title, large avatar and name, plain stats line, full-width Follow button, "[First name]'s Saves" with segmented tabs and one white list card, new empty state. App colours kept; no data changes.
- Done: On another person's profile, saved listing cards show only the category on the second line, with no location.
- Done: On another person's profile, the "N Saved X" line under the tabs is removed and each Saves tab pill now shows its own count in brackets.
- Done: Health & Medical listings gained six fields (practitioners, medical_aid, consultation_options, patients, appointment_policy, services) on the category CSV, in the backend editor and on the listing Details tab.
- Done: Tourists Corner public page at /tourists-corner with rows on the account and guest profile pages, a Getting Here holding page, and an admin image screen under App Content.
- Done: Tourists Corner guide pages, Getting Here and SIM & Data, with real listing rows and a hero image slot each in admin.
- Done: Tourists Corner Local Lingo and Money & Tips guide pages with shared cards, section pills, real bank tiles and admin hero image slots. Guest checks at 393px covered every section and all 26 word rows with no overflow or clipping; all four guide hero upload controls matched without saving an image.
- Pending (waits on Robyn's briefs): Tourists Corner inner pages (Kruger Gates, Money & Tips, Health & Safety, Weather, Open Late, Local Lingo, Top 10, Plan Your Stay and Day Trips destinations) and drive times for Blyde River Canyon and Kruger Self-Drive.
- Done: Tourists Corner Weather, Health & Safety and Malaria guide pages with season, checklist, call-row and product cards, real pharmacy and doctor tiles, and admin slots for two heroes and two repellent photos. Guest checks at 393px covered every section; call rows dial 112, 10111, 10177 and 010 300 0280. Admin slots not opened in a browser.
- Done: Tourists Corner update: Getting Here now covers arriving only (By Air, By Road) with the Who Flies Here link card; new Getting Around and Who Flies Here guide pages; Open Late tile replaced by Getting Around; admin slots for two heroes and four airline logos. Guest checks at 393px covered pills, the link card, back buttons and the bottom nav. Admin slots not opened in a browser.
- Done: "Verified" tick label under the title on listing pages for claimed listings with a paid-up plan (active or cancelling, inside the paid period); a plain label, hidden for everyone while business features are off. Checked with browser-only answers on phone and desktop; the real switch was not changed.
- Done: Category page listing cards lose the heart (not tied to the business switch); icon-only Verified mark top-right on listing card pictures (category, Home carousels, Tourists Corner tiles, Explore rows, My Profile saved listings), one request per list, hidden while business features are off. Checked with browser-only answers on phone and desktop; saved listing cards on My Profile not opened in a browser.
- Done: Fuel Stations admin section (left panel entry, table, Download Template, Export CSV, Import CSV, Add Fuel Station) loaded with the 17 stations from the Fuel Stations master sheet, all inactive; a blank brand is saved as "Independent"; convenience shop is Yes / No / blank. Checked signed in as admin: add, edit, delete, search, import preview and export.
- Done: Public Fuel Stations page at /fuel-stations (active stations only, HOEDSPRUIT TOWN then SURROUNDING AREAS, nearest first) with a station pop-up sheet (Directions, Call, Suggest an Edit); Explore card links to it with a live count. Guest check at 393px covered all 17 rows, order, sheet open and close, Directions and Call links, and opening the Suggest an Edit form; no suggestion was sent, and the listing page's Suggest an Edit was not reopened in a browser after moving to the shared form.
- Done: Explore Open Now is a switch under the Quick Filters chips (shared with the category pages); Emergency Services left out of All Categories with a matching count; info card lines in sentence case ("Closes at", "from town"); closing times grey while open and amber in the last hour on listing cards, saved cards, the Opening Hours line and the info card.
- Done: Special card footers use muted grey for the crossed-out price and #A3472A for the offer line; "YOUR LOWVELD LOCAL" label removed from the signed-out Profile card; Submissions "Promotions" renamed "Specials"; info card rating link reads "Reviews"; Explore shows a skeleton bar instead of zero counts while loading; warm skeleton cards and picture skeletons on Explore and category pages, with the pulse off under Reduce Motion.
- Done: Explore All Categories grid cards are square full-photo tiles with a dark fade, two-line Nohemi names and listing counts on the photo; grid loading uses square warm skeletons, and the Grid/List choice is remembered on the device. List view is unchanged. Checked all 23 cards at 1280px, 393px and 320px, with a lowest measured text contrast of 8.37:1; 39 related tests pass. The matching admin preview component is updated but is not mounted on the current admin screen.
- Done: Event date badges on photos read day first and sit top left. The Events page round badge moved from top right to top left (8px in, matching the Home pill) with the day above the month; the Occasion label on poster cards moved to the top right; Home pill ranges read "18 - 20 DEC". The admin crop guide matches. List rows, detail pages and Saved are unchanged.
- Done: 24-hour time everywhere. One shared time helper formats every time as HH:MM with ranges as "09:00 - 16:00": category and Saved cards ("Closes 21:00"), the listing info card ("Closes at 21:30"), Opening Hours line, hours table and special hours, Events page, event and occasion pages, and Home Upcoming Events. No data was changed; a spreadsheet of the 159 typed AM/PM entries is in Files for Robyn to fix in her sheets. All 1,223 tests pass; checked at 393px and 320px.
- Done: Home shortcuts are eight small tiles in a four-column, two-row grid: Emergencies, Eat, Stay, Do, Shop, ATMs, Fuel and Tourists Corner. White 16px cards use 36px icon circles, with the red emergency circle matching Explore. Existing 24px and 44px surrounding gaps preserved. Checked at 1280px, 393px and 320px, every guest destination, keyboard focus and enlarged labels. No horizontal overflow or page errors. Nothing published.
- Done: Listing pages show no bottom nav; the action buttons sit in a solid white bar fixed to the bottom in its place (equal-width tiles, 16px radius, first one brown), nothing floats over content and the page pads by the bar's measured height. Event, Occasion, Special and Local Channel pages still float their bars above the nav, awaiting Robyn's decision.
- Done: Explore Emergency Services is now solid #C0392B with white text and arrow, a white siren circle and a soft red shadow; white on red measures 5.44:1. A full-width Tourists Corner card sits below ATMs and Fuel Stations with a cream surface, brown border and luggage circle, opening /tourists-corner. The top group uses 10px vertical gaps. Checked at 1280px, 393px and 320px, including guest links, keyboard focus, search, filters, Open Now and Grid/List controls; no overflow or browser errors. Long Tourists Corner text ellipsises at 320px to remain on one line. Nothing published.

- Done: Specials page headings renamed to "Featured Specials" and "More Specials"; list counts show only the number in brackets, including filtered views. All existing styling, ordering and section membership kept. Checked at 1280px, 393px and 320px; nothing published.

- In progress: Event prices move to From, Currency and Amount fields (events only), with the backend writing events.price. Built: admin add and edit forms with a live preview, events sheet columns price_prefix, price_currency, price_amount (old price column still accepted, missing columns leave prices alone), daily rates job (not switched on). Waiting on Robyn: approval of the Stage A SQL (backup, new fields, price rule, one test event). Stage B (Robyn publishes the web admin and confirms, dry run, fill in 183 rand and free events, switch on daily update, list of skipped events) only after she confirms the phone test.
- Done (Stage A of event prices): backup of all 227 event prices taken; new fields, price rule and rates list added; rates loaded once (22 Dec 2026); one test event filled in (Awaken the Wild Yoga & Safari Retreat: From, USD, 3595, now "From ± R64,200"); no other price changed, no notification sent. Waiting on Robyn: phone check in the live app. Stage B still to do, in order: Robyn publishes the web admin and confirms she has checked the price fields and import page; dry run on the 183 rand and free events; show SQL and fill them in; switch on the daily update (20:11 SA time); give Robyn the list of 18 skipped events.
- Done (Stage B step 8 of event prices, dry run only, 23 Dec 2026): Robyn confirmed the phone test, published the web admin and checked the edit form and import page. Dry run read-only: 183 rand and Free events (85 "R", 56 "From R", 42 "Free") would be filled in with 0 price text changes. Fill-in SQL saved at .lovable/reviews/event-prices-stage-b-fill.sql, skipped list at .lovable/reviews/event-prices-stage-b-skipped.md. Waiting on Robyn's yes before filling in; the daily update stays off until then.
- Done (Stage B complete, 23 Dec 2026): filled in the 183 rand and Free events (0 price text changes against backup) and the 9 upcoming foreign currency events, updated the two Doris Iding price notes to "Per person sharing", left the 6 past foreign currency events and all active/hidden states unchanged, and switched on the daily 20:11 SA time (18:11 UTC) exchange-rate and price update. Confirmed one scheduled run returned 200 and refreshed the saved rates with no notifications sent. Nothing published.

- Done: Events gained Not Included and a Schedule (label and text pairs). Migration 0074_event_not_included_and_schedule adds three empty fields; events sheet has not_included, schedule_label and schedule (missing columns leave values alone, mismatched schedule cells leave the schedule unchanged with a message); add and edit forms have Not Included and a shared Schedule section; event page shows "Included", "Not Included" and a Schedule card. All 1,281 tests pass; checked in a browser with browser-only sample values, nothing saved to real events. Nothing published.

- Done: Events-only Price Options, paired typed labels and prices in the CSV, add/edit forms and Details Pricing card. Migration 0075_event_price_options, regenerated types and matching Included access. All 1,290 tests and typecheck pass; 360px page and both forms checked with browser-only samples and intercepted saves. Main price and cards untouched; no real event samples saved and nothing published.
