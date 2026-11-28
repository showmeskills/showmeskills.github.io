import {test} from 'node:test'
import assert from 'node:assert/strict'
import {automaticTheme} from '../src/ui/theme.mjs'

test('automatic theme uses day from 06:00 inclusive to 18:00 exclusive',()=>{
  for(const hour of [0,5,18,23])assert.equal(automaticTheme(hour),'dark')
  for(const hour of [6,12,17])assert.equal(automaticTheme(hour),'light')
})
