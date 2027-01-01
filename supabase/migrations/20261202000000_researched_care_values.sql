-- Replaces placeholder growing templates, care rules and watering guidelines with researched
-- values (same data as supabase/seed.sql). Existing crops keep the tasks already generated.
WITH template_data (slug, season, germ, maturity, harvest_start, harvest_end, water_every, fert_start, fert_every, fert_end) AS (
  VALUES
    ('garlic', 'fall', 14, 240, 240, 270, 5, 150, 21, 172),
    ('peas', 'spring', 10, 60, 60, 74, 3, NULL, NULL, NULL),
    ('bok-choy', 'spring', 5, 45, 45, 60, 2, 14, 7, 45),
    ('bok-choy', 'fall', 5, 55, 55, 75, 2, 14, 10, 55),
    ('lettuce', 'spring', 7, 45, 45, 75, 2, 21, NULL, 21),
    ('lettuce', 'fall', 7, 55, 55, 90, 2, 21, NULL, 21),
    ('arugula', 'spring', 6, 45, 45, 70, 2, 30, NULL, 30),
    ('arugula', 'fall', 5, 55, 55, 80, 2, 30, NULL, 30),
    ('spinach', 'spring', 8, 40, 40, 65, 2, 21, NULL, 21),
    ('spinach', 'fall', 7, 50, 50, 90, 2, 21, NULL, 21),
    ('celtuce', 'spring', 7, 65, 65, 85, 2, 21, NULL, 21),
    ('gai-lan', 'fall', 7, 60, 60, 85, 2, 28, 14, 60),
    ('chives', 'spring', 14, 60, 60, 150, 5, 60, NULL, 60),
    ('radish', 'spring', 10, 28, 28, 42, 3, NULL, NULL, NULL),
    ('radish', 'fall', 10, 35, 35, 49, 3, NULL, NULL, NULL),
    ('daikon', 'fall', 10, 55, 55, 85, 3, NULL, NULL, NULL),
    ('kale', 'spring', 7, 60, 60, 120, 3, 30, 30, 60),
    ('kale', 'fall', 7, 65, 65, 150, 3, 30, 30, 60),
    ('cilantro', 'spring', 10, 45, 45, 60, 3, NULL, NULL, NULL),
    ('crown-daisy', 'spring', 7, 40, 40, 60, 2, 14, 14, 40),
    ('crown-daisy', 'fall', 7, 50, 50, 75, 2, 14, 14, 50),
    ('kohlrabi', 'spring', 7, 45, 45, 60, 2, 28, NULL, 28)
),
tpl AS (
  UPDATE growing_templates t SET
    germination_days = d.germ, maturity_days = d.maturity, harvest_start_days = d.harvest_start,
    harvest_end_days = d.harvest_end, source_reference = 'Extension guidance (UMN, Clemson HGIC, UMD, UW-Madison, NCSU) and Harvest to Table; fall adjustments and celtuce, gai lan and crown daisy values are estimates'
  FROM template_data d JOIN plants p ON p.slug = d.slug
  WHERE t.plant_id = p.id AND t.season = d.season AND t.version = 1
  RETURNING t.id, d.water_every, d.harvest_end, d.fert_start, d.fert_every, d.fert_end
),
del AS (
  DELETE FROM care_rules WHERE template_id IN (SELECT id FROM tpl)
    AND activity_type IN ('watering', 'fertilizing')
)
INSERT INTO care_rules (template_id, activity_type, description, start_day, interval_days, end_day)
SELECT tpl.id, r.activity_type, r.description, r.start_day, r.interval_days, r.end_day
FROM tpl
CROSS JOIN LATERAL (
  VALUES
    ('watering',    'Water the plants',  0,              tpl.water_every, tpl.harvest_end),
    ('fertilizing', 'Apply fertilizer',  tpl.fert_start, tpl.fert_every,  tpl.fert_end)
) AS r (activity_type, description, start_day, interval_days, end_day)
WHERE r.start_day IS NOT NULL;

