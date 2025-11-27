import React, { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'

const logoSrc = '/bidd-sports.png'

export default function RoundRobinSignup() {
  const { tournamentId } = useParams()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [sport, setSport] = useState('football')
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')

  const tournaments = JSON.parse(localStorage.getItem('tournaments') || '[]')
  const tournament = tournaments.find(t => String(t.id) === String(tournamentId))

  if (!tournament || tournament.type !== 'roundrobin') {
    return (
      <div className="tournament-container layout-center">
        <div style={{ textAlign: 'center', padding: '60px 20px' }}>
          <h2>Tournament not found</h2>
          <p>This sign-up link is invalid or expired</p>
          <button onClick={() => navigate('/')} className="btn-primary" style={{ marginTop: '20px' }}>
            Back to Home
          </button>
        </div>
      </div>
    )
  }

  function handleSubmit(e) {
    e.preventDefault()
    
    if (!name.trim() || !email.trim()) {
      setError('Please fill in all fields')
      return
    }

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      setError('Please enter a valid email')
      return
    }

    // Get existing athletes
    const athletes = JSON.parse(localStorage.getItem(`athletes:${tournamentId}`) || '[]')
    
    // Check for duplicate email
    if (athletes.some(a => a.email === email)) {
      setError('This email is already registered')
      return
    }

    // Add new athlete
    const newAthlete = {
      id: `${tournamentId}:${Date.now()}`,
      name: name.trim(),
      email: email.trim(),
      sport: sport,
      gender: 'Other'
    }

    athletes.push(newAthlete)
    localStorage.setItem(`athletes:${tournamentId}`, JSON.stringify(athletes))

    // Regenerate matches and standings with new athlete
    const existingAthletes = JSON.parse(localStorage.getItem(`athletes:${tournamentId}`) || '[]')
    
    const matches = []
    const standings = {}
    
    existingAthletes.forEach(a => {
      standings[a.id] = { ...a, wins: 0, losses: 0, draws: 0, points: 0 }
    })

    for (let i = 0; i < existingAthletes.length; i++) {
      for (let j = i + 1; j < existingAthletes.length; j++) {
        matches.push({
          id: Date.now() + matches.length,
          athlete1Id: existingAthletes[i].id,
          athlete1: existingAthletes[i].name,
          athlete2Id: existingAthletes[j].id,
          athlete2: existingAthletes[j].name,
          result: null,
          round: Math.ceil((i + j + 1) / Math.floor(existingAthletes.length / 2))
        })
      }
    }

    localStorage.setItem(`roundrobin:${tournamentId}:matches`, JSON.stringify(matches))
    localStorage.setItem(`roundrobin:${tournamentId}:standings`, JSON.stringify(standings))
    
    window.dispatchEvent(new CustomEvent('tournament:updated'))
    setSubmitted(true)
  }

  if (submitted) {
    return (
      <div className="tournament-container layout-center">
        <header className="page-header" style={{ marginBottom: '40px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', justifyContent: 'center', marginBottom: '20px' }}>
            <img src={logoSrc} alt="Logo" style={{ width: '48px', height: '48px', borderRadius: '8px' }} />
            <div>
              <h1 style={{ margin: 0 }}>🎯 {tournament.name}</h1>
            </div>
          </div>
        </header>

        <div className="form-section" style={{ textAlign: 'center', maxWidth: '500px', margin: '0 auto' }}>
          <div style={{ fontSize: '60px', marginBottom: '20px' }}>✅</div>
          <h2>You're all set!</h2>
          <p style={{ fontSize: '16px', marginBottom: '24px' }}>
            {name}, your registration for <strong>{tournament.name}</strong> has been confirmed.
          </p>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>
            A confirmation has been sent to <strong>{email}</strong>
          </p>
          <p style={{ marginTop: '32px', paddingTop: '24px', borderTop: '2px solid var(--border-light)', color: 'var(--text-secondary)', fontSize: '14px' }}>
            Get ready to compete! Check back here to see your matches and standings.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="tournament-container layout-center">
      <header className="page-header" style={{ marginBottom: '40px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', justifyContent: 'center', marginBottom: '20px' }}>
          <img src={logoSrc} alt="Logo" style={{ width: '48px', height: '48px', borderRadius: '8px' }} />
          <div>
            <h1 style={{ margin: 0 }}>🎯 {tournament.name}</h1>
            <p style={{ margin: '4px 0 0 0', fontSize: '14px' }}>Round Robin Tournament Sign-up</p>
          </div>
        </div>
      </header>

      <div className="form-section" style={{ maxWidth: '500px', margin: '0 auto' }}>
        <h2>Register for Tournament</h2>
        <p style={{ marginBottom: '24px', color: 'var(--text-secondary)' }}>
          Join <strong>{tournament.name}</strong> and compete against other athletes. Fill out your details below to sign up.
        </p>

        {error && (
          <div style={{
            background: 'rgba(255, 82, 82, 0.1)',
            border: '2px solid #ff5252',
            borderRadius: '8px',
            padding: '12px 16px',
            marginBottom: '24px',
            color: '#ff5252',
            fontSize: '14px',
            fontWeight: '600'
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Your Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your full name"
              className="input-field"
            />
          </div>

          <div className="form-group">
            <label>Email *</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              className="input-field"
            />
          </div>

          <div className="form-group">
            <label>Sport</label>
            <select value={sport} onChange={(e) => setSport(e.target.value)} className="input-field">
              <option value="football">Football</option>
              <option value="basketball">Basketball</option>
              <option value="tennis">Tennis</option>
              <option value="badminton">Badminton</option>
              <option value="table-tennis">Table Tennis</option>
              <option value="volleyball">Volleyball</option>
            </select>
          </div>

          <div className="button-group" style={{ flexDirection: 'column' }}>
            <button type="submit" className="btn-primary">Register</button>
          </div>
        </form>

        <p style={{ marginTop: '24px', paddingTop: '24px', borderTop: '2px solid var(--border-light)', textAlign: 'center', fontSize: '12px', color: 'var(--text-tertiary)' }}>
          By registering, you agree to participate in this tournament
        </p>
      </div>
    </div>
  )
}
