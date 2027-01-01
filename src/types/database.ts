export type CropStatus = 'planned' | 'active' | 'archived';
export type Season = 'spring' | 'summer' | 'fall' | 'winter';
export type WeatherCondition = 'warm' | 'mild' | 'cool';
export type FarmMemberRole = 'owner' | 'member';
export type ActivityType = 'watering' | 'fertilizing' | 'pruning' | 'pest_inspection' | 'other';
export type TaskType =
  | 'planting'
  | 'germination'
  | 'transplanting'
  | 'maturity'
  | 'harvest_start'
  | 'harvest_end'
  | ActivityType;

export interface OnboardingData {
  farming_location?: string;
  farming_type?: string;
  preferred_seasons?: Season[];
  interested_produce?: string[];
  experience_level?: string;
  /** Set to true when the user finishes onboarding (farm created). */
  completed?: boolean;
}

export interface Profile {
  id: string;
  email: string;
  display_name: string | null;
  onboarding_data: OnboardingData | null;
  /** IANA time zone, e.g. "America/Chicago". Week and day boundaries follow it. */
  timezone: string;
  created_at: string;
  updated_at: string;
}

/** Where a saved farm location came from. */
export type LocationSource = 'device' | 'zip' | 'search';
/** A confirmed farm location. The farm stores it in the structured location columns. */
export interface FarmLocation {
  latitude: number;
  longitude: number;
  city: string | null;
  /** State or province. */
  region: string | null;
  postalCode: string | null;
  country: string | null;
  source: LocationSource;
}
export interface Farm {
  id: string;
  name: string;
  /** A label such as "Sacramento, CA", or the text the user typed. */
  location: string | null;
  /** The structured location columns are null until a location is confirmed. */
  latitude: number | null;
  longitude: number | null;
  city: string | null;
  region: string | null;
  postal_code: string | null;
  country: string | null;
  location_source: LocationSource | null;
  location_updated_at: string | null;
  farming_method: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface FarmMember {
  id: string;
  farm_id: string;
  user_id: string;
  role: FarmMemberRole;
  created_at: string;
}

export type PlantCategory = 'leafy' | 'root' | 'herb' | 'legume';
export type PlantLight = 'full_sun' | 'partial_shade';
export type PlantWater = 'low' | 'medium' | 'high';
export interface Plant {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  scientific_name: string | null;
  category: PlantCategory | null;
  light: PlantLight | null;
  water: PlantWater | null;
  pet_safe: boolean | null;
  quick_harvest: boolean | null;
  created_at: string;
}

export interface GrowingTemplate {
  id: string;
  plant_id: string;
  version: number;
  season: Season;
  germination_days: number | null;
  maturity_days: number | null;
  harvest_start_days: number | null;
  harvest_end_days: number | null;
  source_reference: string | null;
  is_active: boolean;
  created_at: string;
}

export interface CareRule {
  id: string;
  template_id: string;
  activity_type: ActivityType;
  description: string | null;
  start_day: number;
  interval_days: number | null;
  end_day: number;
  created_at: string;
}

export interface PlantWateringGuideline {
  id: string;
  plant_id: string;
  weather: WeatherCondition;
  min_interval_days: number;
  max_interval_days: number;
  notes: string | null;
  created_at: string;
}
export interface FarmCrop {
  id: string;
  farm_id: string;
  plant_id: string;
  template_id: string | null;
  planting_date: string | null;
  selected_template_version: number | null;
  status: CropStatus;
  created_at: string;
  updated_at: string;
}

export interface GrowingTask {
  id: string;
  farm_crop_id: string;
  task_type: TaskType;
  title: string;
  description: string | null;
  scheduled_date: string;
  completed_at: string | null;
  generation_key: string;
  created_at: string;
  updated_at: string;
}

/** A growing template with its care rules, as returned by a joined query. */
export interface GrowingTemplateWithRules extends GrowingTemplate {
  care_rules: CareRule[];
}

/** A task as returned by the generate-schedule Edge Function. */
export type ScheduledTask = Pick<
  GrowingTask,
  'farm_crop_id' | 'task_type' | 'title' | 'description' | 'scheduled_date' | 'generation_key'
>;

export interface GenerateScheduleResult {
  crop_status: CropStatus;
  template_version: number;
  /** How many tasks were newly saved. 0 when the crop already had its schedule. */
  created: number;
  tasks: ScheduledTask[];
}

/** A task with the name of its plant, as the calendar shows it. */
export interface CalendarTask {
  id: string;
  farm_crop_id: string;
  plant_id: string;
  plant_name: string;
  task_type: TaskType;
  title: string;
  description: string | null;
  scheduled_date: string;
  completed_at: string | null;
}

/** What `get_weekly_streak` returns. All dates are "YYYY-MM-DD" in the user's own time zone. */
export interface WeeklyStreak {
  /** Active days this week needs. Fewer in the week the user joined. */
  target: number;
  today: string;
  /** The Monday of this week. */
  week_start: string;
  /** The days this week with a completed task, oldest first. */
  active_dates: string[];
  /** Consecutive successful weeks, counting this week once it reaches the target. */
  current_streak: number;
  /** The best run of successful weeks so far. Not shown in the app yet. */
  longest_streak: number;
}
/** A short growth note a farm member keeps on a crop. */
export interface CropNote {
  id: string;
  farm_crop_id: string;
  body: string;
  created_at: string;
}
