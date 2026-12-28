'use strict'
const mentalMappingGroups = require('../js/questions')
const groups = mentalMappingGroups()
const original = mentalMappingGroups.original()

// A schedule stores its section IDs. Resolve it the same way for the introduction
// and the questions, even if a teacher originally selected just one section.
function scheduledGroups(groupsJson) {
  const ids = JSON.parse(groupsJson)
  const version = groups.some(g => ids.includes(g.id)) ? groups : original
  return version.filter(g => ids.includes(g.id))
}

module.exports = { groups, scheduledGroups }
