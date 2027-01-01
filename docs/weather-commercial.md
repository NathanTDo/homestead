# Weather data for a commercial Homestead

Checked 2026-12-30. Anything marked **unconfirmed** was not visible on an official page when fetched.

## Recommendation

1. **Buy Open-Meteo API Standard (about $29/month, flat, 1M calls/month)** and stop using the free endpoint. The free API is non-commercial only, and an app with subscriptions or ads is explicitly commercial. Keep the same request format, so only the host and an `apikey` parameter change.
2. **Call it from a Supabase Edge Function, not from the app.** An `EXPO_PUBLIC_` key is readable by anyone who unpacks the app, and a leaked key lets others burn the quota.
3. **Cache** the geocode on the farm and the forecast for 30 to 60 minutes. This cuts calls by about 70 to 90%, so one Standard plan covers a lot more users.

| Monthly active users | Calls/month, as the app works today | Plan | Cost/month | Calls/month with caching (estimate) | Plan with caching |
|---|---|---|---|---|---|
| 100 | 18k to 60k | Standard | $29 | 5k to 15k | Standard |
| 1,000 | 180k to 600k | Standard | $29 | 45k to 150k | Standard |
| 10,000 | 1.8M to 6M | Professional (5M cap), above that Enterprise | about $99, **unconfirmed** | 450k to 1.5M | Standard, or Professional at the top end |

Price caveat: the live pricing page showed plan names and quotas but no dollar amounts (the prices are rendered by the page, not in the text). The $29 and $99 figures come from Open-Meteo's own launch post (2023). A third-party site lists Standard at $29 and a higher Professional price, so the Professional price is **unconfirmed**. Confirm both at checkout.

Cheaper at scale: Apple WeatherKit includes 500k calls/month with the Apple Developer Program membership you need for the App Store anyway. See the alternatives table. It does not geocode, so you still need a geocoder.

## Call volume method

- One Home load = 1 geocode (`geocodeLocation`) + 1 forecast (`fetchFarmForecast`, through the cache in `src/features/weather/cache.ts`) = 2 calls (`src/features/weather/hooks.ts`).
- The forecast request has 7 variables over 7 days, so it counts as 1.0 call under the "more than 10 variables or more than 2 weeks counts as multiple" rule.
- 3 to 10 loads per user per day gives 6 to 20 calls/day, or 180 to 600 per month. This assumes every user opens Home every day, so it is an upper bound for "monthly active" users.
- `src/features/plants/sortHooks.ts:60` adds one more geocode when the plant list is in season mode. It is not counted above (one extra call per plant-list visit, so +10 to 30% if users visit it daily).
- Caching assumption: geocode about 0 after the first time, forecast fetched at most about once per hour, so about 1.5 to 5 forecasts per user per day (45 to 150 calls/month).
- Free-tier ceilings for comparison: 600/min, 5,000/hour, 10,000/day, 300,000/month. Uncached, 1,000 users already exceeds the daily cap on busy days (2 to 20k calls/day), even before the licence issue.

## Cost-reduction changes (not implemented)

1. **Geocode once.** Store `latitude` and `longitude` (and place name) on the farm row when the location is set (onboarding and the Settings location change). `hooks.ts` and `sortHooks.ts` then read the stored point and never call `geocodeLocation` at load time. This needs a migration for the new farm columns, a repository change, and a backfill for existing farms (geocode lazily on first load, then save).
2. **Cache the forecast 30 to 60 minutes.** In `src/features/weather/hooks.ts` set `staleTime` (and `gcTime`) on the query to 30 to 60 minutes, assuming the hook uses React Query. Optionally persist it to storage so a cold start does not refetch. Key it on the rounded coordinates.
3. **Server-side shared cache.** In the Edge Function, key the response on coordinates rounded to about 2 decimals (about 1 km) for 30 minutes. Users in the same area then share one upstream call. This only works with a proxy.
4. Ask only for the variables the Home screen shows. Staying at 10 variables or fewer and 14 days or fewer keeps each request at 1.0 call.

