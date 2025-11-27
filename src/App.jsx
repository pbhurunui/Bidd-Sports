import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

const logoSrc = '/bidd-sports.png'

function useOnlineStatus() {
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const onOnline = () => setOnline(true)
    const onOffline = () => setOnline(false)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])
  return online
}

export default function App() {
  const online = useOnlineStatus()
  const [items, setItems] = useState(() => {
    try {
      const raw = localStorage.getItem('items')
      return raw ? JSON.parse(raw) : ['Welcome to Bidd Sports!']
    } catch {
      return ['Welcome to Bidd Sports!']
    }
  })
  
  // Get all tournaments
  const [tournaments, setTournaments] = useState([])
  
  // Get all record breaks from all tournaments
  const [recordBreaks, setRecordBreaks] = useState([])
  
  useEffect(() => {
    const tournamentsList = JSON.parse(localStorage.getItem('tournaments') || '[]')
    setTournaments(tournamentsList)
    
    const allBreaks = []
    
    tournamentsList.forEach(tournament => {
      const breaks = JSON.parse(localStorage.getItem(`recordbreaks:${tournament.id}`) || '[]')
      breaks.forEach(b => {
        allBreaks.push({ ...b, tournamentName: tournament.name, tournamentId: tournament.id })
      })
    })
    
    // Sort by timestamp descending (most recent first)
    allBreaks.sort((a, b) => b.timestamp - a.timestamp)
    setRecordBreaks(allBreaks.slice(0, 10)) // Show top 10 most recent
  }, [])

  useEffect(() => {
    localStorage.setItem('items', JSON.stringify(items))
  }, [items])

  return (
    <div className="container">
      <header className="app-header">
        <div className="brand">
          <img src={logoSrc} alt="Bidd Sports logo" className="logo" />
          <div>
            <h1>Bidd-Sports</h1>
            <div className="tag">Installable PWA · Offline-ready</div>
          </div>
        </div>
        <div className={`status ${online ? 'online' : 'offline'}`}>
          {online ? 'Online' : 'Offline'}
        </div>
      </header>

      <main>
        <section className="hero">
          <h2>Welcome to Bidd Sports</h2>
          <p className="lead">A school centered sports platform</p>
          <div style={{marginTop:12,display:'flex',gap:12,flexWrap:'wrap'}}>
            <Link to="/tournament"><button className="primary">Create New Tournament</button></Link>
          </div>
        </section>
        
        {tournaments.length > 0 && (
          <section style={{marginTop:32,padding:24,background:'white',borderRadius:12,boxShadow:'var(--shadow)'}}>
            <h2 style={{margin:'0 0 16px 0',fontSize:24,color:'var(--primary)'}}>📅 Your Tournaments</h2>
            <div style={{display:'grid',gap:12}}>
              {tournaments.map(tournament => (
                <Link 
                  key={tournament.id} 
                  to={`/tournament/${tournament.id}`}
                  style={{textDecoration:'none'}}
                >
                  <div style={{
                    padding:16,
                    background:'var(--bg-secondary)',
                    borderRadius:8,
                    border:'2px solid var(--border-light)',
                    transition:'all 0.2s',
                    cursor:'pointer'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'var(--primary)'
                    e.currentTarget.style.transform = 'scale(1.01)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'var(--border-light)'
                    e.currentTarget.style.transform = 'scale(1)'
                  }}
                  >
                    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                      <div>
                        <h3 style={{margin:0,fontSize:18,color:'var(--text-primary)'}}>{tournament.name}</h3>
                        {tournament.date && (
                          <p style={{margin:'4px 0 0',fontSize:14,color:'var(--text-secondary)'}}>
                            📅 {new Date(tournament.date).toLocaleDateString('en-NZ', {day:'numeric',month:'long',year:'numeric'})}
                          </p>
                        )}
                      </div>
                      <span style={{
                        padding:'6px 12px',
                        background:'var(--primary)',
                        color:'white',
                        borderRadius:6,
                        fontSize:14,
                        fontWeight:'bold'
                      }}>
                        View →
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
        
        {recordBreaks.length > 0 && (
          <section style={{marginTop:32,padding:24,background:'var(--bg-secondary)',borderRadius:12}}>
            <h2 style={{margin:'0 0 16px 0',fontSize:24,color:'var(--primary)'}}>🏆 Recent Record Breaks</h2>
            <div style={{display:'grid',gap:12}}>
              {recordBreaks.map((rb, idx) => (
                <Link 
                  key={idx} 
                  to={`/tournament/${rb.tournamentId}/events/${rb.eventId}`}
                  style={{textDecoration:'none'}}
                >
                  <div style={{
                    padding:16,
                    background:'white',
                    borderRadius:8,
                    border:'2px solid var(--accent)',
                    transition:'transform 0.2s',
                    cursor:'pointer'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
                  onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                  >
                    <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:8}}>
                      <div>
                        <h3 style={{margin:0,fontSize:18,color:'var(--text-primary)'}}>{rb.athleteName}</h3>
                        <p style={{margin:'4px 0',fontSize:14,color:'var(--text-secondary)'}}>
                          {rb.eventTitle} • {rb.group} • {rb.gender}
                        </p>
                      </div>
                      <span style={{
                        padding:'4px 12px',
                        background:'var(--accent)',
                        color:'white',
                        borderRadius:16,
                        fontSize:12,
                        fontWeight:'bold'
                      }}>
                        NEW RECORD
                      </span>
                    </div>
                    <div style={{fontSize:14,color:'var(--text-secondary)'}}>
                      <strong style={{color:'var(--success)',fontSize:16}}>
                        {typeof rb.value === 'number' && rb.value >= 60 
                          ? `${Math.floor(rb.value/60)}:${(rb.value % 60).toFixed(2)}` 
                          : typeof rb.value === 'number' && rb.value < 60
                          ? `${rb.value.toFixed(2)}s`
                          : `${rb.value}m`}
                      </strong>
                      {' '}
                      <span style={{color:'#999'}}>
                        (Previous: {typeof rb.oldRecord === 'number' && rb.oldRecord >= 60 
                          ? `${Math.floor(rb.oldRecord/60)}:${(rb.oldRecord % 60).toFixed(2)}` 
                          : typeof rb.oldRecord === 'number' && rb.oldRecord < 60
                          ? `${rb.oldRecord.toFixed(2)}s`
                          : `${rb.oldRecord}m`} by {rb.oldHolder})
                      </span>
                    </div>
                    <p style={{margin:'8px 0 0',fontSize:12,color:'#999'}}>
                      {rb.tournamentName} • {new Date(rb.timestamp).toLocaleDateString()}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  )
}

function AddItem({ onAdd }) {
  const [value, setValue] = useState('')
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (value.trim()) {
          onAdd(value.trim())
          setValue('')
        }
      }}
    >
      <input value={value} onChange={(e) => setValue(e.target.value)} placeholder="Add item (works offline)" />
      <button type="submit">Add</button>
    </form>
  )
}
