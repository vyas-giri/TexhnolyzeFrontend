import React, { useEffect, useState } from 'react'
import axios from 'axios'

export default function TraffickingAlertBanner() {
  const [alerts, setAlerts] = useState([])

  const fetchAlerts = async () => {
    try {
      const response = await axios.get('http://localhost:8000/api/analysis/trafficking-cooccurrences')
      setAlerts(response.data.cooccurrences || [])
    } catch (err) {
      console.error('Trafficking alert fetch failed:', err)
    }
  }

  useEffect(() => {
    fetchAlerts()
    const interval = setInterval(fetchAlerts, 30000)
    return () => clearInterval(interval)
  }, [])

  if (!alerts.length) return null

  return (
    <div className="traffic-alert-banner">
       ALERT: Suspected Co-Movement Detected ({alerts.length} incidents)
      {alerts.map((item, index) => (
        <div key={`alert-${index}`}>
          Case #{item.person_ids[0]} & Case #{item.person_ids[1]} - {item.alert_level}{item.confirmed_transport ? ' (Confirmed Transport)' : ''}
        </div>
      ))}
    </div>
  )
}
