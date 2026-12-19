import {equipmentCost} from '../data/command.js';

// 軍需按實際前線配兵比例加權。待命、固守、均衡、突破與大型攻勢分開計價。
export function consumption(g,i,c,modifier){
    const base=((c.army-c.tanks)*.004+c.tanks*.020+c.air*.014+c.navy*.018)*modifier;
    const fronts=g.foes(i).length?g.deployments(i,false):null;
    const major=fronts&&Object.entries(g.operations).some(([key,op])=>key!=='final'&&op.side===i&&op.end>g.day&&op.choice===0);
    const tempo=!fronts?.length?(fronts ? .6 : .25):major?3:
        fronts.reduce((n,f)=>n+f.share*[1.5,1,.6,2.2][f.mode],0);
    return {tempo,upkeep:base*tempo};
}

// 先補充彈藥，再讓四條裝備線按比例共用剩餘材料。已入庫的批次不重複收費。
export function manufacture(c,stores,income,capacity,upkeep,bonus){
    const pool=income.map((n,k)=>Math.max(0,c.reserves[k]+n));
    const target=Math.max(0,Math.min(capacity,stores.stock-c.stock+upkeep-bonus));
    const ammo=Math.min(target,pool[0]/4);
    pool[0]-=ammo*4;
    const kitCapacity=Math.min(1.5,Math.max(0,capacity-upkeep));
    const planned=c.kits.map((n,j)=>{
        const weight=c.priority===j+1?1.3:c.priority ? .9 : 1;
        return Math.max(0,Math.min(stores.kits-n,weight*kitCapacity/[10,21,18,28][j]));
    });
    const amounts=rates=>pool.map((_,k)=>rates.reduce((s,r,j)=>s+r*equipmentCost[j][k],0));
    const wanted=amounts(planned);
    const gaps=wanted.map((n,k)=>n?Math.max(0,1-pool[k]/n):0);
    const rates=planned.map((r,j)=>r*(1-Math.max(...equipmentCost[j].map((n,k)=>n?gaps[k]:0))));
    const used=amounts(rates);
    used[0]+=ammo*4;
    const industrial=target?ammo/target:1;
    gaps[0]=Math.max(gaps[0],1-industrial);
    const stock=ammo+bonus;
    const short=upkeep?Math.max(0,1-(stock+c.stock)/upkeep):0;
    return {stock,short,rates,used,gaps,industrial};
}
