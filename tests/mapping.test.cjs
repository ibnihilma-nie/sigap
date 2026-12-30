'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {groups,scheduledGroups}=require('../server/mapping')
const mentalMappingGroups=require('../js/questions')

test('Historical schedules keep all original questions and v2 sections',()=>{
 const original=scheduledGroups('["long","short","skills","wellbeing"]')
 assert.deepEqual(original.map(g=>g.questions.length),[32,15,14,25])
 assert.equal(scheduledGroups('["short"]')[0].questions[14].id,'short-15')
 assert.deepEqual(scheduledGroups('["v2-self","v2-actions"]').map(g=>g.questions.length),[10,10])
})
test('New SMP mapping includes exactly 25 distinct questions in five indicators',()=>{
 const items=groups.flatMap(g=>g.questions)
 assert.equal(items.length,25)
 assert.deepEqual(groups.map(g=>g.questions.length),[7,4,4,5,5])
 assert.equal(new Set(items.map(q=>q.text)).size,25)
 assert.equal(new Set(items.map(q=>q.id)).size,25)
 for(const q of items)assert.equal(q.options.length,5)
})
test('Triage is transparent, non-diagnostic and prioritizes clear immediate danger',()=>{
 const answers={}
 for(const g of groups)for(const q of g.questions)answers[q.id]={value:0}
 const low=mentalMappingGroups.assess(answers,groups)
 assert.equal(low.count,25)
 assert.equal(low.urgency,'low')
 answers['v3-impact-5']={value:3}
 assert.equal(mentalMappingGroups.assess(answers,groups).urgency,'high')
 delete answers['v3-impact-5']
 answers['v3-experience-1']={value:2}
 assert.equal(mentalMappingGroups.assess(answers,groups).urgency,'medium')
})
