import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'
import TrainTracker from './TrainTracker.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <TrainTracker />
  </StrictMode>,
)
