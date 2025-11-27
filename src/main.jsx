import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import App from './App'
import Tournament from './pages/Tournament'
import Athletes from './pages/Athletes'
import HousePoints from './pages/HousePoints'
import Houses from './pages/Houses'
import Events from './pages/Events'
import EventDetail from './pages/EventDetail'
import AgeGroups from './pages/AgeGroups'
import RoundRobin from './pages/RoundRobin'
import RoundRobinSignup from './pages/RoundRobinSignup'
import './styles.css'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/tournament" element={<Tournament />} />
        <Route path="/signup/:tournamentId" element={<RoundRobinSignup />} />
        <Route path="/tournament/:id" element={<RoundRobin />} />
        <Route path="/tournament/:id/athletes" element={<Athletes />} />
        <Route path="/tournament/:id/house-points" element={<HousePoints />} />
        <Route path="/tournament/:id/houses" element={<Houses />} />
        <Route path="/tournament/:id/events" element={<Events />} />
        <Route path="/tournament/:id/events/:eventId" element={<EventDetail />} />
        <Route path="/tournament/:id/age-groups" element={<AgeGroups />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
)

