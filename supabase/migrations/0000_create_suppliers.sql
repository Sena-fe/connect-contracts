CREATE TABLE public.suppliers (
  id text PRIMARY KEY,
  name text NOT NULL UNIQUE,
  category text NOT NULL DEFAULT 'General',
  headquarters text NOT NULL DEFAULT '',
  relationship_since date NOT NULL DEFAULT CURRENT_DATE,
  owner text NOT NULL DEFAULT '',
  contact text NOT NULL DEFAULT '',
  contact_role text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  financial_health integer NOT NULL DEFAULT 70,
  cyber_exposure integer NOT NULL DEFAULT 40,
  esg_rating integer NOT NULL DEFAULT 70,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT suppliers_name_len CHECK (char_length(name) BETWEEN 2 AND 120),
  CONSTRAINT suppliers_scores CHECK (financial_health BETWEEN 0 AND 100 AND cyber_exposure BETWEEN 0 AND 100 AND esg_rating BETWEEN 0 AND 100)
);
GRANT SELECT, INSERT, UPDATE ON public.suppliers TO anon, authenticated;
GRANT ALL ON public.suppliers TO service_role;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Demo: anyone can read suppliers" ON public.suppliers FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Demo: anyone can add suppliers" ON public.suppliers FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Demo: anyone can edit suppliers" ON public.suppliers FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE OR REPLACE FUNCTION public.suppliers_touch() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END $$;
CREATE TRIGGER suppliers_touch BEFORE UPDATE ON public.suppliers FOR EACH ROW EXECUTE FUNCTION public.suppliers_touch();
INSERT INTO public.suppliers (id,name,category,headquarters,relationship_since,owner,contact,contact_role,email,financial_health,cyber_exposure,esg_rating) VALUES
('S-201','Acme Logistics','Logistics','Chicago, United States','2020-03-15','A. Martins','Jordan Ellis','Account director','contracts@acmelogistics.example',62,22,58),
('S-202','Globex Software','IT & Software','London, United Kingdom','2021-03-15','L. Coelho','Alex Morgan','Account director','contracts@globexsoftware.example',69,33,67),
('S-203','Initech Services','Professional Services','São Paulo, Brazil','2022-03-15','J. Patel','Taylor Chen','Account director','contracts@initechservices.example',76,44,76),
('S-204','Umbrella Chemicals','Raw Materials','Frankfurt, Germany','2023-03-15','M. Rossi','Sam Rivera','Account director','contracts@umbrellachemicals.example',83,55,85),
('S-205','Stark Industrial','Facilities','Chicago, United States','2024-03-15','S. Kim','Jordan Ellis','Account director','contracts@starkindustrial.example',90,66,94),
('S-206','Wayne Packaging','Packaging','London, United Kingdom','2020-03-15','A. Martins','Alex Morgan','Account director','contracts@waynepackaging.example',63,22,64),
('S-207','Hooli Cloud','IT & Software','São Paulo, Brazil','2021-03-15','L. Coelho','Taylor Chen','Account director','contracts@hoolicloud.example',70,33,73),
('S-208','Soylent Foods','Raw Materials','Frankfurt, Germany','2022-03-15','J. Patel','Sam Rivera','Account director','contracts@soylentfoods.example',77,44,82),
('S-209','Cyberdyne Systems','Facilities','Chicago, United States','2023-03-15','M. Rossi','Jordan Ellis','Account director','contracts@cyberdynesystems.example',84,55,91),
('S-210','Tyrell Components','Raw Materials','London, United Kingdom','2024-03-15','S. Kim','Alex Morgan','Account director','contracts@tyrellcomponents.example',91,66,61),
('S-211','Vandelay Imports','Logistics','São Paulo, Brazil','2020-03-15','A. Martins','Taylor Chen','Account director','contracts@vandelayimports.example',64,22,70),
('S-212','Massive Dynamic','Professional Services','Frankfurt, Germany','2021-03-15','L. Coelho','Sam Rivera','Account director','contracts@massivedynamic.example',71,33,79);