import assert from 'node:assert/strict';
import {Observer,snapshot} from '../src/core/observer.js';

const g=new Observer();
while(g.date()<'1945-12-31'){
    g.advance();
    if(!g.date().endsWith('-12-31'))continue;
    const report=snapshot(g);
    assert.equal(report.rows.length,7);
    assert.ok(!Object.values(g.owners).includes('observer'));
    for(const row of report.rows){
        assert.ok([row.power,row.industry,row.vp,...row.emptyDays].every(Number.isFinite));
    }
    console.log(report.date,g.defeated.join(','),report.rows.map(r=>r.id+' '+r.focus).join(' '));
    if([1938,1945].includes(Number(report.date.slice(0,4))))console.log(report.rows.map(r=>r.id+' '+r.emptyDays.join('/')).join(' '));
}
for(const check of snapshot(g).checks)assert.equal(check.actual,check.date,check.label);
console.log('史實決策核對通過',g.day);
