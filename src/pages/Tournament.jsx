import React, { useState } from 'react'
import Papa from 'papaparse'
import { normalizeSchoolYear, sortGroups, assignAthleteGroup } from '../utils/normalize'
import { getTournamentTypes, createDefaultEvents, getTemplateEvents } from '../utils/tournamentTemplates'
import { Link } from 'react-router-dom'

const logoSrc = '/bidd-sports.png'

const FIELD_EVENTS = [
  'Long Jump', 'Triple Jump', 'High Jump', 'Pole Vault',
  'Shot Put', 'Discus Throw', 'Javelin Throw', 'Hammer Throw',
  'Race Walk 20km', 'Hop Step Jump'
]

export default function Tournament() {
  const [step, setStep] = useState(0) // 0: list, 1: create type, 2: groups, 3: events, 4: csv, 5: roundrobin-signup
  const [name, setName] = useState('')
  const [selectedType, setSelectedType] = useState('athletics')
  const [selectedGroups, setSelectedGroups] = useState([])
  const [selectedEvents, setSelectedEvents] = useState([])
  const [csvAthletes, setCSVAthletes] = useState([])
  const [referenceDate, setReferenceDate] = useState('')
  const [customGroupName, setCustomGroupName] = useState('')
  const [customGroupMin, setCustomGroupMin] = useState('')
  const [customGroupMax, setCustomGroupMax] = useState('')
  const [customGroupYear, setCustomGroupYear] = useState('')
  const [customEventName, setCustomEventName] = useState('')
  const [tournamentsState, setTournamentsState] = useState(() => JSON.parse(localStorage.getItem('tournaments') || '[]'))
  const [editingId, setEditingId] = useState(null)
  const [editingName, setEditingName] = useState('')
  const [editingDate, setEditingDate] = useState('')
  const [editingTab, setEditingTab] = useState('info') // info, events, groups, athletes
  const [editingEvents, setEditingEvents] = useState([])
  const [editingGroups, setEditingGroups] = useState([])
  const [editingNewEventName, setEditingNewEventName] = useState('')
  const [editingNewGroupName, setEditingNewGroupName] = useState('')
  const [editingNewGroupMin, setEditingNewGroupMin] = useState('')
  const [editingNewGroupMax, setEditingNewGroupMax] = useState('')
  const [editingNewGroupYear, setEditingNewGroupYear] = useState('')
  const [editingNewAthleteFirstname, setEditingNewAthleteFirstname] = useState('')
  const [editingNewAthleteSurname, setEditingNewAthleteSurname] = useState('')
  const [editingNewAthleteGender, setEditingNewAthleteGender] = useState('')
  const [editingNewAthleteDOB, setEditingNewAthleteDOB] = useState('')
  const [editingNewAthleteHouse, setEditingNewAthleteHouse] = useState('')
  const [editingAthletes, setEditingAthletes] = useState([])
  const [editingCSVAthletes, setEditingCSVAthletes] = useState([])
  const [createdTournamentId, setCreatedTournamentId] = useState(null)

  // Round Robin signup form state
  const [roundRobinAthletes, setRoundRobinAthletes] = useState([])
  const [roundRobinEmail, setRoundRobinEmail] = useState('')
  const [roundRobinName, setRoundRobinName] = useState('')
  const [roundRobinSport, setRoundRobinSport] = useState('football')

  const ageGroupTemplates = {
    primary: [
      { name: 'Year 1', type: 'year', year: 1 },
      { name: 'Year 2', type: 'year', year: 2 },
      { name: 'Year 3', type: 'year', year: 3 },
      { name: 'Year 4', type: 'year', year: 4 },
      { name: 'Year 5', type: 'year', year: 5 },
      { name: 'Year 6', type: 'year', year: 6 },
      { name: 'Year 7', type: 'year', year: 7 },
      { name: 'Year 8', type: 'year', year: 8 },
    ],
    secondary: [
      { name: 'Year 9', type: 'year', year: 9 },
      { name: 'Year 10', type: 'year', year: 10 },
      { name: 'Year 11', type: 'year', year: 11 },
      { name: 'Year 12', type: 'year', year: 12 },
      { name: 'Year 13', type: 'year', year: 13 },
    ],
    ageRanges: [
      { name: 'U12', type: 'age', min: 0, max: 12 },
      { name: 'U14', type: 'age', min: 0, max: 14 },
      { name: 'U16', type: 'age', min: 0, max: 16 },
      { name: 'U18', type: 'age', min: 0, max: 18 },
    ]
  }

  React.useEffect(() => {
    function onUpdated() {
      setTournamentsState(JSON.parse(localStorage.getItem('tournaments') || '[]'))
    }
    window.addEventListener('tournament:updated', onUpdated)
    window.addEventListener('storage', onUpdated)
    return () => {
      window.removeEventListener('tournament:updated', onUpdated)
      window.removeEventListener('storage', onUpdated)
    }
  }, [])

  function selectTemplateGroup(g) {
    if (selectedGroups.find(sg => sg.name === g.name)) {
      setSelectedGroups(selectedGroups.filter(sg => sg.name !== g.name))
    } else {
      setSelectedGroups([...selectedGroups, g])
    }
  }

  function addCustomGroup() {
    if (!customGroupName.trim()) return
    let newGroup
    if (customGroupMin !== '' && customGroupMax !== '') {
      newGroup = {
        id: Date.now(),
        name: customGroupName.trim(),
        type: 'age',
        min: Math.min(Number(customGroupMin), Number(customGroupMax)),
        max: Math.max(Number(customGroupMin), Number(customGroupMax))
      }
    } else if (customGroupYear !== '') {
      newGroup = {
        id: Date.now(),
        name: customGroupName.trim(),
        type: 'year',
        year: Number(customGroupYear)
      }
    } else {
      return alert('Please fill in either age range (min/max) or year level')
    }
    setSelectedGroups([...selectedGroups, newGroup])
    setCustomGroupName('')
    setCustomGroupMin('')
    setCustomGroupMax('')
    setCustomGroupYear('')
  }

  function removeGroup(groupId) {
    setSelectedGroups(selectedGroups.filter(g => g.id !== groupId))
  }

  function selectTemplateEvent(eventName) {
    if (selectedEvents.includes(eventName)) {
      setSelectedEvents(selectedEvents.filter(e => e !== eventName))
    } else {
      setSelectedEvents([...selectedEvents, eventName])
    }
  }

  function addCustomEvent() {
    if (customEventName.trim() && !selectedEvents.includes(customEventName.trim())) {
      setSelectedEvents([...selectedEvents, customEventName.trim()])
      setCustomEventName('')
    }
  }

  function removeEvent(eventName) {
    setSelectedEvents(selectedEvents.filter(e => e !== eventName))
  }

  function handleCSVUpload(files) {
    if (!files[0]) return
    Papa.parse(files[0], {
      header: true,
      complete: (results) => {
        const newAthletes = results.data
          .filter(row => Object.values(row).some(v => v))
          .map((row, idx) => {
            // Helper function to find case-insensitive column value
            const findColumnValue = (row, ...possibleNames) => {
              const lowerKeys = Object.keys(row).map(k => k.toLowerCase())
              const lowerPossibles = possibleNames.map(n => n.toLowerCase())
              for (const possible of lowerPossibles) {
                const keyIdx = lowerKeys.indexOf(possible)
                if (keyIdx >= 0 && row[Object.keys(row)[keyIdx]]) {
                  return row[Object.keys(row)[keyIdx]]
                }
              }
              return ''
            }
            
            return {
              id: `temp:${Date.now()}:${idx}`,
              name: findColumnValue(row, 'name', 'first name', 'firstname', 'surname', 'last name', 'lastname') || '',
              firstname: findColumnValue(row, 'first name', 'firstname') || '',
              surname: findColumnValue(row, 'surname', 'last name', 'lastname') || '',
              dob: findColumnValue(row, 'dob', 'date of birth', 'dateofbirth') || '',
              gender: findColumnValue(row, 'gender', 'sex') || '',
              house: findColumnValue(row, 'house') || '',
              form: findColumnValue(row, 'year', 'form', 'school year', 'level') || '',
              group: normalizeSchoolYear(findColumnValue(row, 'year', 'form', 'school year', 'level') || '')
            }
          })
        setCSVAthletes(prev => [...prev, ...newAthletes])
      }
    })
  }

  function createTournament() {
    if (!name.trim()) return alert('Please enter tournament name')
    
    const saved = {
      id: Date.now(),
      name: name.trim(),
      type: selectedType,
      createdAt: new Date().toISOString(),
      date: referenceDate || new Date().toISOString().split('T')[0]
    }
    const existing = JSON.parse(localStorage.getItem('tournaments') || '[]')
    existing.unshift(saved)
    localStorage.setItem('tournaments', JSON.stringify(existing))

    // Save events
    if (selectedEvents.length > 0) {
      const events = selectedEvents.map((eventName, idx) => ({
        id: Date.now() + idx,
        title: eventName,
        createdAt: new Date().toISOString(),
        groupId: null
      }))
      localStorage.setItem(`events:${saved.id}`, JSON.stringify(events))
    }

    // Save groups
    if (selectedGroups.length > 0) {
      localStorage.setItem(`agegroups:${saved.id}`, JSON.stringify(selectedGroups))
    }

    // Save athletes
    if (csvAthletes.length > 0 || (selectedType === 'roundrobin' && roundRobinAthletes.length > 0)) {
      const athletesToSave = [...csvAthletes, ...roundRobinAthletes].map((a, idx) => {
        // Ensure name is populated from firstname/surname if not already set
        const finalName = a.name || `${(a.firstname || '')} ${(a.surname || '')}`.trim() || '(No name)'
        const normalizedYear = a.schoolYearNormalized !== undefined ? a.schoolYearNormalized : normalizeSchoolYear(a.form)
        return {
          ...a,
          name: finalName,
          id: `${saved.id}:${Date.now()}:${idx}`,
          schoolYearNormalized: normalizedYear,
          group: assignAthleteGroup({ ...a, name: finalName, schoolYearNormalized: normalizedYear }, selectedGroups, saved.date)
        }
      })
      localStorage.setItem(`athletes:${saved.id}`, JSON.stringify(athletesToSave))

      // If Round Robin, generate matches
      if (selectedType === 'roundrobin') {
        generateRoundRobinMatches(saved.id, athletesToSave)
      }
    }

    window.dispatchEvent(new CustomEvent('tournament:updated'))
    setCreatedTournamentId(saved.id)
    
    // If Round Robin, show the sign-up link, otherwise reset
    if (selectedType === 'roundrobin') {
      // Keep on step 5 to show the link
    } else {
      resetForm()
      setStep(0)
    }
  }

  function generateRoundRobinMatches(tournamentId, athletes) {
    const matches = []
    const standings = {}
    
    // Initialize standings
    athletes.forEach(a => {
      standings[a.id] = { ...a, wins: 0, losses: 0, draws: 0, points: 0 }
    })

    // Generate round-robin matches (each athlete plays each other once)
    for (let i = 0; i < athletes.length; i++) {
      for (let j = i + 1; j < athletes.length; j++) {
        matches.push({
          id: Date.now() + matches.length,
          athlete1Id: athletes[i].id,
          athlete1: athletes[i].name,
          athlete2Id: athletes[j].id,
          athlete2: athletes[j].name,
          result: null, // Will be updated with scores
          round: Math.ceil((i + j + 1) / Math.floor(athletes.length / 2))
        })
      }
    }

    localStorage.setItem(`roundrobin:${tournamentId}:matches`, JSON.stringify(matches))
    localStorage.setItem(`roundrobin:${tournamentId}:standings`, JSON.stringify(standings))
  }

  function resetForm() {
    setName('')
    setSelectedType('athletics')
    setSelectedGroups([])
    setSelectedEvents([])
    setCSVAthletes([])
    setReferenceDate('')
    setRoundRobinAthletes([])
    setRoundRobinEmail('')
    setRoundRobinName('')
    setRoundRobinSport('football')
  }

  function deleteTournament(id) {
    if (!confirm('Delete this tournament?')) return
    const updated = tournamentsState.filter(t => t.id !== id)
    localStorage.setItem('tournaments', JSON.stringify(updated))
    setTournamentsState(updated)
  }

  function startEditing(tournament) {
    setEditingId(tournament.id)
    setEditingName(tournament.name)
    setEditingDate(tournament.date || '')
    setEditingTab('info')
    
    // Load existing events, groups, athletes
    const events = JSON.parse(localStorage.getItem(`events:${tournament.id}`) || '[]')
    const groups = JSON.parse(localStorage.getItem(`agegroups:${tournament.id}`) || '[]')
    const athletes = JSON.parse(localStorage.getItem(`athletes:${tournament.id}`) || '[]')
    
    setEditingEvents(events)
    setEditingGroups(groups)
    setEditingAthletes(athletes)
    setEditingCSVAthletes([])
    
    // Clear new item forms
    setEditingNewEventName('')
    setEditingNewGroupName('')
    setEditingNewGroupMin('')
    setEditingNewGroupMax('')
    setEditingNewGroupYear('')
    setEditingNewAthleteFirstname('')
    setEditingNewAthleteSurname('')
    setEditingNewAthleteGender('')
    setEditingNewAthleteDOB('')
    setEditingNewAthleteHouse('')
  }

  function saveEditing() {
    if (!editingName.trim()) return
    const updated = tournamentsState.map(t =>
      t.id === editingId ? { ...t, name: editingName.trim(), date: editingDate } : t
    )
    localStorage.setItem('tournaments', JSON.stringify(updated))
    
    // Save events
    localStorage.setItem(`events:${editingId}`, JSON.stringify(editingEvents))
    
    // Save groups
    localStorage.setItem(`agegroups:${editingId}`, JSON.stringify(editingGroups))
    
    // Save athletes with automatic group assignment
    const athletesWithGroups = editingAthletes.map(a => ({
      ...a,
      schoolYearNormalized: a.schoolYearNormalized !== undefined ? a.schoolYearNormalized : normalizeSchoolYear(a.form),
      group: assignAthleteGroup(a, editingGroups, editingDate)
    }))
    localStorage.setItem(`athletes:${editingId}`, JSON.stringify(athletesWithGroups))
    
    setTournamentsState(updated)
    window.dispatchEvent(new Event('tournament:updated'))
    window.dispatchEvent(new Event('storage'))
    setEditingId(null)
    setEditingTab('info')
  }

  // Edit mode helper functions
  function addEditingEvent() {
    if (!editingNewEventName.trim()) return
    if (editingEvents.find(e => e.title === editingNewEventName.trim())) {
      alert('Event already exists')
      return
    }
    const newEvent = {
      id: Date.now(),
      title: editingNewEventName.trim(),
      createdAt: new Date().toISOString(),
      groupId: null
    }
    setEditingEvents([...editingEvents, newEvent])
    setEditingNewEventName('')
  }

  function removeEditingEvent(eventId) {
    setEditingEvents(editingEvents.filter(e => e.id !== eventId))
  }

  function addEditingGroup() {
    if (!editingNewGroupName.trim()) return
    let newGroup
    if (editingNewGroupMin !== '' && editingNewGroupMax !== '') {
      newGroup = {
        id: Date.now(),
        name: editingNewGroupName.trim(),
        type: 'age',
        min: Math.min(Number(editingNewGroupMin), Number(editingNewGroupMax)),
        max: Math.max(Number(editingNewGroupMin), Number(editingNewGroupMax))
      }
    } else if (editingNewGroupYear !== '') {
      newGroup = {
        id: Date.now(),
        name: editingNewGroupName.trim(),
        type: 'year',
        year: Number(editingNewGroupYear)
      }
    } else {
      alert('Please fill in either age range (min/max) or year level')
      return
    }
    if (editingGroups.find(g => g.name === newGroup.name)) {
      alert('Group already exists')
      return
    }
    setEditingGroups([...editingGroups, newGroup])
    setEditingNewGroupName('')
    setEditingNewGroupMin('')
    setEditingNewGroupMax('')
    setEditingNewGroupYear('')
  }

  function removeEditingGroup(groupId) {
    setEditingGroups(editingGroups.filter(g => g.id !== groupId))
  }

  function addEditingAthlete() {
    const firstname = (editingNewAthleteFirstname || '').trim()
    const surname = (editingNewAthleteSurname || '').trim()
    const name = (firstname || surname) ? `${firstname} ${surname}`.trim() : ''
    if (!name) {
      alert('Please enter a name')
      return
    }
    
    const newAthlete = {
      id: `${editingId}:${Date.now()}`,
      name,
      firstname,
      surname,
      gender: editingNewAthleteGender.trim(),
      dob: editingNewAthleteDOB.trim(),
      house: editingNewAthleteHouse.trim(),
      form: '',
      schoolYearNormalized: null,
      points: 0
    }
    setEditingAthletes([...editingAthletes, newAthlete])
    
    setEditingNewAthleteFirstname('')
    setEditingNewAthleteSurname('')
    setEditingNewAthleteGender('')
    setEditingNewAthleteDOB('')
    setEditingNewAthleteHouse('')
  }

  function removeEditingAthlete(athleteId) {
    setEditingAthletes(editingAthletes.filter(a => a.id !== athleteId))
  }

  function handleEditingCSVUpload(files) {
    if (!files[0]) return
    Papa.parse(files[0], {
      header: true,
      complete: (results) => {
        const findColumnValue = (row, ...possibleNames) => {
          const lowerKeys = Object.keys(row).map(k => k.toLowerCase())
          const lowerPossibles = possibleNames.map(n => n.toLowerCase())
          for (const possible of lowerPossibles) {
            const keyIdx = lowerKeys.indexOf(possible)
            if (keyIdx >= 0 && row[Object.keys(row)[keyIdx]]) {
              return row[Object.keys(row)[keyIdx]]
            }
          }
          return ''
        }
        
        const newAthletes = results.data
          .filter(row => Object.values(row).some(v => v))
          .map((row, idx) => {
            const firstname = findColumnValue(row, 'first name', 'firstname') || ''
            const surname = findColumnValue(row, 'surname', 'last name', 'lastname') || ''
            const name = findColumnValue(row, 'name', 'full name') || `${firstname} ${surname}`.trim() || ''
            
            return {
              id: `${editingId}:${Date.now()}:${idx}`,
              name: name || `${firstname} ${surname}`.trim() || '(No name)',
              firstname: firstname,
              surname: surname,
              dob: findColumnValue(row, 'dob', 'date of birth', 'dateofbirth') || '',
              gender: findColumnValue(row, 'gender', 'sex') || '',
              house: findColumnValue(row, 'house') || '',
              form: findColumnValue(row, 'year', 'form', 'school year', 'level') || '',
              schoolYearNormalized: null,
              points: 0
            }
          })
        setEditingCSVAthletes(newAthletes)
      }
    })
  }

  function confirmEditingCSVImport() {
    if (editingCSVAthletes.length === 0) return
    
    // Merge CSV athletes with existing athletes
    const merged = [...editingAthletes, ...editingCSVAthletes].map((a, idx) => ({
      ...a,
      id: `${editingId}:${Date.now()}:${idx}`
    }))
    
    setEditingAthletes(merged)
    setEditingCSVAthletes([])
    alert(`Successfully imported ${editingCSVAthletes.length} athletes!`)
  }

  function cancelEditingCSVImport() {
    setEditingCSVAthletes([])
  }

  function addRoundRobinAthlete() {
    if (!roundRobinName.trim() || !roundRobinEmail.trim()) return
    setRoundRobinAthletes([...roundRobinAthletes, {
      id: `rr:${Date.now()}`,
      name: roundRobinName,
      email: roundRobinEmail,
      sport: roundRobinSport,
      gender: 'Other'
    }])
    setRoundRobinName('')
    setRoundRobinEmail('')
  }

  function removeRoundRobinAthlete(id) {
    setRoundRobinAthletes(roundRobinAthletes.filter(a => a.id !== id))
  }

  function getStepperStatus(currentStep) {
    return currentStep >= step ? 'active' : 'completed'
  }

  // Step 0: Tournament List
  if (step === 0) {
    return (
      <div className="tournament-container">
        <header className="page-header" style={{marginBottom: '40px'}}>
          <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px', marginBottom: '16px'}}>
            <img src={logoSrc} alt="Logo" style={{width: '48px', height: '48px', borderRadius: '8px'}} />
            <h1 style={{margin: 0}}>🏆 Tournaments</h1>
          </div>
          <p>Manage and create sports tournaments</p>
        </header>

        <button 
          onClick={() => {
            resetForm()
            setStep(1)
          }}
          className="btn-primary btn-lg"
          style={{marginBottom: '32px'}}
        >
          + New Tournament
        </button>

        {tournamentsState.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <h3>No tournaments yet</h3>
            <p>Create your first tournament to get started</p>
          </div>
        ) : (
          <div className="tournament-grid">
            {tournamentsState.map(tournament => (
              <div key={tournament.id} className="tournament-card">
                {editingId === tournament.id ? (
                  <div className="tournament-edit">
                    <div style={{marginBottom: '16px'}}>
                      <h3 style={{margin: '0 0 16px 0'}}>Edit Tournament</h3>
                      <div style={{display: 'flex', gap: '8px', borderBottom: '2px solid var(--border)', marginBottom: '16px', flexWrap: 'wrap'}}>
                        <button
                          onClick={() => setEditingTab('info')}
                          style={{
                            padding: '12px 16px',
                            border: 'none',
                            background: editingTab === 'info' ? 'var(--primary)' : 'transparent',
                            color: editingTab === 'info' ? 'white' : 'var(--text-secondary)',
                            cursor: 'pointer',
                            fontWeight: '600',
                            borderBottom: editingTab === 'info' ? '3px solid var(--primary)' : 'none'
                          }}
                        >
                          ℹ️ Info
                        </button>
                        <button
                          onClick={() => setEditingTab('events')}
                          style={{
                            padding: '12px 16px',
                            border: 'none',
                            background: editingTab === 'events' ? 'var(--primary)' : 'transparent',
                            color: editingTab === 'events' ? 'white' : 'var(--text-secondary)',
                            cursor: 'pointer',
                            fontWeight: '600',
                            borderBottom: editingTab === 'events' ? '3px solid var(--primary)' : 'none'
                          }}
                        >
                          🏃 Events
                        </button>
                        <button
                          onClick={() => setEditingTab('groups')}
                          style={{
                            padding: '12px 16px',
                            border: 'none',
                            background: editingTab === 'groups' ? 'var(--primary)' : 'transparent',
                            color: editingTab === 'groups' ? 'white' : 'var(--text-secondary)',
                            cursor: 'pointer',
                            fontWeight: '600',
                            borderBottom: editingTab === 'groups' ? '3px solid var(--primary)' : 'none'
                          }}
                        >
                          👥 Groups
                        </button>
                        <button
                          onClick={() => setEditingTab('athletes')}
                          style={{
                            padding: '12px 16px',
                            border: 'none',
                            background: editingTab === 'athletes' ? 'var(--primary)' : 'transparent',
                            color: editingTab === 'athletes' ? 'white' : 'var(--text-secondary)',
                            cursor: 'pointer',
                            fontWeight: '600',
                            borderBottom: editingTab === 'athletes' ? '3px solid var(--primary)' : 'none'
                          }}
                        >
                          🏅 Athletes
                        </button>
                      </div>
                    </div>

                    {/* Info Tab */}
                    {editingTab === 'info' && (
                      <div>
                        <input
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          placeholder="Tournament name"
                          className="input-field"
                          style={{marginBottom: '12px'}}
                        />
                        <input
                          type="date"
                          value={editingDate}
                          onChange={(e) => setEditingDate(e.target.value)}
                          className="input-field"
                          style={{marginBottom: '16px'}}
                        />
                      </div>
                    )}

                    {/* Events Tab */}
                    {editingTab === 'events' && (
                      <div>
                        <div style={{marginBottom: '16px'}}>
                          <h4 style={{margin: '0 0 12px 0'}}>Add Event</h4>
                          <div style={{display: 'flex', gap: '8px'}}>
                            <input
                              value={editingNewEventName}
                              onChange={(e) => setEditingNewEventName(e.target.value)}
                              placeholder="Event name"
                              className="input-field"
                              style={{flex: 1}}
                            />
                            <button onClick={addEditingEvent} className="btn-primary">Add</button>
                          </div>
                        </div>
                        <div>
                          <h4 style={{margin: '0 0 12px 0'}}>Events ({editingEvents.length})</h4>
                          <div style={{maxHeight: '300px', overflowY: 'auto', background: 'var(--bg-secondary)', padding: '12px', borderRadius: '8px'}}>
                            {editingEvents.length === 0 ? (
                              <p style={{color: 'var(--text-secondary)', margin: 0}}>No events yet</p>
                            ) : (
                              editingEvents.map(event => (
                                <div key={event.id} style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)', color: 'var(--text-primary)'}}>
                                  <span>{event.title}</span>
                                  <button onClick={() => removeEditingEvent(event.id)} style={{padding: '4px 8px', background: '#ff5252', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px'}}>Remove</button>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Groups Tab */}
                    {editingTab === 'groups' && (
                      <div>
                        <div style={{marginBottom: '16px'}}>
                          <h4 style={{margin: '0 0 12px 0'}}>Add Group</h4>
                          <input
                            value={editingNewGroupName}
                            onChange={(e) => setEditingNewGroupName(e.target.value)}
                            placeholder="Group name"
                            className="input-field"
                            style={{marginBottom: '8px'}}
                          />
                          <div style={{display: 'flex', gap: '8px', marginBottom: '8px'}}>
                            <input
                              type="number"
                              value={editingNewGroupMin}
                              onChange={(e) => setEditingNewGroupMin(e.target.value)}
                              placeholder="Min age"
                              className="input-field"
                              style={{flex: 1}}
                            />
                            <input
                              type="number"
                              value={editingNewGroupMax}
                              onChange={(e) => setEditingNewGroupMax(e.target.value)}
                              placeholder="Max age"
                              className="input-field"
                              style={{flex: 1}}
                            />
                          </div>
                          <p style={{fontSize: '12px', color: 'var(--text-secondary)', margin: '0 0 8px 0'}}>OR</p>
                          <div style={{display: 'flex', gap: '8px'}}>
                            <input
                              type="number"
                              value={editingNewGroupYear}
                              onChange={(e) => setEditingNewGroupYear(e.target.value)}
                              placeholder="Year level (1-13)"
                              className="input-field"
                              style={{flex: 1}}
                            />
                            <button onClick={addEditingGroup} className="btn-primary">Add</button>
                          </div>
                        </div>
                        <div>
                          <h4 style={{margin: '0 0 12px 0'}}>Groups ({editingGroups.length})</h4>
                          <div style={{maxHeight: '300px', overflowY: 'auto', background: 'var(--bg-secondary)', padding: '12px', borderRadius: '8px'}}>
                            {editingGroups.length === 0 ? (
                              <p style={{color: 'var(--text-secondary)', margin: 0}}>No groups yet</p>
                            ) : (
                              sortGroups(editingGroups).map(group => (
                                <div key={group.id} style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)', color: 'var(--text-primary)'}}>
                                  <span>{group.name} {group.type === 'age' ? `(${group.min}-${group.max})` : `(Year ${group.year})`}</span>
                                  <button onClick={() => removeEditingGroup(group.id)} style={{padding: '4px 8px', background: '#ff5252', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px'}}>Remove</button>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Athletes Tab */}
                    {editingTab === 'athletes' && (
                      <div>
                        {/* CSV Import Section */}
                        <div style={{marginBottom: '20px', padding: '16px', background: 'var(--bg-secondary)', borderRadius: '8px', border: '2px dashed var(--border)'}}>
                          <h4 style={{margin: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: '8px'}}>📤 Import Athletes from CSV</h4>
                          <input
                            type="file"
                            accept=".csv"
                            onChange={(e) => handleEditingCSVUpload(e.target.files)}
                            style={{marginBottom: '8px', display: 'block'}}
                          />
                          <p style={{fontSize: '12px', color: 'var(--text-secondary)', margin: '8px 0'}}>CSV columns: name, dob, gender, house, year</p>
                          
                          {editingCSVAthletes.length > 0 && (
                            <div style={{marginTop: '12px', padding: '12px', background: 'white', borderRadius: '6px', border: '1px solid var(--border)'}}>
                              <p style={{margin: '0 0 8px 0', color: 'var(--text-primary)', fontWeight: '600'}}>Preview: {editingCSVAthletes.length} athletes ready to import</p>
                              <div style={{maxHeight: '150px', overflowY: 'auto', fontSize: '13px', color: 'var(--text-primary)'}}>
                                {editingCSVAthletes.slice(0, 5).map((a, idx) => (
                                  <div key={idx} style={{padding: '4px 0', borderBottom: '1px solid var(--bg-secondary)'}}>
                                    {a.name} {a.house ? `(${a.house})` : ''}
                                  </div>
                                ))}
                                {editingCSVAthletes.length > 5 && <div style={{padding: '4px 0', color: 'var(--text-secondary)'}}>... and {editingCSVAthletes.length - 5} more</div>}
                              </div>
                              <div style={{display: 'flex', gap: '8px', marginTop: '12px'}}>
                                <button onClick={confirmEditingCSVImport} style={{padding: '8px 12px', background: '#00c853', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: '600'}}>✓ Import</button>
                                <button onClick={cancelEditingCSVImport} style={{padding: '8px 12px', background: '#ff5252', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer'}}>✕ Cancel</button>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Add Individual Athlete Section */}
                        <div style={{marginBottom: '16px'}}>
                          <h4 style={{margin: '0 0 12px 0'}}>➕ Add Individual Athlete</h4>
                          <div style={{display: 'flex', gap: '8px', marginBottom: '8px'}}>
                            <input
                              value={editingNewAthleteFirstname}
                              onChange={(e) => setEditingNewAthleteFirstname(e.target.value)}
                              placeholder="First name"
                              className="input-field"
                              style={{flex: 1}}
                            />
                            <input
                              value={editingNewAthleteSurname}
                              onChange={(e) => setEditingNewAthleteSurname(e.target.value)}
                              placeholder="Surname"
                              className="input-field"
                              style={{flex: 1}}
                            />
                          </div>
                          <div style={{display: 'flex', gap: '8px', marginBottom: '8px'}}>
                            <input
                              value={editingNewAthleteGender}
                              onChange={(e) => setEditingNewAthleteGender(e.target.value)}
                              placeholder="Gender"
                              className="input-field"
                              style={{flex: 1}}
                            />
                            <input
                              type="date"
                              value={editingNewAthleteDOB}
                              onChange={(e) => setEditingNewAthleteDOB(e.target.value)}
                              className="input-field"
                              style={{flex: 1}}
                            />
                          </div>
                          <div style={{display: 'flex', gap: '8px'}}>
                            <input
                              value={editingNewAthleteHouse}
                              onChange={(e) => setEditingNewAthleteHouse(e.target.value)}
                              placeholder="House"
                              className="input-field"
                              style={{flex: 1}}
                            />
                            <button onClick={addEditingAthlete} className="btn-primary">Add</button>
                          </div>
                        </div>

                        {/* Athletes List */}
                        <div>
                          <h4 style={{margin: '0 0 12px 0'}}>👥 Athletes ({editingAthletes.length})</h4>
                          <div style={{maxHeight: '300px', overflowY: 'auto', background: 'var(--bg-secondary)', padding: '12px', borderRadius: '8px'}}>
                            {editingAthletes.length === 0 ? (
                              <p style={{color: 'var(--text-secondary)', margin: 0}}>No athletes added yet</p>
                            ) : (
                              editingAthletes.map(athlete => (
                                <div key={athlete.id} style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)', color: 'var(--text-primary)', fontSize: '13px'}}>
                                  <div>
                                    <strong>{athlete.name}</strong>
                                    {athlete.house && <span style={{color: 'var(--text-secondary)', marginLeft: '8px'}}>({athlete.house})</span>}
                                  </div>
                                  <button onClick={() => removeEditingAthlete(athlete.id)} style={{padding: '4px 8px', background: '#ff5252', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px'}}>Remove</button>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="button-group" style={{marginTop: '16px'}}>
                      <button onClick={saveEditing} className="btn-secondary">Save Changes</button>
                      <button onClick={() => setEditingId(null)} className="btn-ghost">Cancel</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="tournament-header">
                      <div>
                        <h3>{tournament.name}</h3>
                        <p className="tournament-type">{tournament.type.toUpperCase()}</p>
                      </div>
                      <span className="tournament-badge">{tournament.type === 'athletics' ? '🏃' : tournament.type === 'swimming' ? '🏊' : '🎯'}</span>
                    </div>
                    <div className="tournament-body">
                      {tournament.date && <p><strong>Date:</strong> {tournament.date}</p>}
                      <div className="tournament-actions">
                        <Link to={`/tournament/${tournament.id}`} className="btn-secondary">View</Link>
                        <button onClick={() => startEditing(tournament)} className="btn-ghost">Edit</button>
                        <button onClick={() => deleteTournament(tournament.id)} className="btn-danger">Delete</button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  // Step 1: Tournament Type & Basic Info
  if (step === 1) {
    return (
      <div className="tournament-container">
        <div className="stepper">
          <div className="step active">1. Tournament Type</div>
          <div className="step">2. Groups</div>
          <div className="step">3. Events</div>
          <div className="step">4. Athletes</div>
        </div>

        <div className="form-section">
          <h2>Create Tournament</h2>
          <div className="form-group">
            <label>Tournament Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Spring Athletics 2025"
              className="input-field"
            />
          </div>

          <div className="form-group">
            <label>Tournament Type *</label>
            <div className="type-grid">
              {getTournamentTypes().map(type => (
                <button
                  key={type.value}
                  onClick={() => setSelectedType(type.value)}
                  className={`type-button ${selectedType === type.value ? 'selected' : ''}`}
                >
                  <span className="type-icon">{type.value === 'athletics' ? '🏃' : type.value === 'swimming' ? '🏊' : '🎯'}</span>
                  <span className="type-label">{type.label}</span>
                  <span className="type-desc">{type.value === 'athletics' ? 'Track & Field' : type.value === 'swimming' ? 'Pool Events' : 'Head to Head'}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label>Tournament Date (Optional)</label>
            <input
              type="date"
              value={referenceDate}
              onChange={(e) => setReferenceDate(e.target.value)}
              className="input-field"
            />
          </div>

          <div className="button-group">
            <button onClick={() => setStep(0)} className="btn-ghost">Back</button>
            <button onClick={() => {
              if (name.trim()) {
                if (selectedType === 'roundrobin') {
                  setStep(5) // Skip groups/events for Round Robin
                } else {
                  setStep(2) // Go to groups for Athletics/Swimming
                }
              } else {
                alert('Please enter tournament name')
              }
            }} className="btn-primary">Next: {selectedType === 'roundrobin' ? 'Athletes' : 'Groups'}</button>
          </div>
        </div>
      </div>
    )
  }

  // Step 2: Groups
  if (step === 2) {
    return (
      <div className="tournament-container">
        <div className="stepper">
          <div className="step">1. Tournament Type</div>
          <div className="step active">2. Groups</div>
          <div className="step">3. Events</div>
          <div className="step">4. Athletes</div>
        </div>

        <div className="form-section">
          <h2>Select Age Groups (Optional)</h2>
          <p style={{marginBottom: '24px'}}>Choose groups for athlete categorization. You can skip this for Round Robin.</p>

          <div className="groups-container">
            <div className="group-section">
              <h4>Primary Years (Y1-Y8)</h4>
              <div className="button-grid">
                {ageGroupTemplates.primary.map(g => (
                  <button
                    key={g.name}
                    onClick={() => selectTemplateGroup(g)}
                    className={`group-button ${selectedGroups.find(sg => sg.name === g.name) ? 'selected' : ''}`}
                  >
                    {g.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="group-section">
              <h4>Secondary Years (Y9-Y13)</h4>
              <div className="button-grid">
                {ageGroupTemplates.secondary.map(g => (
                  <button
                    key={g.name}
                    onClick={() => selectTemplateGroup(g)}
                    className={`group-button ${selectedGroups.find(sg => sg.name === g.name) ? 'selected' : ''}`}
                  >
                    {g.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="group-section">
              <h4>Age Ranges</h4>
              <div className="button-grid">
                {ageGroupTemplates.ageRanges.map(g => (
                  <button
                    key={g.name}
                    onClick={() => selectTemplateGroup(g)}
                    className={`group-button ${selectedGroups.find(sg => sg.name === g.name) ? 'selected' : ''}`}
                  >
                    {g.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {selectedGroups.length > 0 && (
            <div className="selected-items">
              <h4>Selected Groups ({selectedGroups.length})</h4>
              <div className="item-list">
                {sortGroups(selectedGroups).map(g => (
                  <span key={g.id} className="item-tag">
                    {g.name}
                    <button onClick={() => removeGroup(g.id)} className="item-remove">×</button>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="custom-group">
            <h4>Add Custom Group</h4>
            <input
              type="text"
              value={customGroupName}
              onChange={(e) => setCustomGroupName(e.target.value)}
              placeholder="Group name"
              className="input-field"
            />
            <div className="input-row">
              <input
                type="number"
                value={customGroupMin}
                onChange={(e) => setCustomGroupMin(e.target.value)}
                placeholder="Min age (or leave blank)"
                className="input-field"
              />
              <input
                type="number"
                value={customGroupMax}
                onChange={(e) => setCustomGroupMax(e.target.value)}
                placeholder="Max age (or leave blank)"
                className="input-field"
              />
              <input
                type="number"
                value={customGroupYear}
                onChange={(e) => setCustomGroupYear(e.target.value)}
                placeholder="Year level (or leave blank)"
                className="input-field"
              />
              <button onClick={addCustomGroup} className="btn-secondary">Add</button>
            </div>
          </div>

          <div className="button-group">
            <button onClick={() => setStep(1)} className="btn-ghost">Back</button>
            <button onClick={() => {
              setSelectedEvents(getTemplateEvents(selectedType))
              setStep(3)
            }} className="btn-primary">Next: Events</button>
          </div>
        </div>
      </div>
    )
  }

  // Step 3: Events
  if (step === 3) {
    const templateEvents = getTemplateEvents(selectedType)
    return (
      <div className="tournament-container">
        <div className="stepper">
          <div className="step">1. Tournament Type</div>
          <div className="step">2. Groups</div>
          <div className="step active">3. Events</div>
          <div className="step">4. Athletes</div>
        </div>

        <div className="form-section">
          <h2>Select Events</h2>
          <p style={{marginBottom: '24px'}}>Choose events for this tournament or create custom ones.</p>

          <div className="events-grid">
            {templateEvents.map(eventName => (
              <button
                key={eventName}
                onClick={() => selectTemplateEvent(eventName)}
                className={`event-button ${selectedEvents.includes(eventName) ? 'selected' : ''}`}
              >
                <span className="event-name">{eventName}</span>
                {FIELD_EVENTS.some(fe => eventName.includes(fe)) && <span className="event-badge">🎯 Field</span>}
              </button>
            ))}
          </div>

          {selectedEvents.length > 0 && (
            <div className="selected-items">
              <h4>Selected Events ({selectedEvents.length})</h4>
              <div className="item-list">
                {selectedEvents.map(e => (
                  <span key={e} className="item-tag">
                    {e}
                    <button onClick={() => removeEvent(e)} className="item-remove">×</button>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="custom-event">
            <h4>Add Custom Event</h4>
            <div className="input-row">
              <input
                type="text"
                value={customEventName}
                onChange={(e) => setCustomEventName(e.target.value)}
                placeholder="Event name"
                className="input-field"
              />
              <button onClick={addCustomEvent} className="btn-secondary">Add</button>
            </div>
          </div>

          <div className="button-group">
            <button onClick={() => setStep(2)} className="btn-ghost">Back</button>
            <button onClick={() => {
              if (selectedType === 'roundrobin') {
                setStep(5) // Skip CSV for Round Robin, go to signup
              } else {
                setStep(4) // Go to CSV import
              }
            }} className="btn-primary">Next: Athletes</button>
          </div>
        </div>
      </div>
    )
  }

  // Step 4: CSV Import (for Athletics/Swimming)
  if (step === 4) {
    return (
      <div className="tournament-container">
        <div className="stepper">
          <div className="step">1. Tournament Type</div>
          <div className="step">2. Groups</div>
          <div className="step">3. Events</div>
          <div className="step active">4. Athletes</div>
        </div>

        <div className="form-section">
          <h2>Import Athletes</h2>
          <p style={{marginBottom: '24px'}}>Upload CSV file with athlete data. (Optional)</p>

          <div className="csv-upload">
            <input
              type="file"
              accept=".csv"
              onChange={(e) => handleCSVUpload(e.target.files)}
              multiple
              className="file-input"
            />
            <p style={{fontSize: '14px', color: '#666', marginTop: '8px'}}>CSV should include: name, dob, gender, house, year</p>
          </div>

          {csvAthletes.length > 0 && (
            <div className="athletes-preview">
              <h4>Athletes ({csvAthletes.length})</h4>
              <div className="athlete-list">
                {csvAthletes.slice(0, 5).map(a => {
                  const displayName = a.name || `${a.firstname} ${a.surname}`.trim() || '(No name)'
                  return (
                    <div key={a.id} className="athlete-item">
                      <div>
                        <strong>{displayName}</strong>
                        <span>{a.form || a.group} {a.gender ? '• ' + a.gender : ''}</span>
                      </div>
                    </div>
                  )
                })}
                {csvAthletes.length > 5 && <p style={{color: '#666'}}>... and {csvAthletes.length - 5} more</p>}
              </div>
            </div>
          )}

          <div className="button-group">
            <button onClick={() => setStep(3)} className="btn-ghost">Back</button>
            <button onClick={createTournament} className="btn-primary">Create Tournament</button>
          </div>
        </div>
      </div>
    )
  }

  // Step 5: Round Robin Sign-up
  if (step === 5) {
    const signupLink = createdTournamentId ? `${window.location.origin}/signup/${createdTournamentId}` : ''
    
    // If tournament was just created, show the share link
    if (createdTournamentId) {
      return (
        <div className="tournament-container">
          <header className="page-header" style={{marginBottom: '40px'}}>
            <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px', marginBottom: '16px'}}>
              <img src={logoSrc} alt="Logo" style={{width: '48px', height: '48px', borderRadius: '8px'}} />
              <h1 style={{margin: 0}}>🎯 Tournament Created!</h1>
            </div>
            <p>{name}</p>
          </header>

          <div className="form-section" style={{maxWidth: '600px', margin: '0 auto'}}>
            <div style={{textAlign: 'center', marginBottom: '32px'}}>
              <div style={{fontSize: '64px', marginBottom: '16px'}}>✅</div>
              <h2 style={{margin: '0 0 8px 0'}}>{name}</h2>
              <p style={{color: 'var(--text-secondary)'}}>Your Round Robin tournament is ready!</p>
            </div>

            {roundRobinAthletes.length > 0 && (
              <div style={{marginBottom: '32px', background: 'var(--bg-secondary)', padding: '16px', borderRadius: '12px'}}>
                <h4 style={{marginTop: 0}}>Pre-registered Athletes ({roundRobinAthletes.length})</h4>
                <div className="athlete-list">
                  {roundRobinAthletes.map(a => (
                    <div key={a.id} className="athlete-item" style={{marginBottom: '8px'}}>
                      <div>
                        <strong>{a.name}</strong>
                        <span style={{fontSize: '12px'}}>{a.email}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div style={{background: 'linear-gradient(135deg, rgba(0, 102, 204, 0.05), rgba(0, 200, 83, 0.05))', border: '2px solid var(--primary)', borderRadius: '12px', padding: '20px', marginBottom: '24px'}}>
              <h4 style={{marginTop: 0, marginBottom: '12px'}}>🔗 Share This Link</h4>
              <p style={{fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '12px'}}>
                Athletes can use this link to sign up for your tournament:
              </p>
              <div style={{
                background: 'white',
                border: '1px solid var(--border)',
                borderRadius: '8px',
                padding: '12px 16px',
                marginBottom: '12px',
                wordBreak: 'break-all',
                fontFamily: 'monospace',
                fontSize: '12px',
                color: 'var(--text-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px'
              }}>
                <span>{signupLink}</span>
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(signupLink)
                    alert('Link copied!')
                  }}
                  style={{
                    padding: '6px 12px',
                    background: 'var(--primary)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '12px',
                    fontWeight: 600,
                    whiteSpace: 'nowrap'
                  }}
                >
                  Copy
                </button>
              </div>
              <p style={{fontSize: '12px', color: 'var(--text-tertiary)', margin: 0}}>
                ✓ Athletes can register without your help  
                ✓ Matches generated automatically  
                ✓ Standings updated in real-time
              </p>
            </div>

            <div className="button-group">
              <button 
                onClick={() => {
                  resetForm()
                  setCreatedTournamentId(null)
                  setStep(0)
                }}
                className="btn-secondary"
              >
                Back to Tournaments
              </button>
              <Link to={`/tournament/${createdTournamentId}`} className="btn-primary" style={{textDecoration: 'none', display: 'inline-block'}}>
                View Tournament
              </Link>
            </div>
          </div>
        </div>
      )
    }
    
    return (
      <div className="tournament-container">
        <div className="stepper">
          <div className="step">1. Tournament Type</div>
          <div className="step active">2. Athletes</div>
        </div>

        <div className="form-section">
          <h2>Round Robin Athletes</h2>
          <p style={{marginBottom: '24px'}}>Add athletes manually or share a sign-up link for participants to register themselves.</p>

          <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px', marginBottom: '32px'}}>
            {/* Option 1: Manual Entry */}
            <div className="signup-form">
              <h4 style={{marginTop: 0}}>📝 Add Athletes Manually</h4>
              <div className="form-group">
                <label>Athlete Name *</label>
                <input
                  type="text"
                  value={roundRobinName}
                  onChange={(e) => setRoundRobinName(e.target.value)}
                  placeholder="Full name"
                  className="input-field"
                />
              </div>

              <div className="form-group">
                <label>Email *</label>
                <input
                  type="email"
                  value={roundRobinEmail}
                  onChange={(e) => setRoundRobinEmail(e.target.value)}
                  placeholder="athlete@example.com"
                  className="input-field"
                />
              </div>

              <div className="form-group">
                <label>Sport</label>
                <select value={roundRobinSport} onChange={(e) => setRoundRobinSport(e.target.value)} className="input-field">
                  <option value="football">Football</option>
                  <option value="basketball">Basketball</option>
                  <option value="tennis">Tennis</option>
                  <option value="badminton">Badminton</option>
                  <option value="table-tennis">Table Tennis</option>
                  <option value="volleyball">Volleyball</option>
                </select>
              </div>

              <button onClick={addRoundRobinAthlete} className="btn-secondary" style={{width: '100%'}}>+ Add Athlete</button>
            </div>

            {/* Option 2: Shareable Link */}
            <div style={{
              background: 'linear-gradient(135deg, rgba(0, 102, 204, 0.05), rgba(0, 200, 83, 0.05))',
              border: '2px dashed var(--primary)',
              borderRadius: '12px',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              textAlign: 'center'
            }}>
              <div style={{fontSize: '32px', marginBottom: '12px'}}>🔗</div>
              <h4 style={{marginTop: 0, marginBottom: '8px'}}>Share Sign-up Link</h4>
              <p style={{fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px'}}>
                Generate a link and share with athletes. They can sign up themselves!
              </p>
              <button 
                onClick={() => {
                  createTournament()
                  // After creation, we'll show the link
                }} 
                className="btn-primary"
                style={{width: '100%'}}
              >
                Create Tournament & Get Link
              </button>
            </div>
          </div>

          {roundRobinAthletes.length > 0 && (
            <div className="athletes-list">
              <h4>Added Athletes ({roundRobinAthletes.length})</h4>
              <div className="athlete-list">
                {roundRobinAthletes.map(a => (
                  <div key={a.id} className="athlete-item">
                    <div>
                      <strong>{a.name}</strong>
                      <span style={{fontSize: '12px', color: '#666'}}>{a.email}</span>
                    </div>
                    <button onClick={() => removeRoundRobinAthlete(a.id)} className="btn-danger">Remove</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="button-group">
            <button onClick={() => setStep(3)} className="btn-ghost">Back</button>
            <button 
              onClick={createTournament}
              disabled={roundRobinAthletes.length < 2}
              className="btn-primary"
            >
              Create Round Robin Tournament
            </button>
          </div>
        </div>
      </div>
    )
  }
}
