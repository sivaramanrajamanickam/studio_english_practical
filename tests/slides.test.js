/* node tests/slides.test.js */
const p = '../js/', assert = require('assert'); ['art', 'world', 'sound'].forEach(f => require(p + f + '.js')); for (let i = 1; i < 6; i++) require(p + 'decks/form-' + i + '.js'); require(p + 'slides.js');
let n = 0; for (const id in BQ.DECKS) { assert.deepStrictEqual(BQ.slides.check(id), []); n++; } assert(n >= 5); console.log(n + ' decks pass');
