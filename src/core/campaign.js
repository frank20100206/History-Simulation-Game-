import {TradeState} from './trade.js';
import {ids} from './state.js';
import {provinceIndex as area,regions} from '../data/mapData.js';
import {orders,africa,staff,reserveStaff,medals} from '../data/campaigns.js';
const sum=a=>a.reduce((x,y)=>x+y,0);
const pair=(a,b)=>[a,b].sort().join(':');
const byId=id=>orders.find(x=>x[0]===id);
const seaActions=['midway','leyte','siege','barge'];
export class Campaign extends TradeState {
    councils=[];
    merits={};
    settlements={};
    treatyHomes={};
    campaignsRun={};
    windowsOpen={};
    commanders={};
    service={};
    ribbons={};
    peaceDays=0;
    general(i){
        return this.commanders[i]?reserveStaff[i]:staff[i];
    }
    commissionAlt(){
        const i=this.player,c=this.nations[i];
        if(!reserveStaff[i]||c.pp<30)return;
        c.pp-=30;
        const action=c.command[0]?'改任':'任命';
        c.command[0]=true;
        this.commanders[i]=!this.commanders[i];
        this.record('事件','陸軍指揮官'+action,this.general(i)[0]+' · −30 政治點');
    }
    experience(i,k){
        return Math.min(5,Math.floor((this.service[i+':'+k+(k?'':Number(!!this.commanders[i]))]||0)/8));
    }
    commandWeek(i){
        const c=this.nations[i];
        c.command.forEach((on,k)=>{
            if(!on||[c.army,c.navy,c.air][k]<=0)return;
            const key=i+':'+k+(k?'':Number(!!this.commanders[i]));
            this.service[key]=(this.service[key]||0)+1;
        });
    }
    commandRate(i,dest,sea){
        if(!this.nations[i].command[0])return 1;
        const [,,type,bonus]=this.general(i)||[];
        const match=type==='sea'?sea:type==='desert'?africa.includes(dest):!sea&&area[dest].terrain===type;
        return 1+this.experience(i,0)*.01+(match?bonus:0);
    }
    reasonFor(id){
        const [,a,b,site,prior]=byId(id),o=this.owners;
        if(this.strict&&a!==this.player){
            const earliest={italy:'1940-06-10',compass:'1940-12',korps:'1941-02',siege:'1940-06',crusader:'1941-11',desert:'1942-10',
                sicily:'1943-07',dynamo:'1940-05-26',eagle:'1940-07',uranus:'1942-11',bagration:'1944-06',burma:'1942',ichi:'1944-04',hunan:'1945-04',midway:'1942-06',leyte:'1944-10',cobra:'1944-07',france:'1940-06'};
            if(this.date()<(earliest[id]||''))return '尚未到達史實行動時期';
        }
        if(this.campaignsRun[id])return '已結案';
        if(this.defeated.includes(a)||this.defeated.includes(b)||!this.active(a)||!this.active(b))return '交戰方已退出';
        if(this.friendly(a,b))return '雙方同盟';
        if(this.settlements[a]?.client||this.settlements[b]?.client)return '傀儡政府無法主導原戰役';
        if(o[site]!==a)return '需控制'+area[site].name;
        if(id==='pearl'){
            if(!this.has('jp','south'))return '需完成南進論';
            if(o.pac!=='us'||this.war(a,b)||this.losses['jp:us']!==undefined)return '須為首次開戰且美方保有夏威夷';
            if(!this.intervene(a,b)||this.cease['jp:us']>this.day||this.pacts['jp:us']>this.day)return '外交條約限制';
            return '';
        }
        if(id==='italy'){
            if(!this.war('de','uk')||!this.friendly('de','it')||!this.active('it')||this.war('it','uk')||this.friendly('it','uk')||this.pacts['it:uk']>this.day||this.cease['it:uk']>this.day)return '需德英交戰、義大利仍是未參戰盟友且無對英條約';
            if(this.owners.it!=='it'||this.owners.libya!=='it'||this.stability('it')<30)return '義大利須控制本土及的黎波里，穩定度至少 30%';
            return '';
        }
        if(!this.war(a,b))return '需與'+this.title(b)+'交戰';
        if(prior&&(!this.campaignsRun[prior]||this.day<this.campaignsRun[prior].day+35))return '需在「'+byId(prior)[5]+'」結案 35 天後';
        if(id==='korps'&&(!this.war('it','uk')||!this.friendly('it','de')||o.libya!=='it'))return '義軍須保有的黎波里且與德國並肩對英作戰';
        if(['compass','crusader','desert'].includes(id)&&!['libya','beng','tobruk','alamein'].some(r=>o[r]==='it'))return '義軍已撤離北非';
        if(id==='dynamo'&&(!this.war('de','fr')||![o.low,o.be,o.nf].includes('de')))return '需德軍攻法並進入低地或法北';
        if(id==='uranus'&&![o.ua,o.crime,o.cau].includes('de'))return '德軍尚未進入南翼';
        if(id==='leyte'&&o.ph!=='jp')return '菲律賓未失守';
        if(id==='hunan'&&![o.hn,o.cc,o.gx].includes('jp'))return '日軍未進入華中或廣西';
        if(id==='france'&&o.nf!=='de')return '法北尚未淪陷';
        return '';
    }
    orderText(id,attack){
        if(id==='italy')return attack?'消耗 10 補給支援義大利，義大利對英宣戰，開闢北非戰線。':'保留補給，穩定 +2，不要求義大利參戰。';
        if(id==='pearl')return attack?'消耗 10 燃料、對美宣戰。美艦隊 −18%、美方額外支持 +10，日本 60 天內西太平洋制海貢獻 +20%。':'不主動對美宣戰，穩定 +3，放棄奇襲機會。';
        if(!attack)return '穩定 +2、補給 +10，放棄本次攻勢。';
        const effect=seaActions.includes(id)?'對應海區制海貢獻 +20%':id==='eagle'?'歐洲制空貢獻 +20%':id==='evac'?'烏拉爾新建軍廠一座':id==='dynamo'?'回收 5 萬人力':id==='korps'?'義軍獲援 4 師，北非推進 +20%':byId(id)[6].split(' ').map(r=>area[r].name).join('、')+'推進 +20%';
        return '消耗 10 補給，'+effect+(['evac','dynamo'].includes(id)?'':'，持續 60 天');
    }
    canSpend(id){
        const c=this.nations[byId(id)[1]];
        return id==='pearl'?c.fuel>=10&&c.navy>0&&c.air>0:id==='evac'?this.free('ural')>0&&c.stock>=10:c.stock>=10;
    }
    chooseOrder(id,choice,ai=false){
        const row=byId(id);
        if(!row||!this.windowsOpen[id]||this.reasonFor(id))return;
        const [,a,b,,,,,yes,no]=row,c=this.nations[a],attack=choice==='go';
        if((!ai&&this.player!==a)||(attack&&!this.canSpend(id)))return;
        if(attack){
            if(id==='pearl'){
                this.declare(a,b);
                if(!this.war(a,b))return;
                c.fuel-=10;
                this.nations.us.navy*=.82;
                this.grant('us',{ws:10});
                this.tension(12,'珍珠港行動');
            }else{
                c.stock-=10;
                if(id==='italy'){
                    this.nations.it.stock=Math.min(this.storage('it').stock,this.nations.it.stock+10);
                    this.declare('it','uk');
                }
                if(id==='evac')this.addBuilding('ural',1);
                if(id==='dynamo')this.grant(a,{men:5});
                if(id==='korps')this.grant('it',{army:4});
            }
        }else{
            this.grant(a,{st:id==='pearl'?3:2});
            if(!['pearl','italy'].includes(id))c.stock=Math.min(this.storage(a).stock,c.stock+10);
        }
        this.campaignsRun[id]={day:this.day,attack};
        delete this.windowsOpen[id];
        if(id==='pearl'&&attack&&this.player==='us')this.bulletin('珍珠港遇襲','太平洋艦隊受創，海軍力量 −18%，戰爭支持額外 +10。');
        this.record('事件',row[5]+' · '+(attack?yes:no),this.title(a)+'　'+this.orderText(id,attack),'',[a,b].includes(this.player));
    }
    reviewOrders(){
        for(const [id,a,,,,name] of orders){
            if(this.reasonFor(id)){delete this.windowsOpen[id];continue;}
            if(!this.windowsOpen[id]){
                this.windowsOpen[id]=this.day+30;
                if(a===this.player)this.record('事件',name+' · 可下令','值勤簿 → 戰略決策，30 天後採保守方案','',true);
            }
            if(a!==this.player||this.day>=this.windowsOpen[id])
                this.chooseOrder(id,a!==this.player&&this.canSpend(id)&&(this.strict||Math.random()<.7)?'go':'hold',true);
        }
    }
    theaterRate(i,dest,sector=-1){
        let extra=0;
        for(const [id,r] of Object.entries(this.campaignsRun)){
            if(!r.attack||r.day+60<=this.day||['italy','evac','dynamo'].includes(id))continue;
            const row=byId(id);
            if(!row||i!==(id==='korps'?'it':row[1])||!this.war(i,row[2]))continue;
            const zone=({pearl:3,midway:3,leyte:3,siege:2,barge:1,eagle:5})[id];
            if(zone!==undefined?zone===sector:sector===-1&&row[6].split(' ').includes(dest))extra+=.2;
        }
        return 1+Math.min(.4,extra);
    }

