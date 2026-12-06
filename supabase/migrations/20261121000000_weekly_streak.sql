-- Weekly activity streak. Nothing is counted or stored as a total: the streak is worked out from
-- the task completions themselves, so reverting a task or editing history can never leave a
-- stale counter.
--
-- Rules (all in weekly_streak_for):
--  * A day is active when the user completed at least one qualifying task on it, in the user's
--    own time zone as it was when the task was completed.
--  * A Monday to Sunday week succeeds with weekly_goal_days() active days.
--  * First-week policy: weeks before the signup week do not exist. The signup week needs
--    min(goal, days left from signup day to Sunday), so a Friday signup needs 3 days.
--  * The week in progress never breaks the streak. A week that has ended with too few days
--    does, and so does a week with no activity at all, so skipped weeks need no background job.

-- ---------------------------------------------------------------------------
-- Time zone per user
-- ---------------------------------------------------------------------------
ALTER TABLE profiles ADD COLUMN timezone TEXT NOT NULL DEFAULT 'UTC';

CREATE OR REPLACE FUNCTION validate_profile_timezone()
RETURNS TRIGGER AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_timezone_names WHERE name = NEW.timezone) THEN
    RAISE EXCEPTION 'invalid_timezone';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public, pg_catalog;

CREATE TRIGGER check_profile_timezone
BEFORE INSERT OR UPDATE OF timezone ON profiles
FOR EACH ROW EXECUTE FUNCTION validate_profile_timezone();

-- The app sends the device's zone. Only completions made afterwards use the new zone.
CREATE OR REPLACE FUNCTION set_my_timezone(p_timezone TEXT) RETURNS VOID AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;
  UPDATE public.profiles SET timezone = p_timezone
  WHERE id = auth.uid() AND timezone IS DISTINCT FROM p_timezone;
END;
$$ LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_catalog;

-- ---------------------------------------------------------------------------
-- Who completed a task, and on which local day
-- ---------------------------------------------------------------------------
ALTER TABLE growing_tasks
  ADD COLUMN completed_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  ADD COLUMN completed_local_date DATE;

-- Existing completions: farms have had one member, the creator. Their zone was not recorded, so
-- the date is the UTC date. updated_at is left alone.
ALTER TABLE growing_tasks DISABLE TRIGGER set_updated_at;
UPDATE growing_tasks t
SET completed_by = f.created_by,
    completed_local_date = (t.completed_at AT TIME ZONE 'UTC')::date
FROM farm_crops c
JOIN farms f ON f.id = c.farm_id
WHERE c.id = t.farm_crop_id AND t.completed_at IS NOT NULL;
ALTER TABLE growing_tasks ENABLE TRIGGER set_updated_at;

CREATE INDEX idx_growing_tasks_completed_by_date
  ON growing_tasks (completed_by, completed_local_date) WHERE completed_at IS NOT NULL;

-- Clients may update any column of their tasks, so the completion fields are always set here
-- and what the client sent for them is ignored.
CREATE OR REPLACE FUNCTION set_task_completion_fields()
RETURNS TRIGGER AS $$
DECLARE
  v_timezone TEXT;
BEGIN
  IF NEW.completed_at IS NULL THEN
    NEW.completed_by := NULL;
    NEW.completed_local_date := NULL;
  ELSIF OLD.completed_at IS NOT NULL THEN
    -- Completing again (a duplicate request) keeps the first completion.
    NEW.completed_at := OLD.completed_at;
    NEW.completed_by := OLD.completed_by;
    NEW.completed_local_date := OLD.completed_local_date;
  ELSE
    -- A client's clock can be ahead. An earlier time (a completion made offline) is kept.
    NEW.completed_at := least(NEW.completed_at, now());
    -- Only the service role (no signed-in user) may name the completer.
    NEW.completed_by := COALESCE(auth.uid(), NEW.completed_by);
    SELECT timezone INTO v_timezone FROM public.profiles WHERE id = NEW.completed_by;
    NEW.completed_local_date := (NEW.completed_at AT TIME ZONE COALESCE(v_timezone, 'UTC'))::date;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_catalog;

CREATE TRIGGER set_completion_fields
BEFORE UPDATE ON growing_tasks
FOR EACH ROW EXECUTE FUNCTION set_task_completion_fields();

