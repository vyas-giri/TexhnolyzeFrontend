import React from 'react'
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom'
import './App.css'
import CitizenSightingForm from './components/CitizenSightingForm'
import PoliceLogin from './components/PoliceLogin'
import ProtectedRoute from './components/ProtectedRoute'
import PoliceDashboard_new from './components/PoliceDashboard_new'
import PoliceCommandCenter from './components/PoliceCommandCenter'

function LandingPage() {
  return (
    <div style={{ textAlign: 'center', padding: '50px 20px' }}>
      <h2>Select Your Portal</h2>
      <div style={{ display: 'flex', justifyContent: 'center', gap: '40px', marginTop: '40px' }}>
        <Link to="/citizen" style={{
          textDecoration: 'none', color: '#333', backgroundColor: '#f0f0f0', padding: '30px 40px', 
          borderRadius: '12px', width: '300px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
        }}>
          <h3> Citizen / Public</h3>
          <p>Report a missing person or submit a sighting securely.</p>
        </Link>
        
        <Link to="/login" style={{
          textDecoration: 'none', color: 'white', backgroundColor: '#3b82f6', padding: '30px 40px', 
          borderRadius: '12px', width: '300px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
        }}>
          <h3> Govt. Authority / NGOs</h3>
          <p>Access the centralized intelligence and tracking dashboard.</p>
        </Link>
      </div>
    </div>
  )
}

function App() {
  return (
    <Router>
      <div className="app">
        <header className="header">
          <h1>Missing Persons Intelligence Platform</h1>
          <p>A multimodal AI system bridging crowdsourced reports with police analytics.</p>
        </header>

        <main className="main">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<PoliceLogin />} />
            <Route path="/citizen" element={
              <div style={{ maxWidth: '600px', margin: '0 auto', padding: '20px' }}>
                <CitizenSightingForm />
              </div>
            } />
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <div style={{display: 'flex', gap: '20px', height: '80vh', width: '100%', padding: '20px'}}>
                  <div style={{flex: 1}}>
                    <PoliceDashboard_new />
                  </div>
                  <div style={{flex: 1}}>
                    <PoliceCommandCenter />
                  </div>
                </div>
              </ProtectedRoute>
            } />
          </Routes>
        </main>
      </div>
    </Router>
  )
}

export default App

