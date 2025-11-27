import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'

export default function Events() {
  const { id } = useParams()
  const tournaments = JSON.parse(localStorage.getItem('tournaments') || '[]')
  const tournament = tournaments.find((t) => String(t.id) === String(id))
  const key = `events:${id}`

  const [title, setTitle] = useState('')
  const [events, setEvents] = useState(() => JSON.parse(localStorage.getItem(key) || '[]'))
  const [draggedIndex, setDraggedIndex] = useState(null)

  useEffect(() => {
    function onEventsChanged() {
      setEvents(JSON.parse(localStorage.getItem(key) || '[]'))
    }
    window.addEventListener('events:changed', onEventsChanged)
    window.addEventListener('storage', onEventsChanged)
    return () => {
      window.removeEventListener('events:changed', onEventsChanged)
      window.removeEventListener('storage', onEventsChanged)
    }
  }, [id, key])

  function persist(next) {
    setEvents(next)
    try { localStorage.setItem(key, JSON.stringify(next)) } catch (e) {}
    try { window.dispatchEvent(new CustomEvent('events:changed', { detail: { tournamentId: id } })) } catch (e) {}
  }

  function createEvent(e) {
    e.preventDefault()
    if (!title.trim()) return
    const ev = { id: Date.now(), title: title.trim(), createdAt: new Date().toISOString() }
    const next = [...events, ev]
    persist(next)
    setTitle('')
  }

  function deleteEvent(evId) {
    if (!confirm('Delete this event?')) return
    const next = events.filter(e => e.id !== evId)
    persist(next)
  }
  
  function handleDragStart(index) {
    setDraggedIndex(index)
  }
  
  function handleDragOver(e) {
    e.preventDefault()
  }
  
  function handleDrop(dropIndex) {
    if (draggedIndex === null || draggedIndex === dropIndex) return
    
    const next = [...events]
    const draggedItem = next[draggedIndex]
    next.splice(draggedIndex, 1)
    next.splice(dropIndex, 0, draggedItem)
    
    persist(next)
    setDraggedIndex(null)
  }
  
  function handleDragEnd() {
    setDraggedIndex(null)
  }

  return (
    <div className="page page-events layout-center">
      <header className="page-header">
        <h2>{tournament ? `Events — ${tournament.name}` : 'Events'}</h2>
        <Link to={`/tournament/${id}`} className="back-link">← Back</Link>
      </header>

      <section style={{marginBottom:32}}>
        <h3 style={{marginBottom:16}}>Add New Event</h3>
        <form onSubmit={createEvent} style={{display:'flex',gap:12,alignItems:'center'}}>
          <input 
            className="input-field" 
            placeholder="Event name (e.g., 100m Sprint, Long Jump)" 
            value={title} 
            onChange={(e) => setTitle(e.target.value)}
            style={{flex:1,minWidth:200}}
          />
          <button type="submit" className="btn-primary">Add Event</button>
        </form>
      </section>

      <section>
        <h3 style={{marginBottom:16}}>Events</h3>
        {events.length === 0 ? (
          <div style={{
            textAlign:'center',
            padding:40,
            background:'var(--bg-secondary)',
            borderRadius:12,
            border:'2px dashed var(--border)'
          }}>
            <div style={{fontSize:48,marginBottom:12}}>📋</div>
            <p style={{color:'var(--text-secondary)',margin:0}}>No events created yet. Add one above to get started.</p>
          </div>
        ) : (
          <div style={{display:'grid',gap:16}}>
            {events.map((ev, idx) => (
              <div 
                key={ev.id}
                draggable
                onDragStart={() => handleDragStart(idx)}
                onDragOver={handleDragOver}
                onDrop={() => handleDrop(idx)}
                onDragEnd={handleDragEnd}
                style={{
                  display:'flex',
                  alignItems:'center',
                  justifyContent:'space-between',
                  padding:20,
                  background:'white',
                  borderRadius:12,
                  border:'2px solid var(--border-light)',
                  boxShadow:'var(--shadow)',
                  transition:'all 0.3s ease',
                  opacity: draggedIndex === idx ? 0.5 : 1,
                  cursor: 'move'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'var(--primary)'
                  e.currentTarget.style.boxShadow = 'var(--shadow-md)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'var(--border-light)'
                  e.currentTarget.style.boxShadow = 'var(--shadow)'
                }}
              >
                <div style={{display:'flex',alignItems:'center',gap:12,flex:1}}>
                  <div style={{
                    fontSize:24,
                    cursor:'grab',
                    userSelect:'none',
                    color:'var(--text-secondary)',
                    lineHeight:1
                  }}
                  title="Drag to reorder">
                    ⋮⋮
                  </div>
                  <div>
                    <h4 style={{margin:0,color:'var(--text-primary)',fontSize:18}}>{ev.title}</h4>
                    <div style={{fontSize:12,color:'var(--text-secondary)',marginTop:4}}>
                      Click "Enter Results" to select a group and add scores
                    </div>
                  </div>
                </div>
                <div style={{display:'flex',gap:12,alignItems:'center'}}>
                  <Link to={`/tournament/${id}/events/${ev.id}`}>
                    <button className="btn-primary">Enter Results →</button>
                  </Link>
                  <button onClick={() => deleteEvent(ev.id)} className="btn-danger">Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