-- ---------------------------------------------------------------------------
-- The streak
-- ---------------------------------------------------------------------------
-- The one place the weekly target is set.
CREATE OR REPLACE FUNCTION weekly_goal_days() RETURNS INTEGER AS $$
  SELECT 4;
$$ LANGUAGE sql IMMUTABLE;

-- Tasks the user does themselves. Germination, maturity and transplanting are dates to watch for.
CREATE OR REPLACE FUNCTION is_qualifying_task_type(p_type TEXT) RETURNS BOOLEAN AS $$
  SELECT p_type IN ('planting', 'watering', 'fertilizing', 'pruning', 'pest_inspection',
                    'harvest_start', 'harvest_end', 'other');
$$ LANGUAGE sql IMMUTABLE;

-- The streak as of p_now. Not callable by app users (it takes any user id). The tests use it
-- with a fixed clock, and get_weekly_streak below calls it for the signed-in user.
CREATE OR REPLACE FUNCTION weekly_streak_for(p_user UUID, p_now TIMESTAMPTZ) RETURNS JSONB AS $$
DECLARE
  v_goal INTEGER := weekly_goal_days();
  v_timezone TEXT;
  v_joined DATE;
  v_today DATE;
  v_join_week DATE;
  v_this_week DATE;
  v_run INTEGER := 0;
  v_current INTEGER;
  v_longest INTEGER := 0;
  v_week_target INTEGER;
  v_days DATE[];
  v_active DATE[];
  r RECORD;
BEGIN
  SELECT timezone, (created_at AT TIME ZONE timezone)::date INTO v_timezone, v_joined
  FROM public.profiles WHERE id = p_user;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'profile_not_found';
  END IF;

  v_today := (p_now AT TIME ZONE v_timezone)::date;
  v_this_week := v_today - (extract(isodow FROM v_today)::int - 1);
  v_join_week := v_joined - (extract(isodow FROM v_joined)::int - 1);
  -- A clock set before signup (or a signup in the future) still gives a one-week range.
  v_join_week := least(v_join_week, v_this_week);

  SELECT COALESCE(array_agg(DISTINCT completed_local_date), '{}') INTO v_days
  FROM public.growing_tasks
  WHERE completed_by = p_user AND completed_at IS NOT NULL
    AND is_qualifying_task_type(task_type) AND completed_local_date <= v_today;

  SELECT COALESCE(array_agg(d ORDER BY d), '{}') INTO v_active
  FROM unnest(v_days) AS d WHERE d >= v_this_week;

  FOR r IN
    SELECT v_join_week + g * 7 AS week_start,
           (SELECT count(*) FROM unnest(v_days) AS d
            WHERE d >= v_join_week + g * 7 AND d < v_join_week + g * 7 + 7) AS n
    FROM generate_series(0, (v_this_week - v_join_week) / 7) AS g
    ORDER BY g
  LOOP
    v_week_target := CASE WHEN r.week_start = v_join_week
      THEN least(v_goal, 8 - extract(isodow FROM v_joined)::int) ELSE v_goal END;
    IF r.n >= v_week_target THEN
      v_run := v_run + 1;
      v_longest := greatest(v_longest, v_run);
    ELSIF r.week_start < v_this_week THEN
      v_run := 0;
    END IF;
    -- The week in progress that is short of its target changes nothing yet.
  END LOOP;
  v_current := v_run;

  v_week_target := CASE WHEN v_this_week = v_join_week
    THEN least(v_goal, 8 - extract(isodow FROM v_joined)::int) ELSE v_goal END;

  RETURN jsonb_build_object(
    'target', v_week_target,
    'today', v_today,
    'week_start', v_this_week,
    'active_dates', to_jsonb(v_active),
    'current_streak', v_current,
    'longest_streak', v_longest
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_catalog;

CREATE OR REPLACE FUNCTION get_weekly_streak() RETURNS JSONB AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;
  RETURN public.weekly_streak_for(auth.uid(), now());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_catalog;

REVOKE ALL ON FUNCTION weekly_streak_for(UUID, TIMESTAMPTZ) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION get_weekly_streak() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION set_my_timezone(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION get_weekly_streak() TO authenticated;
GRANT EXECUTE ON FUNCTION set_my_timezone(TEXT) TO authenticated;
