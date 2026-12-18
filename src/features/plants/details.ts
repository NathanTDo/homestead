import type { GrowingTemplateWithRules, PlantWateringGuideline, Season } from '@/types';

export interface PlantAttribute {
  key: string;
  icon: 'sunny-outline' | 'leaf-outline' | 'hourglass-outline' | 'basket-outline';
  value: string;
  label: string;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "7 days", or "7–10 days" when seasons differ. Null when no template has the value. */
function range(values: (number | null)[]): string | null {
  const nums = values.filter((v): v is number => v !== null);
  if (nums.length === 0) return null;
  const min = Math.min(...nums);
  const max = Math.max(...nums);
  const unit = max === 1 ? 'day' : 'days';
  return min === max ? `${min} ${unit}` : `${min}–${max} ${unit}`;
}

/** Characteristic cells built from the plant's growing templates. Missing values are left out. */
export function plantAttributes(templates: readonly GrowingTemplateWithRules[]): PlantAttribute[] {
  const cells: (PlantAttribute | null)[] = [
    templates.length
      ? {
          key: 'seasons',
          icon: 'sunny-outline',
          value: templates.map((t) => cap(t.season)).join(', '),
          label: 'Seasons',
        }
      : null,
  ];
  const add = (
    key: string,
    icon: PlantAttribute['icon'],
    label: string,
    values: (number | null)[],
  ) => {
    const value = range(values);
    cells.push(value ? { key, icon, value, label } : null);
  };
  add(
    'germination',
    'leaf-outline',
    'Germination',
    templates.map((t) => t.germination_days),
  );
  add(
    'maturity',
    'hourglass-outline',
    'Maturity',
    templates.map((t) => t.maturity_days),
  );
  add(
    'harvest',
    'basket-outline',
    'First harvest',
    templates.map((t) => t.harvest_start_days),
  );
  return cells.filter((c): c is PlantAttribute => c !== null);
}

/** One line per season for the Features tab, e.g. "Spring: harvest from day 60 to day 90". */
export function seasonHarvestLines(templates: readonly GrowingTemplateWithRules[]) {
  return templates
    .filter((t) => t.harvest_start_days !== null)
    .map((t) => ({
      season: t.season as Season,
      text:
        t.harvest_end_days !== null
          ? `Day ${t.harvest_start_days} to day ${t.harvest_end_days}`
          : `From day ${t.harvest_start_days}`,
    }));
}

/** Care activities from the templates' rules, one per activity type, with how often they repeat. */
export function careActivities(templates: readonly GrowingTemplateWithRules[]) {
  const seen = new Map<string, { type: string; text: string }>();
  for (const rule of templates.flatMap((t) => t.care_rules)) {
    if (seen.has(rule.activity_type)) continue;
    const every = rule.interval_days
      ? `Every ${rule.interval_days} ${rule.interval_days === 1 ? 'day' : 'days'}`
      : 'Once';
    seen.set(rule.activity_type, {
      type: cap(rule.activity_type.replace('_', ' ')),
      text: rule.description ? `${every}. ${rule.description}` : every,
    });
  }
  return [...seen.values()];
}

const WEATHER_LABEL = { warm: 'Warm weather', mild: 'Mild weather', cool: 'Cool weather' } as const;

export function wateringLines(guidelines: readonly PlantWateringGuideline[]) {
  return guidelines.map((g) => ({
    weather: WEATHER_LABEL[g.weather],
    text:
      (g.min_interval_days === g.max_interval_days
        ? `Every ${g.min_interval_days} days`
        : `Every ${g.min_interval_days}–${g.max_interval_days} days`) +
      (g.notes ? `. ${g.notes}` : ''),
  }));
}
