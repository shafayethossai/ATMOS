import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Moon, Sun, ChevronLeft } from 'lucide-react'
import { AtmosLogo } from '../assets/AtmosLogo'
import { useTheme } from '../context/ThemeContext'
import { getAdminStation, updateDevicesDeployed } from '../api/adminApi'

function aqiInfo(aqi) {
  if (aqi === null || aqi === undefined) return { label: 'No data', color: 'var(--text-3)', bg: 'var(--surface-2)' }
  if (aqi <= 50)  return { label: 'Good',              color: 'var(--aqi-c-good)',      bg: 'var(--color-aqi-good-bg)' }
  if (aqi <= 100) return { label: 'Moderate',          color: 'var(--aqi-c-moderate)',  bg: 'var(--color-aqi-moderate-bg)' }
  if (aqi <= 150) return { label: 'Sensitive Groups',  color: 'var(--aqi-c-usg)',       bg: '#fff0e0' }
  if (aqi <= 200) return { label: 'Unhealthy',         color: 'var(--aqi-c-unhealthy)', bg: 'var(--color-aqi-poor-bg)' }
  if (aqi <= 300) return { label: 'Very Unhealthy',    color: 'var(--aqi-c-very)',      bg: 'var(--color-aqi-hazardous-bg)' }
  return                  { label: 'Hazardous',        color: 'var(--aqi-c-hazardous)', bg: '#ffe4e6' }
}

function fmtDate(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
}

function DailyChart({ forecast }) {
  if (!forecast || forecast.length < 2) return (
    <div style={{ color: 'var(--text-3)', fontSize: 13, padding: '20px 0' }}>No forecast data yet</div>
  )
  const n = forecast.length
  const W = 500, H = 130
  const PL = 30, PR = 8, PT = 8, PB = 24
  const CW = W - PL - PR, CH = H - PT - PB
  const Y_MIN = 50, Y_MAX = 280
  const xOf = i => PL + (i / (n - 1)) * CW
  const yOf = v => PT + (1 - (Math.min(Math.max(v, Y_MIN), Y_MAX) - Y_MIN) / (Y_MAX - Y_MIN)) * CH
  const hiPts = forecast.map((d, i) => `${xOf(i).toFixed(1)},${yOf(d.aqi_high ?? d.aqi + 15).toFixed(1)}`).join(' ')
  const loPts = [...forecast].reverse().map((d, i) => `${xOf(n - 1 - i).toFixed(1)},${yOf(d.aqi_low ?? d.aqi - 15).toFixed(1)}`).join(' ')
  const linePath = forecast.map((d, i) => `${i === 0 ? 'M' : 'L'}${xOf(i).toFixed(1)} ${yOf(d.aqi).toFixed(1)}`).join(' ')
  const xTicks = [0, Math.floor(n / 4), Math.floor(n / 2), Math.floor(3 * n / 4), n - 1]
  const yTicks = [100, 150, 200]

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}>
      {[{ min: 150, max: 200, c: '#FF0000' }, { min: 200, max: 280, c: '#8F3F97' }].map(z => (
        <rect key={z.min} x={PL} y={yOf(Math.min(z.max, Y_MAX)).toFixed(1)}
          width={CW} height={(yOf(Math.max(z.min, Y_MIN)) - yOf(Math.min(z.max, Y_MAX))).toFixed(1)}
          fill={z.c} opacity={0.05} />
      ))}
      <polygon points={`${hiPts} ${loPts}`} fill="rgba(99,102,241,.12)" />
      <path d={linePath} fill="none" stroke="#6366f1" strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={xOf(0).toFixed(1)} cy={yOf(forecast[0].aqi).toFixed(1)} r={3} fill="#6366f1" />
      <line x1={PL} y1={PT + CH} x2={PL + CW} y2={PT + CH} stroke="var(--border)" strokeWidth={0.8} />
      {xTicks.map(i => (
        <g key={i}>
          <text x={xOf(i).toFixed(1)} y={H - 4} textAnchor="middle" style={{ fontSize: 8, fill: 'var(--text-3)', fontFamily: 'var(--font-mono)' }}>
            {fmtDate(forecast[i]?.date)}
          </text>
        </g>
      ))}
      {yTicks.map(v => (
        <g key={v}>
          <line x1={PL} y1={yOf(v).toFixed(1)} x2={PL + CW} y2={yOf(v).toFixed(1)} stroke="var(--border)" strokeWidth={0.5} strokeDasharray="2,4" />
          <text x={PL - 4} y={(yOf(v) + 3).toFixed(1)} textAnchor="end" style={{ fontSize: 8, fill: 'var(--text-3)', fontFamily: 'var(--font-mono)' }}>{v}</text>
        </g>
      ))}
    </svg>
  )
}

