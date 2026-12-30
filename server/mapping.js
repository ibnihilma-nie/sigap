'use strict'
const mentalMappingGroups = require('../js/questions')
const groups = mentalMappingGroups()
const original = mentalMappingGroups.original()
const legacyV3 = mentalMappingGroups.legacyV3()
const bank = new Map(original.flatMap(g=>g.questions.map(q=>[q.id,q])))
const pick=(group,...ids)=>ids.map(i=>bank.get(group+'-'+i))
const legacyV2=[
 {id:'v2-self',title:'Pengalamanmu di sekolah',questions:pick('long',2,3,4,5,6,7,8,9,10,11)},
 {id:'v2-witness',title:'Saat menjadi saksi',questions:[...pick('long',12,16,17,18,19,20,21),...pick('short',15),...pick('skills',5,6)]},
 {id:'v2-actions',title:'Sikapmu terhadap teman',questions:pick('long',23,24,25,26,27,28,29,30,31,32)},
 {id:'v2-support',title:'Keterampilan dan dukungan',questions:pick('skills',1,3,7,8,9,10,11,12,13,14)},
 {id:'v2-wellbeing',title:'Perasaan dan kebiasaan',questions:pick('wellbeing',1,2,3,4,6,12,13,16,17,23)}
]

// A schedule stores its section IDs. Resolve it the same way for the introduction
// and the questions, even if a teacher originally selected just one section.
function scheduledGroups(groupsJson) {
  const ids = JSON.parse(groupsJson)
  const version = groups.some(g => ids.includes(g.id)) ? groups : legacyV3.some(g => ids.includes(g.id)) ? legacyV3 : legacyV2.some(g=>ids.includes(g.id))?legacyV2:original
  return version.filter(g => ids.includes(g.id))
}

module.exports = { groups, scheduledGroups }
