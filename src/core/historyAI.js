import {majors} from '../data/countries.js';
import {tree} from '../data/focuses.js';

// 國策預留足夠的準備時間，不跳過前置、互斥、費用或外交限制。
const calendar={
    jp:{invasion:'1937-07-07',south:'1941-12-07'},
    de:{pact:'1939-07-10',poland:'1939-09-01',barb:'1941-06-22'},
    us:{lease:'1941-03-11'}
};
const earliest={
    'jp:h':'1940-08','us:h':'1941-12','us:oceans':'1940-05','us:manhattan':'1942-06',
    'de:japan':'1938-01','de:h':'1936-09','cn:return':'1945-01','cn:h':'1940-01','cn:tiger':'1941-06',
    'cn:joinAllies':'1941-12','su:ural':'1941-06','us:arsenal':'1941-03'
};
const plans={
    de:'p h japan',jp:'p h',fr:'p h wall',uk:'p appease h',
    cn:'p unify delay road h tiger joinAllies return',su:'p heavy purge defend h ural',
    us:'isolation p oceans arsenal h manhattan'
};
const blocked=(g,a,b)=>!g.active(a)||!g.active(b)||g.friendly(a,b)||g.war(a,b)||
    g.defeated.includes(a)||g.defeated.includes(b)||g.settlements[a]?.client||g.settlements[b]?.client||
    [g.cease,g.pacts].some(t=>t[[a,b].sort().join(':')]>g.day);

export function strictFocus(g,i){
    const list=tree(i), country=majors.includes(i), dates=calendar[i]||{};
    const options=[...(plans[i]||'').split(' '),'i','ii','iii','m','mm','mmm','storage'];
    const due=Object.entries(dates).map(([id,date])=>({id,date,f:list.find(f=>f.id===id)}))
        .filter(({id,f})=>f&&!g.has(i,id)&&g.nations[i].focus!==id);
    return list.filter(f=>!f.scenario && !dates[f.id] && (options.includes(f.id)||g.auxiliary(f)) &&
        (!country?g.auxiliary(f):true) && g.date()>=(earliest[i+':'+f.id]||'') &&
        !due.some(({date,f:pending})=>g.date()<=date && g.date(f.days+pending.days)>date) && g.can(i,f))
        .sort((a,b)=>(options.includes(a.id)?options.indexOf(a.id):100)-(options.includes(b.id)?options.indexOf(b.id):100))[0];
}

export function historyDay(g){
    const d=g.date();
    for(const [i,dates] of Object.entries(calendar)){
        if(g.player===i||!g.active(i)||g.defeated.includes(i)||g.settlements[i]?.client)continue;
        for(const [id,date] of Object.entries(dates)){
            if(g.has(i,id)||g.nations[i].focus===id)continue;
            const f=tree(i).find(x=>x.id===id);
            if(g.date(f.days-1)>=date&&d<=date)g.start(i,id);
        }
    }
    if(g.player!=='de'&&d==='1939-08-23'&&g.has('de','pact')&&!blocked(g,'de','su')){
        g.effect('de','pact');
        g.record('外交','蘇德互不侵犯條約簽署');
    }
    if(d==='1939-09-03'&&g.war('de','pl')&&g.has('de','poland')){
        for(const i of ['uk','fr'])if(i!==g.player&&!blocked(g,i,'de')&&g.nations[i].bloc===1)g.declare(i,'de');
    }
    if(g.player!=='de'&&g.has('de','poland')&&g.war('de','uk')){
        const targets={'1940-04-09':['dk','no'],'1940-05-10':['be','low','lu']};
        for(const i of targets[d]||[])if(!blocked(g,'de',i))g.declare('de',i);
    }
    if(d==='1940-05-10'&&g.war('de','fr'))g.offer('de','fr');
    if(d==='1941-12-11'&&g.player!=='de'&&g.war('jp','us')&&g.friendly('jp','de')&&!blocked(g,'de','us'))g.declare('de','us');
}

// 史實 AI 的戰役窗口只影響 AI 對 AI；有人類指揮的一側仍採用一般戰鬥規則。
export function historicalAssault(g,i,j,r,sea,base){
    if(!g.strict||i===g.player||j===g.player)return base;
    const d=g.date(), year=+d.slice(0,4);
    // 東線反攻需逐段重建補給，限制跨越波蘭直衝德國腹地的速度。
    if(i==='su'&&j==='de'&&d<'1945-01'){
        const rear=['core','sax','rh','sil','ep','poz','cz'].includes(r);
        return base*(rear ? .12 : year===1943 ? .35 : .65);
    }
    if(i==='su'&&j==='fi'&&d<'1940-03-14')return base*.12;
    if(i==='de'&&j==='fr'&&d>='1940-05-10'&&d<'1940-07-15'&&!sea&&['als','nf','norm'].includes(r))return Math.max(0,base)+28;
    if(i==='de'&&['be','lu','low'].includes(j)&&year===1940&&!sea)return Math.max(0,base)+18;
    if(i==='de'&&j==='su'&&d<'1941-11'&&!sea&&['ua','by','lv','lw','lt','vil','ee'].includes(r))return Math.max(0,base)+9;
    if(i==='de'&&j==='su'&&r==='mo'&&d<'1942')return base*.15;
    if(i==='jp'&&j==='cn'&&year<=1938&&['nc','ec','sd','zj','ah'].includes(r))return base+8;
    return base;
}
export function historicalOrders(g,i,f){
    const d=g.date(),j=f.enemy;
    if(i===g.player||j===g.player)return;
    if(i==='jp'&&j==='cn'&&d>='1938-01'&&d<'1944-04'||
       i==='cn'&&j==='jp'&&d<'1944'||
       i==='fr'&&j==='de'&&(d<'1940-07'||g.owners.nf==='de'&&d<'1944-06-06')||
       ['us','uk','fr'].includes(i)&&j==='jp'&&f.sea&&d<'1944-06'||
       ['uk','us'].includes(i)&&j==='de'&&f.sea&&d<'1944-06-06'||
       i==='su'&&j==='de'&&d<'1941-12'){
        f.mode=2;return;
    }
    if(i==='de'&&j==='su'&&d>='1941-12'&&d<'1943-07'){
        f.mode=1;return;
    }
    if(i==='su'&&j==='de'&&d<'1943-07' ||
       i==='de'&&j==='uk'&&f.sea){
        f.weight=1;f.mode=1;
    }
}
