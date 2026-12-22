import {measure} from '../frontend/src/signal.js'
import assert from 'node:assert'
assert.equal(measure([0,0],[0,0],8000).active,false)
assert.equal(measure([.2,-.2],[0,200],8000).active,true)
assert.equal(measure([.2,-.2],[200,0],8000).active,false)
