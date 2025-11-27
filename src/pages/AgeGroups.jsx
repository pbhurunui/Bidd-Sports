import React, { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { sortGroups, normalizeSchoolYear } from '../utils/normalize'

function calculateAge(dob, referenceDate) {
  if (!dob) return null
  const d = new Date(dob)
  if (Number.isNaN(d.getTime())) return null
  const ref = referenceDate ? new Date(referenceDate) : new Date()
  let age = ref.getFullYear() - d.getFullYear()
  const refMonth = ref.getMonth()
  const refDay = ref.getDate()
  if (refMonth < d.getMonth() || (refMonth === d.getMonth() && refDay < d.getDate())) {
    age -= 1
  }
  return age >= 0 ? age : null
}

export default function AgeGroups() {
  const { id } = useParams()
  const tournaments = JSON.parse(localStorage.getItem('tournaments') || '[]')
  const tournament = tournaments.find((t) => String(t.id) === String(id))
  const key = `agegroups:${id}`
  const [groups, setGroups] = useState(() => JSON.parse(localStorage.getItem(key) || '[]'))
  const [name, setName] = useState('')
  const [minAge, setMinAge] = useState('')
  const [maxAge, setMaxAge] = useState('')
  const [type, setType] = useState('age')
  const [yearValue, setYearValue] = useState('')
  const [refDate, setRefDate] = useState(() => (tournament && tournament.date) ? tournament.date : '')
  const [editingId, setEditingId] = useState(null)

  function addGroup(e) {
    e.preventDefault()
    
    if (editingId) {
      // Update existing group
      if (type === 'age') {
        const min = Number(minAge)
        const max = Number(maxAge)
        if (!name.trim() || Number.isNaN(min) || Number.isNaN(max)) return
        const next = groups.map(g => 
          g.id === editingId 
            ? { ...g, type: 'age', name: name.trim(), min, max }
            : g
        )
        setGroups(next)
        localStorage.setItem(key, JSON.stringify(next))
      } else {
        const y = Number(yearValue)
        if (!name.trim() || Number.isNaN(y)) return
        const next = groups.map(g => 
          g.id === editingId 
            ? { ...g, type: 'year', name: name.trim(), year: y }
            : g
        )
        setGroups(next)
        localStorage.setItem(key, JSON.stringify(next))
      }
      try { window.dispatchEvent(new CustomEvent('agegroups:changed', { detail: { tournamentId: id } })) } catch(e){}
      setName(''); setMinAge(''); setMaxAge(''); setYearValue(''); setEditingId(null)
      return
    }
    
    // Add new group
    if (type === 'age') {
      const min = Number(minAge)
      const max = Number(maxAge)
      if (!name.trim() || Number.isNaN(min) || Number.isNaN(max)) return
      const g = { id: Date.now(), type: 'age', name: name.trim(), min, max }
      const next = [...groups, g]
      setGroups(next)
      localStorage.setItem(key, JSON.stringify(next))
      // notify other pages that groups changed
      try { window.dispatchEvent(new CustomEvent('agegroups:changed', { detail: { tournamentId: id } })) } catch(e){}
      setName(''); setMinAge(''); setMaxAge('')
      return
    }

    // year group
    const y = Number(yearValue)
    if (!name.trim() || Number.isNaN(y)) return
  const gy = { id: Date.now(), type: 'year', name: name.trim(), year: y }
  const next2 = [...groups, gy]
    setGroups(next2)
    localStorage.setItem(key, JSON.stringify(next2))
    try { window.dispatchEvent(new CustomEvent('agegroups:changed', { detail: { tournamentId: id } })) } catch(e){}
    setName(''); setYearValue('')
  }

  function updateRefDate(e) {
    const v = e.target.value
    setRefDate(v)
  }
  
  function saveAndRecalculate() {
    // Save the reference date to tournament
    const all = JSON.parse(localStorage.getItem('tournaments') || '[]')
    const next = all.map(t => t.id === id ? { ...t, date: refDate } : t)
    localStorage.setItem('tournaments', JSON.stringify(next))
    
    // Recalculate all athlete groups based on new reference date
    const athletes = JSON.parse(localStorage.getItem(`athletes:${id}`) || '[]')
    
    const updatedAthletes = athletes.map(athlete => {
      const age = calculateAge(athlete.dob, refDate)
      const athleteForm = athlete.form || ''
      const athleteNormalizedYear = athlete.schoolYearNormalized || normalizeSchoolYear(athleteForm)
      
      // Find the appropriate group
      let assignedGroup = null
      
      // Try year groups first
      if (athleteForm && athleteNormalizedYear !== null) {
        const yearGroup = groups.find(g => g.type === 'year' && g.year === athleteNormalizedYear)
        if (yearGroup) assignedGroup = yearGroup.name
      }
      
      // Try age groups if no year group matched
      if (!assignedGroup && age !== null) {
        const ageGroup = groups.find(g => g.type === 'age' && age >= g.min && age <= g.max)
        if (ageGroup) assignedGroup = ageGroup.name
      }
      
      return { ...athlete, group: assignedGroup }
    })
    
    localStorage.setItem(`athletes:${id}`, JSON.stringify(updatedAthletes))
    
    // Notify other components
    try { window.dispatchEvent(new CustomEvent('agegroups:changed', { detail: { tournamentId: id } })) } catch(e){}
    try { window.dispatchEvent(new CustomEvent('tournament:updated', { detail: { tournamentId: id } })) } catch(e){}
    
    alert(`Reference date saved and ${updatedAthletes.length} athlete groups recalculated!`)
  }
  
  function editGroup(group) {
    setEditingId(group.id)
    setName(group.name)
    setType(group.type)
    if (group.type === 'age') {
      setMinAge(group.min.toString())
      setMaxAge(group.max.toString())
      setYearValue('')
    } else {
      setYearValue(group.year.toString())
      setMinAge('')
      setMaxAge('')
    }
  }
  
  function cancelEdit() {
    setEditingId(null)
    setName('')
    setMinAge('')
    setMaxAge('')
    setYearValue('')
    setType('age')
  }

  function deleteGroup(groupId) {
    if (!confirm('Delete this group?')) return
    const next = groups.filter(g => g.id !== groupId)
    setGroups(next)
    localStorage.setItem(key, JSON.stringify(next))
    try { window.dispatchEvent(new CustomEvent('agegroups:changed', { detail: { tournamentId: id } })) } catch(e){}
  }

  function deleteAllGroups() {
    if (!confirm('Delete ALL groups? This cannot be undone.')) return
    setGroups([])
    localStorage.setItem(key, JSON.stringify([]))
    try { window.dispatchEvent(new CustomEvent('agegroups:changed', { detail: { tournamentId: id } })) } catch(e){}
  }

  return (
    <div className="agegroups-page layout-center">
      <header style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}>
        <h2>{tournament ? `Groups — ${tournament.name}` : 'Groups'}</h2>
        <Link to="/">Back</Link>
      </header>

      <section style={{marginTop:12,padding:16,background:'#f0f7ff',borderRadius:8,marginBottom:16,border:'1px solid #d0e3ff'}}>
        <h3 style={{marginTop:0,marginBottom:12,color:'#1a5490'}}>Age Reference Date</h3>
        <p style={{marginTop:0,marginBottom:12,fontSize:14,color:'#555'}}>
          Set the date that athletes' ages will be calculated from. This determines which age group they belong to.
          For example, if your tournament is on 15/03/2025 but you want to use ages as of 1/1/2025, set that date here.
        </p>
        <div style={{display:'flex',alignItems:'center',gap:12,flexWrap:'wrap'}}>
          <label style={{fontSize:14,fontWeight:600,color:'#333'}}>Reference Date:</label>
          <input 
            type="date" 
            value={refDate} 
            onChange={updateRefDate}
            style={{padding:'8px 12px',borderRadius:6,border:'1px solid #ccc',fontSize:14}}
          />
          <button 
            onClick={saveAndRecalculate}
            style={{padding:'8px 16px',background:'#28a745',color:'white',border:'none',borderRadius:6,cursor:'pointer',fontWeight:'bold',fontSize:14}}
          >
            Save & Recalculate Groups
          </button>
          {refDate && (
            <span style={{fontSize:12,color:'#666'}}>
              Athletes will be grouped by their age on {new Date(refDate).toLocaleDateString('en-NZ', {day:'numeric',month:'numeric',year:'numeric'})}
            </span>
          )}
        </div>
      </section>

      <form onSubmit={addGroup} style={{marginTop:12}}>
        <h3 style={{marginTop:0}}>{editingId ? 'Edit Group' : 'Add New Group'}</h3>
        <input placeholder="Group name (e.g., U12 or Year 7)" value={name} onChange={(e)=>setName(e.target.value)} />
        <div style={{display:'flex',gap:8,alignItems:'center',marginTop:8}}>
          <label style={{display:'flex',alignItems:'center',gap:6}}>
            <input type="radio" checked={type==='age'} onChange={()=>setType('age')} /> Age range
          </label>
          <label style={{display:'flex',alignItems:'center',gap:6}}>
            <input type="radio" checked={type==='year'} onChange={()=>setType('year')} /> Academic year (NZ)
          </label>
        </div>
        {type === 'age' ? (
          <>
            <input placeholder="Min age" value={minAge} onChange={(e)=>setMinAge(e.target.value)} type="number" />
            <input placeholder="Max age" value={maxAge} onChange={(e)=>setMaxAge(e.target.value)} type="number" />
          </>
        ) : (
          <input placeholder="School year number (e.g., 7)" value={yearValue} onChange={(e)=>setYearValue(e.target.value)} type="number" />
        )}
        <div style={{display:'flex',gap:8}}>
          <button type="submit">{editingId ? 'Update Group' : 'Add Group'}</button>
          {editingId && (
            <button type="button" onClick={cancelEdit} style={{background:'#6c757d'}}>Cancel</button>
          )}
        </div>
      </form>

      <section style={{marginTop:12}}>
        <h3>Defined Groups</h3>
        {groups.length===0? <p>No groups defined</p> : (
          <>
            <ul>
              {sortGroups(groups).map(g => (
                <li key={g.id} style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
                  <span>{g.name}: {g.type === 'age' ? `${g.min} - ${g.max} years` : `Year ${g.year}`}</span>
                  <div style={{display:'flex',gap:8}}>
                    <button 
                      onClick={() => editGroup(g)} 
                      style={{padding:'4px 8px',background:'#0d6efd',color:'white',border:'none',borderRadius:'4px',cursor:'pointer'}}
                    >
                      Edit
                    </button>
                    <button 
                      onClick={() => deleteGroup(g.id)} 
                      style={{padding:'4px 8px',background:'#dc3545',color:'white',border:'none',borderRadius:'4px',cursor:'pointer'}}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <button onClick={deleteAllGroups} style={{marginTop:12,padding:'8px 16px',background:'#a72c2c',color:'white',border:'none',borderRadius:'4px',cursor:'pointer',fontWeight:'bold'}}>Delete All Groups</button>
          </>
        )}
      </section>
    </div>
  )
}
