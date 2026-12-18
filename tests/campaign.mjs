// 以 node tests/campaign.mjs 執行，不需安裝套件。
import assert from 'node:assert/strict';
import {Game} from '../src/core/game.js';
import {readCampaign, serialize} from '../src/core/state.js';
import {regions,provinceIndex} from '../src/data/mapData.js';
import {orders, splits} from '../src/data/campaigns.js';
import {dispatch} from '../src/core/actions.js';

const start=player=>Object.assign(new Game(),{player});
const reload=g=>readCampaign(serialize(g),Game);
const old=start('de');
for(const id of Object.keys(splits))delete old.owners[id];
old.owners.libya='uk';
const migrated=reload(old);
assert.equal(migrated.owners.beng,'uk');
assert.equal(migrated.owners.tobruk,'uk');
for(const id of Object.keys(splits))assert(provinceIndex[id].neighbors.length);
for(const [,a,b,site,,,targets] of orders){
    assert(old.nations[a]&&old.nations[b]);
    for(const r of [site,...targets.split(' ')])assert(provinceIndex[r],r);
}
for(const mode of ['puppet','free','default']){
    let g=start('de');
    g.declare('de','pl',false);
    for(const r of g.land('pl'))if(g.owners[r.id]==='pl')g.capture(r.id,'de');
    assert.equal(g.councils.length,1);
    g.draft('pl',mode);
    g.draft('terms','debt');
    g=reload(g);
    if(mode==='default'){
        assert(!g.ratify());
        g.draft('terms','none');
    }
    assert(g.ratify());
    assert(g.ribbons.treaty);
    assert(!g.ratify());
    assert.equal(g.councils.length,0);
    if(mode!=='default'){
        assert.equal(g.surrender('pl'),0);
        assert.equal(g.owners.pl,'pl');
        assert.equal(g.settlements.pl.client,mode==='puppet');
        const pp=g.nations.de.pp;
        g.treatyDay();
        assert(g.nations.de.pp>pp);
    }
}
for(const plan of ['yes','no']){
    const g=start('su');
    g.effect('de','pact');
    dispatch(g,{type:'partition',args:[plan]});
    g.declare('de','pl',false);g.capture('poz','de');
    assert.equal(g.owners.lw,plan==='yes'?'su':'pl');
}
for(const go of [true,false]){
    const g=start('jp');g.nations.jp.done.push('south');g.effect('jp','south');
    g.reviewOrders();assert(g.windowsOpen.pearl);
    if(go)g.chooseOrder('pearl','go');
    else {g.day+=30;g.reviewOrders();}
    assert.equal(g.war('jp','us'),go);
    assert.equal(g.campaignsRun.pearl.attack,go);
    const n=g.nations.us.navy;g.chooseOrder('pearl','go');assert.equal(g.nations.us.navy,n);
}
const k=start('de');
k.declare('de','uk');k.owners.nf='de';k.reviewOrders();
assert(k.windowsOpen.italy);
k.chooseOrder('italy','go');assert(k.war('it','uk'));
k.nations.de.pp=100;k.commissionAlt();
assert(k.commandRate('de','tobruk',false)>1);
for(let i=0;i<8;i++)k.commandWeek('de');
assert.equal(k.experience('de',0),1);
k.commissionAlt();assert.equal(k.experience('de',0),0);
const h=start('uk');h.declare('it','uk');h.reviewOrders();
assert(h.windowsOpen.compass);h.chooseOrder('compass','go');
assert.equal(h.theaterRate('uk','tobruk'),1.2);
assert(h.reasonFor('crusader'));h.day=35;h.reviewOrders();assert(h.windowsOpen.crusader);
h.day=61;assert.equal(h.theaterRate('uk','tobruk'),1);
console.log(regions.length,'區',orders.length,'項行動，戰後、外交、指揮與遷移測試通過');
