import React, { useState } from 'react'
import { useParams, Link } from 'react-router-dom'

export default function Houses() {
  const { id } = useParams()
  const tournaments = JSON.parse(localStorage.getItem('tournaments') || '[]')
  const tournament = tournaments.find((t) => String(t.id) === String(id))
  
  const key = `houses:${id}`
  const [houses, setHouses] = useState(() => {
    const stored = JSON.parse(localStorage.getItem(key) || '[]')
    // If no houses defined, auto-detect from athletes
    if (stored.length === 0) {
      const athletes = JSON.parse(localStorage.getItem(`athletes:${id}`) || '[]')
      const houseNames = new Set()
      athletes.forEach(a => {
        const h = (a.house || '').trim()
        if (h && h !== 'Unassigned') houseNames.add(h)
      })
      const autoHouses = Array.from(houseNames).map((name, idx) => ({
        id: Date.now() + idx,
        name,
        color: ['#0066cc', '#ffd700', '#00c853', '#ff6b6b', '#9c27b0', '#ff9800', '#795548', '#607d8b'][idx % 8]
      }))
      if (autoHouses.length > 0) {
        localStorage.setItem(key, JSON.stringify(autoHouses))
        return autoHouses
      }
    }
    return stored
  })

  const [name, setName] = useState('')
  const [color, setColor] = useState('#0066cc')

  function persist(next) {
    setHouses(next)
    localStorage.setItem(key, JSON.stringify(next))
  }

  function addHouse(e) {
    e.preventDefault()
    if (!name.trim()) return
    if (houses.find(h => h.name.toLowerCase() === name.trim().toLowerCase())) {
      return alert('House with this name already exists')
    }
    const newHouse = {
      id: Date.now(),
      name: name.trim(),
      color: color || '#0066cc'
    }
    persist([...houses, newHouse])
    setName('')
  }

  function updateColor(houseId, newColor) {
    const next = houses.map(h => h.id === houseId ? { ...h, color: newColor } : h)
    persist(next)
  }

  function deleteHouse(houseId) {
    if (!confirm('Delete this house? This will not remove athletes from the house.')) return
    persist(houses.filter(h => h.id !== houseId))
  }

  function autoDetectHouses() {
    const athletes = JSON.parse(localStorage.getItem(`athletes:${id}`) || '[]')
    const houseNames = new Set()
    athletes.forEach(a => {
      const h = (a.house || '').trim()
      if (h && h !== 'Unassigned') houseNames.add(h)
    })
    
    const existingNames = new Set(houses.map(h => h.name.toLowerCase()))
    const newHouses = []
    let idx = houses.length
    
    houseNames.forEach(name => {
      if (!existingNames.has(name.toLowerCase())) {
        newHouses.push({
          id: Date.now() + idx,
          name,
          color: ['#0066cc', '#ffd700', '#00c853', '#ff6b6b', '#9c27b0', '#ff9800', '#795548', '#607d8b'][idx % 8]
        })
        idx++
      }
    })
    
    if (newHouses.length > 0) {
      persist([...houses, ...newHouses])
      alert(`Added ${newHouses.length} new house(s)`)
    } else {
      alert('No new houses found in athletes')
    }
  }

  return (
    <div className="houses-page layout-center">
      <header style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:24}}>
        <h2>{tournament ? `Houses — ${tournament.name}` : 'Houses'}</h2>
        <Link to={`/tournament/${id}`}>Back</Link>
      </header>

      <section style={{marginBottom:24}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16}}>
          <h3 style={{margin:0}}>House Configuration</h3>
          <button onClick={autoDetectHouses} className="btn-secondary">
            Auto-detect from Athletes
          </button>
        </div>
        
        <form onSubmit={addHouse} style={{display:'flex',gap:12,alignItems:'flex-end',marginBottom:24,padding:20,background:'var(--bg-secondary)',borderRadius:12}}>
          <div style={{flex:1}}>
            <label style={{display:'block',fontSize:12,fontWeight:600,marginBottom:6,color:'var(--text-primary)'}}>
              House Name
            </label>
            <input 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
              placeholder="e.g., Phoenix, Dragon" 
              className="input-field"
            />
          </div>
          <div style={{minWidth:120}}>
            <label style={{display:'block',fontSize:12,fontWeight:600,marginBottom:6,color:'var(--text-primary)'}}>
              Color
            </label>
            <input 
              type="color" 
              value={color} 
              onChange={(e) => setColor(e.target.value)} 
              style={{width:'100%',height:42,border:'2px solid var(--border)',borderRadius:8,cursor:'pointer'}}
            />
          </div>
          <button type="submit" className="btn-primary">Add House</button>
        </form>

        {houses.length === 0 ? (
          <div style={{textAlign:'center',padding:40,background:'var(--bg-secondary)',borderRadius:12}}>
            <p style={{color:'var(--text-secondary)',margin:0}}>No houses configured yet. Add one above or auto-detect from athletes.</p>
          </div>
        ) : (
          <div style={{display:'grid',gap:16}}>
            {houses.map(house => (
              <div 
                key={house.id} 
                style={{
                  display:'flex',
                  alignItems:'center',
                  justifyContent:'space-between',
                  padding:16,
                  background:'white',
                  borderRadius:12,
                  borderLeft:`6px solid ${house.color}`,
                  boxShadow:'var(--shadow)'
                }}
              >
                <div style={{display:'flex',alignItems:'center',gap:16,flex:1}}>
                  <div 
                    style={{
                      width:48,
                      height:48,
                      borderRadius:8,
                      background:house.color,
                      border:'2px solid var(--border)'
                    }}
                  />
                  <div>
                    <h4 style={{margin:0,color:'var(--text-primary)'}}>{house.name}</h4>
                    <div style={{fontSize:12,color:'var(--text-secondary)',marginTop:4}}>
                      Color: {house.color}
                    </div>
                  </div>
                </div>
                <div style={{display:'flex',alignItems:'center',gap:12}}>
                  <input 
                    type="color" 
                    value={house.color} 
                    onChange={(e) => updateColor(house.id, e.target.value)}
                    title="Change color"
                    style={{width:60,height:42,border:'2px solid var(--border)',borderRadius:8,cursor:'pointer'}}
                  />
                  <button 
                    onClick={() => deleteHouse(house.id)} 
                    className="btn-danger"
                    style={{padding:'8px 16px'}}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
