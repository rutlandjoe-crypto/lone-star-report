import test from "node:test";
import assert from "node:assert/strict";
import { selectActiveWeatherLocation } from "../lib/texas-weather.ts";

const time = (h, m = "00") => `2026-12-28T${h}:${m}:00Z`;
const now = Date.parse(time("00", "30"));
const location = {
  name: "Austin", region: "Central Texas", temperature: 64,
  temperature_unit: "F", forecast: "Sunny", wind_speed: "5 mph",
  wind_direction: "N", period: "This Afternoon",
  start_time: "2026-12-27T23:00:00Z", end_time: time("00"),
  fetched_at: "2026-12-27T23:52:00Z",
  next_period: {
    name: "Tonight", start_time: time("00"), end_time: time("12"),
    temperature: 33, temperature_unit: "F", forecast: "Clear"
  }
};

test("promotes the active next forecast without carrying expired wind", () => {
  const result = selectActiveWeatherLocation(location, now);
  assert.equal(result.period, "Tonight");
  assert.equal(result.temperature, 33);
  assert.equal(result.wind_speed, undefined);
  assert.equal(result.next_period, null);
});

test("keeps a still-active current forecast and upcoming forecast", () => {
  const result = selectActiveWeatherLocation(location, Date.parse("2026-12-27T23:55:00Z"));
  assert.equal(result.period, "This Afternoon");
  assert.equal(result.next_period.name, "Tonight");
});

test("rejects stale snapshots, expired and future-only forecasts", () => {
  assert.equal(selectActiveWeatherLocation(location, Date.parse(time("03"))), null);
  assert.equal(selectActiveWeatherLocation({...location, next_period: null}, now), null);
  assert.equal(selectActiveWeatherLocation({...location, next_period: {...location.next_period, start_time: time("01")}}, now), null);
});

test("rejects invalid temperature/unit and carries verified next-period wind", () => {
  assert.equal(selectActiveWeatherLocation({...location, next_period: {...location.next_period, temperature_unit: "C"}}, now), null);
  const result = selectActiveWeatherLocation({...location, next_period: {...location.next_period, wind_speed: "10 mph", wind_direction: "S"}}, now);
  assert.equal(result.wind_speed, "10 mph");
  assert.equal(result.wind_direction, "S");
});
