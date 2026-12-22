CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  full_name text NOT NULL,
  role text NOT NULL DEFAULT 'guest' CHECK (role IN ('guest', 'host', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT users_email_normalized CHECK (email = lower(email))
);

CREATE TABLE IF NOT EXISTS listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 5 AND 150),
  description text NOT NULL DEFAULT '',
  property_type text NOT NULL CHECK (property_type IN ('apartment', 'house', 'villa', 'cabin', 'room')),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  address_line text NOT NULL,
  city text NOT NULL,
  region text,
  country text NOT NULL,
  postal_code text,
  latitude numeric(9,6) CHECK (latitude BETWEEN -90 AND 90),
  longitude numeric(9,6) CHECK (longitude BETWEEN -180 AND 180),
  max_guests smallint NOT NULL CHECK (max_guests BETWEEN 1 AND 50),
  bedrooms smallint NOT NULL CHECK (bedrooms BETWEEN 0 AND 50),
  beds smallint NOT NULL CHECK (beds BETWEEN 1 AND 100),
  bathrooms numeric(3,1) NOT NULL CHECK (bathrooms BETWEEN 0.5 AND 50),
  nightly_price numeric(12,2) NOT NULL CHECK (nightly_price > 0),
  cleaning_fee numeric(12,2) NOT NULL DEFAULT 0 CHECK (cleaning_fee >= 0),
  currency char(3) NOT NULL DEFAULT 'INR',
  minimum_nights smallint NOT NULL DEFAULT 1 CHECK (minimum_nights >= 1),
  maximum_nights smallint NOT NULL DEFAULT 365 CHECK (maximum_nights >= minimum_nights),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS listings_search_idx ON listings(status, country, city);
CREATE INDEX IF NOT EXISTS listings_host_idx ON listings(host_id);

CREATE TABLE IF NOT EXISTS listing_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  alt_text text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  UNIQUE(listing_id, sort_order)
);

CREATE TABLE IF NOT EXISTS amenities (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  label text NOT NULL
);
CREATE TABLE IF NOT EXISTS listing_amenities (
  listing_id uuid NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  amenity_id integer NOT NULL REFERENCES amenities(id) ON DELETE CASCADE,
  PRIMARY KEY(listing_id, amenity_id)
);

CREATE TABLE IF NOT EXISTS availability_blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  start_date date NOT NULL,
  end_date date NOT NULL,
  reason text,
  CHECK (end_date > start_date)
);

CREATE TABLE IF NOT EXISTS bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES listings(id) ON DELETE RESTRICT,
  guest_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  check_in date NOT NULL,
  check_out date NOT NULL,
  guest_count smallint NOT NULL CHECK (guest_count > 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed')),
  nightly_price numeric(12,2) NOT NULL CHECK (nightly_price > 0),
  cleaning_fee numeric(12,2) NOT NULL CHECK (cleaning_fee >= 0),
  total_price numeric(12,2) NOT NULL CHECK (total_price > 0),
  currency char(3) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (check_out > check_in)
);
CREATE INDEX IF NOT EXISTS bookings_guest_idx ON bookings(guest_id, created_at DESC);
CREATE INDEX IF NOT EXISTS bookings_listing_idx ON bookings(listing_id, created_at DESC);

CREATE TABLE IF NOT EXISTS favorites (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  listing_id uuid NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(user_id, listing_id)
);

CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE RESTRICT,
  listing_id uuid NOT NULL REFERENCES listings(id) ON DELETE RESTRICT,
  author_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS reviews_listing_idx ON reviews(listing_id, created_at DESC);

CREATE OR REPLACE FUNCTION check_booking_dates() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status NOT IN ('pending', 'confirmed') THEN RETURN NEW; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(NEW.listing_id::text, 0));
  IF EXISTS (
    SELECT 1 FROM bookings b WHERE b.listing_id = NEW.listing_id
      AND b.id <> NEW.id AND b.status IN ('pending', 'confirmed')
      AND b.check_in < NEW.check_out AND NEW.check_in < b.check_out
  ) OR EXISTS (
    SELECT 1 FROM availability_blocks a WHERE a.listing_id = NEW.listing_id
      AND a.start_date < NEW.check_out AND NEW.check_in < a.end_date
  ) THEN RAISE EXCEPTION 'Listing is unavailable for these dates' USING ERRCODE = '23P01'; END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION check_block_dates() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(NEW.listing_id::text, 0));
  IF EXISTS (
    SELECT 1 FROM availability_blocks a WHERE a.listing_id = NEW.listing_id
      AND a.id <> NEW.id AND a.start_date < NEW.end_date AND NEW.start_date < a.end_date
  ) OR EXISTS (
    SELECT 1 FROM bookings b WHERE b.listing_id = NEW.listing_id
      AND b.status IN ('pending', 'confirmed')
      AND b.check_in < NEW.end_date AND NEW.start_date < b.check_out
  ) THEN RAISE EXCEPTION 'Listing is unavailable for these dates' USING ERRCODE = '23P01'; END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS bookings_dates_guard ON bookings;
CREATE TRIGGER bookings_dates_guard BEFORE INSERT OR UPDATE OF listing_id, check_in, check_out, status
  ON bookings FOR EACH ROW EXECUTE FUNCTION check_booking_dates();
DROP TRIGGER IF EXISTS blocks_dates_guard ON availability_blocks;
CREATE TRIGGER blocks_dates_guard BEFORE INSERT OR UPDATE OF listing_id, start_date, end_date
  ON availability_blocks FOR EACH ROW EXECUTE FUNCTION check_block_dates();
