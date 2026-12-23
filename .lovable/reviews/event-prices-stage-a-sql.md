# Event prices: SQL for Stage A

Nothing below has been run yet. It runs in two parts.

## Part 1: backup, new fields and the price rule

This changes no event's price. Every event starts with the three new fields empty, and an event with no amount is left exactly as it is.

```sql
-- 1. Backup of every event's current price, taken before anything else.
CREATE TABLE public.event_price_backups (
  event_id uuid PRIMARY KEY,
  title text NOT NULL,
  price text,
  price_notes text[] NOT NULL DEFAULT '{}',
  backed_up_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.event_price_backups TO service_role;
ALTER TABLE public.event_price_backups ENABLE ROW LEVEL SECURITY;

INSERT INTO public.event_price_backups (event_id, title, price, price_notes)
SELECT id, title, price, price_notes FROM public.events;

-- 2. Saved exchange rates: rand per one unit of each foreign currency.
CREATE TABLE public.event_exchange_rates (
  currency text PRIMARY KEY CHECK (currency IN ('USD', 'GBP', 'EUR', 'CHF')),
  zar_per_unit numeric NOT NULL CHECK (zar_per_unit > 0),
  rate_date date NOT NULL,
  fetched_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.event_exchange_rates TO service_role;
ALTER TABLE public.event_exchange_rates ENABLE ROW LEVEL SECURITY;

-- 3. The three new event fields. All start empty, so no event changes here.
ALTER TABLE public.events
  ADD COLUMN price_prefix text,
  ADD COLUMN price_currency text,
  ADD COLUMN price_amount numeric,
  ADD CONSTRAINT events_price_prefix_check
    CHECK (price_prefix IS NULL OR price_prefix = 'From'),
  ADD CONSTRAINT events_price_currency_check
    CHECK (price_currency IS NULL OR price_currency IN ('ZAR', 'USD', 'GBP', 'EUR', 'CHF')),
  ADD CONSTRAINT events_price_amount_check
    CHECK (price_amount IS NULL OR (price_amount >= 0 AND price_currency IS NOT NULL));

-- 4. The one rule that words a price. Returns NULL when there is no amount,
--    or when a foreign currency has no saved rate yet.
CREATE FUNCTION public.event_price_text(p_prefix text, p_currency text, p_amount numeric)
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_from text := CASE WHEN p_prefix = 'From' THEN 'From ' ELSE '' END;
  v_rate numeric;
  v_zar numeric;
BEGIN
  IF p_amount IS NULL OR p_currency IS NULL THEN RETURN NULL; END IF;
  IF p_amount = 0 THEN RETURN 'Free'; END IF;

  IF p_currency = 'ZAR' THEN
    RETURN v_from || 'R' || CASE
      WHEN p_amount = trunc(p_amount) THEN to_char(p_amount, 'FM999,999,999,990')
      ELSE to_char(p_amount, 'FM999,999,999,990.00')
    END;
  END IF;

  SELECT zar_per_unit INTO v_rate FROM public.event_exchange_rates WHERE currency = p_currency;
  IF v_rate IS NULL THEN RETURN NULL; END IF;

  v_zar := p_amount * v_rate;
  -- Nearest R100, or nearest R10 when under R1,000.
  v_zar := CASE WHEN v_zar < 1000 THEN round(v_zar / 10) * 10 ELSE round(v_zar / 100) * 100 END;
  v_zar := greatest(v_zar, 10);
  RETURN v_from || '± R' || to_char(v_zar, 'FM999,999,999,990');
END;
$$;
REVOKE EXECUTE ON FUNCTION public.event_price_text(text, text, numeric) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.event_price_text(text, text, numeric) TO authenticated, service_role;

-- 5. Fills in events.price on every save.
CREATE FUNCTION public.sync_event_price()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_text text;
BEGIN
  -- Only the "put prices back" routine sets this, for its own transaction.
  IF current_setting('app.skip_event_price_sync', true) = 'on' THEN RETURN NEW; END IF;

  IF NEW.price_amount IS NOT NULL THEN
    v_text := public.event_price_text(NEW.price_prefix, NEW.price_currency, NEW.price_amount);
    IF v_text IS NOT NULL THEN
      NEW.price := v_text;
    ELSIF TG_OP = 'UPDATE' THEN
      NEW.price := OLD.price;            -- no rate saved yet: keep the price as it is
    END IF;
  ELSIF TG_OP = 'UPDATE' AND OLD.price_amount IS NOT NULL
        AND NEW.price IS NOT DISTINCT FROM OLD.price THEN
    NEW.price := NULL;                   -- amount cleared: clear the price
  END IF;
  -- Amount never filled in: price left exactly as it is.
  RETURN NEW;
END;
$$;

CREATE TRIGGER sync_event_price
BEFORE INSERT OR UPDATE ON public.events
FOR EACH ROW EXECUTE FUNCTION public.sync_event_price();

-- 6. Daily update: current and upcoming foreign-currency events only, and
--    only those whose price text would actually change. Not switched on yet.
CREATE FUNCTION public.refresh_foreign_event_prices()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count integer;
BEGIN
  UPDATE public.events e
  SET price_amount = e.price_amount
  WHERE e.price_amount > 0
    AND e.price_currency IS NOT NULL
    AND e.price_currency <> 'ZAR'
    AND (coalesce(e.end_date, e.start_date) IS NULL
         OR coalesce(e.end_date, e.start_date) >= (now() AT TIME ZONE 'Africa/Johannesburg')::date)
    AND public.event_price_text(e.price_prefix, e.price_currency, e.price_amount) IS NOT NULL
    AND public.event_price_text(e.price_prefix, e.price_currency, e.price_amount) IS DISTINCT FROM e.price;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.refresh_foreign_event_prices() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.refresh_foreign_event_prices() TO service_role;

-- 7. Put every price back from the backup and empty the three new fields.
CREATE FUNCTION public.restore_event_prices_from_backup()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count integer;
BEGIN
  PERFORM set_config('app.skip_event_price_sync', 'on', true);
  UPDATE public.events e
  SET price = b.price, price_prefix = NULL, price_currency = NULL, price_amount = NULL
  FROM public.event_price_backups b
  WHERE b.event_id = e.id
    AND (e.price IS DISTINCT FROM b.price OR e.price_amount IS NOT NULL
         OR e.price_currency IS NOT NULL OR e.price_prefix IS NOT NULL);
  GET DIAGNOSTICS v_count = ROW_COUNT;
  PERFORM set_config('app.skip_event_price_sync', 'off', true);
  RETURN v_count;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.restore_event_prices_from_backup() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.restore_event_prices_from_backup() TO service_role;
```

## Part 2: the one test event

Run only after Part 1 and after today's exchange rates have been loaded once. It touches one event, "Awaken the Wild Yoga & Safari Retreat". Its price changes from "From R63,800" to about "From ± R64,200".

```sql
UPDATE public.events
SET price_prefix = 'From', price_currency = 'USD', price_amount = 3595
WHERE id = 'abafc4b6-3551-4108-8297-64509317b72c';
```

## Not included

- Filling in the other events. That is Stage B.
- The daily update. That is Stage B.
