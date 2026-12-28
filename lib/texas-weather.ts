export type WeatherLocation = {
  name: string;
  region: string;
  temperature: number;
  temperature_unit: string;
  forecast: string;
  wind_speed?: string;
  wind_direction?: string;
  period: string;
  start_time: string;
  end_time: string;
  fetched_at: string;
  next_period?: {
    name: string;
    temperature: number;
    temperature_unit?: string;
    forecast: string;
    start_time: string;
    end_time: string;
    wind_speed?: string;
    wind_direction?: string;
  } | null;
};

// Keep the existing three-hour source-age guard. If the active period rolled
// over since ingestion, the already-verified NWS next period can be displayed.
export function selectActiveWeatherLocation(location: WeatherLocation, now: number): WeatherLocation | null {
  const checkedAge = now - Date.parse(location.fetched_at);
  if (!Number.isFinite(checkedAge) || checkedAge < -300000 ||
      checkedAge > 3 * 3600000) return null;
  const active = (start: string, end: string) =>
    Date.parse(start) <= now && Date.parse(end) > now;

  const next = location.next_period;
  if (Number.isFinite(location.temperature) && location.temperature_unit === "F" &&
      active(location.start_time, location.end_time)) {
    return {
      ...location,
      next_period: next && Number.isFinite(next.temperature) &&
        (next.temperature_unit ?? location.temperature_unit) === "F" &&
        Date.parse(next.start_time) >= now && Date.parse(next.end_time) > Date.parse(next.start_time)
        ? next : null,
    };
  }

  if (!next || !Number.isFinite(next.temperature) ||
      (next.temperature_unit ?? location.temperature_unit) !== "F" ||
      !active(next.start_time, next.end_time)) return null;
  return {
    ...location,
    period: next.name,
    start_time: next.start_time,
    end_time: next.end_time,
    temperature: next.temperature,
    temperature_unit: "F",
    forecast: next.forecast,
    wind_speed: next.wind_speed,
    wind_direction: next.wind_direction,
    next_period: null,
  };
}

