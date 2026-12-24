const BASE = import.meta.env.VITE_API_URL ?? ''

function authHeaders() {
  return { Authorization: `Bearer ${localStorage.getItem('token')}` }
}

export async function getAdminStations() {
  const res = await fetch(`${BASE}/api/admin/stations`, { headers: authHeaders() })
  if (!res.ok) throw new Error('Failed to fetch stations')
  return res.json()
}

export async function getAdminStation(deviceId) {
  const res = await fetch(`${BASE}/api/admin/stations/${deviceId}`, { headers: authHeaders() })
  if (!res.ok) throw new Error('Failed to fetch station')
  return res.json()
}

export async function getStationDeviceRequirement(deviceId, params = {}) {
  const qs = new URLSearchParams(params).toString()
  const url = `${BASE}/api/admin/stations/${deviceId}/device-requirement${qs ? `?${qs}` : ''}`
  const res = await fetch(url, { headers: authHeaders() })
  if (!res.ok) throw new Error('Failed to fetch device requirement')
  return res.json()
}

export async function updateDevicesDeployed(deviceId, count) {
  const res = await fetch(`${BASE}/api/admin/stations/${deviceId}/devices`, {
    method: 'PATCH',
    headers: { ...authHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ devices_deployed: count }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || 'Failed to update devices')
  }
  return res.json()
}

export async function createStation(data) {
  const res = await fetch(`${BASE}/api/admin/stations`, {
    method: 'POST',
    headers: { ...authHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || 'Failed to create station')
  }
  return res.json()
}

export async function deleteStation(deviceId) {
  const res = await fetch(`${BASE}/api/admin/stations/${deviceId}`, {
    method: 'DELETE',
    headers: authHeaders(),
  })
  if (!res.ok) throw new Error('Failed to delete station')
  return res.json()
}
