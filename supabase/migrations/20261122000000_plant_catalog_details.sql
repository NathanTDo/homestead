-- Details the plant catalog screen shows and filters by. All nullable: a plant without a value
-- is simply left out of that filter. The values are in seed.sql.
ALTER TABLE plants
  ADD COLUMN scientific_name TEXT,
  ADD COLUMN category TEXT CHECK (category IN ('leafy', 'root', 'herb', 'legume')),
  ADD COLUMN light TEXT CHECK (light IN ('full_sun', 'partial_shade')),
  ADD COLUMN water TEXT CHECK (water IN ('low', 'medium', 'high')),
  ADD COLUMN pet_safe BOOLEAN,
  ADD COLUMN quick_harvest BOOLEAN;
