CREATE TABLE public.occasions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  tags text[] NOT NULL DEFAULT '{}',
  occasion text,
  date text,
  start_date date,
  end_date date,
  start_time text,
  end_time text,
  time_slot_labels text[] NOT NULL DEFAULT '{}',
  time_slots text[] NOT NULL DEFAULT '{}',
  location text,
  google_maps_link text,
  linked_listing text,
  price text,
  price_child text,
  included text[] NOT NULL DEFAULT '{}',
  price_notes text[] NOT NULL DEFAULT '{}',
  dietary_options text[] NOT NULL DEFAULT '{}',
  menu_link text,
  menu_text text,
  booking_required boolean NOT NULL DEFAULT false,
  booking_deadline date,
  booking_links text[] NOT NULL DEFAULT '{}',
  booking_link_types text[] NOT NULL DEFAULT '{}',
  booking_link_labels text[] NOT NULL DEFAULT '{}',
  contact_email text,
  email_label text,
  contact_phone text,
  phone_label text,
  contact_whatsapp text,
  whatsapp_label text,
  social_media_link text,
  social_media_label text,
  notes text[] NOT NULL DEFAULT '{}',
  business_names text[] NOT NULL DEFAULT '{}',
  show_from date,
  show_until date,
  is_featured boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.occasions TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.occasions TO authenticated;
GRANT ALL ON public.occasions TO service_role;
ALTER TABLE public.occasions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Active occasions are public" ON public.occasions FOR SELECT TO anon USING (is_active);
CREATE POLICY "Active occasions or admins" ON public.occasions FOR SELECT TO authenticated USING (is_active OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins manage occasions" ON public.occasions FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER occasions_updated_at BEFORE UPDATE ON public.occasions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();