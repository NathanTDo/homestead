-- A signed-in user may only change completed_at on a task. Everything else about a task comes
-- from schedule generation. completed_by and completed_local_date are rewritten by
-- set_completion_fields, which runs after this trigger (triggers fire in name order).
-- The service role and SECURITY DEFINER functions run as other roles and are not restricted.
CREATE OR REPLACE FUNCTION enforce_task_update_restriction()
RETURNS TRIGGER AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') AND (
    (NEW.id, NEW.farm_crop_id, NEW.task_type, NEW.title, NEW.description, NEW.scheduled_date,
     NEW.generation_key, NEW.created_at, NEW.completed_by, NEW.completed_local_date)
    IS DISTINCT FROM
    (OLD.id, OLD.farm_crop_id, OLD.task_type, OLD.title, OLD.description, OLD.scheduled_date,
     OLD.generation_key, OLD.created_at, OLD.completed_by, OLD.completed_local_date)
  ) THEN
    RAISE EXCEPTION 'Only completed_at can be changed on a task'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public, pg_catalog;

CREATE TRIGGER check_task_update_restriction
BEFORE UPDATE ON growing_tasks
FOR EACH ROW EXECUTE FUNCTION enforce_task_update_restriction();
