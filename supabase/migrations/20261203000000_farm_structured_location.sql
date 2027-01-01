-- Structured farm location. Weather and (later) other features need coordinates, not a text
-- guess, so a farm can now store latitude/longitude plus the place parts the user confirmed.
-- All columns are nullable: farms keep working with only the legacy `location` text, and the
-- app falls back to geocoding that text when coordinates are missing.
ALTER TABLE farms
  ADD COLUMN latitude DOUBLE PRECISION,
  ADD COLUMN longitude DOUBLE PRECISION,
  ADD COLUMN city TEXT,
  ADD COLUMN region TEXT,
  ADD COLUMN postal_code TEXT,
  ADD COLUMN country TEXT,
  ADD COLUMN location_source TEXT,
  ADD COLUMN location_updated_at TIMESTAMPTZ,
  ADD CONSTRAINT farms_latitude_range CHECK (latitude BETWEEN -90 AND 90),
  ADD CONSTRAINT farms_longitude_range CHECK (longitude BETWEEN -180 AND 180),
  ADD CONSTRAINT farms_coordinates_together CHECK ((latitude IS NULL) = (longitude IS NULL)),
  ADD CONSTRAINT farms_location_source_check CHECK (location_source IN ('device', 'zip', 'search')),
  ADD CONSTRAINT farms_city_length CHECK (char_length(city) <= 100),
  ADD CONSTRAINT farms_region_length CHECK (char_length(region) <= 100),
  ADD CONSTRAINT farms_postal_code_length CHECK (char_length(postal_code) <= 100),
  ADD CONSTRAINT farms_country_length CHECK (char_length(country) <= 100);

-- Users have no UPDATE policy on farms, so like update_farm_location this goes through a
-- function that only touches location columns and only for a farm owner.
-- Saves the confirmed location and keeps the legacy `location` text in sync with a label such as
-- "Sacramento, CA". Returns that label.
-- Errors: not_authenticated, invalid_location, farm_not_found.
CREATE OR REPLACE FUNCTION update_farm_location_details(
  p_farm_id UUID,
  p_latitude DOUBLE PRECISION,
  p_longitude DOUBLE PRECISION,
  p_city TEXT,
  p_region TEXT,
  p_postal_code TEXT,
  p_country TEXT,
  p_source TEXT
) RETURNS TEXT AS $$
DECLARE
  v_city TEXT := NULLIF(trim(COALESCE(p_city, '')), '');
  v_region TEXT := NULLIF(trim(COALESCE(p_region, '')), '');
  v_postal TEXT := NULLIF(trim(COALESCE(p_postal_code, '')), '');
  v_country TEXT := NULLIF(trim(COALESCE(p_country, '')), '');
  v_label TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;
  IF p_latitude IS NULL OR p_longitude IS NULL
     OR p_latitude NOT BETWEEN -90 AND 90 OR p_longitude NOT BETWEEN -180 AND 180
     OR p_source IS NULL OR p_source NOT IN ('device', 'zip', 'search')
     OR char_length(v_city) > 100 OR char_length(v_region) > 100
     OR char_length(v_postal) > 100 OR char_length(v_country) > 100 THEN
    RAISE EXCEPTION 'invalid_location';
  END IF;
  v_label := left(
    COALESCE(
      NULLIF(concat_ws(', ', v_city, v_region), ''),
      v_postal,
      v_country,
      round(p_latitude::numeric, 2)::text || ', ' || round(p_longitude::numeric, 2)::text
    ),
    100
  );
  UPDATE farms
  SET latitude = p_latitude,
      longitude = p_longitude,
      city = v_city,
      region = v_region,
      postal_code = v_postal,
      country = v_country,
      location_source = p_source,
      location_updated_at = now(),
      location = v_label
  WHERE id = p_farm_id
    AND EXISTS (
      SELECT 1 FROM farm_members
      WHERE farm_id = p_farm_id AND user_id = auth.uid() AND role = 'owner'
    );
  IF NOT FOUND THEN
    RAISE EXCEPTION 'farm_not_found';
  END IF;
  RETURN v_label;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
REVOKE ALL ON FUNCTION update_farm_location_details(
  UUID, DOUBLE PRECISION, DOUBLE PRECISION, TEXT, TEXT, TEXT, TEXT, TEXT
) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION update_farm_location_details(
  UUID, DOUBLE PRECISION, DOUBLE PRECISION, TEXT, TEXT, TEXT, TEXT, TEXT
) TO authenticated;

-- A text-only change (or clearing) must drop the structured fields, or the weather would keep
-- using coordinates that no longer match the text. Same signature, same authorization.
CREATE OR REPLACE FUNCTION update_farm_location(p_farm_id UUID, p_location TEXT)
RETURNS TEXT AS $$
DECLARE
  v_location TEXT := NULLIF(trim(COALESCE(p_location, '')), '');
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;
  IF v_location IS NOT NULL AND length(v_location) > 100 THEN
    RAISE EXCEPTION 'invalid_location';
  END IF;
  UPDATE farms
  SET location = v_location,
      latitude = NULL,
      longitude = NULL,
      city = NULL,
      region = NULL,
      postal_code = NULL,
      country = NULL,
      location_source = NULL,
      location_updated_at = NULL
  WHERE id = p_farm_id
    AND EXISTS (
      SELECT 1 FROM farm_members
      WHERE farm_id = p_farm_id AND user_id = auth.uid() AND role = 'owner'
    );
  IF NOT FOUND THEN
    RAISE EXCEPTION 'farm_not_found';
  END IF;
  RETURN v_location;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
REVOKE ALL ON FUNCTION update_farm_location(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION update_farm_location(UUID, TEXT) TO authenticated;