## Security: proxy through a Supabase Edge Function

- Any `EXPO_PUBLIC_*` value is compiled into the JS bundle, so a paid key would be extractable from the shipped app. Open-Meteo says it sends email alerts at 80/90/100% of the budget and enforces no hard cutoff, so a leaked key can run up usage without a stop. It also says plans are billed at a fixed price. Unconfirmed: whether Open-Meteo throttles or bills for overuse in practice.
- Put the key in a Supabase secret (`supabase secrets set OPEN_METEO_API_KEY=...`). The function takes the user's farm id or coordinates, requires a valid user JWT, calls `customer-api.open-meteo.com`, and returns the JSON. It can hold the shared cache from item 3 above and lets you switch provider without an app release.
- Cost of the proxy: one extra hop (roughly tens of ms), plus Supabase Edge Function invocations on your Supabase plan. Unconfirmed: your plan's invocation quota. Check it, because every Home load becomes one invocation.
- If you instead go with WeatherKit, a proxy is required anyway, because its REST API needs a server-signed JWT.
- NWS needs no key, so it could be called from the client. It still needs a `User-Agent`, and the free options have no secret to protect.

## Evidence

### Open-Meteo

| Topic | Finding | Source |
|---|---|---|
| Free tier limits | Under 10,000 calls/day, 5,000/hour, 600/minute. Pricing table adds 300,000 calls/month. Limits apply per IP address and application. Shared hosts (Vercel, Netlify, Render) may be limited earlier. | https://open-meteo.com/en/terms , https://open-meteo.com/en/pricing |
| Free tier is non-commercial only | Non-commercial means private or non-profit sites or apps with no subscriptions or advertising, plus personal, research and educational use. Tip jars and voluntary donations are allowed. | https://open-meteo.com/en/terms |
| What counts as commercial | "Websites or apps that have subscriptions or display advertisements", commercial products and promotional activities. Selling the app is not named explicitly. A paid app is a commercial product, so treat it as commercial (**inference**, confirm with Open-Meteo). | https://open-meteo.com/en/terms |
| Enforcement | Open-Meteo may block applications and IP addresses that misuse the service without notice. | https://open-meteo.com/en/terms |
| Attribution | Required, on every plan. Data is CC BY 4.0, which requires credit and noting changes. Add an "Weather data by Open-Meteo.com" credit with a link in the app (for example in Settings or under the forecast). | https://open-meteo.com/en/pricing |
| Plans | API Standard: 1M calls/month, unlimited per minute/hour/day, commercial licence, includes Forecast, Air Quality, Elevation, Flood, Geocoding, Marine. API Professional: 5M calls/month, adds Historical, Climate, Ensemble, Seasonal and related APIs. API Enterprise: more than 50M calls/month, priority support, custom solutions. | https://open-meteo.com/en/pricing |
| Prices | Standard $29/month, Professional $99/month at launch (2023). Not visible on the current pricing page text. **Unconfirmed for today.** | https://openmeteo.substack.com/p/api-subscriptions-for-commercial |
| Billing terms | Fixed monthly price, no per-call overage. Upgrade or downgrade any time. Cancellation takes effect at period end. Paid through Stripe, key and PDF invoice issued right after checkout. Reserved servers with a 99.9% uptime target. | https://open-meteo.com/en/pricing |
| Over-quota behaviour | Email alerts at 80, 90 and 100% of the monthly budget. Page says a usage dashboard is in development and no hard cutoffs are enforced until it is live. | https://open-meteo.com/en/pricing |
| Geocoding on paid plans | Yes. Geocoding API is a ✅ on Standard. Docs: `apikey` is only needed for commercial use and the server URL needs the `customer-` prefix, so `https://customer-geocoding-api.open-meteo.com/v1/search`. The exact hostname is inferred from the "customer- prefix" rule, so confirm it after purchase. | https://open-meteo.com/en/pricing , https://open-meteo.com/en/docs/geocoding-api |
| Key and endpoint | Forecast: `https://customer-api.open-meteo.com/v1/forecast?...&apikey=YOUR_KEY`. Same parameters and response as the free API. | https://open-meteo.com/en/pricing |
| Call counting | One HTTP request is normally 1 call. Requests over 10 variables or over 2 weeks count fractionally (15 variables for 2 weeks = 1.5). | https://open-meteo.com/en/pricing |
| Contract and liability | Swiss law. Liability capped at what you paid in the previous 12 months. Service "as is". Open-Meteo may change terms at any time. | https://open-meteo.com/en/terms |
| Contact | info@open-meteo.com for enterprise or custom volume. | https://open-meteo.com/en/pricing |

