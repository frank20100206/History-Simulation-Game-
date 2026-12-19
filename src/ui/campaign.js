import {orders,medals,staff,reserveStaff} from '../data/campaigns.js';
import {events} from '../data/events.js';
import {provinceIndex} from '../data/mapData.js';

const medalKey='storm1936-medals-v1';
let lastGame, lastCount=-1;
export function remember(g){
    const count=Object.keys(g.ribbons).length;
    if(g===lastGame&&lastCount===count)return;
    try{
        const saved=JSON.parse(localStorage.getItem(medalKey)||'{}');
        let changed=false;
        for(const [id] of medals)if(g.ribbons[id]&&!saved[id]){
            saved[id]=true;
            changed=true;
        }
        if(changed)localStorage.setItem(medalKey,JSON.stringify(saved));
        lastGame=g;
        lastCount=count;
    }catch{}
}
export function awards(g){
    remember(g);
    let saved={};
    try{saved=JSON.parse(localStorage.getItem(medalKey)||'{}')||{};}catch{}
    const count=medals.filter(([id])=>saved[id]||g.ribbons[id]).length;
    return '<p>歷屆已解鎖 '+count+' ／ '+medals.length+'　勳章保存在此瀏覽器，達成後可繼續推演。</p><div class="fieldFile honors">'+
        medals.map(([id,n,d])=>'<article><b>'+(saved[id]||g.ribbons[id]?'★ ':'☆ ')+n+'</b>　'+(g.ribbons[id]|| (saved[id]?'歷屆已獲頒':'未完成'))+'<small>'+d+'</small></article>').join('')+'</div>';
}
export function alternative(g,btn){
    const i=g.player,alt=g.commanders[i]?staff[i]:reserveStaff[i];
    return btn('commissionAlt',(g.nations[i].command[0]?'改任 ':'任命 ')+alt[0]+' · '+alt[1]+' ／ '+alt[4]+'推進 +'+Math.round(alt[3]*100)+'% · 30 政治點','choice',g.nations[i].pp<30)+
        '<small>每累積 8 週戰線經驗，推進或海空貢獻 +1%，最高 +5%。陸軍經驗隨人保留。</small>';
}
export function warRoom(g,btn){
    const a=g.player,available=[],later=[],finished=[];
    for(const [id,i,b,,,title,,yes,no] of orders){
        if(a!==i)continue;
        const r=g.campaignsRun[id],name='<b>'+title+'</b>　'+g.title(b);
        const label=(action,text)=>btn('campaign:'+id+':'+action,text+'<small>'+g.orderText(id,action==='go')+'</small>','choice',action==='go'&&!g.canSpend(id));
        if(r){
            const days=r.day+60-g.day;
            finished.push('<p>'+name+' · '+(r.attack?yes:no)+(r.attack&&days>0&&g.war(a,b)&&!['italy','dynamo','evac'].includes(id)?'　剩 '+days+' 天':'')+'</p><small>'+g.orderText(id,r.attack)+'</small>');
        }else if(g.windowsOpen[id]&&!g.reasonFor(id)){
            available.push('<article>'+name+' · 剩 '+(g.windowsOpen[id]-g.day)+' 天'+label('go',yes)+label('hold',no)+
                (!g.canSpend(id)?'<small>'+(id==='pearl'?'需要 10 燃料及可用海空軍。':id==='evac'?'需要 10 補給及烏拉爾建築槽位。':'需要 10 補給。')+'</small>':'')+'</article>');
        }else later.push('<p>'+name+' · '+(g.reasonFor(id)||'下日開放')+'</p>');
    }
    if(['de','su'].includes(a)){
        const answered=g.seen.includes(events.findIndex(e=>e.id==='partition'));
        later.unshift('<p><b>瓜分波蘭</b> · '+(answered?'已結案':g.partitionPlan?'已預定'+(g.partitionPlan==='yes'?'按約劃界':'拒絕劃界'):'待命')+'</p><small>蘇德互不侵犯條約有效、德波交戰、德軍奪取華沙、波茲南或克拉科夫之一且東部仍可移交時生效。蘇波同盟、條約或戰爭會阻止執行。未預定時由事件詢問。</small>'+
          (answered?'':btn('partition:yes','按約劃界 · 東部兩區交蘇、緊張 +10')+btn('partition:no','拒絕 · 蘇德關係 −25')+btn('partition:ask','屆時決定')));
    }
    const treaties=Object.entries(g.settlements).filter(([j,t])=>j===a||t.patron===a).map(([j,t])=>'<p>'+g.title(j)+' ／ '+g.title(t.patron)+(t.client?' · 傀儡政府，每日上繳至多 0.5 鋼':'')+(t.end>g.day&&t.terms!=='none'?' · '+({debt:'戰爭賠款',rights:'開採權',demil:'限制擴軍'})[t.terms]+'剩 '+(t.end-g.day)+' 天':'')+'</p>');
    return '<div class="fieldFile"><p>行動開放後有 30 天決定，逾期採第二方案。檢閱期間時間停止。待決策時預設每秒最多推進一天，可在選單關閉。</p>'+
        (available.join('')||'<p>目前沒有待下令的行動。</p>')+'<h3>作戰條件與預案</h3>'+later.join('')+
        (finished.length?'<h3>行動紀錄</h3>'+finished.join(''):'')+(treaties.length?'<h3>戰後條約</h3>'+treaties.join(''):'')+btn('fullTree','查看國策路線')+'</div>';
}
export function councilView(g,btn){
    const c=g.councils[0],a=g.player,other=c.winners.find(i=>i!==a);
    const modes=Object.values(c.draft),invalid=modes.includes('puppet')&&modes.includes('free');
    const restored=modes.includes('puppet')||modes.includes('free');
    const vote=(r,m,t)=>btn('draft:'+r+':'+m,t,(r==='terms'?c.terms:c.draft[r]||'default')===m?'on':'');
    const costs=g.bill(),message=invalid?'同一政府只能選擇傀儡或獨立。':!restored&&c.terms!=='none'?'附約需要保留戰敗國領土。':costs>c.points?'超出談判點數。':'';
    return '<div class="fieldFile"><p>戰爭貢獻　'+c.winners.map((i,k)=>g.title(i)+' '+Math.round(c.shares[k]*100)+'%').join('　')+'</p>'+
        '<details><summary>分配依據與外交代價</summary><p>佔領勝利點 35、敵軍戰損 25、己方戰損 15、海空戰果 15、現役援軍與租借 10。無人得分的項目不計。依比例預分，接受預案不扣點。爭取盟友份額額外 4 點，關係 −20。強制吞併令緊張度 +4。</p><p>傀儡跟隨我方陣營並每日上繳至多 0.5 鋼，信用 −3。恢復獨立則信用 +8。兩者均停戰一年。移交另一戰勝國增進關係 10。</p></details>'+
        Object.entries(c.allocation).map(([r,i])=>'<article><b>'+provinceIndex[r].name+' · '+provinceIndex[r].vp+' VP</b>　'+
        vote(r,'default','依預案給'+g.title(i))+(i===a?'':vote(r,'take','吞併 '+g.price(r,'take')))+vote(r,'puppet','傀儡 '+g.price(r,'puppet'))+vote(r,'free','恢復獨立')+
        (other&&i!==other?vote(r,'ally','交給'+g.title(other)):'')+'</article>').join('')+
        '<h3>附約　／　3 年，每項 4 點，擇一</h3>'+vote('terms','none','無附約')+vote('terms','debt','賠款 · 每日 0.3 政治點')+vote('terms','rights','開採權 · 每日最多 1 鋼')+vote('terms','demil','限制擴軍')+
        '<footer>談判點數 '+costs+' ／ '+c.points+'　'+message+btn('ratify','簽署和平條約','solid',!!message)+'</footer></div>';
}
