import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { MapContainer, TileLayer, Marker, Polyline, Circle, Popup } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'

export default function PoliceDashboard() {
  const navigate = useNavigate()
  const token = localStorage.getItem('token')

  const handleLogout = () => {
    localStorage.removeItem('token')
    navigate('/login')
  }

  const [selectedCaseId, setSelectedCaseId] = useState(null)
  const [persons, setPersons] = useState([])
  const [sightings, setSightings] = useState([])
  const [geofence, setGeofence] = useState(null)
  const [traffickingAlerts, setTraffickingAlerts] = useState([])
  const [briefing, setBriefing] = useState(null)
  const [loadingBriefing, setLoadingBriefing] = useState(false)
  const [error, setError] = useState('')

  const headers = { 'Authorization': `Bearer ${token}` }

  const fetchPersons = async () => {
    try {
      const response = await axios.get('http://localhost:8000/api/persons/list', { headers }).catch(err => {
        console.error('API error (retrying):', err);
        setTimeout(() => fetchPersons(), 2000);
        return {data: []};
      });
      setPersons(response.data)
    } catch (err) {
      console.error('Failed to fetch persons:', err)
    }
  }

  const fetchTimeline = async (id) => {
    try {
      const response = await axios.get(`http://localhost:8000/api/analysis/sightings-timeline/${id}`, { headers }).catch(err => {
        console.error('Timeline error:', err);
        return {data: {timeline: [], geofence: null}};
      });
      setSightings(response.data.timeline || [])
      if (response.data.geofence) {
        setGeofence(response.data.geofence)
      }
      setError('')
    } catch (err) {
      console.error(err)
      setError('Failed to load sightings')
      setGeofence(null)
    }
  }

  const fetchTraffickingAlerts = async () => {
    try {
      const response = await axios.get('http://localhost:8000/api/analysis/trafficking-cooccurrences', { headers }).catch(() => ({data: {cooccurrences: []}}))
      setTraffickingAlerts(response.data.cooccurrences || [])
    } catch (err) {
      console.error(err)
    }
  }

  const fetchBriefing = async (id) => {
    setLoadingBriefing(true)
    try {
      const response = await axios.get(`http://localhost:8000/api/analysis/generate-briefing/${id}`, { headers }).catch(() => ({data: null}))
      setBriefing(response.data)
    } catch (err) {
      console.error('Failed to fetch briefing:', err)
      setBriefing(null)
    } finally {
      setLoadingBriefing(false)
    }
  }

  const handleCaseClick = (personId) => {
    setSelectedCaseId(personId)
    fetchTimeline(personId)
    fetchBriefing(personId)
  }

  const isInAlert = (personId) => {
    return traffickingAlerts.some(alert => alert.person_ids.includes(personId))
  }

  useEffect(() => {
    fetchPersons()
    fetchTraffickingAlerts()
    const interval = setInterval(fetchTraffickingAlerts, 30000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (selectedCaseId) {
      fetchTimeline(selectedCaseId)
      fetchBriefing(selectedCaseId)
    }
  }, [selectedCaseId])

  const validSightings = sightings.filter((s) => s.latitude && s.longitude)
  const points = validSightings.map((s) => [s.latitude, s.longitude])

  const latest = validSightings.length > 0 ? validSightings[validSightings.length - 1] : null

  let circleRadius = 0
  let circleColor = 'red'
  let circleFillColor = 'rgba(255,0,0,0.2)'

  if (latest && latest.sighting_date) {
    const ageHours = (Date.now() - new Date(latest.sighting_date).getTime()) / (1000 * 60 * 60)
    circleRadius = Math.min(150000, 40000 * ageHours) // cap 150km (150,000m)

    if (ageHours > 12) {
      circleColor = 'orange'
      circleFillColor = 'rgba(255,165,0,0.2)'
    }
  }

  const center = geofence ? [geofence.center[0], geofence.center[1]] : (latest ? [latest.latitude, latest.longitude] : [20.5937, 78.9629])

  return (
    <div className="police-dashboard">
      <div className="header-row">
        <h2>Police Authority Command Center</h2>
        <button onClick={handleLogout} className="logout-button">Secure Logout</button>
      </div>

      {traffickingAlerts.length > 0 && (
        <div className="alert-banner" style={{ background: '#ffcccc', color: '#900', padding: '12px', fontWeight: 'bold', position: 'sticky', top: 0, zIndex: 1000, animation: 'flash 1s infinite' }}>
           ALERT: Suspected Co-Movement Detected ({traffickingAlerts.length} incidents)
          {traffickingAlerts.map((alert, idx) => (
            <div key={`alert-${idx}`}>
              Case #{alert.person_ids[0]} & Case #{alert.person_ids[1]} @ {alert.location} ({alert.alert_level})
            </div>
          ))}
        </div>
      )}

      <div className="dashboard-layout">
        <div className="sidebar">
          <h3>Active Cases & Alerts</h3>
          <ul className="cases-list">
            {persons.map(person => (
              <li key={person.id} className={`case-item ${selectedCaseId === person.id ? 'selected' : ''}`} onClick={() => handleCaseClick(person.id)}>
                {isInAlert(person.id) && <span className="alert-icon"></span>}
                {person.name} (ID: {person.id})
              </li>
            ))}
          </ul>
        </div>

        <div className="main-stage">
          <div className="map-container">
            <MapContainer center={center} zoom={10} style={{ height: '400px', width: '100%' }}>
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              {points.length > 0 && <Polyline positions={points} color="blue" />}
              {points.map((pt, idx) => (
                <Marker position={pt} key={`marker-${idx}`}>
                  <Popup>
                    {sightings[idx] ? `Sighting at ${sightings[idx].sighting_date}` : 'Sighting'}
                  </Popup>
                </Marker>
              ))}
              {geofence ? (
                <Circle
                  center={[geofence.center[0], geofence.center[1]]}
                  radius={geofence.radius_m}
                  pathOptions={{ color: geofence.color, fillColor: geofence.color === 'orange' ? 'rgba(255,165,0,0.2)' : 'rgba(255,0,0,0.2)' }}
                />
              ) : latest && circleRadius > 0 ? (
                <Circle
                  center={[latest.latitude, latest.longitude]}
                  radius={circleRadius}
                  pathOptions={{ color: circleColor, fillColor: circleFillColor }}
                />
              ) : null}
            </MapContainer>
          </div>

          <div className="briefing-card">
            <h4>Gemini Intelligence Briefing</h4>
            {loadingBriefing ? (
              <div className="skeleton-loader">
                <div className="skeleton-line"></div>
                <div className="skeleton-line"></div>
                <div className="skeleton-line"></div>
              </div>
            ) : briefing ? (
              <div>
                <p><strong>Summary:</strong> {briefing.summary}</p>
                <ul>
                  {briefing.key_points.map((point, idx) => <li key={idx}>{point}</li>)}
                </ul>
              </div>
            ) : (
              <p>Select a case to generate AI insights.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}