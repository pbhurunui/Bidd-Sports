export function normalizeSchoolYear(value) {
  if (value === null || value === undefined) return null
  const s = String(value).trim().toLowerCase()
  if (!s) return null
  // remove common words
  let cleaned = s.replace(/(school|year|yr|y|form|class|level|yearlevel|schoolyear|school[_ ]?year[_ ]?level|year[_ ]?level)/g, '')
  // remove non-digit and keep slash/hyphen for ranges
  cleaned = cleaned.replace(/[^0-9\/\-]+/g, '')
  if (!cleaned) return null
  // if it's a range like '7/8' or '7-8', take the first number
  const parts = cleaned.split(/[\/\-]/).filter(Boolean)
  if (parts.length === 0) return null
  const num = parseInt(parts[0].replace(/^0+/, '') || parts[0], 10)
  if (Number.isNaN(num)) return null
  return num
}

export function sortGroups(groups) {
  if (!groups || groups.length === 0) return groups
  
  // Separate year and age groups
  const yearGroups = groups.filter(g => g.type === 'year')
  const ageGroups = groups.filter(g => g.type !== 'year')
  
  // Sort year groups numerically by year
  yearGroups.sort((a, b) => {
    const yearA = Number(a.year) || 0
    const yearB = Number(b.year) || 0
    return yearA - yearB
  })
  
  // Sort age groups by min age
  ageGroups.sort((a, b) => {
    const minA = Number(a.min) || 0
    const minB = Number(b.min) || 0
    return minA - minB
  })
  
  // Combine: year groups first, then age groups
  return [...yearGroups, ...ageGroups]
}

export function calculateAthleteAge(dob, referenceDate) {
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
  const ref = referenceDate ? new Date(referenceDate) : new Date()
  let age = ref.getFullYear() - d.getFullYear()
  const refMonth = ref.getMonth()
  const refDay = ref.getDate()
  if (refMonth < d.getMonth() || (refMonth === d.getMonth() && refDay < d.getDate())) {
    age -= 1
  }
  return age >= 0 ? age : null
}

export function assignAthleteGroup(athlete, groups, referenceDate) {
  if (!groups || groups.length === 0) return null
  
  const age = calculateAthleteAge(athlete.dob, referenceDate)
  const athleteForm = athlete.form || ''
  const athleteNormalizedYear = athlete.schoolYearNormalized !== null ? athlete.schoolYearNormalized : normalizeSchoolYear(athleteForm)
  
  // PRIORITY 1: Try to match year-type groups first
  const hasSchoolYear = athleteForm && (athleteForm.toString().trim() !== '')
  
  if (hasSchoolYear && typeof athleteNormalizedYear === 'number') {
    const yearGroups = groups.filter(g => g.type === 'year')
    for (let g of yearGroups) {
      if (g.year === athleteNormalizedYear) {
        return g.name
      }
    }
  }
  
  // PRIORITY 2: Try to match by DOB to calculate academic year
  if (athlete.dob) {
    let d = null
    if (/^\d{4}-\d{2}-\d{2}$/.test(athlete.dob)) d = new Date(athlete.dob)
    else if (/^\d{2}\/\d{2}\/\d{4}$/.test(athlete.dob)) {
      const [dd,mm,yy] = athlete.dob.split('/')
      d = new Date(`${yy}-${mm}-${dd}`)
    } else {
      d = new Date(athlete.dob)
    }
    
    if (d && !Number.isNaN(d.getTime())) {
      const ref = referenceDate ? new Date(referenceDate) : new Date()
      const cutoff = new Date(ref.getFullYear(), 0, 1) // Jan 1 of reference year
      let ageAtCutoff = cutoff.getFullYear() - d.getFullYear()
      if (cutoff.getMonth() < d.getMonth() || (cutoff.getMonth() === d.getMonth() && cutoff.getDate() < d.getDate())) {
        ageAtCutoff -= 1
      }
      const schoolYear = ageAtCutoff - 5
      const g = groups.find(g => g.type === 'year' && Number(g.year) === schoolYear)
      if (g) {
        return g.name
      }
    }
  }
  
  // PRIORITY 3: Try to match age-type groups by calculated age
  if (age != null) {
    let g = groups.find(g => g.type !== 'year' && age >= g.min && age <= g.max)
    if (g) {
      return g.name
    }
  }
  
  return null
}
