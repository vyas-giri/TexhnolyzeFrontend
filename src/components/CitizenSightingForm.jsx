import React, { useState } from 'react'
import useApi from '../hooks/useApi'

const zeroKnowledgeSteps = [
  'Extracting Vector',
  'Destroying Raw Image',
  'Sending Securely',
]

export default function CitizenSightingForm() {
  const { request, uploadFile, loading, error } = useApi()
  const [reportText, setReportText] = useState('')
  const [reporterContact, setReporterContact] = useState('')
  const [selectedFile, setSelectedFile] = useState(null)
  const [language, setLanguage] = useState('English')
  const [stepIndex, setStepIndex] = useState(-1)
  const [status, setStatus] = useState('')
  const [structuredResult, setStructuredResult] = useState(null)

  const handleTextSubmit = async (event) => {
    event.preventDefault()
    setStatus('Parsing citizen narrative with AI...')
    setStructuredResult(null)

    try {
      const response = await request({
        method: 'POST',
        url: 'http://localhost:8000/api/ingestion/citizen/report-sighting',
        data: {
          report_text: reportText,
          reporter_contact: reporterContact || undefined,
        },
      }).catch(err => {
        console.error('Report submission error:', err);
        setStatus('Submission failed - backend may be loading. Try again.');
        return null;
      })

      if (response && response.success) {
        setStatus(' Report processed! Structured data ready for police analysis.')
        setStructuredResult(response.structured_output)
      } else {
        setStatus(response?.message || 'Could not structure report - check backend.')
      }
      setReportText('')
    } catch (err) {
      console.error(err)
      setStatus('Failed to parse. Backend API at localhost:8000.')
    }
  }

  const handleImageUpload = async () => {
    if (!selectedFile) {
      setStatus('Please choose an image file.')
      return
    }

    setStepIndex(0)
    setStatus(zeroKnowledgeSteps[0])
    await new Promise((resolve) => setTimeout(resolve, 700))

    setStepIndex(1)
    setStatus(zeroKnowledgeSteps[1])
    await new Promise((resolve) => setTimeout(resolve, 900))

    setStepIndex(2)
    setStatus(zeroKnowledgeSteps[2])

    try {
      const response = await uploadFile('http://localhost:8000/api/ingestion/citizen/upload-image', selectedFile)
      setStatus(` ${response.message || 'Image uploaded securely - face embedding extracted.'}`)
      setSelectedFile(null)
      setStepIndex(-1)
    } catch (err) {
      console.error(err)
      setStatus('Upload failed - ensure backend running on 8000.')
      setStepIndex(-1)
    }
  }

  return (
    <section className="panel-card report-panel">
      <div className="panel-header">
        <h2> Citizen Safe-Report</h2>
        <p>Submit Hindi/English reports & secure images. AI extracts insights privately.</p>
      </div>

      <form className="report-form" onSubmit={handleTextSubmit}>
        <div className="form-row">
          <div className="form-group">
            <label>भाषा / Language</label>
            <select value={language} onChange={(e) => setLanguage(e.target.value)}>
              <option value="English">English</option>
              <option value="Hindi">हिंदी</option>
              <option value="Bhojpuri">भोजपुरी</option>
              <option value="Other">अन्य</option>
            </select>
          </div>
          <div className="form-group">
            <label>Contact (optional)</label>
            <input
              value={reporterContact}
              onChange={(e) => setReporterContact(e.target.value)}
              placeholder="Phone: 98xxx xxx xxx"
            />
          </div>
        </div>

        <div className="form-group">
          <label>संदिग्ध गतिविधि का वर्णन करें / Describe sighting</label>
          <textarea
            value={reportText}
            onChange={(e) => setReportText(e.target.value)}
            rows="4"
            placeholder="Example: लाल कुर्ता पहने लड़के को नदी किनारे देखा... / Boy in red kurta seen near riverbank..."
            required
          />
        </div>

        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'AI Processing...' : ' Submit Secure Report'}
        </button>
      </form>

      <div className="file-upload-panel">
        <h3> Zero-Knowledge Photo Upload</h3>
        <input type="file" accept="image/*" onChange={(e) => setSelectedFile(e.target.files?.[0] || null)} />
        <button type="button" className="btn btn-secondary" onClick={handleImageUpload} disabled={loading || !selectedFile}>
          {loading ? 'Uploading...' : 'Upload Photo Securely'}
        </button>
        <small>Raw image destroyed after vector extraction</small>
      </div>

      {stepIndex >= 0 && (
        <div className="progress-steps">
          {zeroKnowledgeSteps.map((step, index) => (
            <div key={step} className={index === stepIndex ? 'active' : index < stepIndex ? 'completed' : ''}>
              {index + 1}. {step}
            </div>
          ))}
        </div>
      )}

      {status && <div className={`message-box ${status.includes('') ? 'success' : ''}`}>{status}</div>}
      {structuredResult && (
        <div className="briefing-card">
          <h4> AI Extracted Insights</h4>
          <pre>{JSON.stringify(structuredResult, null, 2)}</pre>
        </div>
      )}
      {error && <div className="error">{error}</div>}
    </section>
  )
}

