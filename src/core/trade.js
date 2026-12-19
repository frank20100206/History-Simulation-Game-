import { CampaignState, ids } from './state.js';
import { routes } from '../data/mapData.js';
import { ports, sectors } from '../data/dispatches.js';
import { commodities } from '../data/strategies.js';

export const deals = {
    normal: ['一般貿易',180,0,'隨市場調整，每 3 單位占用 1 民廠。'],
    long: ['長期資源協定',365,20,'好感 20，鎖定簽約價格與出口配額，仍受禁運及運輸損失影響。'],
    pact: ['互不侵犯暨貿易',365,35,'好感 40、雙方信用 45，簽訂一年互不侵犯，免除陣營限額。解約不解除互不侵犯。'],
    barter: ['補給換物資',120,0,'好感 10，以補給付款，每 3 單位每日交換 1 補給，隨價格調整。'],
    aid: ['盟友租借援助',90,0,'盟友間免民廠費。請求援助須好感 60、信用 50，限每日 3 單位。主動援助由提供國支付政治點。'],
    transit: ['中立國轉口',90,20,'經友好中立國轉運，運費加五成，只可繞過陣營限額，無法繞過交戰或明令禁運。']
};
const pair=(i,j)=>[i,j].sort().join(':');
const strategic=k=>[0,2,4,5].includes(k);

