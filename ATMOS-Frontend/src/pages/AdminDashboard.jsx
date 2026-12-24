import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Moon, Plus, Sun, Trash2, X } from 'lucide-react'
import { AtmosLogo } from '../assets/AtmosLogo'
import { useTheme } from '../context/ThemeContext'
import { createStation, deleteStation, getAdminStations } from '../api/adminApi'

function aqiInfo(aqi) {
  if (aqi === null || aqi === undefined) return { label: 'No data', color: 'var(--text-3)', bg: 'var(--surface-2)' }
  if (aqi <= 50)  return { label: 'Good',             color: 'var(--aqi-c-good)',      bg: 'var(--color-aqi-good-bg)' }
  if (aqi <= 100) return { label: 'Moderate',         color: 'var(--aqi-c-moderate)',  bg: 'var(--color-aqi-moderate-bg)' }
  if (aqi <= 150) return { label: 'Sensitive Groups', color: 'var(--aqi-c-usg)',       bg: '#fff0e0' }
  if (aqi <= 200) return { label: 'Unhealthy',        color: 'var(--aqi-c-unhealthy)', bg: 'var(--color-aqi-poor-bg)' }
  if (aqi <= 300) return { label: 'Very Unhealthy',   color: 'var(--aqi-c-very)',      bg: 'var(--color-aqi-hazardous-bg)' }
  return                  { label: 'Hazardous',       color: 'var(--aqi-c-hazardous)', bg: '#ffe4e6' }
}

const ML_STATIONS = ['Dhaka', 'Azimpur', 'Paltan', 'Tungi']
const SCENARIOS   = [
  { value: 'outdoor_semi_open',    label: 'Outdoor Semi-Open (covered platform)' },
  { value: 'outdoor_open',         label: 'Outdoor Open (fully open area)' },
  { value: 'indoor_normal',        label: 'Indoor Normal' },
  { value: 'indoor_sealed',        label: 'Indoor Sealed' },
  { value: 'indoor_windows_open',  label: 'Indoor Windows Open' },
]

const EMPTY_FORM = {
  name: '', device_id: '', ml_station: 'Dhaka',
  scenario: 'outdoor_semi_open',
  area_ft2: 2000, height_ft: 12, cadr_cfm: 120, devices_deployed: 0,
}

