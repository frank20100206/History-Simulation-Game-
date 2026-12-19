import {Campaign} from './campaign.js';
import {ids} from './state.js';
import {majors} from '../data/countries.js';
import {ports,sectors} from '../data/dispatches.js';
import {links, routes} from '../data/mapData.js';

const pair=(a,b)=>[a,b].sort().join(':');
const seaLinks=new Set(routes.map(([a,b])=>pair(a,b)));
const missions=[
    [['艦隊決戰',1.25,1.25,'制海評分 +25%，自身艦損 +25%'],
     ['船團護航',1,0.75,'艦損 −25%，敵方破交損失 −70%'],
     ['潛艇破交',0.85,1.1,'制海評分 −15%，艦損 +10%，截斷沿岸敵國燃料'],
     ['登陸支援',0.9,1.15,'制海評分 −10%，艦損 +15%，支援跨海攻勢']],
    [['爭奪制空',1.25,1.25,'制空評分 +25%，自身空損 +25%'],
     ['防空攔截',1,0.75,'空損 −25%，敵方轟炸損失 −70%'],
     ['戰略轟炸',0.85,1.1,'制空評分 −15%，空損 +10%，摧毀敵方補給庫存'],
     ['近距支援',0.9,1.15,'制空評分 −10%，空損 +15%，支援陸上攻勢']]
];
export class WarCommand extends Campaign {
    objectives={};
    sorties={};
    airSeaLog=[];
    aggressors={};
    deadlines={};
    crisis=null;
    objectivesFor(i,key){
        const targets={};
        for(const [x,y] of links){
            const [home,id]=this.owners[x]===i?[x,y]:[y,x],j=this.owners[id];
            if(this.owners[home]!==i||!this.war(i,j)||this.frontKey(i,j,seaLinks.has(pair(x,y)))!==key)continue;
            targets[id]=(targets[id]||0)+1;
        }
        return targets;
    }
    concentrate(key,id){
        if(!id){delete this.objectives[key];return;}
        if(this.objectivesFor(this.player,key)[id])this.objectives[key]=id;
    }
    missionList(k){return missions[+(k>=5)];}
    task(i,k){
        if(i===this.player)return this.nations[i].tasks[k]??0;
        const c=this.nations[i];
        if(c.control[k]<40)return 1;
        if(c.control[k]<60)return 0;
        return k<5?2:3;
    }
    assignMission(k,n){
        if(!Number.isInteger(k)||k<0||k>7||!Number.isInteger(n)||!this.missionList(k)[n])return;
        this.nations[this.player].tasks[k]=n;
    }
    basesAt(i,k){
        return k<5?ports[k].filter(id=>this.owners[id]===i).length:this.land(i).filter(r=>r.t===k-5).length;
    }
    sectorReach(i,k){
        const o=this.nations[i].office,bases=this.basesAt(i,k);
        if(bases)return .5+Math.min(6,bases)*.3;
        // 無當地據點只能透過優先派遣進行有限的遠程行動。
        return (k<5?o.seaFocus:o.airFocus)===k?.35:0;
    }
    // 依結算前兵力同步派遣，避免先扣除的損失影響另一方戰果。
    resolveSorties(force,tasks){
        const results={},own=this.player;
        for(const i of ids){
            const c=this.nations[i], enemies=this.foes(i);
            if(!enemies.length)continue;
            const fuel=this.production(i).fuel;
            const weights=sectors.map((_,k)=>this.sectorWeight(i,k)*this.sectorReach(i,k));
            results[i]=sectors.map((_,k)=>{
                const sea=k<5, n=tasks[i][k],choice=this.missionList(k)[n];
                const deployed=(sea?c.navy:c.air)*weights[k]/Math.max(.001,weights.reduce((s,w,h)=>s+((h<5)===sea?w:0),0));
                const enemy=enemies.reduce((s,j)=>s+force[j][k],0);
                const loss=deployed*(sea?.015:.027)*choice[2]*enemy/Math.max(.01,force[i][k]+enemy);
                const scale=c.control[k]<40?0:c.control[k]<60?.5:1;
                const intensity=scale*Math.min(1,deployed*fuel/3);
                return {n,deployed,loss,support:n===3?.24*intensity:0,damage:0,received:0,
                    raid:n===2?intensity*Math.min(sea?12:8,deployed*1.8):0};
            });
        }
        for(const [i,rows] of Object.entries(results)){
            const c=this.nations[i];
            rows.forEach((row,k)=>{
                const sea=k<5,unit=sea?'navy':'air',index=sea?3:2;
                const gear=Math.min(c.stock,row.loss*(sea?4:3));
                c[unit]=Math.max(0,c[unit]-row.loss);
                c.stock-=gear;
                c.kits[index]=Math.max(0,c.kits[index]-row.loss/(sea?6:8));
                c.casualties+=row.loss*(sea?.24:.14);
                for(const wear of [c.weekWear,c.wear]){wear[index]+=row.loss;wear[4]+=gear;}
                const foes=this.foes(i),sum=foes.reduce((s,j)=>s+force[j][k],0);
                for(const j of foes){
                    const id=j+':'+i;
                    this.merits[id]=(this.merits[id]||0)+row.loss*force[j][k]/Math.max(.01,sum);
                }
            });
        }
        // 先扣所有出擊消耗，再按敵方可用庫存結算破交與轟炸。
        for(const [i,rows] of Object.entries(results)){
            rows.forEach((row,k)=>{
                const sea=k<5;
                if(!row.raid)return;
                const targets=this.foes(i).filter(j=>this.basesAt(j,k)>0);
                for(const j of targets){
                    const target=results[j][k];
                    const amount=row.raid/targets.length*(target.n===1?.3:1);
                    const hit=Math.min(amount,sea?this.volume(j):this.nations[j].stock);
                    if(sea)this.setVolume(j,this.volume(j)-hit);
                    else this.nations[j].stock-=hit;
                    row.damage+=hit;target.received+=hit;
                }
            });
        }
        this.sorties=results;
        if(!results[own])return;
        const report=results[own].map((r,k)=>{
            const hit=this.foes(own).reduce((s,j)=>s+results[j][k].loss*force[own][k]/Math.max(.01,this.foes(j).reduce((x,v)=>x+force[v][k],0)),0);
            r.hit=hit;
            const resource=k<5?'燃料':'補給';
            return sectors[k]+' '+this.missionList(k)[r.n][0]+' · 我損 '+r.loss.toFixed(2)+'／敵損 '+hit.toFixed(2)+' · '+resource+' 敵損 '+r.damage.toFixed(1)+'／我損 '+r.received.toFixed(1);
        });
        this.airSeaLog.unshift({date:this.date(),report});
        this.airSeaLog.length=Math.min(this.airSeaLog.length,4);
        this.record('戰報','海空戰果週報',report.join('。'));
    }

