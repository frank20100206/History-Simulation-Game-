import assert from 'node:assert/strict';
import {Game} from '../src/core/game.js';
import {manufacture,consumption} from '../src/core/supply.js';
import {equipmentCost} from '../src/data/command.js';

const g=new Game(),c=g.nations.de,stores=g.storage('de');
const zero=[0,0,0,0,0],base={...c,stock:stores.stock,kits:c.kits.map(()=>stores.kits)};
const full=manufacture(base,stores,zero,10,0,0);
assert.equal(full.stock,0);
assert.deepEqual(full.used,zero);
assert.equal(manufacture({...base,stock:10},stores,zero,1,5,0).short,0);
assert.equal(manufacture({...base,stock:0},stores,zero,1,5,0).short,.8);
const limited=manufacture({...base,kits:[0,0,0,0],reserves:[1,0,5,0,0]},stores,zero,3,0,0);
assert.ok(limited.rates[0]>0);
assert.deepEqual(limited.rates.slice(1),[0,0,0]);
for(let k=0;k<5;k++){
    const cost=limited.rates.reduce((sum,n,j)=>sum+n*equipmentCost[j][k],0);
    assert.equal(limited.used[k],cost);
}
assert.equal(consumption(g,'de',c,1).tempo,.25);
const mock={foes:()=>['fr'],operations:{},deployments:()=>[{mode:3,share:.5},{mode:1,share:.5}]};
assert.equal(consumption(mock,'de',c,1).tempo,1.6);
mock.operations.lion={side:'de',end:30,choice:0};
mock.day=2;
assert.equal(consumption(mock,'de',c,1).tempo,3);
c.reserves=zero.slice();
const before=c.stock;
assert.ok(g.mobilize(2,'de'));
assert.equal(c.stock,before-8);
assert.equal(c.kits[0],0);
assert.deepEqual(c.reserves,zero);
console.log('庫滿停產、儲備優先、缺料分流、作戰強度與整訓扣料測試通過');
