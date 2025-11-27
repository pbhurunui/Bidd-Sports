import React from 'react'
import { useParams, Link } from 'react-router-dom'

export default function HousePoints() {
  const { id } = useParams()
  const tournaments = JSON.parse(localStorage.getItem('tournaments') || '[]')
  const tournament = tournaments.find((t) => String(t.id) === String(id))
  const athletes = JSON.parse(localStorage.getItem(`athletes:${id}`) || '[]')
  
  // Load house colors from configuration
  const houseConfig = JSON.parse(localStorage.getItem(`houses:${id}`) || '[]')
  const houseColorMap = {}
  houseConfig.forEach(h => {
    houseColorMap[h.name] = h.color
  })

  // Aggregate by house (from athletes cumulative points)
  const houses = {}
  athletes.forEach((a) => {
    const h = (a.house || 'Unassigned').trim() || 'Unassigned'
    const pts = Number(a.points || 0) || 0
    if (!houses[h]) houses[h] = { count: 0, points: 0, members: [], eventPoints: 0, eventBreakdown: {} }
    houses[h].count += 1
    houses[h].points += pts
    houses[h].members.push(a)
  })

  // Aggregate event-assigned points per house using eventresults
  const events = JSON.parse(localStorage.getItem(`events:${id}`) || '[]')
  events.forEach(ev => {
    const k = `eventresults:${id}:${ev.id}`
    const res = JSON.parse(localStorage.getItem(k) || '[]')
    // sum pointsAssigned per house for this event
    const perHouse = {}
    res.forEach(r => {
      const athlete = athletes.find(a => a.id === r.athleteId)
      const house = athlete ? ((athlete.house || 'Unassigned').trim() || 'Unassigned') : 'Unassigned'
      const pts = Number(r.pointsAssigned || 0) || 0
      if (!perHouse[house]) perHouse[house] = 0
      perHouse[house] += pts
      // also add to global house eventPoints
      if (!houses[house]) houses[house] = { count: 0, points: 0, members: [], eventPoints: 0, eventBreakdown: {} }
      houses[house].eventPoints += pts
      houses[house].eventBreakdown[ev.title] = (houses[house].eventBreakdown[ev.title] || 0) + pts
    })
  })

  // compute combined totals (athlete points + eventPoints) and sort by combined
  Object.keys(houses).forEach(h => {
    houses[h].combined = (Number(houses[h].points) || 0) + (Number(houses[h].eventPoints) || 0)
    // Sort members by points (highest first)
    houses[h].members.sort((a, b) => (Number(b.points) || 0) - (Number(a.points) || 0))
  })
  const sorted = Object.keys(houses).sort((a, b) => houses[b].combined - houses[a].combined)

  // Get medal emoji for rank
  const getMedalEmoji = (rank) => {
    if (rank === 0) return '🥇'
    if (rank === 1) return '🥈'
    if (rank === 2) return '🥉'
    return `${rank + 1}.`
  }

  return (
    <div className="housepoints-page layout-center">
      <header style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}>
        <h2>{tournament ? `House Points — ${tournament.name}` : 'House Points'}</h2>
        <div style={{display:'flex',gap:12}}>
          <Link to={`/tournament/${id}/houses`}><button className="btn-secondary">Manage Houses</button></Link>
          <Link to={`/tournament/${id}`}>Back</Link>
        </div>
      </header>

      <section>
        {sorted.length === 0 ? (
          <p>No athletes imported yet for this tournament.</p>
        ) : (
          <div className="house-rankings">
            {sorted.map((h, rank) => {
              const houseColor = houseColorMap[h] || ['#0066cc', '#ffd700', '#00c853', '#ff6b6b', '#9c27b0'][rank % 5]
              return (
                <div key={h} className="house-card" style={{
                  borderLeft: `6px solid ${houseColor}`,
                  marginBottom: 16
                }}>
                  <div className="house-header">
                    <div style={{display:'flex',alignItems:'center',gap:8}}>
                      <span style={{fontSize:24,fontWeight:'bold',minWidth:32}}>{getMedalEmoji(rank)}</span>
                      <h3 style={{margin:0}}>{h}</h3>
                    </div>
                    <div style={{fontSize:14,color:'#666'}}>
                      {houses[h].count} member{houses[h].count!==1?'s':''}
                    </div>
                  </div>
                  <div style={{fontSize:24,fontWeight:'bold',color:'#0066cc',marginBottom:12}}>
                    {houses[h].combined} points
                  </div>
                  <ul style={{margin:0,paddingLeft:20}}>
                    {houses[h].members.map((m) => (
                      <li key={m.id}>{m.name} {m.firstname || m.surname ? `(${[m.firstname, m.surname].filter(Boolean).join(' ').trim()})` : ''} — {m.points || 0} pts</li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
