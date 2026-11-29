import {test} from 'node:test'
import assert from 'node:assert/strict'
import {adjacentSlide, swipeStep} from '../src/ui/carousel.mjs'

test('manual carousel controls wrap at both ends',()=>{
  assert.equal(adjacentSlide(0,-1,3),2)
  assert.equal(adjacentSlide(2,1,3),0)
  assert.equal(adjacentSlide(0,1,3),1)
})

test('only a deliberate horizontal gesture changes the slide',()=>{
  assert.equal(swipeStep(-90,12),1)
  assert.equal(swipeStep(90,-12),-1)
  assert.equal(swipeStep(-45,4),0)
  assert.equal(swipeStep(-80,72),0)
})
