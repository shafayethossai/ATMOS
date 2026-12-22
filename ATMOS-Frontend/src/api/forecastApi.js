const BASE = import.meta.env.VITE_API_URL ?? ''

function authHeaders() {
  return { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
}

export async function getHourlyForecast(stationId) {
  const qs = stationId ? `?station=${encodeURIComponent(stationId)}` : ''
  const res = await fetch(`${BASE}/api/forecast/hourly${qs}`, { headers: authHeaders() })
  if (!res.ok) return { status: 'no_data', forecasts: [] }
  return res.json().catch(() => ({ status: 'no_data', forecasts: [] }))
}

export async function getDailyForecast() {
  const res = await fetch(`${BASE}/api/forecast/daily`, { headers: authHeaders() })
  if (!res.ok) return { basis: 'no_data', forecast: [] }
  return res.json().catch(() => ({ basis: 'no_data', forecast: [] }))
}
