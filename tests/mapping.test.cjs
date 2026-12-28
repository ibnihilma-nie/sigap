'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { groups, scheduledGroups } = require('../server/mapping')

test('Existing school schedules keep their original questions and ordering', () => {
  const original = scheduledGroups('["long","short","skills","wellbeing"]')
  assert.deepEqual(original.map(g => g.questions.length), [32, 15, 14, 25])
  assert.deepEqual(scheduledGroups('["skills","wellbeing"]'), original.slice(2))
  assert.equal(scheduledGroups('["short"]')[0].questions[14].id, 'short-15')
  assert.deepEqual(scheduledGroups('["v2-self","v2-actions"]'), [groups[0], groups[2]])
})

test('The 50 selections are distinct and preserve original choices and support categories', () => {
  const original = scheduledGroups('["long","short","skills","wellbeing"]')
  const bank = new Map(original.flatMap(g => g.questions.map(item => [item.id, item])))
  const items = groups.flatMap(g => g.questions)
  assert.equal(items.length, 50)
  assert.equal(new Set(items.map(item => item.text)).size, 50)
  for (const item of items) assert.deepEqual(item, bank.get(item.id))
  assert.deepEqual(groups.map(g => [...new Set(g.questions.map(item => item.category))]),
    [['self'], ['witness', null], ['reflect'], [null], [null]])
  assert.equal(items.find(item => item.id === 'short-15').category, null)
  assert.deepEqual(items.filter(item => item.kind === 'other').map(item => item.id), ['long-11', 'long-32'])
})
