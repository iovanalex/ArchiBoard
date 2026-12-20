const assert=require('node:assert/strict');
const {projectFilename}=require('../filename.js');
for(const [input,expected] of [
 ['Low Budget Brick House / Triendl und fessler architekten','lowBudgetBrickHouse'],
 ['Casa Ștefan – Timișoara','casaStefanTimisoara'],
 ['alreadyCamelCase','alreadyCamelCase'],
 ['  A HOUSE: 2026! ','aHouse2026'],
 ['NASA Research Centre','nasaResearchCentre'],
 ['','untitledProject'],
 ['***','untitledProject'],
 ['Maison / Studio','maison'],
 ['House 1/2','house12']
])assert.equal(projectFilename(input),expected,input);
console.log('PASS filename camelCase, author separator, diacritics, punctuation and empty title');