export class TradeState extends CampaignState {
    credit(i){return this.nations[i].credit ?? 60;}
    reputation(i,delta,reason){
        const old=this.credit(i), n=Math.max(0,Math.min(100,old+delta));
        if(n===old)return;
        this.nations[i].credit=n;
        this.creditLog.unshift({i,date:this.date(),delta:n-old,reason});
        this.creditLog.length=Math.min(this.creditLog.length,150);
        if(i===this.player)this.record('外交','外交信用 '+old+' → '+n,reason);
    }
    underBoycott(i,j){
        return (this.boycotts[i+':'+j]||0)>this.day || (this.boycotts[j+':'+i]||0)>this.day;
    }
    collective(j){
        const i=this.player,c=this.nations[i];
        if(!this.boss(i)||this.alert<50||c.pp<50||i===j||!this.active(j)||this.friendly(i,j)||this.underBoycott(i,j))return false;
        c.pp-=50;
        for(const a of ids.filter(x=>x===i||this.friendly(i,x))){
            this.boycotts[a+':'+j]=this.day+180;
            this.sever(a,j);
        }
        this.change(i,j,-25);
        this.record('外交',this.faction(i)+'對'+this.title(j)+'實施集體禁運','180 天內停止雙向貿易', '',true);
        return true;
    }
    intermediary(i,j){
        return ids.find(x=>x!==i&&x!==j&&!this.nations[x].bloc&&this.active(x)&&!this.foes(x).length&&
            [i,j].every(y=>this.rel(y,x)>=0&&!this.tradeBlocked(y,x)));
    }
    route(i,j,via){
        if(via&&this.nations[via]){
            const first=this.route(j,via),last=this.route(via,i);
            return {name:first.name+' → '+last.name,rate:first.rate*last.rate};
        }
        const a=this.land(i),b=this.land(j);
        if(a.some(r=>r.neighbors.some(n=>this.owners[n]===j&&!routes.some(l=>l.includes(n)&&l.includes(r.id)))))
            return {name:'陸路鐵運',rate:1};
        const ocean=land=>{
            const port=ports.findIndex(list=>land.some(r=>list.includes(r.id)));
            if(port>=0)return port;
            const r=land.find(x=>x.capital)||land[0];
            return r?.t===0?1:r?.t===2?0:3;
        };
        const zones=[...new Set([ocean(a),ocean(b)])];
        let rate=1;
        for(const side of [i,j]){
            if(!this.foes(side).length)continue;
            const v=Math.min(...zones.map(z=>this.nations[side].control[z]??50));
            rate=Math.min(rate,v>=80?1:v>=60?.95:v>=40?.8:v>=20?.55:.25);
        }
        return {name:zones.map(z=>sectors[z]).join('、'),rate};
    }
    terms(i,j,k,kind='normal',contract=null){
        const a=this.nations[i],b=this.nations[j],ally=this.friendly(i,j);
        const rival=a.bloc&&b.bloc&&!ally;
        const pact=kind==='pact'||this.pacts[pair(i,j)]>this.day;
        const via=kind==='transit'?(contract?contract.via:this.intermediary(i,j)):null;
        const rel=this.rel(i,j),level=this.alert;
        let reason='',quota=12;
        if(!this.active(i)||!this.active(j)||i===j)reason='無有效貿易對象';
        else if(this.war(i,j))reason='雙方交戰';
        else if(this.tradeBlocked(i,j))reason='禁運或反霸權制裁';
        else if(rel<0)reason='雙邊關係為負';
        else if(kind==='aid'&&!ally)reason='僅限盟友';
        else if(kind==='transit'&&(!via||!this.active(via)||this.nations[via].bloc||this.foes(via).length||[i,j].some(y=>this.tradeBlocked(y,via)||this.rel(y,via)<0)))reason='缺少合格中立轉口國';
        else if(!contract){
            if(kind==='aid'&&i===this.player&&(rel<60||this.credit(i)<50))reason='請求援助需好感 60、信用 50';
            if(kind==='barter'&&rel<10)reason='交換需好感 10';
            if(kind==='long'&&rel<20)reason='長約需好感 20';
            if(kind==='pact'&&(rel<40||Math.min(this.credit(i),this.credit(j))<45))reason='需好感 40、雙方信用 45';
        }
        if(rival&&!pact&&kind!=='transit'){
            if(level>=100||level>=75&&strategic(k))reason ||= '陣營貿易封鎖';
            else if(level>=75||level>=50&&strategic(k))quota=6;
        }
        if(kind==='aid')quota=3;
        if(kind==='long'&&contract)quota=12;
        if(kind==='transit')quota=6;
        const premium=ally?0:level>=100?.5:level>=75?.35:level>=50?.2:level>=25&&strategic(k)?.1:0;
        const price=kind==='aid'?0:contract?.price??((1+premium+Math.max(0,60-this.credit(i))*.01)*(via?1.5:1));
        const payer=kind==='aid'&&j===this.player?j:i;
        const cost=(this.nations[payer].office.staff[1]===2?20:40)+deals[kind][2];
        return {quota,reason,price,cost,payer,via};
    }
    quote(i,j,k,qty,kind='normal'){
        const t=this.terms(i,j,k,kind);
        const max=Math.min(t.quota,this.supplyLeft(j,k));
        const fee=kind==='barter'?0:Math.ceil(qty/3)*t.price;
        const arms=kind==='barter'?qty*t.price/3:0;
        const route=this.route(i,j,t.via);
        const reason=t.reason||(this.nations[i].contracts.some(x=>x.source===j&&x.k===k)?'同資源協議已存在':
            qty>max?'供應量或配額不足':this.nations[t.payer].pp<t.cost?'簽約方政治點不足':
            fee&&this.production(i).available<fee+1?'買方須保留 1 座民廠':arms>this.nations[i].stock?'買方補給不足':'');
        return {...t,reason,max,fee,arms,route};
    }
    sign(i,j,k,qty,kind='normal'){
        if(!Object.hasOwn(deals,kind)||!Number.isInteger(k)||k<0||k>5||!Number.isInteger(qty)||qty<1||!this.nations[i]||!this.nations[j])return false;
        const q=this.quote(i,j,k,qty,kind);
        if(q.reason)return false;
        const end=this.day+deals[kind][1];
        this.nations[q.payer].pp-=q.cost;
        if(kind==='pact')this.pacts[pair(i,j)]=Math.max(end,this.pacts[pair(i,j)]||0);
        this.nations[i].contracts.push({source:j,k,qty,end,kind,via:q.via,price:kind==='long'?q.price:undefined});
        this.change(i,j,10);
        this.syncTrade(i);
        this.record('外交',deals[kind][0]+' · '+this.title(j)+' → '+this.title(i),commodities[k]+' 每日 '+qty+'，至 '+this.date(end-this.day));
        return true;
    }
    flow(i,t){
        const j=t.source,kind=t.kind||'normal',q=this.terms(i,j,t.k,kind,t);
        const road=this.route(i,j,q.via);
        if(t.unpaid)q.reason='補給不足，暫停交換';
        const dispatched=q.reason?0:this.delivery(j,t.k,Math.min(q.quota,t.qty));
        const units=dispatched*road.rate;
        const price=units*q.price/3;
        return {units,dispatched,road,reason:q.reason,fee:kind==='barter'?0:Math.ceil(t.qty/3)*q.price*units/t.qty,
            arms:kind==='barter'?price:0,work:kind==='barter'?0:price};
    }
    marketDemand(i,k){
        // 依可交易且有工業需求的市場估計零售上限，避免禁運後憑空換得建設力。
        let demand=0;
        for(const j of ids){
            if(j===i||!this.nations[j].mil||!this.active(j))continue;
            const t=this.terms(j,i,k);
            if(t.reason)continue;
            demand+=Math.min(t.quota,this.nations[j].mil*.25)*this.route(j,i).rate;
            if(demand>=25)break;
        }
        return demand;
    }
    settleBarter(){
        for(const i of Object.keys(this.buyers)){
            const c=this.nations[i];
            for(const t of c.contracts){
                if(t.end<=this.day)continue;
                t.unpaid=false;
                const {arms,units}=this.flow(i,t);
                t.unpaid=c.stock<arms;
                if(!t.unpaid&&units>=t.qty*.8)t.fulfilled=(t.fulfilled||0)+1;
                if(t.unpaid||!arms)continue;
                c.stock-=arms;
                const j=t.source;
                this.nations[j].stock=Math.min(this.storage(j).stock,this.nations[j].stock+arms);
            }
        }
    }
    cancelContract(i,t){
        if(!t||!this.nations[i].contracts.includes(t))return;
        this.nations[i].contracts=this.nations[i].contracts.filter(x=>x!==t);
        this.syncTrade(i);
        if(t.end>this.day)this.reputation(this.player,t.kind==='long'?-10:-4,'提前解除'+deals[t.kind||'normal'][0]);
    }
}
