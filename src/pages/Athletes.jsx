import React, { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { normalizeSchoolYear, assignAthleteGroup, sortGroups } from '../utils/normalize'

export default function Athletes() {
  const { id } = useParams()
  const tournaments = JSON.parse(localStorage.getItem('tournaments') || '[]')
  // make the tournament reactive by storing it in state and updating on events
  const [tournamentObj, setTournamentObj] = useState(() => {
    const ts = JSON.parse(localStorage.getItem('tournaments') || '[]')
    return ts.find((t) => String(t.id) === String(id)) || null
  })
  const tournament = tournamentObj
  const [athletes, setAthletes] = useState(() => JSON.parse(localStorage.getItem(`athletes:${id}`) || '[]'))
  const [groups, setGroups] = useState(() => JSON.parse(localStorage.getItem(`agegroups:${id}`) || '[]'))
  const refDateStr = tournament ? (tournament.date || '') : ''

  const [form, setForm] = useState({ firstname: '', surname: '', gender: '', dob: '', house: '', points: '', form: '' })
  const [selected, setSelected] = useState([])
  const [editStates, setEditStates] = useState({})
  const [searchTerm, setSearchTerm] = useState('')

  function parseDOB(dob) {
    if (!dob) return null
    let d = null
    if (/^\d{4}-\d{2}-\d{2}$/.test(dob)) d = new Date(dob)
    else if (/^\d{2}\/\d{2}\/\d{4}$/.test(dob)) {
      const [dd,mm,yy] = dob.split('/')
      d = new Date(`${yy}-${mm}-${dd}`)
    } else {
      d = new Date(dob)
    }
    if (Number.isNaN(d.getTime())) return null
    return d
  }

  function calculateAge(dob, referenceDate) {
    const d = parseDOB(dob)
    if (!d) return null
    const ref = referenceDate ? new Date(referenceDate) : new Date()
    let age = ref.getFullYear() - d.getFullYear()
    const refMonth = ref.getMonth()
    const refDay = ref.getDate()
    if (refMonth < d.getMonth() || (refMonth === d.getMonth() && refDay < d.getDate())) {
      age -= 1
    }
    return age >= 0 ? age : null
  }

  function findGroup(age, dob, referenceDate, athleteForm, athleteNormalizedYear, groupsOverride) {
    // Use provided groups or fall back to state
    const groupsToUse = groupsOverride || groups
    
    // PRIORITY 1: Try to match year-type groups first
    // If athlete has a school year value (from CSV or manual entry), use it to match year groups
    const hasSchoolYear = athleteForm && (athleteForm.toString().trim() !== '')
    
    if (hasSchoolYear) {
      // Compute normalized year on-the-fly if not already provided
      let normalizedYear = athleteNormalizedYear
      if (typeof normalizedYear === 'undefined' || normalizedYear === null) {
        normalizedYear = normalizeSchoolYear(athleteForm)
      }
      
      // Try normalized numeric matching
      if (typeof normalizedYear === 'number') {
        const yearGroups = groupsToUse.filter(g => g.type === 'year')
        for (let g of yearGroups) {
          if (g.year === normalizedYear) {
            return g.name
          }
        }
        // If we have a school year but no match found in year groups, continue to DOB matching
      }
    }
    
    // PRIORITY 2: Try to match by DOB to calculate academic year
    const d = parseDOB(dob)
    if (d) {
      const ref = referenceDate ? new Date(referenceDate) : new Date()
      const cutoff = new Date(ref.getFullYear(), 0, 1) // Jan 1 of reference year
      let ageAtCutoff = cutoff.getFullYear() - d.getFullYear()
      if (cutoff.getMonth() < d.getMonth() || (cutoff.getMonth() === d.getMonth() && cutoff.getDate() < d.getDate())) {
        ageAtCutoff -= 1
      }
      // NZ academic year: Year 7 students are typically 11-12 years old at Jan 1
      // Year N = ageAtCutoff - 5 (to account for starting school at age 5)
      const schoolYear = ageAtCutoff - 5
      const g = groupsToUse.find(g=> g.type === 'year' && Number(g.year) === schoolYear)
      if (g) {
        return g.name
      }
    }
    
    // PRIORITY 3: Try to match age-type groups by calculated age
    if (age != null) {
      let g = groupsToUse.find(g=> g.type !== 'year' && age>=g.min && age<=g.max)
      if (g) {
        return g.name
      }
    }
    
    return null
  }

  // listen for agegroup changes or storage updates so the page refreshes
  React.useEffect(()=>{
    function refreshGroups(){
      setGroups(JSON.parse(localStorage.getItem(`agegroups:${id}`) || '[]'))
    }
    function onStorage(e){
      // refresh athletes/groups/tournament when related keys change
      if (!e || e.key === null) {
        // some browsers may emit storage events differently; just refresh if unsure
      }
      if (!e || e.key === `agegroups:${id}`) setGroups(JSON.parse(localStorage.getItem(`agegroups:${id}`) || '[]'))
      if (!e || e.key === `athletes:${id}`) setAthletes(JSON.parse(localStorage.getItem(`athletes:${id}`) || '[]'))
      // refresh tournament record if tournaments array changed
      if (!e || e.key === 'tournaments') {
        const ts = JSON.parse(localStorage.getItem('tournaments') || '[]')
        setTournamentObj(ts.find(x=>String(x.id)===String(id)) || null)
      }
    }
    function onAgeGroupsChanged(){ refreshGroups() }
    function onTournamentUpdated(){
      const ts = JSON.parse(localStorage.getItem('tournaments') || '[]')
      setTournamentObj(ts.find(x=>String(x.id)===String(id)) || null)
    }
    window.addEventListener('agegroups:changed', onAgeGroupsChanged)
    window.addEventListener('storage', onStorage)
    window.addEventListener('tournament:updated', onTournamentUpdated)
    // initial refresh
    onStorage()
    return ()=>{
      window.removeEventListener('agegroups:changed', onAgeGroupsChanged)
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('tournament:updated', onTournamentUpdated)
    }
  },[id])

  function persist(next) {
    setAthletes(next)
    localStorage.setItem(`athletes:${id}`, JSON.stringify(next))
    // clear any selections that no longer exist
    setSelected(prev => prev.filter(sid => next.find(a => a.id === sid)))
  }

  function startEditAthlete(a) {
    setEditStates(prev => ({ ...prev, [a.id]: { editing: true, ...a } }))
  }

  function cancelEditAthlete(athleteId) {
    setEditStates(prev => {
      const copy = { ...prev }
      delete copy[athleteId]
      return copy
    })
  }

  function saveEditAthlete(athleteId) {
    const st = editStates[athleteId]
    if (!st) return
    
    const normalizedEdited = normalizeSchoolYear(st.form)
    const age = calculateAge(st.dob, refDateStr)
    
    // Use manually selected group if provided (and not "Auto-assign"), otherwise auto-assign
    let finalGroup
    if (st.hasOwnProperty('group') && st.group !== null && st.group !== undefined && st.group.trim() !== '') {
      // User explicitly selected a group
      finalGroup = st.group
    } else {
      // Auto-assign based on age/year
      finalGroup = findGroup(age, st.dob, refDateStr, st.form, normalizedEdited)
    }
    
    const next = athletes.map(a => a.id === athleteId ? { 
      ...a, 
      firstname: (st.firstname||'').trim(), 
      surname: (st.surname||'').trim(), 
      name: (((st.firstname||'').trim() + ' ' + (st.surname||'').trim()).trim() || st.name), 
      gender: (st.gender||'').trim(), 
      dob: (st.dob||'').trim(), 
      house: (st.house||'').trim(), 
      points: Number(st.points) || 0, 
      form: (st.form||'').trim(), 
      schoolYearNormalized: normalizedEdited, 
      group: finalGroup 
    } : a)
    
    persist(next)
    cancelEditAthlete(athleteId)
  }

  function recalcGroups() {
    // Force refresh groups from localStorage to get latest
    const latestGroups = JSON.parse(localStorage.getItem(`agegroups:${id}`) || '[]')
    const ref = localStorage.getItem(`tournaments`) ? (() => {
      const ts = JSON.parse(localStorage.getItem('tournaments') || '[]')
      const t = ts.find(x=>String(x.id)===String(id))
      return t ? (t.date || '') : ''
    })() : ''
    
    const next = athletes.map(a => {
      const age = calculateAge(a.dob, ref)
      const normalized = a.schoolYearNormalized || normalizeSchoolYear(a.form)
      const gname = findGroup(age, a.dob, ref, a.form, normalized, latestGroups)
      return { ...a, group: gname }
    })
    persist(next)
    alert('Recalculated and saved groups for athletes')
  }

  function addAthlete(e) {
    e.preventDefault()
    const firstname = (form.firstname || '').trim()
    const surname = (form.surname || '').trim()
    const name = (firstname || surname) ? `${firstname} ${surname}`.trim() : ''
    if (!name) return alert('Name required')
    const normalized = normalizeSchoolYear(form.form)
    const age = calculateAge(form.dob, refDateStr)
    const assignedGroup = findGroup(age, form.dob, refDateStr, form.form, normalized)
    const a = {
      id: `${id}:${Date.now()}`,
      name,
      firstname,
      surname,
      gender: (form.gender || '').trim(),
      dob: (form.dob || '').trim(),
      house: (form.house || '').trim(),
      form: (form.form || '').trim(),
      schoolYearNormalized: normalized,
      group: assignedGroup,
      points: Number(form.points) || 0
    }
    const next = [a, ...athletes]
    persist(next)
    setForm({ firstname: '', surname: '', gender: '', dob: '', house: '', points: '', form: '' })
  }

  function removeAthlete(idToRemove) {
    if (!confirm('Remove athlete?')) return
    const next = athletes.filter(a => a.id !== idToRemove)
    persist(next)
  }

  function toggleSelect(idToToggle) {
    setSelected(prev => {
      if (prev.includes(idToToggle)) return prev.filter(x => x !== idToToggle)
      return [...prev, idToToggle]
    })
  }

  function toggleSelectAll() {
    if (selected.length === athletes.length) {
      setSelected([])
      return
    }
    setSelected(athletes.map(a => a.id))
  }

  function removeSelected() {
    if (selected.length === 0) return
    if (!confirm(`Remove ${selected.length} selected athlete(s)?`)) return
    const setSel = new Set(selected)
    const next = athletes.filter(a => !setSel.has(a.id))
    persist(next)
    setSelected([])
  }

  return (
    <div className="athletes-page layout-center">
      <header style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}>
        <h2>{tournament ? `Athletes — ${tournament.name}` : 'Athletes'}</h2>
        <Link to="/">Back</Link>
      </header>

      {refDateStr && (
        <div style={{marginTop:12,padding:12,background:'#f0f7ff',borderRadius:8,border:'1px solid #d0e3ff'}}>
          <strong style={{color:'#1a5490'}}>Age Reference Date: </strong>
          <span style={{color:'#333'}}>
            {new Date(refDateStr).toLocaleDateString('en-NZ', {day:'numeric',month:'numeric',year:'numeric'})}
          </span>
          <span style={{marginLeft:8,fontSize:12,color:'#666'}}>
            (Ages shown are calculated as of this date)
          </span>
          <Link to={`/tournament/${id}/age-groups`} style={{marginLeft:12,fontSize:12}}>
            Change reference date →
          </Link>
        </div>
      )}

      <section style={{marginTop:12}}>
        <h3>Add Athlete</h3>
        <form onSubmit={addAthlete} style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center'}}>
          <input placeholder="First name" value={form.firstname} onChange={(e)=>setForm({...form,firstname:e.target.value})} />
          <input placeholder="Surname" value={form.surname} onChange={(e)=>setForm({...form,surname:e.target.value})} />
          <input placeholder="Gender" value={form.gender} onChange={(e)=>setForm({...form,gender:e.target.value})} />
          <input placeholder="DOB (YYYY-MM-DD)" value={form.dob} onChange={(e)=>setForm({...form,dob:e.target.value})} />
          <input placeholder="House" value={form.house} onChange={(e)=>setForm({...form,house:e.target.value})} />
          <input placeholder="School Year Level" value={form.form} onChange={(e)=>setForm({...form,form:e.target.value})} />
          <input placeholder="Points" type="number" value={form.points} onChange={(e)=>setForm({...form,points:e.target.value})} />
          <button type="submit">Add</button>
        </form>
      </section>

      <section style={{marginTop:16}}>
        {athletes.length === 0 ? (
          <p>No athletes imported for this tournament yet.</p>
        ) : (
          <>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:16,flexWrap:'wrap',gap:12}}>
              <div style={{display:'flex',alignItems:'center',gap:8,flexWrap:'wrap'}}>
                <button onClick={toggleSelectAll} style={{marginRight:8}}>{selected.length === athletes.length ? 'Unselect all' : 'Select all'}</button>
                <button onClick={removeSelected} disabled={selected.length === 0}>Remove selected</button>
                <button onClick={recalcGroups} style={{marginLeft:12}}>Recalculate groups</button>
              </div>
              <div style={{display:'flex',alignItems:'center',gap:12}}>
                <input 
                  type="text"
                  placeholder="Search by name, house, or group..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{
                    padding:'8px 12px',
                    borderRadius:6,
                    border:'1px solid #ccc',
                    minWidth:250,
                    fontSize:14
                  }}
                />
                <div style={{fontSize:12,color:'#666'}}>{selected.length} selected</div>
              </div>
            </div>

            <table>
            <thead>
              <tr>
                <th style={{width:36}}></th>
                <th>First Name</th>
                <th>Surname</th>
                <th>Gender</th>
                <th>School Year Level</th>
                <th>DOB</th>
                <th>House</th>
                <th>Points</th>
                <th>Age</th>
                <th>Group</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {athletes.filter(a => {
                if (!searchTerm.trim()) return true
                const search = searchTerm.toLowerCase()
                const firstname = (a.firstname || '').toLowerCase()
                const surname = (a.surname || '').toLowerCase()
                const name = (a.name || '').toLowerCase()
                const house = (a.house || '').toLowerCase()
                const group = (a.group || '').toLowerCase()
                return firstname.includes(search) || 
                       surname.includes(search) || 
                       name.includes(search) || 
                       house.includes(search) || 
                       group.includes(search)
              }).map((a) => (
                <tr key={a.id}>
                  <td style={{textAlign:'center'}}>
                    <input type="checkbox" checked={selected.includes(a.id)} onChange={()=>toggleSelect(a.id)} />
                  </td>
                  {editStates[a.id] && editStates[a.id].editing ? (
                    <>
                      <td><input value={editStates[a.id].firstname || ''} onChange={(e)=>setEditStates(prev=>({...prev,[a.id]:{...prev[a.id],firstname:e.target.value}}))} placeholder="First name" style={{margin:0}} /></td>
                      <td><input value={editStates[a.id].surname || ''} onChange={(e)=>setEditStates(prev=>({...prev,[a.id]:{...prev[a.id],surname:e.target.value}}))} placeholder="Surname" style={{margin:0}} /></td>
                      <td><input value={editStates[a.id].gender || ''} onChange={(e)=>setEditStates(prev=>({...prev,[a.id]:{...prev[a.id],gender:e.target.value}}))} placeholder="Gender" style={{margin:0}} /></td>
                      <td><input value={editStates[a.id].form || ''} onChange={(e)=>setEditStates(prev=>({...prev,[a.id]:{...prev[a.id],form:e.target.value}}))} placeholder="Year" style={{margin:0}} /></td>
                      <td><input value={editStates[a.id].dob || ''} onChange={(e)=>setEditStates(prev=>({...prev,[a.id]:{...prev[a.id],dob:e.target.value}}))} placeholder="YYYY-MM-DD" style={{margin:0}} /></td>
                      <td><input value={editStates[a.id].house || ''} onChange={(e)=>setEditStates(prev=>({...prev,[a.id]:{...prev[a.id],house:e.target.value}}))} placeholder="House" style={{margin:0}} /></td>
                      <td><input type="number" value={editStates[a.id].points || 0} onChange={(e)=>setEditStates(prev=>({...prev,[a.id]:{...prev[a.id],points:e.target.value}}))} placeholder="0" style={{margin:0}} /></td>
                      <td style={{color:'var(--text-primary)'}}>{calculateAge(editStates[a.id].dob, refDateStr) || '-'}</td>
                      <td>
                        <select 
                          value={editStates[a.id].group || ''} 
                          onChange={(e)=>setEditStates(prev=>({...prev,[a.id]:{...prev[a.id],group:e.target.value}}))}
                          style={{margin:0,padding:'4px',width:'100%'}}
                        >
                          <option value="">Auto-assign</option>
                          {sortGroups(groups).map(g => (
                            <option key={g.id} value={g.name}>{g.name}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <button onClick={()=>saveEditAthlete(a.id)}>Save</button>
                        <button onClick={()=>cancelEditAthlete(a.id)}>Cancel</button>
                      </td>
                    </>
                  ) : (
                    <>
                      <td style={{color:'var(--text-primary)',fontWeight:'600'}}>{a.firstname || '-'}</td>
                      <td style={{color:'var(--text-primary)',fontWeight:'600'}}>{a.surname || '-'}</td>
                      <td style={{color:'var(--text-primary)'}}>{a.gender || '-'}</td>
                      <td style={{color:'var(--text-primary)'}}>{a.form || '-'}</td>
                      <td style={{color:'var(--text-primary)'}}>{a.dob || '-'}</td>
                      <td style={{color:'var(--text-primary)'}}>{a.house || '-'}</td>
                      <td style={{color:'var(--text-primary)',fontWeight:'600'}}>{a.points || 0}</td>
                      <td style={{color:'var(--text-primary)'}}>{calculateAge(a.dob, refDateStr) || '-'}</td>
                      <td style={{color:'var(--text-primary)'}}>{a.group || '-'}</td>
                      <td>
                        <button onClick={()=>startEditAthlete(a)}>Edit</button>
                        <button onClick={()=>removeAthlete(a.id)}>Delete</button>
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          </>
        )}
      </section>
    </div>
  )
}
