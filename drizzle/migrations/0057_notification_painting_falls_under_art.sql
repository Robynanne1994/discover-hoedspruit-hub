CREATE OR REPLACE FUNCTION public.merge_event_notification_tag(tag text)
RETURNS text
LANGUAGE sql
IMMUTABLE STRICT
SET search_path TO 'public'
AS $function$
  SELECT CASE
    WHEN tag ~* '\m(dance|music)\M' THEN 'Dance & Music'
    WHEN tag ~* '\m(painting|paintings)\M' THEN 'Art'
    WHEN tag ~* '\m(health|wellness)\M' THEN 'Health & Wellness'
    WHEN tag ~* '\m(business|networking)\M' THEN 'Business & Networking'
    WHEN tag ~* '\m(party|parties|festival|festivals)\M' THEN 'Parties & Festivals'
    WHEN tag ~* '\m(conservation|tourism)\M' THEN 'Conservation & Tourism'
    WHEN tag ~* '\m(wildlife|nature)\M' THEN 'Wildlife & Nature'
    WHEN lower(tag) = 'retreat' THEN 'Retreats'
    ELSE tag
  END;
$function$;