    expansionRisk(i){
        const recent=(this.gains[i]||[]).filter(d=>d>this.day-120).length;
        const occupied=this.land(i).filter(r=>this.occupied(r.id)).length;
        const wars=this.foes(i).filter(j=>this.aggressors[pair(i,j)]===i&&this.active(j));
        return {recent,occupied,wars};
    }
    canInterveneAgainst(i,j){
        const key=pair(i,j);
        return i!==j&&j!==this.player&&this.active(j)&&!this.friendly(i,j)&&!this.war(i,j)
            &&!(this.cease[key]>this.day||this.pacts[key]>this.day)&&this.intervene(j,i)
            &&!this.settlements[j]?.client&&this.surrender(j)<this.limit(j);
    }
    signatories(i,wars){
        const willing=j=>this.canInterveneAgainst(i,j)&&!wars.some(v=>this.war(v,j));
        const leaders=majors.filter(j=>willing(j)&&this.rel(i,j)<=0&&(this.boss(j)||!this.nations[j].bloc));
        return ids.filter(j=>willing(j)&&leaders.some(b=>j===b||this.friendly(j,b)&&this.stability(j)>=30));
    }
    checkCrisis(){
        if(this.crisis){
            const q=this.crisis;
            q.wars=q.wars.filter(j=>this.active(j)&&this.war(q.target,j));
            q.signers=q.signers.filter(j=>this.canInterveneAgainst(q.target,j)&&!q.wars.some(v=>this.war(v,j)));
            if(!this.active(q.target)||!q.wars.length||!q.signers.length){
                this.record('外交','最後通牒撤回','停火要求已失去對象或聯署國退出。','',true);
                this.crisis=null;
            }else if(this.day>=q.until)this.resolveDemand(false);
            return;
        }
        if(this.alert<75||this.day%7)return;
        for(const i of [this.player,...majors.filter(j=>j!==this.player)]){
            if(this.strict&&i!==this.player)continue;
            if(!this.active(i)||this.deadlines[i]>this.day||!this.foes(i).length)continue;
            const {recent,occupied,wars}=this.expansionRisk(i);
            if(!wars.length||!(recent>=5||occupied>=10&&recent>=1))continue;
            const signers=this.signatories(i,wars);
            if(signers.length<2)continue;
            this.deadlines[i]=this.day+180;
            this.crisis={target:i,wars,signers,until:this.day+14,seen:false};
            this.record('外交','聯合最後通牒 · '+this.title(i),signers.map(j=>this.title(j)).join('、')+'要求在 14 天內與'+wars.map(j=>this.title(j)).join('、')+'停戰，否則參戰。','',true);
            if(i!==this.player)this.resolveDemand(this.power(i)<signers.concat(wars).reduce((s,j)=>s+this.power(j),0)*.8);
            return;
        }
    }
    answerDemand(choice){
        if(this.crisis?.target!==this.player)return;
        this.checkCrisis();
        if(!this.crisis)return;
        if(choice==='later')this.crisis.seen=true;
        else if(['yes','no'].includes(choice))this.resolveDemand(choice==='yes');
    }
    resolveDemand(accept){
        const {target:i,wars,signers}=this.crisis;
        this.crisis=null;
        if(accept){
            for(const j of wars)if(this.war(i,j)){
                this.peace(i,j);
                this.cease[pair(i,j)]=this.day+180;
            }
            this.tension(-8,this.title(i)+'接受聯合停戰');
            this.record('外交',this.title(i)+'接受停戰',wars.map(j=>this.title(j)).join('、')+'維持現狀，停戰 180 天。','',true);
        }else{
            const joined=signers.filter(j=>{
                if(!this.canInterveneAgainst(i,j))return false;
                this.declare(j,i,false);
                delete this.aggressors[pair(i,j)];
                return this.war(j,i);
            });
            this.record('外交',this.title(i)+'拒絕停戰 · 聯合干預',joined.map(j=>this.title(j)).join('、')+'參戰。','',true);
        }
    }
}
