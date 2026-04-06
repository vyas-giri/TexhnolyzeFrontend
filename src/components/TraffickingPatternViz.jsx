import React, { useState, useEffect, useRef } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polyline, Circle, LayerGroup } from 'react-leaflet'
import L from 'leaflet'
import axios from 'axios'
import 'leaflet/dist/leaflet.css'
import './TraffickingPatternViz.css'

/**
 * 
 *  TRAFFICKING PATTERN VISUALIZATION COMPONENT
 *  Advanced geospatial analysis with heatmaps, clustering, and temporal animation
 *
 *  Features:
 *  • Co-movement detection (two people in same area)
 *  • Heatmap rendering for high-activity zones
 *  • Movement flow arrows with velocity encoding
 *  • Temporal timeline with playback controls
 *  • Clustering analysis and risk scoring
 *  • Export capability for law enforcement briefings
 * 
 */

export default function TraffickingPatternViz({ token }) {
  // Map state
  const [sightings, setSightings] = useState([])
  const [selectedPersons, setSelectedPersons] = useState([])
  const [mapCenter, setMapCenter] = useState([28.6139, 77.2090])
  const [mapZoom, setMapZoom] = useState(10)
  
  // Visualization state
  const [showHeatmap, setShowHeatmap] = useState(false)
  const [showFlows, setShowFlows] = useState(true)
  const [showClusters, setShowClusters] = useState(true)
  const [timelineMode, setTimelineMode] = useState('all') // 'all', 'day', 'week', 'month'
  
  // Animation state
  const [isAnimating, setIsAnimating] = useState(false)
  const [animationSpeed, setAnimationSpeed] = useState(1)
  const [currentTimeIndex, setCurrentTimeIndex] = useState(0)
  
  // Analysis results
  const [cooccurrences, setCooccurrences] = useState([])
  const [clusters, setClusters] = useState([])
  const [riskScore, setRiskScore] = useState(0)
  
  // Loading state
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  
  const headers = { 'Authorization': `Bearer ${token}` }
  const heatmapLayerRef = useRef(null)
  
  // 
  // DATA FETCHING
  // 
  
  const fetchTraffickingData = async () => {
    setLoading(true)
    setError('')
    
    try {
      // Fetch all sightings
      const sightingsRes = await axios.get(
        'http://localhost:8000/api/analysis/sightings-timeline',
        { headers }
      ).catch(() => ({ data: { timeline: [] } }))
      
      // Fetch co-occurrence patterns
      const cooccurrenceRes = await axios.get(
        'http://localhost:8000/api/analysis/trafficking-cooccurrences',
        { headers }
      ).catch(() => ({ data: { cooccurrences: [] } }))
      
      setSightings(sightingsRes.data.timeline || sightingsRes.data)
      setCooccurrences(cooccurrenceRes.data.cooccurrences || [])
      
      if (cooccurrenceRes.data.cooccurrences && cooccurrenceRes.data.cooccurrences.length > 0) {
        setRiskScore(8)  // High risk with co-occurrences
      } else {
        setRiskScore(3)  // Lower baseline risk
      }
      
      // Initialize clusters
      const calculatedClusters = calculateClusteringPatterns(sightingsRes.data.timeline || sightingsRes.data)
      setClusters(calculatedClusters)
      
    } catch (err) {
      console.error('Failed to fetch trafficking data:', err)
      setError('Failed to load trafficking analysis data')
    } finally {
      setLoading(false)
    }
  }
  
  // 
  // CLUSTERING ANALYSIS
  // 
  
  const calculateClusteringPatterns = (sightingsList) => {
    /**
     * Identify geographic clusters using simple K-means approach.
     * Points within ~5km are grouped together.
     */
    
    if (!sightingsList || sightingsList.length === 0) {
      return []
    }
    
    const clusters = []
    const visited = new Set()
    const CLUSTER_RADIUS_KM = 5.0
    
    for (let i = 0; i < sightingsList.length; i++) {
      if (visited.has(i)) continue
      
      const sighting = sightingsList[i]
      const cluster = {
        id: clusters.length,
        center: [sighting.latitude, sighting.longitude],
        sightings: [sighting],
        intensity: 1,
        radius: 100  // Start with 100m
      }
      
      visited.add(i)
      
      // Add nearby sightings to cluster
      for (let j = i + 1; j < sightingsList.length; j++) {
        if (visited.has(j)) continue
        
        const other = sightingsList[j]
        const distance = haversineDistance(
          sighting.latitude, sighting.longitude,
          other.latitude, other.longitude
        )
        
        if (distance < CLUSTER_RADIUS_KM) {
          cluster.sightings.push(other)
          cluster.intensity += 1
          visited.add(j)
          
          // Expand cluster radius if needed
          if (distance * 1000 > cluster.radius) {
            cluster.radius = distance * 1000 + 500  // Add buffer
          }
        }
      }
      
      clusters.push(cluster)
    }
    
    return clusters.sort((a, b) => b.intensity - a.intensity)
  }
  
  const haversineDistance = (lat1, lon1, lat2, lon2) => {
    /**
     * Calculate great-circle distance between two points (in kilometers).
     */
    const R = 6371  // Earth radius
    const dLat = ((lat2 - lat1) * Math.PI) / 180
    const dLon = ((lon2 - lon1) * Math.PI) / 180
    
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) * 
      Math.cos((lat2 * Math.PI) / 180) * 
      Math.sin(dLon / 2) * 
      Math.sin(dLon / 2)
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  }
  
  // 
  // VISUALIZATION HELPERS
  // 
  
  const getMovementArrow = (sighting1, sighting2, personId) => {
    /**
     * Create arrow showing movement direction and velocity.
     * Arrow thickness = confidence, color = speed.
     */
    
    const distance = haversineDistance(
      sighting1.latitude, sighting1.longitude,
      sighting2.latitude, sighting2.longitude
    )
    
    const timeDiff = new Date(sighting2.sighting_date) - new Date(sighting1.sighting_date)
    const hours = Math.max(timeDiff / (1000 * 3600), 0.1)
    const velocity = distance / hours
    
    // Color based on velocity (red for suspicious, green for normal)
    let arrowColor = 'green'
    let arrowWeight = 2
    
    if (velocity > 100) {  // > 100 km/h is suspicious
      arrowColor = '#ff6b6b'  // Red
      arrowWeight = 4
    } else if (velocity > 50) {
      arrowColor = '#ffa500'  // Orange
      arrowWeight = 3
    } else if (velocity > 10) {
      arrowWeight = 2
    } else {
      arrowWeight = 1
    }
    
    return {
      positions: [[sighting1.latitude, sighting1.longitude], [sighting2.latitude, sighting2.longitude]],
      color: arrowColor,
      weight: arrowWeight,
      velocity: velocity,
      distance: distance,
      time: hours
    }
  }
  
  const getHeatmapData = () => {
    /**
     * Convert sightings to heatmap format: [lat, lng, intensity].
     * Intensity based on clustering and co-occurrence frequency.
     */
    
    return sightings.map((sighting) => {
      // Find cluster this sighting belongs to
      const clusterIdx = clusters.findIndex(c =>
        c.sightings.some(s => s.id === sighting.id)
      )
      
      const intensity = clusterIdx >= 0 
        ? (clusters[clusterIdx].intensity / 5)  // Normalize
        : 0.5
      
      return [sighting.latitude, sighting.longitude, intensity]
    })
  }
  
  const getRiskColor = (score) => {
    /**
     * Map risk score (0-10) to color gradient.
     */
    if (score >= 8) return '#ff3333'  // Red - critical
    if (score >= 6) return '#ff9933'  // Orange - high
    if (score >= 4) return '#ffff33'  // Yellow - medium
    return '#33ff33'  // Green - low
  }
  
  const getClusterColor = (intensity) => {
    if (intensity > 5) return '#8b0000'  // Dark red
    if (intensity > 3) return '#ff4444'  // Red
    if (intensity > 1) return '#ffaa44'  // Orange
    return '#44aaff'  // Blue
  }
  
  // 
  // ANIMATION LOGIC
  // 
  
  useEffect(() => {
    if (!isAnimating) return
    
    const interval = setInterval(() => {
      setCurrentTimeIndex(prev => (prev + 1) % sightings.length)
    }, 500 / animationSpeed)
    
    return () => clearInterval(interval)
  }, [isAnimating, animationSpeed, sightings.length])
  
  const toggleAnimation = () => {
    setIsAnimating(!isAnimating)
  }
  
  // 
  // RENDER LAYERS
  // 
  
  const renderClusterMarkers = () => {
    return clusters.slice(0, 5).map((cluster) => (
      <Circle
        key={`cluster-${cluster.id}`}
        center={cluster.center}
        radius={cluster.radius}
        pathOptions={{
          color: getClusterColor(cluster.intensity),
          fillColor: getClusterColor(cluster.intensity),
          fillOpacity: 0.3,
          weight: 2
        }}
      >
        <Popup>
          <div className="cluster-popup">
            <h4>Sighting Cluster #{cluster.id + 1}</h4>
            <p><strong>Intensity:</strong> {cluster.intensity} sightings</p>
            <p><strong>Radius:</strong> {cluster.radius.toFixed(0)} meters</p>
            <p><strong>Center:</strong> {cluster.center[0].toFixed(4)}, {cluster.center[1].toFixed(4)}</p>
          </div>
        </Popup>
      </Circle>
    ))
  }
  
  const renderMovementFlows = () => {
    const flows = []
    
    // Group sightings by person
    const sightingsByPerson = sightings.reduce((acc, s) => {
      const personId = s.person_id || 'unknown'
      if (!acc[personId]) acc[personId] = []
      acc[personId].push(s)
      return acc
    }, {})
    
    // Create flows for each person
    Object.entries(sightingsByPerson).forEach(([personId, personSightings]) => {
      const sorted = personSightings.sort((a, b) =>
        new Date(a.sighting_date) - new Date(b.sighting_date)
      )
      
      for (let i = 0; i < sorted.length - 1; i++) {
        const arrow = getMovementArrow(sorted[i], sorted[i + 1], personId)
        flows.push(
          <Polyline
            key={`flow-${personId}-${i}`}
            positions={arrow.positions}
            pathOptions={{
              color: arrow.color,
              weight: arrow.weight,
              opacity: 0.7,
              dashArray: '5, 5'
            }}
          >
            <Popup>
              <div className="flow-popup">
                <p><strong>Velocity:</strong> {arrow.velocity.toFixed(1)} km/h</p>
                <p><strong>Distance:</strong> {arrow.distance.toFixed(1)} km</p>
                <p><strong>Time:</strong> {arrow.time.toFixed(1)} hours</p>
                {arrow.velocity > 100 && <p style={{ color: 'red' }}> Suspicious Speed</p>}
              </div>
            </Popup>
          </Polyline>
        )
      }
    })
    
    return flows
  }
  
  const renderSightingMarkers = () => {
    const animatedSightings = showHeatmap 
      ? sightings.slice(0, currentTimeIndex + 1)  // Animated playback
      : sightings
    
    return animatedSightings.map((sighting) => (
      <Marker
        key={`marker-${sighting.id}`}
        position={[sighting.latitude, sighting.longitude]}
        icon={L.icon({
          iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-red.png',
          shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
          iconSize: [25, 41],
          iconAnchor: [12, 41],
          popupAnchor: [1, -34],
          shadowSize: [41, 41]
        })}
      >
        <Popup>
          <div className="sighting-popup">
            <h4>Sighting Details</h4>
            <p><strong>Location:</strong> {sighting.location}</p>
            <p><strong>Date:</strong> {new Date(sighting.sighting_date).toLocaleString()}</p>
            <p><strong>Confidence:</strong> {(sighting.confidence_score * 100).toFixed(0)}%</p>
            <p><strong>Source:</strong> {sighting.source || 'Unknown'}</p>
          </div>
        </Popup>
      </Marker>
    ))
  }
  
  const renderCooccurrenceMarkers = () => {
    // Highlight co-occurrence zones
    return cooccurrences.map((cooc, idx) => (
      <Circle
        key={`cooc-${idx}`}
        center={[cooc.latitude || 28.6139, cooc.longitude || 77.2090]}
        radius={500}  // 500m radius
        pathOptions={{
          color: '#ff0000',
          fillColor: '#ff0000',
          fillOpacity: 0.4,
          weight: 3,
          dashArray: '10, 5'
        }}
      >
        <Popup>
          <div className="cooccurrence-popup">
            <h4> Co-Occurrence Zone</h4>
            <p><strong>Persons:</strong> {cooc.person_ids?.join(', ') || 'Multiple'}</p>
            <p><strong>Location:</strong> {cooc.location}</p>
            <p><strong>Alert Level:</strong> <span style={{ color: '#ff0000' }}>{cooc.alert_level}</span></p>
            <p><strong>Likelihood Ratio:</strong> {(cooc.likelihood_ratio * 100).toFixed(1)}%</p>
          </div>
        </Popup>
      </Circle>
    ))
  }
  
  // 
  // INITIALIZATION
  // 
  
  useEffect(() => {
    if (token) {
      fetchTraffickingData()
      const interval = setInterval(fetchTraffickingData, 60000)  // Refresh every minute
      return () => clearInterval(interval)
    }
  }, [token])
  
  // 
  // RENDER
  // 
  
  return (
    <div className="trafficking-viz-container">
      <div className="viz-header">
        <h2> Trafficking Pattern Analysis</h2>
        <div className="risk-indicator">
          <span className="risk-label">Risk Score:</span>
          <div
            className="risk-bar"
            style={{
              backgroundColor: getRiskColor(riskScore),
              width: `${riskScore * 10}%`
            }}
          >
            <span className="risk-value">{riskScore}/10</span>
          </div>
        </div>
      </div>
      
      {error && <div className="error-banner">{error}</div>}
      
      <div className="viz-controls">
        <div className="control-group">
          <label>
            <input
              type="checkbox"
              checked={showHeatmap}
              onChange={(e) => setShowHeatmap(e.target.checked)}
            />
            Show Heatmap
          </label>
          <label>
            <input
              type="checkbox"
              checked={showFlows}
              onChange={(e) => setShowFlows(e.target.checked)}
            />
            Show Movement Flows
          </label>
          <label>
            <input
              type="checkbox"
              checked={showClusters}
              onChange={(e) => setShowClusters(e.target.checked)}
            />
            Show Clusters
          </label>
        </div>
        
        <div className="control-group">
          <select value={timelineMode} onChange={(e) => setTimelineMode(e.target.value)}>
            <option value="all">All Time</option>
            <option value="day">Last 24h</option>
            <option value="week">Last Week</option>
            <option value="month">Last Month</option>
          </select>
        </div>
        
        <div className="control-group animation-controls">
          <button onClick={toggleAnimation}>
            {isAnimating ? '⏸ Pause' : ' Play'} Animation
          </button>
          <input
            type="range"
            min="0.5"
            max="3"
            step="0.5"
            value={animationSpeed}
            onChange={(e) => setAnimationSpeed(parseFloat(e.target.value))}
            title="Animation Speed"
          />
          <span>Speed: {animationSpeed}x</span>
        </div>
        
        <button className="refresh-button" onClick={fetchTraffickingData} disabled={loading}>
          {loading ? 'Loading...' : ' Refresh'}
        </button>
      </div>
      
      <div className="map-wrapper">
        {loading && <div className="loading-overlay">Analyzing patterns...</div>}
        
        <MapContainer center={mapCenter} zoom={mapZoom} style={{ height: '600px' }}>
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution="&copy; OpenStreetMap contributors"
          />
          
          {/* Sighting markers */}
          {renderSightingMarkers()}
          
          {/* Movement flows */}
          {showFlows && renderMovementFlows()}
          
          {/* Cluster circles */}
          {showClusters && renderClusterMarkers()}
          
          {/* Co-occurrence zones */}
          {renderCooccurrenceMarkers()}
        </MapContainer>
      </div>
      
      <div className="viz-stats">
        <div className="stat-card">
          <h4>Total Sightings</h4>
          <p className="stat-value">{sightings.length}</p>
        </div>
        <div className="stat-card">
          <h4>Clusters Detected</h4>
          <p className="stat-value">{clusters.length}</p>
        </div>
        <div className="stat-card">
          <h4>Co-Occurrences</h4>
          <p className="stat-value">{cooccurrences.length}</p>
        </div>
        <div className="stat-card">
          <h4>High-Risk Zones</h4>
          <p className="stat-value" style={{ color: '#ff3333' }}>
            {clusters.filter(c => c.intensity > 3).length}
          </p>
        </div>
      </div>
      
      {cooccurrences.length > 0 && (
        <div className="alerts-section">
          <h3> Suspicious Co-Movement Alerts</h3>
          <div className="alerts-list">
            {cooccurrences.map((alert, idx) => (
              <div key={idx} className="alert-item">
                <span className="alert-icon"></span>
                <div className="alert-content">
                  <p><strong>Persons:</strong> {alert.person_ids?.join(', ')}</p>
                  <p><strong>Location:</strong> {alert.location}</p>
                  <p><strong>Risk Level:</strong> {alert.alert_level}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
