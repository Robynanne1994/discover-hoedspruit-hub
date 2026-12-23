-- Stage B fill-in for rand and Free events. NOT RUN YET: waiting for Robyn's yes.
-- Dry run on 23 Dec 2026: 183 events would be filled in, 0 would change their price text.
--
-- It skips:
--   * any event that already has an amount (the test event, or anything edited since)
--   * any event whose Price Notes mention a foreign currency
--   * any event with no price, or wording that is not a rand price or "Free"
--   * any event whose price text would not come out exactly the same
--   * the hidden event "TEST price import - delete me"
-- Saving the three fields makes the backend rewrite events.price with the same rule
-- as below, so the text stays identical. No notification is sent for a price change.

WITH candidates AS (
  SELECT
    e.id,
    e.price,
    CASE WHEN e.price LIKE 'From %' THEN 'From' END AS new_prefix,
    CASE WHEN e.price = 'Free' THEN 0
         ELSE replace(regexp_replace(e.price, '^(From )?R', ''), ',', '')::numeric
    END AS new_amount
  FROM public.events e
  WHERE e.price_amount IS NULL
    AND e.price_currency IS NULL
    AND e.price_prefix IS NULL
    AND e.title <> 'TEST price import - delete me'
    AND array_to_string(e.price_notes, ' | ') !~* '(\$|USD|£|GBP|€|EUR|CHF|dollar|pound|euro|franc)'
    AND (e.price = 'Free'
         OR e.price ~ '^(From )?R[0-9]{1,3}(,[0-9]{3})*(\.[0-9]{2})?$')
),
worded AS (
  SELECT c.*,
    CASE WHEN c.new_amount = 0 THEN 'Free'
         ELSE (CASE WHEN c.new_prefix = 'From' THEN 'From ' ELSE '' END) || 'R' ||
              CASE WHEN c.new_amount = trunc(c.new_amount)
                   THEN to_char(c.new_amount, 'FM999,999,999,990')
                   ELSE to_char(c.new_amount, 'FM999,999,999,990.00') END
    END AS new_text
  FROM candidates c
)
UPDATE public.events e
SET price_prefix   = w.new_prefix,
    price_currency = 'ZAR',
    price_amount   = w.new_amount
FROM worded w
WHERE e.id = w.id
  AND w.new_text = w.price          -- only when the price text stays exactly the same
  AND e.price_amount IS NULL;       -- never touch an event that already has an amount

-- Check afterwards (read-only). Expect: filled 184 (183 + the test event),
-- changed_text 1 (the test event only).
SELECT
  count(*) FILTER (WHERE e.price_amount IS NOT NULL)              AS filled,
  count(*) FILTER (WHERE e.price IS DISTINCT FROM b.price)        AS changed_text
FROM public.events e
JOIN public.event_price_backups b ON b.event_id = e.id;
