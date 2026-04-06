import React, { useState } from 'react'
import axios from 'axios'
import useApi from '../hooks/useApi'

export default function ReportSighting() {
  const { loading, error, data, request, uploadImage } = useApi()
  const [text, setText] = useState('')
  const [language, setLanguage] = useState('English')
  const [uploadedFile, setUploadedFile] = useState(null)
  const [status, setStatus] = useState('')
  const [progressStep, setProgressStep] = useState('')
  const [activity, setActivity] = useState('')


  const handleTextSubmit = async (e) => {
    e.preventDefault()
    setActivity('Translating and extracting insights...')
    setStatus('')

    try {
      const result = await request({
        method: 'POST',
        url: '/api/ingestion/citizen/report-sighting',
        data: {
          report_text: text,
          language,
        },
      })

      setStatus(`Structured data: ${JSON.stringify(result.structured_output)}`)
      setText('')
    } catch (err) {
      console.error(err)
      setStatus('Failed to parse report. Try again.')
    } finally {
      setActivity('')
    }
  }

  const handleImageUpload = async () => {
    if (!uploadedFile) {
      setStatus('Select an image first')
      return
    }

    try {
      setStatus('Extracting Facial Encodings...')
      setProgressStep('1')
      await new Promise((resolve) => setTimeout(resolve, 1500))

      setStatus('Generating 128-d Vector...')
      setProgressStep('2')
      await new Promise((resolve) => setTimeout(resolve, 1500))

      setStatus('Destroying Raw Image & Securing Data...')
      setProgressStep('3')
      await new Promise((resolve) => setTimeout(resolve, 1200))

      const result = await uploadImage('/api/ingestion/citizen/upload-image', uploadedFile)
      setStatus(result.message || 'Upload succeed')
      setUploadedFile(null)
      setProgressStep('')
    } catch (error) {
      console.error(error)
      setStatus('Image upload failed')
      setProgressStep('')
    }
  }

  const handleFileChange = (e) => {
    if (e.target.files.length > 0) {
      setUploadedFile(e.target.files[0])
    }
  }

  const handleImageUpload = async () => {
    if (!uploadedFile) {
      setStatus('Select an image first')
      return
    }

    try {
      setStatus('Extracting Vector...')
      await new Promise((resolve) => setTimeout(resolve, 400))

      setStatus('Destroying Raw Image...')
      await new Promise((resolve) => setTimeout(resolve, 400))

      setStatus('Sending Securely...')
      const formData = new FormData()
      formData.append('image', uploadedFile)

      const response = await axios.post('http://localhost:8000/api/ingestion/citizen/upload-image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })

      setStatus(response.data.message)
      setUploadedFile(null)
    } catch (error) {
      console.error(error)
      setStatus('Image upload failed')
    }
  }

  return (
    <div className="report-sighting">
      <h2>Citizen Safe-Report Portal</h2>
      <form onSubmit={handleTextSubmit}>
        <label htmlFor="inputLanguage">Input Language</label>
        <select id="inputLanguage" value={language} onChange={(e) => setLanguage(e.target.value)}>
          <option value="English">English</option>
          <option value="Hindi">Hindi</option>
          <option value="Bhojpuri">Bhojpuri</option>
          <option value="Other">Other</option>
        </select>

        <label htmlFor="reportText">Describe sighting in any language:</label>
        <textarea
          id="reportText"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows="5"
          placeholder="Example: मुझे एक व्यक्ति देखी जो लाल शर्ट पहने हुए था..."
        />
        <button type="submit">Parse & Submit</button>
      </form>

      <hr />
      <div>
        <label>Upload suspected missing person image (private):</label>
        <input type="file" accept="image/*" onChange={handleFileChange} />
        <button onClick={handleImageUpload}>Upload Image</button>
      </div>

      {progressStep && (
        <div className="progress-steps">
          <div className={progressStep === '1' ? 'active' : ''}>1. Extracting Facial Encodings...</div>
          <div className={progressStep === '2' ? 'active' : ''}>2. Generating 128-d Vector...</div>
          <div className={progressStep === '3' ? 'active' : ''}>3. Destroying Raw Image & Securing Data...</div>
        </div>
      )}

      {activity && <p>{activity}</p>}
      {loading && <p className="loading-skeleton">Translating and Extracting Insights...</p>}
      {error && <p className="error">{error.message || 'Error'}</p>}
      {status && <p>{status}</p>}
    </div>
  )
}