function DeviceBlock({ label, badgeColor, badgeBg, need, needMax, highCase, have, targetAqi, onUpdate }) {
  const [editing, setEditing] = useState(false)
  const [val, setVal] = useState(have)
  const hasNeed = need !== null && need !== undefined
  const add = hasNeed ? Math.max(0, need - have) : 0
  const pct = !hasNeed ? 0 : need > 0 ? Math.min(100, (have / need) * 100) : 100
  const met = hasNeed && have >= need

  function save() {
    const n = parseInt(val, 10)
    if (!isNaN(n) && n >= 0) onUpdate(n)
    setEditing(false)
  }

  return (
    <div style={{ background: 'var(--surface-2)', borderRadius: 10, padding: '12px 14px', marginBottom: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-1)' }}>Target AQI {targetAqi}</span>
        <span style={{ fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 20, background: badgeBg, color: badgeColor }}>{label}</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6, textAlign: 'center', marginBottom: 8 }}>
        {/* Have */}
        <div>
          {editing ? (
            <input
              type="number" min={0} value={val}
              onChange={e => setVal(e.target.value)}
              onBlur={save} onKeyDown={e => e.key === 'Enter' && save()}
              autoFocus
              style={{ width: 52, fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 500, textAlign: 'center', border: '1px solid var(--border)', borderRadius: 6, background: 'var(--surface)', color: 'var(--text-1)', padding: '2px 4px' }}
            />
          ) : (
            <div
              style={{ fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 500, color: 'var(--text-1)', lineHeight: 1, cursor: 'pointer', fontVariantNumeric: 'tabular-nums' }}
              title="Click to edit deployed count"
              onClick={() => { setVal(have); setEditing(true) }}
            >{have}</div>
          )}
          <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-3)', marginTop: 2 }}>Deployed</div>
        </div>
        {/* Need */}
        <div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 500, color: 'var(--text-1)', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{hasNeed ? need : '—'}</div>
          <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-3)', marginTop: 2 }}>Needed</div>
        </div>
        {/* Add */}
        <div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 500, lineHeight: 1, fontVariantNumeric: 'tabular-nums', color: !hasNeed ? 'var(--text-3)' : met ? 'var(--aqi-c-good)' : '#6366f1' }}>
            {!hasNeed ? '—' : met ? '✓' : `+${add}`}
          </div>
          <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-3)', marginTop: 2 }}>{!hasNeed ? 'Unavailable' : met ? 'Sufficient' : 'Add More'}</div>
        </div>
      </div>
      {/* Progress bar */}
      <div style={{ height: 5, borderRadius: 3, background: 'var(--border)', overflow: 'hidden', marginBottom: 8 }}>
        <div style={{ height: '100%', borderRadius: 3, width: `${pct.toFixed(0)}%`, background: met ? 'var(--aqi-c-good)' : pct > 60 ? '#6366f1' : 'var(--aqi-c-usg)', transition: 'width 0.4s ease' }} />
      </div>
      <div style={{
        fontSize: 12, padding: '6px 10px', borderRadius: 7, lineHeight: 1.4,
        background: !hasNeed ? 'var(--surface)' : met ? 'rgba(5,150,105,.08)' : 'rgba(234,88,12,.08)',
        color: !hasNeed ? 'var(--text-3)' : met ? 'var(--aqi-c-good)' : 'var(--aqi-c-usg)',
        border: `1px solid ${!hasNeed ? 'var(--border)' : met ? 'rgba(5,150,105,.2)' : 'rgba(234,88,12,.2)'}`,
      }}>
        {!hasNeed
          ? `ML API did not return a reachable count for AQI ${targetAqi}`
          : met
          ? `✓ ${have} devices sufficient for AQI ${targetAqi} target`
          : `⚠ Deploy ${add} more device${add > 1 ? 's' : ''} to reach AQI ${targetAqi}`}
      </div>
      {hasNeed && needMax > need && (
        <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 6 }}>
          Peak forecast: {needMax} devices{highCase > needMax ? ` (high-case: ${highCase})` : ''}
        </div>
      )}
    </div>
  )
}

