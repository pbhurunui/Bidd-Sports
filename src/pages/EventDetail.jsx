import React, { useState, useMemo, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { assignAthleteGroup, sortGroups } from '../utils/normalize'

const FIELD_EVENTS = [
  'Long Jump', 'Triple Jump', 'High Jump', 'Pole Vault',
  'Shot Put', 'Discus Throw', 'Javelin Throw', 'Hammer Throw',
  'Race Walk 20km', 'Hop Step Jump'
]

export default function EventDetail() {
  const { id, eventId } = useParams()
  const tournaments = JSON.parse(localStorage.getItem('tournaments') || '[]')
  const tournament = tournaments.find((t) => String(t.id) === String(id))
  const events = JSON.parse(localStorage.getItem(`events:${id}`) || '[]')
  const event = events.find(e => String(e.id) === String(eventId)) || {}
  const allAthletes = JSON.parse(localStorage.getItem(`athletes:${id}`) || '[]')
  const rawGroups = JSON.parse(localStorage.getItem(`agegroups:${id}`) || '[]')
  
  // FIX: Ensure all groups have IDs (repair old data)
  const groups = rawGroups.map((g, idx) => {
    if (!g.id) {
      return { ...g, id: g.name || `group-${idx}` }
    }
    return g
  })
  
  // Save repaired groups back to localStorage if any were missing IDs
  if (groups.some((g, idx) => !rawGroups[idx].id)) {
    localStorage.setItem(`agegroups:${id}`, JSON.stringify(groups))
  }
  
  const eventDate = tournament?.date || ''
  
  // Allow manual group selection instead of showing all athletes
  // Initialize with proper group ID (not name)
  const [selectedGroupId, setSelectedGroupId] = useState(() => {
    const initialId = event.groupId || (groups[0]?.id || '')
    // If somehow we got a group name instead of ID, convert it
    const matchById = groups.find(g => String(g.id) === String(initialId))
    if (matchById) return matchById.id
    // Fallback: check if it's a name and find the ID
    const matchByName = groups.find(g => g.name === initialId)
    return matchByName ? matchByName.id : (groups[0]?.id || '')
  })
  
  // Filter athletes by chosen group (either event's group or manual selection)
  const athletes = useMemo(() => {
    let filtered = allAthletes
    if (selectedGroupId && groups.length) {
      const selectedGroup = groups.find(g => String(g.id) === String(selectedGroupId))
      if (selectedGroup) {
        filtered = allAthletes.filter(a => {
          // Prefer stored group name match; fall back to recomputing membership
          if (a.group && a.group === selectedGroup.name) return true
          const recomputed = assignAthleteGroup(a, groups, eventDate)
          return recomputed === selectedGroup.name
        })
      }
    }
    return filtered
  }, [selectedGroupId, allAthletes, groups, eventDate])
  
  const key = `eventresults:${id}:${eventId}`
  const [results, setResults] = useState(() => JSON.parse(localStorage.getItem(key) || '[]'))
  
  // Records management
  const recordsKey = `records:${id}:${eventId}`
  const [records, setRecords] = useState(() => JSON.parse(localStorage.getItem(recordsKey) || '[]'))
  const [showRecordsModal, setShowRecordsModal] = useState(false)
  const [recordGroup, setRecordGroup] = useState('')
  const [recordGender, setRecordGender] = useState('Male')
  const [recordValue, setRecordValue] = useState('')
  const [recordHolder, setRecordHolder] = useState('')
  const [recordYear, setRecordYear] = useState(new Date().getFullYear().toString())
  
  // Detect if this is a field event
  const isFieldEvent = FIELD_EVENTS.some(fe => event.title && event.title.includes(fe))
  
  const [inputValues, setInputValues] = useState(() => {
    const r = JSON.parse(localStorage.getItem(key) || '[]')
    const map = {}
    r.forEach(rr => {
      if (isFieldEvent) {
        map[rr.athleteId] = rr.distance || ''
      } else {
        map[rr.athleteId] = rr.timeDisplay || (rr.timeSeconds == null ? '' : (rr.timeSeconds >= 60 ? `${Math.floor(rr.timeSeconds/60)}:${(rr.timeSeconds - Math.floor(rr.timeSeconds/60)*60).toFixed(2)}` : rr.timeSeconds.toFixed(2)))
      }
    })
    return map
  })

  function normalizeGender(g) {
    if (!g) return 'Other'
    const s = String(g).trim().toLowerCase()
    if (s === 'm' || s === 'male' || s === 'boy') return 'Male'
    if (s === 'f' || s === 'female' || s === 'girl') return 'Female'
    return 'Other'
  }

  const athletesByGender = useMemo(() => {
    return athletes.reduce((acc, a) => {
      const g = normalizeGender(a.gender)
      acc[g] = acc[g] || []
      acc[g].push(a)
      return acc
    }, {})
  }, [athletes])

  // parse time strings like "mm:ss.ms", "m:ss", "ss.ms" or plain seconds
  function parseTimeToSeconds(input) {
    if (input == null) return null
    const s = String(input).trim()
    if (s === '') return null
    // if contains ':' treat as mm:ss(.ms)
    if (s.includes(':')) {
      const parts = s.split(':').map(p => p.trim())
      if (parts.length === 2) {
        const min = Number(parts[0]) || 0
        const sec = Number(parts[1]) || 0
        return min * 60 + sec
      }
      if (parts.length === 3) {
        const hr = Number(parts[0]) || 0
        const min = Number(parts[1]) || 0
        const sec = Number(parts[2]) || 0
        return hr * 3600 + min * 60 + sec
      }
    }
    // plain number (seconds)
    const n = Number(s)
    if (!Number.isNaN(n)) return n
    // try replacing comma decimal
    const alt = Number(s.replace(',', '.'))
    if (!Number.isNaN(alt)) return alt
    return null
  }

  function addRecord(e) {
    e.preventDefault()
    console.log('addRecord called', { recordGroup, recordGender, recordValue, recordHolder })
    
    if (!recordGroup || !recordGender || !recordValue.trim() || !recordHolder.trim()) {
      console.log('Validation failed:', { 
        hasGroup: !!recordGroup, 
        hasGender: !!recordGender, 
        hasValue: !!recordValue.trim(), 
        hasHolder: !!recordHolder.trim() 
      })
      alert('Please fill in all required fields')
      return
    }
    
    const value = isFieldEvent ? parseDistanceToMeters(recordValue) : parseTimeToSeconds(recordValue)
    console.log('Parsed value:', value)
    
    if (value == null) {
      alert('Invalid record value')
      return
    }
    
    const newRecord = {
      id: Date.now(),
      groupId: recordGroup,
      gender: recordGender,
      value: value,
      holder: recordHolder,
      year: recordYear
    }
    
    console.log('Creating new record:', newRecord)
    
    const updated = [...records, newRecord]
    setRecords(updated)
    localStorage.setItem(recordsKey, JSON.stringify(updated))
    
    console.log('Record saved successfully')
    alert('Record added successfully!')
    
    // Reset form
    setRecordValue('')
    setRecordHolder('')
    setRecordYear(new Date().getFullYear().toString())
  }
  
  function deleteRecord(recordId) {
    if (!confirm('Delete this record?')) return
    const updated = records.filter(r => r.id !== recordId)
    setRecords(updated)
    localStorage.setItem(recordsKey, JSON.stringify(updated))
  }
  
  function checkRecordBreaks(groupId, gender, value) {
    const applicableRecord = records.find(r => 
      String(r.groupId) === String(groupId) && r.gender === gender
    )
    
    if (!applicableRecord) return null
    
    // For field events, higher is better; for track, lower is better
    const isRecordBroken = isFieldEvent 
      ? value > applicableRecord.value 
      : value < applicableRecord.value
    
    if (isRecordBroken) {
      return applicableRecord
    }
    return null
  }

  function saveResults() {
    // read previous saved results to compute deltas safely (only for current group)
    const prev = JSON.parse(localStorage.getItem(key) || '[]')
    const visibleIds = new Set(athletes.map(a => a.id))

    // Build quick maps
    const prevMap = {}
    prev.forEach(p => { prevMap[p.athleteId] = p })
    const currMap = {}
    results.forEach(r => { currMap[r.athleteId] = r })

    // compute new points per gender for only visible athletes
    const pointsMap = {}
    ;['Male','Female','Other'].forEach(g => {
      const list = (athletesByGender[g] || []).slice()
      const withValue = list.map(a => {
        const r = currMap[a.id] || prevMap[a.id] || null
        if (isFieldEvent) {
          return { athlete: a, value: r ? r.distance : null }
        } else {
          return { athlete: a, value: r ? r.timeSeconds : null }
        }
      }).filter(x => x.value != null)

      // sort: for field events, higher distance is better (descending); for time, lower is better (ascending)
      withValue.sort((x, y) => isFieldEvent ? y.value - x.value : x.value - y.value)

      // Standard athletics points system: 5 for 1st, 3 for 2nd, 2 for 3rd, 1 for 4th and beyond
      withValue.forEach((item, idx) => {
        let pts = 1
        if (idx === 0) pts = 5
        else if (idx === 1) pts = 3
        else if (idx === 2) pts = 2
        else pts = 1
        pointsMap[item.athlete.id] = pts
      })
      
      console.log(`Points for ${g}:`, withValue.map((item, idx) => ({
        name: item.athlete.name,
        value: item.value,
        points: idx === 0 ? 5 : idx === 1 ? 3 : idx === 2 ? 2 : 1
      })))
    })

    // Build updated entries for visible athletes, keep others as-is
    const updatedVisibleEntries = []
    const recordBreaks = [] // Track any record breaks
    
    athletes.forEach(a => {
      const base = currMap[a.id] || prevMap[a.id] || { athleteId: a.id }
      const athlete = allAthletes.find(ath => ath.id === a.id)
      const athleteGender = athlete?.gender || 'Male'
      const athleteGroup = athlete?.group || assignAthleteGroup(athlete, groups, eventDate)
      const groupObj = groups.find(g => g.name === athleteGroup)
      
      if (isFieldEvent) {
        const distance = base.distance == null ? null : Number(base.distance)
        updatedVisibleEntries.push({
          athleteId: a.id,
          distance: distance,
          distanceDisplay: base.distanceDisplay || (distance == null ? '' : formatDistanceForDisplay(distance)),
          pointsAssigned: Number(pointsMap[a.id] || 0)
        })
        
        // Check for record break
        if (distance != null && groupObj) {
          const brokenRecord = checkRecordBreaks(groupObj.id, athleteGender, distance)
          if (brokenRecord) {
            recordBreaks.push({
              athleteName: `${athlete.name} ${athlete.surname}`,
              athleteId: a.id,
              eventTitle: event.title,
              eventId: eventId,
              group: athleteGroup,
              gender: athleteGender,
              value: distance,
              oldRecord: brokenRecord.value,
              oldHolder: brokenRecord.holder,
              timestamp: Date.now()
            })
          }
        }
      } else {
        const timeSeconds = base.timeSeconds == null ? null : Number(base.timeSeconds)
        updatedVisibleEntries.push({
          athleteId: a.id,
          timeSeconds: timeSeconds,
          timeDisplay: base.timeDisplay || (timeSeconds == null ? '' : formatSecondsForDisplay(timeSeconds)),
          pointsAssigned: Number(pointsMap[a.id] || 0)
        })
        
        // Check for record break
        if (timeSeconds != null && groupObj) {
          const brokenRecord = checkRecordBreaks(groupObj.id, athleteGender, timeSeconds)
          if (brokenRecord) {
            recordBreaks.push({
              athleteName: `${athlete.name} ${athlete.surname}`,
              athleteId: a.id,
              eventTitle: event.title,
              eventId: eventId,
              group: athleteGroup,
              gender: athleteGender,
              value: timeSeconds,
              oldRecord: brokenRecord.value,
              oldHolder: brokenRecord.holder,
              timestamp: Date.now()
            })
          }
        }
      }
    })
    
    // Save record breaks
    if (recordBreaks.length > 0) {
      const allBreaksKey = `recordbreaks:${id}`
      const existingBreaks = JSON.parse(localStorage.getItem(allBreaksKey) || '[]')
      const updatedBreaks = [...existingBreaks, ...recordBreaks]
      localStorage.setItem(allBreaksKey, JSON.stringify(updatedBreaks))
    }

    // Keep non-visible entries unchanged
    const preservedEntries = prev.filter(p => !visibleIds.has(p.athleteId))
    const nextResults = [...preservedEntries, ...updatedVisibleEntries]

    // update athletes cumulative points ONLY for visible athletes
    const athletesKey = `athletes:${id}`
    const storedAthletes = JSON.parse(localStorage.getItem(athletesKey) || '[]')
    const prevPointsMap = {}
    prev.forEach(p => { if (visibleIds.has(p.athleteId)) prevPointsMap[p.athleteId] = Number(p.pointsAssigned) || 0 })

    const updatedAthletes = storedAthletes.map(a => {
      if (!visibleIds.has(a.id)) return a
      const prevP = Number(prevPointsMap[a.id] || 0)
      const newP = Number(pointsMap[a.id] || 0)
      const delta = newP - prevP
      if (delta !== 0) {
        console.log(`Updating ${a.name}: previous=${prevP}, new=${newP}, delta=${delta}, total=${(Number(a.points) || 0) + delta}`)
        return { ...a, points: (Number(a.points) || 0) + delta }
      }
      return a
    })

    // persist everything
    localStorage.setItem(athletesKey, JSON.stringify(updatedAthletes))
    localStorage.setItem(key, JSON.stringify(nextResults))
    console.log('Saved results and updated athlete points')
    console.log('Points map:', pointsMap)
    console.log('Updated athletes:', updatedAthletes.filter(a => visibleIds.has(a.id)).map(a => ({ name: a.name, points: a.points })))
    localStorage.setItem(key, JSON.stringify(nextResults))
    alert('Saved results for selected group and updated athlete points')
  }

  function parseDistanceToMeters(input) {
    if (input == null) return null
    const s = String(input).trim()
    if (s === '') return null
    const num = Number(s)
    return Number.isNaN(num) ? null : num
  }

  function updateTime(athleteId, val) {
    const next = results.slice()
    const idx = next.findIndex(r => r.athleteId === athleteId)
    
    if (isFieldEvent) {
      const distance = parseDistanceToMeters(val)
      const display = distance == null ? '' : formatDistanceForDisplay(distance)
      if (idx === -1) {
        next.push({ athleteId, distance, distanceDisplay: display })
      } else {
        next[idx].distance = distance
        next[idx].distanceDisplay = display
      }
      setResults(next)
      setInputValues(prev => ({ ...prev, [athleteId]: display }))
    } else {
      const secs = parseTimeToSeconds(val)
      const display = secs == null ? '' : formatSecondsForDisplay(secs)
      if (idx === -1) {
        next.push({ athleteId, timeSeconds: secs, timeDisplay: display })
      } else {
        next[idx].timeSeconds = secs
        next[idx].timeDisplay = display
      }
      setResults(next)
      setInputValues(prev => ({ ...prev, [athleteId]: display }))
    }
  }

  function formatSecondsForDisplay(s) {
    if (s == null || Number.isNaN(s)) return ''
    const total = Number(s)
    const m = Math.floor(total / 60)
    const sec = (total - m * 60).toFixed(2)
    return `${String(m).padStart(2,'0')}:${sec}`
  }

  function formatSeconds(s) {
    if (s == null || Number.isNaN(s)) return '-'
    // show mm:ss.ms if >=60
    const total = Number(s)
    if (total >= 60) {
      const m = Math.floor(total / 60)
      const sec = (total - m * 60).toFixed(2)
      return `${m}:${sec}`
    }
    return Number(total).toFixed(2)
  }

  function formatDistanceForDisplay(d) {
    if (d == null || Number.isNaN(d)) return ''
    return `${Number(d).toFixed(2)} m`
  }

  function formatDistance(d) {
    if (d == null || Number.isNaN(d)) return '-'
    return `${Number(d).toFixed(2)} m`
  }

  return (
    <div className="event-detail-page layout-center">
      <header style={{marginBottom:24}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:12}}>
          <h2 style={{margin:0}}>{event.title || 'Event'}</h2>
          <Link to={`/tournament/${id}/events`}>
            <button className="btn-secondary">← Back to Events</button>
          </Link>
        </div>
        <div style={{fontSize:14,color:'var(--text-secondary)'}}>
          {tournament?.name}
        </div>
      </header>

      {/* Records Management Section */}
      <section style={{marginTop:12,marginBottom:24}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:12}}>
          <h3 style={{margin:0}}>Event Records</h3>
          <button onClick={() => setShowRecordsModal(!showRecordsModal)} className="btn-secondary">
            {showRecordsModal ? 'Hide Records' : 'Show Records'}
          </button>
        </div>
        
        {showRecordsModal && (
          <div style={{padding:20,background:'var(--bg-secondary)',borderRadius:12}}>
            <form onSubmit={addRecord} style={{marginBottom:20,padding:16,background:'white',borderRadius:8}}>
              <h4 style={{marginTop:0}}>Add New Record</h4>
              <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit, minmax(150px, 1fr))',gap:12}}>
                <label style={{display:'flex',flexDirection:'column',fontSize:12}}>
                  Group
                  <select value={recordGroup} onChange={(e)=>setRecordGroup(e.target.value)} required style={{padding:8,borderRadius:6}}>
                    <option value="">Select group...</option>
                    {sortGroups(groups).map(g => (
                      <option key={g.id} value={g.id}>{g.name}</option>
                    ))}
                  </select>
                </label>
                
                <label style={{display:'flex',flexDirection:'column',fontSize:12}}>
                  Gender
                  <select value={recordGender} onChange={(e)=>setRecordGender(e.target.value)} required style={{padding:8,borderRadius:6}}>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </label>
                
                <label style={{display:'flex',flexDirection:'column',fontSize:12}}>
                  {isFieldEvent ? 'Distance (m)' : 'Time (mm:ss.ss)'}
                  <input 
                    value={recordValue} 
                    onChange={(e)=>setRecordValue(e.target.value)} 
                    placeholder={isFieldEvent ? '5.25' : '01:25.50'}
                    required 
                    style={{padding:8,borderRadius:6}}
                  />
                </label>
                
                <label style={{display:'flex',flexDirection:'column',fontSize:12}}>
                  Record Holder
                  <input 
                    value={recordHolder} 
                    onChange={(e)=>setRecordHolder(e.target.value)} 
                    placeholder="Name"
                    required 
                    style={{padding:8,borderRadius:6}}
                  />
                </label>
                
                <label style={{display:'flex',flexDirection:'column',fontSize:12}}>
                  Year Set
                  <input 
                    value={recordYear} 
                    onChange={(e)=>setRecordYear(e.target.value)} 
                    type="number"
                    required 
                    style={{padding:8,borderRadius:6}}
                  />
                </label>
              </div>
              <button type="submit" style={{marginTop:12}} className="btn-primary">Add Record</button>
            </form>
            
            <div>
              <h4>Current Records</h4>
              {records.length === 0 ? (
                <p style={{color:'var(--text-secondary)'}}>No records set yet</p>
              ) : (
                <table style={{width:'100%',background:'white',borderRadius:8}}>
                  <thead>
                    <tr>
                      <th>Group</th>
                      <th>Gender</th>
                      <th>{isFieldEvent ? 'Distance' : 'Time'}</th>
                      <th>Holder</th>
                      <th>Year</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map(rec => {
                      const group = groups.find(g => String(g.id) === String(rec.groupId))
                      return (
                        <tr key={rec.id}>
                          <td>{group?.name || 'Unknown'}</td>
                          <td>{rec.gender}</td>
                          <td>{isFieldEvent ? formatDistance(rec.value) : formatSeconds(rec.value)}</td>
                          <td>{rec.holder}</td>
                          <td>{rec.year}</td>
                          <td>
                            <button onClick={() => deleteRecord(rec.id)} style={{padding:'4px 8px',background:'#dc3545',color:'white',border:'none',borderRadius:4,cursor:'pointer',fontSize:12}}>
                              Delete
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </section>

      <section style={{marginTop:12}}>
        <h3>Select Group & Enter Results</h3>
        {groups.length === 0 ? (
          <div style={{
            textAlign:'center',
            padding:40,
            background:'var(--bg-secondary)',
            borderRadius:12,
            border:'2px dashed var(--border)'
          }}>
            <div style={{fontSize:48,marginBottom:12}}>⚠️</div>
            <p style={{color:'var(--text-secondary)',margin:0}}>
              No age groups defined. <Link to={`/tournament/${id}/age-groups`}>Create groups</Link> first.
            </p>
          </div>
        ) : (
          <>
            <div style={{margin:'12px 0',display:'flex',gap:12,alignItems:'flex-end',flexWrap:'wrap'}}>
              <label style={{display:'flex',flexDirection:'column',fontSize:12,fontWeight:600,color:'#333'}}>
                Group
                <select value={selectedGroupId} onChange={(e)=>setSelectedGroupId(e.target.value)} style={{padding:'8px 12px',borderRadius:8,border:'1px solid var(--border)',minWidth:180}}>
                  {sortGroups(groups).map(g => (
                    <option key={g.id} value={g.id}>{g.name}</option>
                  ))}
                </select>
              </label>
              <div style={{fontSize:12,color:'#555',minWidth:200}}>
                Athletes matched: <strong>{athletes.length}</strong>
              </div>
              <div style={{fontSize:11,color:'#888'}}>Only athletes in the selected group will be scored.</div>
            </div>
            {selectedGroupId && athletes.length === 0 && (
              <p>No athletes found in this group.</p>
            )}
            {athletes.length > 0 && (
              <>
                {['Male','Female','Other'].map(g => (
              <div key={g} style={{marginBottom:16}}>
                <h4>{g}</h4>
                {!(athletesByGender[g] && athletesByGender[g].length) ? (
                  <p>No {g.toLowerCase()} athletes.</p>
                ) : (
                  // build a sorted list by time (ascending) or distance (descending for field events), showing place
                  (() => {
                    const list = (athletesByGender[g] || []).slice()
                    const withValue = list.map(a => {
                      const r = results.find(rr => rr.athleteId === a.id)
                      if (isFieldEvent) {
                        return { athlete: a, value: r ? r.distance : null, display: r ? r.distanceDisplay : null }
                      } else {
                        return { athlete: a, value: r ? r.timeSeconds : null, display: r ? r.timeDisplay : null }
                      }
                    })
                    // sort: nulls go last. for field events, higher is better (descending); for time, lower is better (ascending)
                    withValue.sort((x, y) => {
                      if (x.value == null && y.value == null) return 0
                      if (x.value == null) return 1
                      if (y.value == null) return -1
                      return isFieldEvent ? y.value - x.value : x.value - y.value
                    })
                    const columnHeader = isFieldEvent ? 'Distance (m)' : 'Time'
                    const inputPlaceholder = isFieldEvent ? '5.25' : 'mm:ss.ss'
                    return (
                      <table>
                        <thead>
                          <tr><th>Place</th><th>Name</th><th>House</th><th>{columnHeader}</th></tr>
                        </thead>
                        <tbody>
                          {withValue.map((item, idx) => (
                            <tr key={item.athlete.id}>
                              <td>{item.value == null ? '-' : idx + 1}</td>
                              <td>{item.athlete.name} {item.athlete.surname}</td>
                              <td>{item.athlete.house}</td>
                                <td>
                                  <input 
                                    placeholder={inputPlaceholder}
                                    value={inputValues[item.athlete.id] || item.display || ''} 
                                    onChange={(e)=>setInputValues(prev=>({...prev,[item.athlete.id]:e.target.value}))} 
                                    onBlur={(e) => updateTime(item.athlete.id, e.target.value)} 
                                  />
                                  <div style={{fontSize:11,color:'#666'}}>
                                    {item.value == null ? '' : (isFieldEvent ? formatDistance(item.value) : formatSeconds(item.value))}
                                  </div>
                                </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )
                  })()
                )}
              </div>
            ))}
            <div style={{marginTop:24}}>
              <button onClick={saveResults} className="btn-primary">Save Results</button>
            </div>
          </>
        )}
      </>
    )}
      </section>
    </div>
  )
}
