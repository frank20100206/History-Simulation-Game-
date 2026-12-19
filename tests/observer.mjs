// 開發用，自動推演不載入玩家存檔。node tests/observer.mjs [--free] [--runs=3] [--json]
import assert from 'node:assert/strict';
import {Game} from '../src/core/game.js';
import {regions} from '../src/data/mapData.js';
import {majors,countries} from '../src/data/countries.js';

class Observer extends Game{
    constructor(strict=true){
        super();
        this.strict=strict;
        this.player='observer';
        // 旁觀席不列入 ids、領土或陣營，讓七國全部走原本的 AI。
        this.nations.observer={...structuredClone(this.nations.de),bloc:0};
        this.autoPause=this.intelPause=this.fallPause=false;
        this.dates={};
        this.depleted={};
        this.owners=new Proxy(this.owners,{set:(map,key,value)=>{
            this.holdings.delete(map[key]);
            this.holdings.delete(value);
            map[key]=value;
            return true;
        }});
    }
    checkMedals(){}
    title(i){return i==='observer'?'觀察席':super.title(i);}
    holdings=new Map();
    land(i){
        if(!this.holdings.has(i))this.holdings.set(i,super.land(i));
        return this.holdings.get(i);
    }
    active(i){return i==='observer'||this.land(i).length>0;}

    declare(a,b,call=true){
        const before=this.war(a,b);
        super.declare(a,b,call);
        if(!before&&this.war(a,b))this.dates[[a,b].sort().join(':')]??=this.date();
    }
    effect(i,id){
        super.effect(i,id);
        this.dates[i+':'+id]??=this.date();
    }
    advance(){
        const old=this.day;
        this.tick();
        for(const i of majors){
            if(!this.active(i))continue;
            const totals=this.depleted[i]??=Array(6).fill(0);
            [this.nations[i].fuel,...this.nations[i].reserves].forEach((n,k)=>{if(n<=0)totals[k]++;});
        }
        this.extras.length=this.bulletins.length=this.flashes.length=this.intelInbox.length=0;
        if(this.day===old)throw Error('推演停在 '+this.date()+'，待處理 '+[this.vote,this.pending,this.opQueue,this.councils.length,this.revolt,this.dualPending].join('/'));
    }
}
export const checkpoints=[
    ['盧溝橋事變','1937-07-07','cn:jp'],
    ['蘇德互不侵犯條約','1939-08-23','de:pact'],
    ['德軍進攻波蘭','1939-09-01','de:pl'],
    ['英法對德宣戰','1939-09-03','de:uk','de:fr'],
    ['蘇芬冬季戰爭','1939-11-30','fi:su'],
    ['北歐戰役','1940-04-09','de:dk','de:no'],
    ['低地國戰役','1940-05-10','be:de','de:low','de:lu'],
    ['租借法案','1941-03-11','us:lease'],
    ['巴巴羅薩計畫','1941-06-22','de:su'],
    ['珍珠港行動','1941-12-07','pearl'],
    ['德美開戰','1941-12-11','de:us']
];
export function snapshot(g){
    const rows=majors.map(i=>{
        const c=g.nations[i],land=g.land(i),[civ,mil]=g.factories(i);
        return {focus:c.done.length,emptyDays:[...(g.depleted[i]||Array(6).fill(0))],reserves:[...c.reserves],id:i,name:countries[i][0],vp:g.total(i),areas:land.length,industry:civ+mil,
            power:g.power(i),men:c.men,fuel:c.fuel,loss:c.wear[0]+c.wear[1],air:c.wear[2],navy:c.wear[3],
            defeated:g.defeated.includes(i),bloc:g.faction(i)};
    }).sort((a,b)=>b.vp-a.vp);
    const dates={...g.dates};
    if(g.campaignsRun.pearl?.attack)dates.pearl=g.date(g.campaignsRun.pearl.day-g.day);
    const checks=checkpoints.map(([label,date,...keys])=>{
        const actual=keys.map(k=>dates[k]);
        return {label,date,actual:actual.every(Boolean)?[...new Set(actual)].join('、'):actual.some(Boolean)?'部分發生':g.date()<date?'尚未到期':'未發生'};
    });
    const fronts=['pl','nf','brit','mo','ua','nc','ec','is','core','jp'].map(id=>[regions.find(r=>r.id===id).name,countries[g.owners[id]][0]]);
    return {date:g.date(),rows,checks,fronts,alert:g.alert,wars:g.wars.length};
}

const strict=!process.argv.includes('--free');
const runs=Number(process.argv.find(a=>a.startsWith('--runs='))?.slice(7)??1);
assert.ok(Number.isInteger(runs)&&runs>=1&&runs<=10,'局數須為 1 至 10');
const json=process.argv.includes('--json');
const reports=[];
for(let run=1;run<=runs;run++){
    const g=new Observer(strict),years=[];
    while(g.date()<'1945-12-31'){
        g.advance();
        if(!g.date().endsWith('-12-31'))continue;
        const report=snapshot(g);
        assert.equal(report.rows.length,7);
        assert.ok(!Object.values(g.owners).includes('observer'));
        for(const row of report.rows){
            assert.ok([row.power,row.industry,row.vp,...row.emptyDays].every(Number.isFinite));
        }
        years.push(report);
        if(!json)console.log('第'+run+'局',report.date,'投降國',g.defeated.join(',')||'無','國策數',report.rows.map(r=>r.id+' '+r.focus).join(' '));
    }
    reports.push(years);
    if(strict)for(const check of years.at(-1).checks)assert.equal(check.actual,check.date,check.label);
    if(!json)console.log(strict?'史實決策核對通過':'自由推演完成',g.day,'天');
}
if(json)console.log(JSON.stringify({strict,runs:reports}));