    openCouncil(loser,winners,victor,remaining){
        const p=this.player;
        if(!winners.includes(p)||!this.active(p))return;
        const claims=winners.map(i=>[...new Set([...(this.acquired[i+':'+loser]||[]),...(i===victor?remaining:[])])]
            .filter(r=>this.owners[r]===i&&this.core(r)===loser));
        const rows=winners.map((i,k)=>[
            sum(claims[k].filter(r=>!remaining.includes(r)).map(r=>area[r].vp)),
            this.losses[loser+':'+i]||0,this.losses[i+':'+loser]||0,this.merits[i+':'+loser]||0,
            this.corps.filter(x=>x.from===i&&winners.includes(x.to)).length+this.sales(i).filter(t=>t.kind==='aid'&&winners.includes(t.buyer)).length
        ]);
        const scores=rows.map(row=>sum(row.map((n,k)=>n*[35,25,15,15,10][k]/(sum(rows.map(x=>x[k]))||1))));
        const shares=scores.map(n=>sum(scores)?n/sum(scores):1/winners.length);
        // 各方優先保留已佔領的核心，剩餘地區依戰功分配。
        const zones=claims.flat().sort((a,b)=>area[b].vp-area[a].vp);
        if(!zones.length)return;
        const value=sum(zones.map(r=>area[r].vp)),used=winners.map(()=>0);
        const allocation={};
        for(const r of zones){
            const k=winners.reduce((best,_,n)=>shares[n]*value-used[n]>shares[best]*value-used[best]?n:best,0);
            allocation[r]=winners[k];
            used[k]+=area[r].vp;
        }
        const points=Math.round(value*shares[winners.indexOf(p)])+5;
        this.councils.push({loser,winners,allocation,shares,points,draft:{},terms:'none'});
    }
    price(r,mode){
        const c=this.councils[0];
        if(mode==='take')return area[r].vp+(c.allocation[r]===this.player?0:4);
        return mode==='puppet'?Math.ceil(area[r].vp/2):0;
    }
    bill(c=this.councils[0]){
        return sum(Object.entries(c.draft).map(([r,m])=>this.price(r,m)))+(c.terms==='none'?0:4);
    }
    draft(r,mode){
        const c=this.councils[0];
        if(!c)return;
        if(r==='terms'){
            if(!['none','debt','rights','demil'].includes(mode))return;
            c.terms=mode;
        }else if(c.allocation[r]&&['take','puppet','free','ally','default'].includes(mode)){
            if(mode==='ally'&&!c.winners.some(i=>i!==this.player))return;
            c.draft[r]=mode;
        }
    }
    ratify(){
        const c=this.councils[0],p=this.player;
        if(!c||this.bill(c)>c.points)return false;
        const j=c.loser,subject=this.nations[j],entries=Object.entries(c.allocation);
        const modes=new Set(Object.values(c.draft));
        const client=modes.has('puppet'),released=modes.has('free');
        if(client&&released||!client&&!released&&c.terms!=='none')return false;
        const notes=[];
        for(const [r,owner] of entries){
            if(!c.winners.includes(this.owners[r]))continue;
            const m=c.draft[r];
            const to=m==='take'?p:['free','puppet'].includes(m)?j:m==='ally'?c.winners.find(i=>i!==p):owner;
            if(m==='take'&&owner!==p)this.change(p,owner,-20);
            if(m==='ally')this.change(p,to,10);
            this.transfer(r,to,'和平移交');
            notes.push(area[r].name+' → '+this.title(to));
        }
        if((client||released)&&this.active(j)){
            this.defeated=this.defeated.filter(x=>x!==j);
            this.treatyHomes[j]=this.land(j).map(r=>r.id);
            subject.bloc=client?this.nations[p].bloc:0;
            for(const i of c.winners){
                this.guarantees=this.guarantees.filter(x=>x!==j+':'+i&&x!==i+':'+j);
            }
            if(client)this.guarantees.push(p+':'+j);
            subject.army=Math.max(1,Math.min(subject.army,5));
            subject.tanks=Math.min(subject.tanks,subject.army);
            subject.navy*=.25;subject.air*=.25;
            this.population(j);
            for(const i of c.winners)this.cease[pair(i,j)]=this.day+365;
            this.relations[pair(p,j)]=client?55:30;
            this.settlements[j]={patron:p,client,terms:c.terms,end:this.day+1095};
            this.reputation(p,client?-3:8,client?'建立傀儡政府':'恢復獨立');
            notes.push((client?'傀儡政府':'恢復獨立')+' · '+({none:'無附約',debt:'戰爭賠款',rights:'資源權',demil:'非軍事化'})[c.terms]);
        }
        if(modes.has('take'))this.tension(4,'和平會議吞併');
        this.councils.shift();
        this.record('外交',this.title(j)+'和平會議閉幕',notes.join('、'),'',true);
        this.award('treaty');
        this.updateModifiers();
        return true;
    }
    treatyDay(){
        for(const [j,t] of Object.entries(this.settlements)){
            const i=t.patron,a=this.nations[i],b=this.nations[j];
            if(!this.active(i)||!this.active(j)||this.war(i,j)||(!t.client&&this.day>=t.end)){
                delete this.settlements[j];continue;
            }
            if(t.client||t.end>this.day&&t.terms==='rights'){
                const n=Math.min(b.reserves[0],this.storage(i).raw-a.reserves[0],(t.client ? .5 : 0)+(t.end>this.day&&t.terms==='rights'?1:0));
                if(n>0){a.reserves[0]+=n;b.reserves[0]-=n;}
            }
            if(t.end>this.day&&t.terms==='debt'){
                const n=Math.min(b.pp, .3);
                if(n>0){b.pp-=n;a.pp+=n;}
            }
        }
    }
    award(id){
        if(this.ribbons[id])return;
        this.ribbons[id]=this.date();
        this.record('成就','★ '+medals.find(m=>m[0]===id)[1],this.title(this.player)+'獲頒勳章','',true);
    }
    checkMedals(){
        const i=this.player,o=this.owners,own=r=>o[r]===i,all=s=>s.split(' ').every(own);
        if(!this.active(i))return;
        if(this.foes(i).length){
            const control=this.nations[i].control;
            if(control.slice(0,5).every(x=>x>=60))this.award('sea');
            if(control.slice(5).every(x=>x>=60))this.award('sky');
        }
        if(this.peaceDays>=3653)this.award('peace');
        if(all('gib malta suez'))this.award('canal');
        if(({de:own('brit'),uk:all('tunis libya beng tobruk alamein alex suez'),
            fr:own('nf')&&this.parisLost,su:all('mo core'),jp:all('fe yakut baikal'),
            cn:all('man jl hl tw twc tws')&&regions.every(r=>r.owner!=='cn'||own(r.id)),
            us:new Set(this.sales('us').filter(t=>t.kind==='aid'&&this.flow(t.buyer,t).units>0).map(t=>t.buyer)).size>=5})[i])this.award(i);
        if(this.day%7===0){
            const oil=r=>r.resources.oil;
            if(sum(this.land(i).map(oil))*2>=sum(regions.map(oil)))this.award('oil');
            if(this.nations[i].bloc&&sum(regions.map(r=>own(r.id)||this.friendly(i,o[r.id])?r.vp:0))>=.75*sum(regions.map(r=>r.vp)))this.award('order');
            const plants=regions.map(r=>sum(this.areaFactories(r.id)));
            if(sum(plants.filter((_,k)=>own(regions[k].id)))*2>=sum(plants))this.award('industry');
        }
    }
}