function AddStationModal({ onClose, onCreated }) {
  const [form, setForm]     = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [error, setError]   = useState('')

  function set(key, val) { setForm(f => ({ ...f, [key]: val })) }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!form.name.trim())      { setError('Station name is required'); return }
    if (!form.device_id.trim()) { setError('Device ID is required'); return }
    setSaving(true)
    try {
      const station = await createStation({
        ...form,
        area_ft2: Number(form.area_ft2),
        height_ft: Number(form.height_ft),
        cadr_cfm: Number(form.cadr_cfm),
        devices_deployed: Number(form.devices_deployed),
      })
      onCreated(station)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const inp = {
    width: '100%', padding: '8px 10px', fontSize: 13,
    background: 'var(--surface-2)', border: '1px solid var(--border)',
    borderRadius: 8, color: 'var(--text-1)', fontFamily: 'inherit',
    outline: 'none',
  }
  const lbl = { fontSize: 12, fontWeight: 500, color: 'var(--text-2)', marginBottom: 4, display: 'block' }
  const row = { marginBottom: 14 }

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', zIndex: 200,
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
    }}>
      <div style={{
        background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16,
        width: '100%', maxWidth: 520, boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
        maxHeight: '90vh', overflowY: 'auto',
      }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '18px 20px 14px', borderBottom: '1px solid var(--border)' }}>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, color: 'var(--text-1)' }}>Register New Station</div>
            <div style={{ fontSize: 12, color: 'var(--text-2)', marginTop: 2 }}>Set up a station when a new contract is signed</div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-3)', display: 'flex', padding: 4 }}>
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ padding: '18px 20px 20px' }}>
          <div style={row}>
            <label style={lbl}>Station Name *</label>
            <input style={inp} placeholder="e.g. Notun Bazar Bus Stop" value={form.name} onChange={e => set('name', e.target.value)} />
          </div>

          <div style={row}>
            <label style={lbl}>Device ID *</label>
            <input style={inp} placeholder="e.g. notun-bazar-device-01" value={form.device_id} onChange={e => set('device_id', e.target.value)} />
            <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 4 }}>Must match the physical sensor's device ID exactly</div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
            <div>
              <label style={lbl}>ML Station *</label>
              <select style={inp} value={form.ml_station} onChange={e => set('ml_station', e.target.value)}>
                {ML_STATIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label style={lbl}>Scenario *</label>
              <select style={inp} value={form.scenario} onChange={e => set('scenario', e.target.value)}>
                {SCENARIOS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 14 }}>
            <div>
              <label style={lbl}>Area (ft²)</label>
              <input style={inp} type="number" min={100} value={form.area_ft2} onChange={e => set('area_ft2', e.target.value)} />
            </div>
            <div>
              <label style={lbl}>Height (ft)</label>
              <input style={inp} type="number" min={1} value={form.height_ft} onChange={e => set('height_ft', e.target.value)} />
            </div>
            <div>
              <label style={lbl}>CADR (CFM/device)</label>
              <input style={inp} type="number" min={1} value={form.cadr_cfm} onChange={e => set('cadr_cfm', e.target.value)} />
            </div>
          </div>

          <div style={row}>
            <label style={lbl}>Devices Deployed Now</label>
            <input style={inp} type="number" min={0} value={form.devices_deployed} onChange={e => set('devices_deployed', e.target.value)} />
          </div>

          {error && (
            <div style={{ fontSize: 13, color: 'var(--aqi-c-unhealthy)', background: 'var(--color-aqi-poor-bg)', padding: '8px 12px', borderRadius: 8, marginBottom: 14 }}>
              {error}
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button type="button" onClick={onClose} style={{
              padding: '8px 18px', fontSize: 13, fontFamily: 'inherit',
              background: 'none', border: '1px solid var(--border)', borderRadius: 9,
              color: 'var(--text-2)', cursor: 'pointer',
            }}>Cancel</button>
            <button type="submit" disabled={saving} style={{
              padding: '8px 20px', fontSize: 13, fontFamily: 'inherit', fontWeight: 600,
              background: '#6366f1', border: 'none', borderRadius: 9,
              color: '#fff', cursor: saving ? 'not-allowed' : 'pointer',
              opacity: saving ? 0.7 : 1,
            }}>
              {saving ? 'Registering…' : 'Register Station'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function ConfirmDelete({ station, onCancel, onConfirm, deleting }) {
  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', zIndex: 200,
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
    }}>
      <div style={{
        background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 14,
        width: '100%', maxWidth: 380, padding: 24, boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
      }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, color: 'var(--text-1)', marginBottom: 8 }}>Remove Station?</div>
        <div style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 20, lineHeight: 1.5 }}>
          This will remove <strong>{station.name}</strong> from the admin portal. The physical device and its historical data in the database will not be affected.
        </div>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button onClick={onCancel} style={{ padding: '8px 16px', fontSize: 13, fontFamily: 'inherit', background: 'none', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-2)', cursor: 'pointer' }}>
            Cancel
          </button>
          <button onClick={onConfirm} disabled={deleting} style={{ padding: '8px 16px', fontSize: 13, fontFamily: 'inherit', fontWeight: 600, background: '#dc2626', border: 'none', borderRadius: 8, color: '#fff', cursor: deleting ? 'not-allowed' : 'pointer', opacity: deleting ? 0.7 : 1 }}>
            {deleting ? 'Removing…' : 'Remove Station'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function AdminDashboard() {
  const navigate = useNavigate()
  const { isDark, toggleTheme } = useTheme()
  const [stations, setStations] = useState([])
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState(null)
  const [showAdd, setShowAdd]   = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  function load() {
    setLoading(true)
    getAdminStations()
      .then(setStations)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }
  useEffect(load, [])

  function handleCreated(station) {
    setShowAdd(false)
    setStations(prev => [...prev, station].sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '')))
    load() // refresh from server so the new row gets its live AQI
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteStation(deleteTarget.device_id)
      setStations(prev => prev.filter(s => s.device_id !== deleteTarget.device_id))
      setDeleteTarget(null)
    } catch (e) {
      alert(e.message)
    } finally {
      setDeleting(false)
    }
  }

  const totalDevices = stations.reduce((a, s) => a + s.devices_deployed, 0)
  const above150     = stations.filter(s => s.current_aqi > 150).length
  const above200     = stations.filter(s => s.current_aqi > 200).length

  const S = {
    page: { minHeight: '100vh', background: 'var(--bg)', fontFamily: 'var(--font-sans)' },
    header: {
      background: 'var(--surface)', borderBottom: '1px solid var(--border)',
      height: 60, padding: '0 28px',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      position: 'sticky', top: 0, zIndex: 50,
    },
    main: { maxWidth: 1180, margin: '0 auto', padding: '28px 24px 56px' },
    iconBtn: {
      background: 'var(--surface-2)', border: '1px solid var(--border)',
      borderRadius: 8, padding: '7px 8px', cursor: 'pointer',
      color: 'var(--text-2)', display: 'flex', alignItems: 'center',
    },
  }

  return (
    <div style={S.page}>
      {showAdd && <AddStationModal onClose={() => setShowAdd(false)} onCreated={handleCreated} />}
      {deleteTarget && (
        <ConfirmDelete
          station={deleteTarget}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
          deleting={deleting}
        />
      )}

      {/* Header */}
      <header style={S.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }} onClick={() => navigate('/admin')}>
          <AtmosLogo size={72} />
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 700, color: 'var(--text-1)', letterSpacing: '0.05em' }}>ATMOS</div>
            <div style={{ fontSize: 8.5, color: 'var(--text-3)', marginTop: 2, letterSpacing: '0.08em', fontFamily: 'var(--font-mono)', textTransform: 'uppercase' }}>Air Quality Monitoring</div>
          </div>
          <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', background: 'rgba(99,102,241,0.1)', color: '#6366f1', padding: '3px 9px', borderRadius: 20, marginLeft: 4 }}>Admin</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button type="button" style={S.iconBtn} onClick={toggleTheme} title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}>
            {isDark ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <button style={{ ...S.iconBtn, fontSize: 12, padding: '6px 12px' }}
            onClick={() => { localStorage.removeItem('token'); localStorage.removeItem('user'); navigate('/login') }}>
            Sign out
          </button>
        </div>
      </header>

      <main style={S.main}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 700, color: 'var(--text-1)' }}>Station Monitor</div>
            <div style={{ fontSize: 13, color: 'var(--text-2)', marginTop: 2 }}>Dhaka Air Quality Control Network</div>
          </div>
          <button
            onClick={() => setShowAdd(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: 7,
              padding: '9px 16px', fontSize: 13, fontWeight: 600, fontFamily: 'inherit',
              background: '#6366f1', color: '#fff', border: 'none', borderRadius: 10,
              cursor: 'pointer', marginTop: 4,
            }}
          >
            <Plus size={15} /> Add Station
          </button>
        </div>

        {/* Stats */}
        <div style={{ display: 'flex', gap: 10, margin: '20px 0 26px', flexWrap: 'wrap' }}>
          {[
            { val: stations.length, lbl: 'Stations' },
            { val: totalDevices,    lbl: 'Devices Deployed' },
            { val: above150,        lbl: 'Above AQI 150', color: above150 > 0 ? 'var(--aqi-c-usg)' : undefined },
            { val: above200,        lbl: 'Above AQI 200', color: above200 > 0 ? 'var(--aqi-c-unhealthy)' : undefined },
          ].map(({ val, lbl, color }) => (
            <div key={lbl} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: '14px 18px', flex: 1, minWidth: 110, boxShadow: 'var(--shadow-card)' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 500, color: color || 'var(--text-1)', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{val}</div>
              <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-2)', marginTop: 5 }}>{lbl}</div>
            </div>
          ))}
        </div>

        <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.09em', color: 'var(--text-3)', marginBottom: 10 }}>All Stations</div>

        {loading && <div style={{ color: 'var(--text-2)', fontSize: 14, padding: '20px 0' }}>Loading stations…</div>}
        {error   && <div style={{ color: 'var(--aqi-c-unhealthy)', fontSize: 14 }}>{error}</div>}

        {!loading && stations.length === 0 && (
          <div style={{
            textAlign: 'center', padding: '48px 24px',
            border: '2px dashed var(--border)', borderRadius: 16, color: 'var(--text-3)',
          }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>📡</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 600, color: 'var(--text-2)', marginBottom: 6 }}>No stations yet</div>
            <div style={{ fontSize: 13, marginBottom: 20 }}>Register a station when you sign a new contract</div>
            <button
              onClick={() => setShowAdd(true)}
              style={{ padding: '9px 20px', fontSize: 13, fontWeight: 600, fontFamily: 'inherit', background: '#6366f1', color: '#fff', border: 'none', borderRadius: 9, cursor: 'pointer' }}
            >+ Add First Station</button>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 12 }}>
          {stations.map(s => {
            const info = aqiInfo(s.current_aqi)
            return (
              <div key={s.device_id} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden', boxShadow: 'var(--shadow-card)', transition: 'transform 0.15s, box-shadow 0.15s' }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = 'var(--shadow-hover)' }}
                onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = 'var(--shadow-card)' }}
              >
                {/* Top — clickable */}
                <div
                  onClick={() => navigate(`/admin/station/${s.device_id}`)}
                  style={{ padding: '15px 17px 11px', borderBottom: '1px solid var(--border)', borderLeft: `3px solid ${info.color}`, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', cursor: 'pointer' }}
                >
                  <div>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 600, color: 'var(--text-1)' }}>{s.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-2)', marginTop: 2 }}>{s.ml_station} ML Station</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 26, fontWeight: 500, color: info.color, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
                      {s.current_aqi ?? '—'}
                    </div>
                    <div style={{ fontSize: 10, fontWeight: 600, padding: '2px 7px', borderRadius: 20, marginTop: 3, display: 'inline-block', background: info.bg, color: info.color }}>
                      {info.label}
                    </div>
                  </div>
                </div>

                {/* Bottom */}
                <div style={{ padding: '9px 17px 11px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: 14 }}>
                    <div>
                      <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-3)' }}>Scenario</div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-1)', marginTop: 1 }}>{s.scenario.replace(/_/g, ' ')}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-3)' }}>Devices</div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-1)', marginTop: 1, fontWeight: 600 }}>{s.devices_deployed}</div>
                    </div>
                  </div>
                  <button
                    title="Remove station"
                    onClick={() => setDeleteTarget(s)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-3)', display: 'flex', padding: 6, borderRadius: 7, transition: 'color 0.15s, background 0.15s' }}
                    onMouseEnter={e => { e.currentTarget.style.color = '#dc2626'; e.currentTarget.style.background = 'var(--color-aqi-poor-bg)' }}
                    onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-3)'; e.currentTarget.style.background = 'none' }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </main>
    </div>
  )
}
