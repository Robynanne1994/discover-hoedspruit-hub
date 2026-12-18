# Search functions: SQL for approval

Four read-only functions. They add no tables and change no data. Each returns active rows only, and nothing from the business portal or claims.

- `search_listings`: title, the extra fields and category matches, ranked in that order
- `search_specials` and `search_events`: title plus the extra fields, with today's date rules
- `search_top_categories`: the categories with the most active listings, for the nothing-found card

```sql
-- Wider search for the Search page. Read-only functions: they change no data.
-- They run with the visitor's own access, so only active rows can ever be returned.

create or replace function public.search_listings(
  _term text,
  _category_ids uuid[] default '{}',
  _limit int default 100
)
returns table (
  id uuid, title text, title_override text, location text, is_featured boolean,
  image_url text, detail_image_url text, card_image_url text,
  homepage_image_url text, saved_image_url text, search_image_url text,
  category_title text, match_group int, match_field text, match_value text,
  total_count bigint
)
language sql stable security invoker set search_path = public
as $$
  with t as (
    select left(btrim(coalesce(_term, '')), 80) as term
  ),
  p as (
    select
      t.term,
      char_length(t.term) >= 2 as wide,
      '%' || replace(replace(replace(t.term, '\', '\\'), '%', '\%'), '_', '\_') || '%' as pat,
      nullif(array_to_string(regexp_split_to_array(
        regexp_replace(lower(t.term), '[^[:alnum:]]', '', 'g'), ''), '[^a-z0-9]*'), '') as title_re
    from t
  ),
  m as (
    select
      l.id, l.title, l.title_override, l.location, l.is_featured, l.created_at, l.category_id,
      l.image_url, l.detail_image_url, l.card_image_url,
      l.homepage_image_url, l.saved_image_url, l.search_image_url,
      case when p.title_re is not null then l.title ~* p.title_re
           else l.title ilike p.pat escape '\' end as title_hit,
      case when p.wide then (select x from unnest(l.foods) x where x ilike p.pat escape '\' limit 1) end as food_hit,
      case when p.wide then (select x from unnest(l.cuisine) x where x ilike p.pat escape '\' limit 1) end as cuisine_hit,
      case when p.wide and l.card_primary_subcategory ilike p.pat escape '\' then l.card_primary_subcategory end as sub_hit,
      p.wide and coalesce(
           regexp_replace(coalesce(l.description, ''), '<[^>]*>', ' ', 'g') ilike p.pat escape '\'
        or regexp_replace(coalesce(l.long_description, ''), '<[^>]*>', ' ', 'g') ilike p.pat escape '\'
        or l.specialities ilike p.pat escape '\'
        or l.location ilike p.pat escape '\'
        or array_to_string(
             coalesce(l.meal, '{}') || coalesce(l.vibe, '{}') || coalesce(l.good_to_know, '{}')
             || coalesce(l.services_offered, '{}') || coalesce(l.services, '{}') || coalesce(l.treatments, '{}')
             || coalesce(l.product_categories, '{}') || coalesce(l.primary_product_categories, '{}'),
             E'\n') ilike p.pat escape '\'
        , false) as other_hit,
      coalesce(cardinality(_category_ids), 0) > 0 and (
           l.category_id = any(_category_ids)
        or exists (select 1 from listing_categories lc
                   where lc.listing_id = l.id and lc.category_id = any(_category_ids))
      ) as category_hit
    from listings l cross join p
    where l.is_active = true and p.term <> ''
  ),
  r as (
    select m.*,
      case
        when title_hit then 1
        when food_hit is not null or cuisine_hit is not null or sub_hit is not null or other_hit then 2
        when category_hit then 3
      end as grp
    from m
  )
  select
    r.id, r.title, r.title_override, r.location, r.is_featured,
    r.image_url, r.detail_image_url, r.card_image_url,
    r.homepage_image_url, r.saved_image_url, r.search_image_url,
    c.title as category_title,
    r.grp as match_group,
    case when r.grp = 2 then
      case when r.food_hit is not null then 'foods'
           when r.cuisine_hit is not null then 'cuisine'
           when r.sub_hit is not null then 'subcategory'
           else 'other' end
    end as match_field,
    case when r.grp = 2 then coalesce(r.food_hit, r.cuisine_hit, r.sub_hit) end as match_value,
    count(*) over () as total_count
  from r
  left join categories c on c.id = r.category_id
  where r.grp is not null
  order by r.grp,
           r.is_featured desc nulls last,
           case when r.grp = 1 then r.created_at end desc nulls last,
           r.title, r.id
  limit least(greatest(coalesce(_limit, 100), 1), 200);
$$;

create or replace function public.search_specials(_term text, _limit int default 100)
returns table (
  id uuid, title text, title_override text, business_name text, valid_until date, is_featured boolean,
  image_url text, detail_image_url text, homepage_image_url text,
  featured_image_url text, saved_image_url text, search_image_url text,
  total_count bigint
)
language sql stable security invoker set search_path = public
as $$
  with t as (
    select left(btrim(coalesce(_term, '')), 80) as term
  ),
  p as (
    select
      t.term,
      char_length(t.term) >= 2 as wide,
      '%' || replace(replace(replace(t.term, '\', '\\'), '%', '\%'), '_', '\_') || '%' as pat,
      nullif(array_to_string(regexp_split_to_array(
        regexp_replace(lower(t.term), '[^[:alnum:]]', '', 'g'), ''), '[^a-z0-9]*'), '') as title_re
    from t
  )
  select
    s.id, s.title, s.title_override, s.business_name, s.valid_until, s.is_featured,
    s.image_url, s.detail_image_url, s.homepage_image_url,
    s.featured_image_url, s.saved_image_url, s.search_image_url,
    count(*) over () as total_count
  from specials s cross join p
  where s.is_active = true
    and p.term <> ''
    and (s.valid_until is null or s.valid_until >= (now() at time zone 'utc')::date)
    and (
      case when p.title_re is not null then s.title ~* p.title_re
           else s.title ilike p.pat escape '\' end
      or (p.wide and coalesce(
           regexp_replace(coalesce(s.description, ''), '<[^>]*>', ' ', 'g') ilike p.pat escape '\'
        or s.business_name ilike p.pat escape '\'
        or s.card_deal_text ilike p.pat escape '\'
        or s.tag ilike p.pat escape '\'
        or s.sub_tag_1 ilike p.pat escape '\'
        or s.sub_tag_2 ilike p.pat escape '\'
        or array_to_string(coalesce(s.tags, '{}'), E'\n') ilike p.pat escape '\'
        , false))
    )
  order by s.is_featured desc nulls last, s.created_at desc, s.id
  limit least(greatest(coalesce(_limit, 100), 1), 200);
$$;

create or replace function public.search_events(_term text, _limit int default 100)
returns table (
  id uuid, title text, title_override text, location text,
  date text, start_date date, end_date date, is_featured boolean,
  image_url text, poster_image_url text, detail_image_url text, homepage_image_url text,
  saved_image_url text, search_image_url text, hosted_by_image_url text,
  total_count bigint
)
language sql stable security invoker set search_path = public
as $$
  with t as (
    select left(btrim(coalesce(_term, '')), 80) as term
  ),
  p as (
    select
      t.term,
      char_length(t.term) >= 2 as wide,
      '%' || replace(replace(replace(t.term, '\', '\\'), '%', '\%'), '_', '\_') || '%' as pat,
      nullif(array_to_string(regexp_split_to_array(
        regexp_replace(lower(t.term), '[^[:alnum:]]', '', 'g'), ''), '[^a-z0-9]*'), '') as title_re
    from t
  )
  select
    e.id, e.title, e.title_override, e.location,
    e.date, e.start_date, e.end_date, e.is_featured,
    e.image_url, e.poster_image_url, e.detail_image_url, e.homepage_image_url,
    e.saved_image_url, e.search_image_url, e.hosted_by_image_url,
    count(*) over () as total_count
  from events e cross join p
  where e.is_active = true
    and p.term <> ''
    and (e.start_date is null or e.start_date >= (now() at time zone 'utc')::date)
    and (
      case when p.title_re is not null then e.title ~* p.title_re
           else e.title ilike p.pat escape '\' end
      or (p.wide and coalesce(
           regexp_replace(coalesce(e.description, ''), '<[^>]*>', ' ', 'g') ilike p.pat escape '\'
        or e.location ilike p.pat escape '\'
        or e.tag ilike p.pat escape '\'
        or e.sub_tag_1 ilike p.pat escape '\'
        or e.sub_tag_2 ilike p.pat escape '\'
        or e.hosted_by_name ilike p.pat escape '\'
        , false))
    )
  order by e.is_featured desc nulls last, e.start_date asc nulls last, e.id
  limit least(greatest(coalesce(_limit, 100), 1), 200);
$$;

create or replace function public.search_top_categories(_limit int default 4)
returns table (id uuid, title text, listing_count bigint)
language sql stable security invoker set search_path = public
as $$
  select c.id, c.title, count(distinct l.id) as listing_count
  from categories c
  join listings l
    on l.is_active = true
   and (l.category_id = c.id
        or exists (select 1 from listing_categories lc
                   where lc.listing_id = l.id and lc.category_id = c.id))
  group by c.id, c.title
  order by listing_count desc, c.title
  limit least(greatest(coalesce(_limit, 4), 1), 12);
$$;

revoke execute on function public.search_listings(text, uuid[], int) from public;
revoke execute on function public.search_specials(text, int) from public;
revoke execute on function public.search_events(text, int) from public;
revoke execute on function public.search_top_categories(int) from public;
grant execute on function public.search_listings(text, uuid[], int) to anon, authenticated;
grant execute on function public.search_specials(text, int) to anon, authenticated;
grant execute on function public.search_events(text, int) to anon, authenticated;
grant execute on function public.search_top_categories(int) to anon, authenticated;
```
