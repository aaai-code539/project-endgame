// Run in browser console after app load: verifies core data wiring.
console.assert(engine.words.length > 100000, 'large dictionary loaded');
console.assert(Object.keys(engine.attack).length > 0, 'attack data loaded');
console.assert(Object.keys(engine.defense).length > 0, 'defense data loaded');
console.assert(engine.turns.length > 0, 'turn data loaded');
console.log('ENDGAME data checks passed');
