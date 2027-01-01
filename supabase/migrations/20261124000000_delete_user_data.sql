-- Account deletion. farms, farm_crops, growing_tasks and crop_notes use ON DELETE RESTRICT so that
-- removing a crop never loses history (product decision 11). Deleting an auth user would therefore
-- fail. Rather than loosen those keys, the delete-account Edge Function calls this first, then
-- deletes the auth user (profiles and farm_members cascade from it).
CREATE OR REPLACE FUNCTION delete_user_data(p_user UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM crop_notes WHERE farm_crop_id IN (
    SELECT c.id FROM farm_crops c JOIN farms f ON f.id = c.farm_id WHERE f.created_by = p_user);
  DELETE FROM growing_tasks WHERE farm_crop_id IN (
    SELECT c.id FROM farm_crops c JOIN farms f ON f.id = c.farm_id WHERE f.created_by = p_user);
  DELETE FROM farm_crops WHERE farm_id IN (SELECT id FROM farms WHERE created_by = p_user);
  DELETE FROM farms WHERE created_by = p_user;
END;
$$;

REVOKE ALL ON FUNCTION delete_user_data(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION delete_user_data(UUID) TO service_role;
