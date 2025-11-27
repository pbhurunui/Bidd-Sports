import React, { useState } from 'react'
import { useParams, Link } from 'react-router-dom'

const logoSrc = '/bidd-sports.png'

export default function TournamentDetail() {
  const { id } = useParams()
  const tournaments = JSON.parse(localStorage.getItem('tournaments') || '[]')
  const tournament = tournaments.find(t => String(t.id) === String(id))
  const athletes = JSON.parse(localStorage.getItem(`athletes:${id}`) || '[]')
  const matches = JSON.parse(localStorage.getItem(`roundrobin:${id}:matches`) || '[]')
  const standings = JSON.parse(localStorage.getItem(`roundrobin:${id}:standings`) || '[]')

  const [selectedMatch, setSelectedMatch] = useState(null)
  const [score1, setScore1] = useState('')
  const [score2, setScore2] = useState('')

  // Check if this is a round robin tournament
  const isRoundRobin = tournament?.type === 'roundrobin'

  function saveMatchResult() {
    if (!selectedMatch || score1 === '' || score2 === '') return alert('Please enter both scores')

    const s1 = Number(score1)
    const s2 = Number(score2)

    const updatedMatches = matches.map(m => 
      m.id === selectedMatch.id ? { ...m, result: { score1: s1, score2: s2 } } : m
    )

    const updatedStandings = { ...standings }
    
    // Update athlete records
    const athlete1 = updatedStandings[selectedMatch.athlete1Id]
    const athlete2 = updatedStandings[selectedMatch.athlete2Id]

    if (s1 > s2) {
      athlete1.wins += 1
      athlete1.points += 3
      athlete2.losses += 1
    } else if (s2 > s1) {
      athlete2.wins += 1
      athlete2.points += 3
      athlete1.losses += 1
    } else {
      athlete1.draws += 1
      athlete1.points += 1
      athlete2.draws += 1
      athlete2.points += 1
    }

    localStorage.setItem(`roundrobin:${id}:matches`, JSON.stringify(updatedMatches))
    localStorage.setItem(`roundrobin:${id}:standings`, JSON.stringify(updatedStandings))
    
    setSelectedMatch(null)
    setScore1('')
    setScore2('')
    window.location.reload()
  }

  const sortedStandings = Object.values(standings || {})
    .sort((a, b) => b.points - a.points || b.wins - a.wins)

  const matchesByRound = {}
  matches.forEach(m => {
    const round = m.round || 1
    if (!matchesByRound[round]) matchesByRound[round] = []
    matchesByRound[round].push(m)
  })

  if (!isRoundRobin) {
    return (
      <div className="tournament-container layout-center">
        <header className="page-header" style={{marginBottom: '40px'}}>
          <Link to="/tournament" style={{textDecoration: 'none', display: 'inline-block', marginBottom: '12px'}}>← Back</Link>
          <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px', marginBottom: '8px'}}>
            <img src={logoSrc} alt="Logo" style={{width: '40px', height: '40px', borderRadius: '6px'}} />
            <h1 style={{margin: 0}}>🏆 {tournament?.name || 'Tournament'}</h1>
          </div>
          <p>{tournament?.type.toUpperCase()}</p>
        </header>

        <div className="tournament-nav">
          <Link to={`/tournament/${id}/events`} className="nav-card">
            <span className="nav-icon">📋</span>
            <span className="nav-label">Events</span>
            <span className="nav-arrow">→</span>
          </Link>
          <Link to={`/tournament/${id}/athletes`} className="nav-card">
            <span className="nav-icon">👥</span>
            <span className="nav-label">Athletes</span>
            <span className="nav-arrow">→</span>
          </Link>
          <Link to={`/tournament/${id}/houses`} className="nav-card">
            <span className="nav-icon">🎨</span>
            <span className="nav-label">Houses</span>
            <span className="nav-arrow">→</span>
          </Link>
          <Link to={`/tournament/${id}/house-points`} className="nav-card">
            <span className="nav-icon">🏠</span>
            <span className="nav-label">House Points</span>
            <span className="nav-arrow">→</span>
          </Link>
          <Link to={`/tournament/${id}/age-groups`} className="nav-card">
            <span className="nav-icon">👨‍👩‍👧</span>
            <span className="nav-label">Age Groups</span>
            <span className="nav-arrow">→</span>
          </Link>
        </div>
      </div>
    )
  }

  // Round Robin View
  return (
    <div className="tournament-container layout-center">
      <header className="page-header" style={{marginBottom: '40px'}}>
        <Link to="/tournament" style={{textDecoration: 'none', display: 'inline-block', marginBottom: '12px'}}>← Back</Link>
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px', marginBottom: '8px'}}>
          <img src={logoSrc} alt="Logo" style={{width: '40px', height: '40px', borderRadius: '6px'}} />
          <h1 style={{margin: 0}}>🎯 {tournament?.name || 'Round Robin'}</h1>
        </div>
        <p>Standings & Matches</p>
      </header>

      {/* Standings Table */}
      <div className="round-robin-section">
        <h2>Standings</h2>
        {sortedStandings.length === 0 ? (
          <p>No athletes registered yet.</p>
        ) : (
          <div className="standings-table-wrapper">
            <table className="standings-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Athlete</th>
                  <th>Wins</th>
                  <th>Draws</th>
                  <th>Losses</th>
                  <th>Points</th>
                </tr>
              </thead>
              <tbody>
                {sortedStandings.map((athlete, idx) => (
                  <tr key={athlete.id} className={idx < 3 ? `medal medal-${idx + 1}` : ''}>
                    <td className="rank">
                      {idx === 0 && '🥇'}
                      {idx === 1 && '🥈'}
                      {idx === 2 && '🥉'}
                      {idx > 2 && idx + 1}
                    </td>
                    <td className="athlete-name">
                      <strong>{athlete.name}</strong>
                      <span>{athlete.email}</span>
                    </td>
                    <td>{athlete.wins || 0}</td>
                    <td>{athlete.draws || 0}</td>
                    <td>{athlete.losses || 0}</td>
                    <td className="points"><strong>{athlete.points || 0}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Matches by Round */}
      {Object.keys(matchesByRound).sort().map(round => (
        <div key={round} className="round-robin-section">
          <h2>Round {round}</h2>
          <div className="matches-list">
            {matchesByRound[round].map(match => (
              <div key={match.id} className={`match-card ${match.result ? 'completed' : ''}`}>
                <div className="match-content">
                  <div className="match-athlete">
                    <span className="athlete-name">{match.athlete1}</span>
                  </div>
                  <div className="match-result">
                    {match.result ? (
                      <>
                        <span className="score">{match.result.score1}</span>
                        <span className="vs">vs</span>
                        <span className="score">{match.result.score2}</span>
                      </>
                    ) : (
                      <span className="pending">Pending</span>
                    )}
                  </div>
                  <div className="match-athlete">
                    <span className="athlete-name">{match.athlete2}</span>
                  </div>
                </div>
                {!match.result && (
                  <button 
                    onClick={() => setSelectedMatch(match)}
                    className="btn-secondary"
                  >
                    Enter Score
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Score Entry Modal */}
      {selectedMatch && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>Enter Match Result</h3>
            <p>{selectedMatch.athlete1} vs {selectedMatch.athlete2}</p>

            <div className="score-input">
              <div>
                <label>{selectedMatch.athlete1}</label>
                <input
                  type="number"
                  value={score1}
                  onChange={(e) => setScore1(e.target.value)}
                  placeholder="Score"
                  className="input-field"
                  min="0"
                />
              </div>
              <div className="vs-text">VS</div>
              <div>
                <label>{selectedMatch.athlete2}</label>
                <input
                  type="number"
                  value={score2}
                  onChange={(e) => setScore2(e.target.value)}
                  placeholder="Score"
                  className="input-field"
                  min="0"
                />
              </div>
            </div>

            <div className="button-group">
              <button onClick={() => {
                setSelectedMatch(null)
                setScore1('')
                setScore2('')
              }} className="btn-ghost">Cancel</button>
              <button onClick={saveMatchResult} className="btn-primary">Save Result</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
