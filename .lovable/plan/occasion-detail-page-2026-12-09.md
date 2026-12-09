# Occasion Detail Page

Build a hidden detail page at /occasions/:id, styled exactly like the event page. No links to it anywhere yet; nothing users see today changes.

## 1. Database (occasions)
- New columns: image_url, detail_image_url, homepage_image_url, saved_image_url, search_image_url, poster_image_url, gallery_images (text array), auto_activate_on_image (default false), linked_listing_id (uuid).
- Backfill linked_listing_id by matching linked_listing to a listing title (case-insensitive). All 4 current occasions have a linked listing name.
- Add occasions to the shared image-activation rule used by events, so an occasion stays inactive until it has an image, then switches itself on. The existing Show Until expiry rule still wins.
- Saved items currently only accept listing, event, special and resource. Widen that rule to also accept "occasion" so the heart works.

## 2. CSV
- Import sets linked_listing_id by matching the linked listing title.
- Image and gallery columns are not in the CSV, so import never touches them. Export unchanged.

## 3. Page /occasions/:id
- New OccasionDetail page reusing EventDetail's hero, back/share/save buttons, title sheet, sticky tabs, cards and action bar. EventDetail itself is not changed beyond pulling out shared pieces only if needed with identical output.
- Shows only active occasions not past Show Until (occasionVisibility); otherwise the not-found state.
- Title sheet: tags, title, status dot (Upcoming / Happening Today / Occasion has Passed) with date, time or "Multiple times", location to directions.
- Tabs, each hidden when empty: About (description, Hosted by card linking to /listing/:id), Details (Occasion Details card, Pricing card), Menu (menu_text with **bold** as headings, line breaks kept, View Full Menu button), Contact, Booking (one row per link, Book by row, "Booking is not required"), Gallery, Location.
- Action bar: Book, social, Directions, Calendar. After the booking deadline or once passed, Book and booking rows grey out with "Bookings closed".
- Save uses item type "occasion"; share uses /occasions/:id; SEO as on the event page. No edit pencil.

## Technical details
- New lib occasionDetail.ts: status label, booking-closed rule, menu text parsing, booking rows; with tests.
- Route added in App.tsx; AGENTS.md rule for occasionDetail.
- roadmap.md: add the line to Done, never removing entries.

## 4. Admin image editor
- Each row in the admin Occasions table gets an Images button opening a small editor, built like the events image tools: upload or replace each display image and manage the gallery (add, remove, reorder).
- Uses the same image storage and cropping tools events use; adding the first image switches an image-free draft on, as with events.
- The 4 current occasions have no images; they stay as they are until you add images or edit them.
