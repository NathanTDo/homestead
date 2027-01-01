-- Growth notes: short dated notes a farm member keeps on a crop. Kept with the crop when it is
-- archived (RESTRICT, like growing_tasks), so history is preserved.
CREATE TABLE crop_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_crop_id UUID NOT NULL REFERENCES farm_crops(id) ON DELETE RESTRICT,
  body TEXT NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_crop_notes_farm_crop_id ON crop_notes (farm_crop_id, created_at DESC);

ALTER TABLE crop_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can read crop notes" ON crop_notes
  FOR SELECT TO authenticated USING (
    EXISTS (
      SELECT 1 FROM farm_crops
      WHERE farm_crops.id = crop_notes.farm_crop_id AND is_farm_member(farm_crops.farm_id)
    )
  );

CREATE POLICY "Members can add crop notes" ON crop_notes
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM farm_crops
      WHERE farm_crops.id = crop_notes.farm_crop_id AND is_farm_member(farm_crops.farm_id)
    )
  );
