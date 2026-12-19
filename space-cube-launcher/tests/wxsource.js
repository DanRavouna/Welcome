// A stand-in for the app's weather bridge (window.Launcher.wx*, app 1.17+): same method names, same JSON strings; and for the
// page's call to Open-Meteo (window.__wxFetch): the real answer for Paris on 2026-12-18 (api.open-meteo.com/v1/forecast), with its
// days moved to start today. localStorage test.wxFail = offline from the start (not sessionStorage: in the tests' browser it is not always there yet after a reload). window.__wxNoAccess starts without location access; __wxState lets a test change things.
(() => {
  const S = window.__wxState = { access: !window.__wxNoAccess, asked: 0, fetches: 0, fail: (() => { try { return !!localStorage.getItem('test.wxFail'); } catch (e) { return false; } })(),
    where: { lat: 48.85, lon: 2.35, at: Date.now() }, temp: 9.9, code: 3, isDay: 0 };
  const J = o => JSON.stringify(o);
  window.__wxSource = {
    wxAccess: () => J({ location: S.access }),
    wxAsk: () => { S.asked++; S.access = true; setTimeout(() => window.weatherAccessChanged && window.weatherAccessChanged(), 50); },
    wxWhere: () => S.access && S.where ? J(S.where) : '',
  };
  const day = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  window.__wxFetch = url => {
    S.fetches++; S.lastUrl = url;
    if (S.fail) return Promise.reject(new Error('offline'));
    const body = { latitude: 48.853382, longitude: 2.355208, generationtime_ms: 0.35, utc_offset_seconds: 3600, timezone: 'Europe/Paris', timezone_abbreviation: 'GMT+1', elevation: 46.0,
      current_units: { time: 'iso8601', interval: 'seconds', temperature_2m: '°C', weather_code: 'wmo code', is_day: '' },
      current: { time: day(0) + 'T18:45', interval: 900, temperature_2m: S.temp, weather_code: S.code, is_day: S.isDay },
      daily_units: { time: 'iso8601', weather_code: 'wmo code', temperature_2m_max: '°C', temperature_2m_min: '°C', precipitation_probability_max: '%' },
      daily: { time: [0, 1, 2, 3, 4, 5, 6].map(day), weather_code: [61, 80, 80, 61, 61, 3, 3], temperature_2m_max: [11.1, 12.6, 10.3, 8.0, 7.6, 7.2, 9.8],
               temperature_2m_min: [8.7, 8.2, 6.9, 6.1, 5.7, 3.2, 3.2], precipitation_probability_max: [20, 100, 78, 88, 89, 8, 5] } };
    return Promise.resolve({ ok: true, json: () => Promise.resolve(JSON.parse(J(body))) });
  };
})();
