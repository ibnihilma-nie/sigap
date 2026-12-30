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
test('New SMP/MTs mapping includes exactly 25 questions in three sections with distinct scales',()=>{
 const items=groups.flatMap(g=>g.questions)
 assert.equal(items.length,25)
 assert.deepEqual(groups.map(g=>g.questions.length),[9,8,8])
 assert.deepEqual(groups.map(g=>g.id),['v4-locus','v4-wellbeing','v4-distress'])
 assert.equal(new Set(items.map(q=>q.text)).size,25)
 assert.equal(new Set(items.map(q=>q.id)).size,25)
 const scales=[['Ya','Tidak'],['Tidak Pernah','Jarang','Kadang-kadang','Sering','Sepanjang Waktu'],['Tidak Ada/Tidak Pernah','Kadang-kadang','Sering','Hampir Setiap Saat']]
 for(const [i,g] of groups.entries())for(const q of g.questions)assert.deepEqual(q.options,scales[i])
 assert.equal(items[0].text,'Apakah kamu merasa sulit memperbaiki kesalahan yang sudah kamu lakukan?')
 assert.equal(items[24].text,'Saya merasa sulit untuk menenangkan diri atau bersantai.')
})
test('v4 reports only descriptive distributions, validates ranges and never classifies severity',()=>{
 const answers={'v4-locus-1':{value:0},'v4-locus-2':{value:1},'v4-locus-3':{value:2},
 'v4-wellbeing-1':{value:4},'v4-distress-1':{value:3},'v4-distress-2':{value:4}}
 const result=mentalMappingGroups.assess(answers,groups)
 assert.equal(result.count,4)
 assert.equal(result.urgency,null)
 assert.deepEqual(result.subjects,[])
 assert.deepEqual(result.sections[0].distribution,[{label:'Ya',count:1},{label:'Tidak',count:1}])
 assert.equal(result.sections[1].distribution[4].count,1)
 assert.equal(result.sections[2].distribution[3].count,1)
 assert.doesNotMatch(result.summary,/depresi|stres|kecemasan|tinggi/i)
 const unanswered=mentalMappingGroups.assess({},groups)
 assert.equal(unanswered.count,0)
 assert.equal(unanswered.urgency,null)
})
test('Old v3 schedules keep original questions, scales and historical result logic',()=>{
 const legacy=mentalMappingGroups.legacyV3()
 assert.deepEqual(scheduledGroups(JSON.stringify(legacy.map(g=>g.id))),legacy)
 assert.deepEqual(legacy.map(g=>g.questions.length),[7,4,4,5,5])
 const answers={}
 for(const g of legacy)for(const q of g.questions)answers[q.id]={value:0}
 assert.equal(mentalMappingGroups.assess(answers,legacy).urgency,'low')
 answers['v3-impact-5']={value:3}
 assert.equal(mentalMappingGroups.assess(answers,legacy).urgency,'high')
})