export default function AdminStation() {
  const { device_id } = useParams()
  const navigate = useNavigate()
  const { isDark, toggleTheme } = useTheme()
  const [data, setData]   = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  function load() {
    setLoading(true)
    getAdminStation(device_id)
      .then(setData)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }
  useEffect(load, [device_id])

  async function handleUpdateDevices(count) {
    await updateDevicesDeployed(device_id, count)
    load()
  }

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
    panel: {
      background: 'var(--surface)', border: '1px solid var(--border)',
      borderRadius: 14, padding: 18, boxShadow: 'var(--shadow-card)',
    },
  }

  if (loading) return (
    <div style={S.page}>
      <div style={{ ...S.main, paddingTop: 80, textAlign: 'center', color: 'var(--text-2)' }}>Loading…</div>
    </div>
  )
  if (error) return (
    <div style={S.page}>
      <div style={{ ...S.main, paddingTop: 80, textAlign: 'center', color: 'var(--aqi-c-unhealthy)' }}>{error}</div>
    </div>
  )

  const station  = data?.station
  const hourly   = data?.hourly_forecast
  const daily    = data?.daily_forecast
  const current  = hourly?.current
  const curInfo  = aqiInfo(current?.aqi)
  const forecasts = hourly?.forecasts ?? []

  // Real ML API device requirements returned by GET /api/admin/stations/{device_id}
  const req150Summary = data?.device_requirement_150?.summary
  const req100Summary = data?.device_requirement_100?.summary
  const req150 = {
    typical:  req150Summary?.typical_devices ?? null,
    max:      req150Summary?.max_devices_forecast ?? null,
    highCase: req150Summary?.max_devices_high_case ?? null,
  }
  const req100 = {
    typical:  req100Summary?.typical_devices ?? null,
    max:      req100Summary?.max_devices_forecast ?? null,
    highCase: req100Summary?.max_devices_high_case ?? null,
  }

  return (
    <div style={S.page}>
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
        {/* Back */}
        <button
          onClick={() => navigate('/admin')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 13, color: 'var(--text-2)', background: 'none', border: 'none', cursor: 'pointer', marginBottom: 18, fontFamily: 'inherit', padding: 0 }}
        >
          <ChevronLeft size={16} /> All Stations
        </button>

        {/* Title */}
        <div style={{ marginBottom: 18 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 700, color: 'var(--text-1)' }}>{station?.name}</div>
          <div style={{ fontSize: 13, color: 'var(--text-2)', marginTop: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>{station?.ml_station} ML Station</span>
            <span>·</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--aqi-c-good)', fontWeight: 600, fontSize: 12 }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--aqi-c-good)', display: 'inline-block', animation: 'pulse 2s infinite' }} />
              Live
            </span>
          </div>
        </div>

        {/* Info chips */}
        <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', marginBottom: 18 }}>
          {[
            `Area: ${station?.area_ft2?.toLocaleString()} ft²`,
            `Scenario: ${station?.scenario?.replace(/_/g, ' ')}`,
            `CADR: ${station?.cadr_cfm} CFM/device`,
            `Devices deployed: ${station?.devices_deployed}`,
          ].map(t => (
            <span key={t} style={{ fontSize: 12, padding: '4px 10px', borderRadius: 20, background: 'var(--surface-2)', border: '1px solid var(--border)', color: 'var(--text-2)' }}>{t}</span>
          ))}
        </div>

        {/* Current readings */}
        <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr 1fr 1fr 1fr', gap: 10, marginBottom: 14 }}>
          {/* Big AQI */}
          <div style={{ ...S.panel, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '15px 20px', borderLeft: `3px solid ${curInfo.color}` }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 44, fontWeight: 500, color: curInfo.color, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
              {current?.aqi ?? '—'}
            </div>
            <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-2)', marginTop: 5 }}>Current AQI</div>
            <div style={{ fontSize: 12, fontWeight: 600, color: curInfo.color, marginTop: 3 }}>{curInfo.label}</div>
          </div>
          {/* Pollutants */}
          {[
            { lbl: 'PM2.5', val: current?.pm2_5, unit: 'µg/m³' },
            { lbl: 'PM10',  val: current?.pm10,  unit: 'µg/m³' },
            { lbl: 'Hours', val: hourly?.hours_available, unit: `/ ${hourly?.hours_required} ready` },
            { lbl: 'Status', val: null, unit: hourly?.status ?? 'no data' },
          ].map(({ lbl, val, unit }) => (
            <div key={lbl} style={S.panel}>
              <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-3)', marginBottom: 5 }}>{lbl}</div>
              {val !== null && val !== undefined
                ? <div style={{ fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 500, color: 'var(--text-1)', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{typeof val === 'number' ? val.toFixed(1) : val}</div>
                : null
              }
              <div style={{ fontSize: 11, color: 'var(--text-2)', marginTop: 2 }}>{unit}</div>
            </div>
          ))}
        </div>

        {/* Hourly forecast */}
        {forecasts.length > 0 && (
          <>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 600, color: 'var(--text-1)', marginBottom: 10, marginTop: 20 }}>Hourly Forecast</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
              {forecasts.map(f => {
                const fi = aqiInfo(f.aqi)
                const sign = f.change_from_current > 0 ? '+' : ''
                const trend = f.trend === 'worsening' ? '↑ worsening' : f.trend === 'improving' ? '↓ improving' : '→ stable'
                return (
                  <div key={f.horizon_hours} style={{ ...S.panel, textAlign: 'center' }}>
                    <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-3)', marginBottom: 6 }}>+{f.horizon_hours}h</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 24, fontWeight: 500, color: fi.color, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{f.aqi}</div>
                    <div style={{ fontSize: 11, fontWeight: 600, color: fi.color, marginTop: 3 }}>{fi.label}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-2)', marginTop: 7 }}>{sign}{f.change_from_current} · {trend}</div>
                  </div>
                )
              })}
            </div>
          </>
        )}

        {/* Bottom: chart + device requirement */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 310px', gap: 12, marginTop: 14 }}>
          <div style={S.panel}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 600, color: 'var(--text-1)', marginBottom: 14 }}>30-Day AQI Forecast</div>
            <DailyChart forecast={daily?.forecast} />
            <div style={{ marginTop: 8, fontSize: 11, color: 'var(--text-3)' }}>
              Shaded band = uncertainty range · Dashed lines = AQI thresholds
            </div>
          </div>

          <div style={S.panel}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 600, color: 'var(--text-1)', marginBottom: 14 }}>Device Requirement</div>
            <DeviceBlock
              label="Bangladesh Normal" badgeColor="#ea580c" badgeBg="rgba(234,88,12,.1)"
              need={req150.typical} needMax={req150.max} highCase={req150.highCase} have={station?.devices_deployed ?? 0}
              targetAqi={150} onUpdate={handleUpdateDevices}
            />
            <DeviceBlock
              label="AQI 100 target" badgeColor="#dc2626" badgeBg="rgba(220,38,38,.1)"
              need={req100.typical} needMax={req100.max} highCase={req100.highCase} have={station?.devices_deployed ?? 0}
              targetAqi={100} onUpdate={handleUpdateDevices}
            />
            <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 8, lineHeight: 1.5 }}>
              Click deployed count to update it. Typical case uses forecast median.
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
