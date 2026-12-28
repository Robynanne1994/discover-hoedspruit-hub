# Email me every Suggest an Edit

## What you will get

Every new suggestion (listing or fuel station) sends one email to admin@hellohoedspruit.co.

- **Subject:** "Suggest an Edit: {name}", or "New Suggest an Edit" if the name cannot be read.
- **Body:** sender's name, sender's email, date and time (South African time, 24-hour) and the full message with line breaks.
- **Reply:** pressing Reply goes to the sender. The sender gets no email.
- **Apps:** it happens on the server, so current iOS, Android and web users are covered. No screen changes and no app release.
- **Goes live as soon as it is built.** There is nothing to publish, because preview and the live apps share one backend.

## How it works

```text
Suggestion saved (as today)
  -> database trigger records it in the email log and passes on only its id
  -> new small server function reads that row
  -> existing email sender and queue
  -> admin@hellohoedspruit.co
```

The suggestion is saved first and the email follows separately. If the email fails, the user still sees the success message and the failure is logged.

## Two security gaps this also closes

Your point 8 cannot be met without closing these.

1. **The email queue is open.** The permission settings let anyone holding the app's public key add, read or delete queued emails. Adding one could send any email from your domain. I read this from the permissions and have not tried it.
2. **The email sender is open.** It accepted a harmless test request made with only the public key (it named an email that does not exist, so nothing was sent). Someone could send your four business emails to any address, with their own wording and button link.

The fix lets only your own server use both. Your existing emails do not change. Nothing in the app calls either one directly; receipts and billing notices are sent from the server.

## Good to know

- Every app email gets an unsubscribe link, and it cannot be removed. **Do not click it** on these, or all app emails to admin@ will stop.
- "Every new row" means exactly that. Today only Suggest an Edit writes to that table.
- Anyone can submit the form without signing in, so spam submissions would reach your inbox. No limit is added (see Optional ideas).
- The 9 suggestions already saved will not be emailed.

## How you can test it safely

**My checks first, none of which sends an email**
- Automated tests for the subject, time, line breaks, reply address, one-email rule and failure logging.
- Confirm that a request with the public key is now refused by the email sender and by the new function.
- Confirm from the permissions that the public can no longer use the queue.

**Then your test, on your phone with the current app**
1. Sign out, so you can type any name and email.
2. Open a listing and choose Suggest an Edit. Use a second email address of yours, not admin@.
3. Write "TEST please ignore" in the details, on two or three lines.
4. Check that you see the usual success message.
5. Check admin@ within a few minutes (also spam): one email, correct listing name, South African time, line breaks kept.
6. Press Reply and check that it is addressed to your second address. Check that address received nothing.
7. Repeat once from a fuel station.
8. Tell me when done. I will check the email log shows one "sent" entry per test. You can then delete the two test rows.

That test also proves the locked-down sender and queue still deliver for your own server, which is how receipts are sent.

I will not force a failure on the live system. The failure path is covered by tests and by reading through the trigger.

## Technical details

**Order of work:** code and tests, deploy the functions, then apply the database change, so the trigger never calls a missing function. I will show the full SQL before running it.

**Database (one additive migration)**
- A random secret generated inside the database (Vault), the same pattern push alerts use, plus a check function that only the server can execute.
- `AFTER INSERT` trigger on `contact_submissions`. It writes a `pending` row to `email_send_log` (`message_id` = row id) and calls the new function through `pg_net` with the id and the secret. The whole body is wrapped so an error can never block the insert; a failed hand-off is logged as `failed`.
- If the server function cannot be reached at all, the entry stays `pending`, not `sent`.
- Queue fix:
```sql
REVOKE EXECUTE ON FUNCTION public.enqueue_email(text, jsonb),
  public.read_email_batch(text, integer, integer),
  public.delete_email(text, bigint),
  public.move_to_dlq(text, text, bigint, jsonb)
FROM PUBLIC, anon, authenticated;
```

**Functions**
- New `contact-submission-email`: rejects calls without the secret, takes only a row id, reads the content from the database, skips rows already sent, calls `send-transactional-email` with the row id as idempotency key, and logs `failed` if that call fails.
- New template `suggest-edit-notification` in the registry, with fixed recipient admin@hellohoedspruit.co and a reply-to taken from the sender's email (ignored if it is not a valid address). Subject is kept to one line.
- `send-transactional-email`: server key only; optional reply-to and log-by-row-id, both defined by the template, so other templates behave as before.
- `process-email-queue`: one line to pass reply-to through. Emails without one are unchanged.
- Parsing and formatting helpers in `supabase/functions/_shared/`, with tests. A function entry in `supabase/config.toml`.
- A new entry in `roadmap.md`; existing entries stay.

Not touched: `SuggestEditSheet.tsx`, any screen, other emails' content, the business features switch. Nothing is published.

## Optional ideas

- A limit, such as 20 suggestion emails an hour, to protect your inbox from spam.
