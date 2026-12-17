CREATE TABLE public.fuel_stations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  brand text NOT NULL DEFAULT 'Independent',
  type text,
  area text,
  location text,
  distance_from_hoedspruit_km numeric,
  phone text,
  convenience_shop boolean,
  google_rating numeric,
  google_reviews_count integer,
  google_place_id text,
  google_maps_link text,
  google_status text,
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.fuel_stations TO authenticated;
GRANT ALL ON public.fuel_stations TO service_role;
ALTER TABLE public.fuel_stations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage fuel stations" ON public.fuel_stations
  FOR ALL TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

INSERT INTO public.fuel_stations (title, brand, type, area, location, distance_from_hoedspruit_km, phone, convenience_shop, google_rating, google_reviews_count, google_place_id, google_maps_link, google_status, is_active) VALUES
('Bosbok Gas & Smeermiddels','Independent','Fuel Station','Hoedspruit Town','180 Panther Street',0.2,'015 793 0118',NULL,4.4,81,'ChIJmY6VK84Gwx4RxmstN-mUNKU','https://maps.google.com/maps?cid=11904303444421077958','Open',false),
('TotalEnergies Hoedspruit','TotalEnergies','Fuel Station','Hoedspruit Town','190-191 Python Street',0.3,'015 793 0027',NULL,4.1,73,'ChIJl5XRkNEGwx4RlWQ-6fCJjHU','https://maps.google.com/maps?cid=8470296666975397013','Open',false),
('OBARO Hoedspruit','Obaro','Fuel Station','Hoedspruit Town','Moose Street',0.3,'015 793 1166',NULL,4.3,314,'ChIJNUUod7YGwx4RBNLD-_bM2Go','https://maps.google.com/maps?cid=7699128924147798532','Open',false),
('Total - Obaro Padstal','TotalEnergies','Fuel Station','Hoedspruit Town','177 Moose Street (Unit 5)',0.3,NULL,NULL,4.4,30,'ChIJERNVRl4Hwx4RxhFJs1LAQOk','https://maps.google.com/maps?cid=16807645270774452678','Open',false),
('TotalEnergies Drakensig','TotalEnergies','Fuel Station','Hoedspruit Town','Koedoe Street',0.5,'015 793 2338',NULL,4.0,132,'ChIJTY_GmHAHwx4R_XlVwK9ypn8','https://maps.google.com/maps?cid=9198165388122487293','Open',false),
('Fuel Rush','Independent','Diesel Supplier','Zandspruit','Zandspruit Boulevard',2.4,'063 783 8699',NULL,5.0,1,'ChIJC79deDcHwx4RQAKH9fIZSRU','https://maps.google.com/maps?cid=1533785679388410432','Open',false),
('BF Fuels Pak Mark','BF Fuels','Fuel Station','R527 West','R527 Road',7.4,NULL,NULL,NULL,NULL,'ChIJJervQuCrwx4RaVqAWkLLgyY','https://maps.google.com/maps?cid=2775285281236998761','Open',false),
('Driehoek Gas / Filling Station','Independent','Fuel Station','Driehoek','Corner of R527 & D1185, R527',10.2,'076 529 4114',NULL,4.6,24,'ChIJMdtz_DOrwx4RzTtu8sTCJHk','https://maps.google.com/maps?cid=8729316128887552973','Open',false),
('Van Staden Fuels','Independent','Fuel Station','R527 West','Southampton (Portion 5)',12.7,'082 441 5066',NULL,5.0,2,'ChIJtaUQsawHwx4R5OzFN_6nxnQ','https://maps.google.com/maps?cid=8414597664087600356','Open',false),
('Blyde Motors - Filling Station','Independent','Fuel Station','Blyde / Swadini',NULL,16.7,'079 595 0417',NULL,3.6,77,'ChIJHxPkoAiswx4R6AJK7nTcGJs','https://maps.google.com/maps?cid=11175924870092030696','Open',false),
('FUELAND Kampersrus Filling Station','Fueland','Fuel Station','Kampersrus','135 Heuwel Road, Kampersrus',17.4,'061 468 5411',NULL,4.2,175,'ChIJ____P4xVwh4RA0CFrQ1D2W0','https://maps.google.com/maps?cid=7915431546105184259','Open',false),
('Klaserie Head Quarters','Independent','Fuel Station','Klaserie','Kruger Park (Klaserie HQ)',26.5,'015 793 3051',NULL,4.3,15,'ChIJ6zkRfsMQwx4RQUIbqiTsFh8','https://maps.google.com/maps?cid=2240237506880291393','Open',false),
('BP Acornhoek','BP','Fuel Station','Acornhoek','Canhuk Drive, Acornhoek-A',28.7,NULL,NULL,4.0,3,'ChIJg3Zwqg7wwh4RTD7rOZucGYE','https://maps.google.com/maps?cid=9302638695816052300','Open',false),
('Astron Energy Acornhoek','Astron Energy','Fuel Station','Acornhoek','Plaza, Canhuk Drive, Tsakani',28.9,'0860 300 860',NULL,2.3,3,'ChIJ27ENUgfxwh4RZcKBuG65Slw','https://maps.google.com/maps?cid=6650331684959011429','Open',false),
('TotalEnergies Acornbush Motors','TotalEnergies','Fuel Station','Acornhoek','Canhuk Drive, Acornhoek-A',29.0,'013 795 5322',NULL,4.4,35,'ChIJ6cnuchzxwh4RiAc3pUfJnUM','https://maps.google.com/maps?cid=4872271681436452744','Open',false),
('Puma Energy Acornhoek Mall','Puma Energy','Fuel Station','Acornhoek','Acornhoek Mall, R40 Road',29.3,'071 541 1044',NULL,1.0,2,'ChIJSQ8EsDzxwh4RbmV2LOIPsWg','https://maps.google.com/maps?cid=7543828314905273710','Open',false),
('Total Blyde Canyon (Filling Station)','TotalEnergies','Fuel Station','Blyde River Canyon','Blyde Canyon, A Forever Resort, R532 Road',31.5,'086 122 6966',NULL,4.2,48,'ChIJtdTNJEtRwh4RRzDmo3nErHU','https://maps.google.com/maps?cid=8479368225151660103','Open',false);