WITH guideline_data (slug, weather, min_days, max_days, notes) AS (
  VALUES
    ('garlic',      'warm', 3, 5, 'Bulbs are sizing up, so keep soil evenly moist. Stop watering 2 weeks before harvest.'),
    ('garlic',      'mild', 5, 7, 'Water when the top inch of soil is dry.'),
    ('garlic',      'cool', 7, 14, 'Mostly dormant. Water only during dry spells and avoid soggy soil.'),
    ('peas',        'warm', 2, 3, 'Peas stall in heat. Mulch and keep soil evenly moist, especially at flowering and pod fill.'),
    ('peas',        'mild', 3, 5, 'Keep soil consistently moist, not wet.'),
    ('peas',        'cool', 5, 10, 'Depends on rainfall. Avoid waterlogged soil, which causes rot.'),
    ('bok-choy',    'warm', 1, 2, 'Dry spells cause bolting and bitter leaves. Mulch to hold moisture.'),
    ('bok-choy',    'mild', 2, 3, 'Keep soil evenly moist.'),
    ('bok-choy',    'cool', 3, 4, 'Water less often, depending on rainfall and drainage.'),
    ('lettuce',     'warm', 1, 2, 'Shallow roots dry out fast. Water daily if needed and shade in afternoon heat.'),
    ('lettuce',     'mild', 2, 3, 'Keep the top inch of soil moist.'),
    ('lettuce',     'cool', 3, 4, 'Slow growth means less water. Avoid wet leaves in cold weather.'),
    ('arugula',     'warm', 1, 2, 'Heat and dry soil make it bolt and turn very peppery. Keep soil moist.'),
    ('arugula',     'mild', 2, 3, 'Water regularly for tender leaves.'),
    ('arugula',     'cool', 3, 5, 'Water only when the top of the soil is dry.'),
    ('spinach',     'warm', 1, 2, 'Bolts quickly in heat. Keep soil cool and moist with mulch.'),
    ('spinach',     'mild', 2, 3, 'Keep soil evenly moist.'),
    ('spinach',     'cool', 3, 5, 'Tolerates cold. Water based on rainfall and soil dryness.'),
    ('celtuce',     'warm', 1, 2, 'Uneven watering makes the stem woody or bitter. Keep moisture steady.'),
    ('celtuce',     'mild', 2, 3, 'Water deeply and evenly.'),
    ('celtuce',     'cool', 3, 5, 'Water when the soil surface is dry.'),
    ('gai-lan',     'warm', 1, 2, 'Keep soil moist for tender stems. Mulch to reduce evaporation.'),
    ('gai-lan',     'mild', 2, 3, 'Water evenly.'),
    ('gai-lan',     'cool', 3, 5, 'Depends on rainfall and soil conditions.'),
    ('chives',      'warm', 3, 5, 'Water regularly. Established clumps tolerate short dry periods.'),
    ('chives',      'mild', 5, 10, 'Water when the top inch of soil is dry.'),
    ('chives',      'cool', 7, 14, 'Growth slows or goes dormant. Water sparingly.'),
    ('radish',      'warm', 2, 3, 'Irregular watering causes split, woody or very hot roots. Keep soil evenly moist.'),
    ('radish',      'mild', 3, 4, 'Keep soil evenly moist.'),
    ('radish',      'cool', 4, 7, 'Water lightly, depending on rainfall.'),
    ('daikon',      'warm', 2, 3, 'Deep, even moisture prevents cracked or forked roots.'),
    ('daikon',      'mild', 3, 5, 'Water deeply and evenly.'),
    ('daikon',      'cool', 5, 7, 'Water deeply but less often. Avoid waterlogged soil.'),
    ('kale',        'warm', 2, 3, 'Water deeply. Mulch to keep roots cool and leaves from turning tough.'),
    ('kale',        'mild', 3, 4, 'Water when the top inch of soil is dry.'),
    ('kale',        'cool', 4, 6, 'Hardy in cold. Water only when the soil is dry, depending on rainfall.'),
    ('cilantro',    'warm', 2, 3, 'Bolts fast in heat. Keep soil moist and give afternoon shade.'),
    ('cilantro',    'mild', 3, 5, 'Keep soil lightly and evenly moist.'),
    ('cilantro',    'cool', 5, 7, 'Water when the soil surface is dry.'),
    ('crown-daisy', 'warm', 1, 2, 'Keep soil moist to delay bolting and keep leaves tender.'),
    ('crown-daisy', 'mild', 2, 3, 'Water evenly.'),
    ('crown-daisy', 'cool', 3, 5, 'Water based on rainfall and how quickly the soil dries.'),
    ('kohlrabi',    'warm', 1, 2, 'Steady moisture keeps the swollen stem tender and prevents splitting.'),
    ('kohlrabi',    'mild', 2, 3, 'Water evenly.'),
    ('kohlrabi',    'cool', 3, 4, 'Depends on rainfall and soil conditions.')
)
UPDATE plant_watering_guidelines w SET
  min_interval_days = g.min_days, max_interval_days = g.max_days, notes = g.notes
FROM guideline_data g JOIN plants p ON p.slug = g.slug
WHERE w.plant_id = p.id AND w.weather = g.weather;
