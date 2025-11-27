/**
 * Tournament templates with pre-populated events
 */

export const TOURNAMENT_TEMPLATES = {
  athletics: {
    name: 'Athletics',
    type: 'athletics',
    events: [
      '100m',
      '200m',
      '400m',
      '800m',
      '1500m',
      '100m Hurdles',
      '400m Hurdles',
      '3000m Steeplechase',
      '4x100m Relay',
      '4x400m Relay',
      'Long Jump',
      'Triple Jump',
      'High Jump',
      'Pole Vault',
      'Shot Put',
      'Discus Throw',
      'Javelin Throw',
      'Hammer Throw',
      'Race Walk 20km'
    ]
  },
  swimming: {
    name: 'Swimming',
    type: 'swimming',
    events: [
      '50m Freestyle',
      '100m Freestyle',
      '200m Freestyle',
      '400m Freestyle',
      '1500m Freestyle',
      '100m Backstroke',
      '200m Backstroke',
      '100m Breaststroke',
      '200m Breaststroke',
      '100m Butterfly',
      '200m Butterfly',
      '200m Individual Medley',
      '400m Individual Medley',
      '4x100m Freestyle Relay',
      '4x200m Freestyle Relay',
      '4x100m Medley Relay'
    ]
  },
  roundrobin: {
    name: 'Round Robin',
    type: 'roundrobin',
    events: [
      'Basketball',
      'Netball',
      'Volleyball',
      'Badminton',
      'Tennis',
      'Table Tennis',
      'Chess',
      'Debate',
      'Trivia Quiz',
      'Tug of War',
      'Relay Race',
      'Obstacle Course'
    ]
  }
}

/**
 * Get all tournament type options
 */
export function getTournamentTypes() {
  return Object.keys(TOURNAMENT_TEMPLATES).map(key => ({
    value: key,
    label: TOURNAMENT_TEMPLATES[key].name
  }))
}

/**
 * Get events for a specific tournament type
 */
export function getTemplateEvents(type) {
  return TOURNAMENT_TEMPLATES[type]?.events || []
}

/**
 * Create default events for a tournament type
 * Returns an array of event objects
 */
export function createDefaultEvents(tournamentId, type) {
  const template = TOURNAMENT_TEMPLATES[type]
  if (!template) return []
  
  return template.events.map((eventName, index) => ({
    id: Date.now() + index,
    title: eventName,
    createdAt: new Date().toISOString(),
    groupId: null
  }))
}
