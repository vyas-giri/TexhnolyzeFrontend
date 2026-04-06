import React, { useState, useEffect } from 'react'
import { MapContainer, TileLayer, Circle, CircleMarker, Polyline, Popup } from 'react-leaflet'
import useApi from '../hooks/useApi'
import 'leaflet/dist/leaflet.css'

export default function PoliceCommandCenter() {
  const { request, loading, error } = useApi()
  const [caseId, setCaseId] = useState('')
  const [timeline, setTimeline] = useState([])
  const [geofence, setGeofence] = useState(null)
  const [alerts, setAlerts] = useState([])
  const [briefing, setBriefing] = useState('')
  const [status, setStatus] = useState('')

  const fetchTimeline = async (personId) => {
    try {
      setStatus('Loading case movement...')
      const response = await request({
        method: 'GET',
        url: `/api/analysis/sightings-timeline/${personId}`,
      })
      setTimeline(response.timeline || [])
      setGeofence(response.geofence || null)
      setStatus('Timeline loaded.')
      return response
    } catch (err) {
      console.error(err)
      setStatus('Failed to load timeline data.')
      setTimeline([])
      setGeofence(null)
      return null
    }
  }

  const fetchAlerts = async () => {
    try {
      const response = await request({ method: 'GET', url: '/api/analysis/trafficking-cooccurrences' })
      setAlerts(response.cooccurrences || [])
    } catch (err) {
      console.error(err)
    }
  }

  const fetchBriefing = async (personId) => {
    if (!personId) return
    try {
      const response = await request({ method: 'GET', url: `/api/analysis/generate-briefing/${personId}` })
      setBriefing(response.briefing || response.message || '')
    } catch (err) {
      console.error(err)
      setBriefing('Unable to generate briefing yet.')
    }
  }

  const handleLoadCase = async () => {
    if (!caseId) {
      setStatus('Enter a numeric case ID to load the command center.')
      return
    }
    const response = await fetchTimeline(caseId)
    if (response) {
      await fetchBriefing(caseId)
    }
  }

  useEffect(() => {
    fetchAlerts()
    const interval = setInterval(fetchAlerts, 30000)
    return () => clearInterval(interval)
  }, [])

  const points = timeline.filter((item) => item.latitude && item.longitude).map((item) => [item.latitude, item.longitude])
  const latest = points.length ? points[points.length - 1] : null
  const mapCenter = geofence?.center ? [geofence.center[0], geofence.center[1]] : latest || [20.5937, 78.9629]

  return (
    <section className="panel-card police-panel">
      <div className="panel-header">
        <h2>Police Command Center</h2>
        <p>Real-time case tracking, predictive geofence rendering, and trafficking co-occurrence alerts.</p>
      </div>

      <div className="control-row">
        <input
          type="number"
          value={caseId}
          onChange={(e) => setCaseId(e.target.value)}
          placeholder="Enter case ID"
        />
        <button className="btn btn-primary" onClick={handleLoadCase} disabled={loading}>
          {loading ? 'Loading...' : 'Load Case'}
        </button>
      </div>

      {alerts.length > 0 && (
        <div className="alert-banner">
          <strong> TRAFFICKING ALERT</strong> {alerts.length} incident(s) detected
          {alerts.map((item, index) => (
            <div key={index} className="alert-item">
              Case #{item.person_ids?.[0]} & Case #{item.person_ids?.[1]} at {item.location || 'unknown'} — {item.alert_level || 'suspected'}
            </div>
          ))}
        </div>
      )}

      {status && <div className="message-box">{status}</div>}
      {error && <div className="error">{error.message || 'Network or API error'}</div>}

      <div className="map-panel">
        <MapContainer center={mapCenter} zoom={10} style={{ height: '100%', width: '100%' }}>
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

          {points.length > 1 && <Polyline positions={points} color="deepskyblue" />}

          {points.map((pt, idx) => (
            <CircleMarker
              key={`marker-${idx}`}
              center={pt}
              radius={8}
              pathOptions={{ color: 'white', fillColor: '#1d72b8', fillOpacity: 0.9 }}
            >
              <Popup>
                {timeline[idx]?.location || 'Sighting'}<br />{new Date(timeline[idx]?.sighting_date || timeline[idx]?.timestamp).toLocaleString()}
              </Popup>
            </CircleMarker>
          ))}

          {geofence && geofence.center && (
            <Circle
              center={[geofence.center[0], geofence.center[1]]}
              radius={geofence.radius_m}
              pathOptions={{
                color: geofence.color,
                fillColor: geofence.color === 'orange' ? 'rgba(255,165,0,0.2)' : 'rgba(255,0,0,0.2)',
                fillOpacity: 0.18,
              }}
            />
          )}
        </MapContainer>
      </div>

      <div className="briefing-card">
        <h3>Gemini Briefing</h3>
        <pre>{briefing || 'Load a case to generate a briefing from recent reports.'}</pre>
      </div>
    </section>
  )
}