### Alternatives

| Provider | Price | Limits and licence for a commercial app | Source |
|---|---|---|---|
| Apple WeatherKit | 500,000 calls/month included with Apple Developer Program membership. Extra: 1M $49.99, 2M $99.99, 5M $249.99, 10M $499.99 per month. Membership fee itself ($99/year) is not on this page, so **unconfirmed here**. | Commercial use allowed. Must show the Apple Weather trademark and the legal-data-sources link. Works natively on iOS (Swift) or via REST for other platforms. Requires iOS 16 or later. The app is Expo/React Native, so you would use the REST API from an Edge Function (JWT signed with your Apple key), not the Swift API. No geocoding. | https://developer.apple.com/weatherkit/get-started/ |
| NWS api.weather.gov | Free, no key. | US data only. Public domain, usable "for any lawful purpose" if you do not claim it as your own or imply NOAA endorsement. Needs a `User-Agent` header. No geocoding. Two requests per forecast (`/points`, then the forecast URL), and the `/points` result can be cached. The numeric rate limit is **unconfirmed** (the page says only that abusive usage may be blocked). No uptime guarantee. | https://weather-gov.github.io/api/general-faqs , https://www.weather.gov/disclaimer |
| Tomorrow.io | Free plan, paid plan prices not public (Enterprise: "contact us"). | Free plan shows 5-day forecast, 1 monitored location, 24 hours of history. Free plan limits per hour/day and whether the free plan allows commercial use are **unconfirmed** (the rate-limit docs page returned 404). | https://www.tomorrow.io/weather-api/ |
| OpenWeatherMap One Call 3.0 | First 1,000 calls/day free, then about £0.0012 per call (a third-party transcription lists $0.0015). Needs a card on file. | Pay-per-call, 8-day daily forecast plus current in one call. Own geocoding endpoint. Whether the free calls may be used in a commercial app is **unconfirmed**. Its pricing page loaded only partially. | https://openweather.co.uk/blog/post/upgrade-your-weather-data-experience-one-call-api-30 , https://openweathermap.org/one-call-transfer , https://openweathermap.org/price |

Rough monthly cost per user level, uncached forecasts only (the geocode is covered separately by OpenWeatherMap's geocoding endpoint, assumed free):

| Users | Open-Meteo | WeatherKit | OpenWeatherMap One Call |
|---|---|---|---|
| 100 | $29 | $0 beyond membership | about $0 (300 to 1,000 calls/day, inside the 1,000 free) |
| 1,000 | $29 | $0 beyond membership (90k to 300k calls) | about $70 to $400 |
| 10,000 | about $99, unconfirmed (or $29 with caching) | $49.99 to $249.99 depending on quota, none if cached under 500k | about $1,000 to $4,500 |

The OpenWeatherMap and WeatherKit rows are my arithmetic from the published rates (forecast calls only: 1 per Home load).

## What the owner must do

1. Subscribe to Open-Meteo API Standard on https://open-meteo.com/en/pricing and note the exact monthly price and the key.
2. Email info@open-meteo.com to confirm that a paid or subscription app is covered by the Standard commercial licence, and to confirm the geocoding hostname for customer keys.
3. Add the Open-Meteo attribution in the app.
4. Store the key as a Supabase secret, not in `.env` or `EXPO_PUBLIC_*`.
5. Decide whether to build the Edge Function proxy and the geocode and forecast caching (separate tasks, not done here).
