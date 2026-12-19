import {majors,countries} from '../data/countries.js';

let worker;
export const lab={runs:[],count:1,strict:true,busy:false,selected:0,year:9,error:''};
const fmt=x=>Number(x.toFixed(1)).toLocaleString('zh-TW');
const pct=(a,b)=>Math.round(a/b*100)+'%';
function stop(){
    worker?.terminate();
    worker=null;
    lab.busy=false;
}
function start(render){
    stop();
    Object.assign(lab,{runs:[],busy:true,selected:0,year:9,error:'',date:'1936-01-01',run:1,day:0});
    const fail=()=>{stop();lab.error='推演中斷。請重新整理頁面再試，已完成的局數仍可檢視。';render();};
    try{
        const task=new Worker(new URL('../core/observerWorker.js',import.meta.url),{type:'module'});
        worker=task;
        task.onerror=()=>{if(task===worker)fail();};
        task.onmessage=({data:d})=>{
            if(task!==worker)return;
            if(d.error){console.error(d.error);fail();return;}
            if(d.done){stop();render();return;}
            if(d.years){
                lab.runs.push(d.years);
                lab.selected=d.run-1;
                return;
            }
            Object.assign(lab,d);
            const line=document.getElementById('labPulse'),bar=document.getElementById('labBar');
            if(line)line.textContent=progress();
            if(bar)bar.value=(d.run-1)*3652+d.day;
        };
        task.postMessage({count:lab.count,strict:lab.strict});
    }catch{fail();}
}
const progress=()=> '第 '+lab.run+' / '+lab.count+' 局　'+lab.date+'　已完成 '+lab.runs.length+' 局';
export function labAction(arg,ui,render){
    if(arg==='open'){
        ui.popup='simulation';
        if(lab.strict!==ui.g.strict){lab.runs=[];lab.strict=ui.g.strict;lab.count=1;}
    }
    if(arg==='cancel')stop();
    if(lab.busy)return;
    if(arg==='start')start(render);
    if(arg==='mode'){lab.strict=!lab.strict;lab.count=1;lab.runs=[];lab.error='';}
    if(arg.startsWith('count'))lab.count=Number(arg.slice(5));
    if(arg.startsWith('run'))lab.selected=Number(arg.slice(3));
    if(arg.startsWith('year'))lab.year=Number(arg.slice(4));
    if(arg==='export'){
        const url=URL.createObjectURL(new Blob([JSON.stringify({strict:lab.strict,runs:lab.runs},null,2)],{type:'application/json'}));
        const a=document.createElement('a');a.href=url;a.download='storm1936-AI-1936-1945.json';a.click();
        setTimeout(()=>URL.revokeObjectURL(url),1000);
    }
}
function grid(headers,rows){
    return '<div class="labGrid"><table><thead><tr>'+headers.split(' ').map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+
        rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
export function labView(btn){
    const pick=(a,label,on)=>btn('lab:'+a,label,on?'on':'');
    const n=lab.runs.length;
    if(lab.busy)return '<div class="lab"><h3>七國全自動推演 · '+(lab.strict?'嚴格史實':'自由發展')+'</h3><p id="labPulse">'+progress()+'</p>'+
        '<progress id="labBar" max="'+(3652*lab.count)+'" value="'+((lab.run-1)*3652+lab.day)+'"></progress><p>每週結算戰線與海空任務，每月由 AI 決策。停止會保留已跑完的局數。</p>'+btn('lab:cancel','停止推演')+'</div>';
    let html='<div class="lab"><p>1936 年元旦至 1945 年底，七大國全由 AI 操作。獨立推演，不覆寫存檔。</p>'+
        pick('mode','嚴格史實 · '+(lab.strict?'開':'關'),lab.strict)+
        (lab.strict?'':[1,3,5,10].map(x=>pick('count'+x,x+' 局',lab.count===x)).join(''))+
        btn('lab:start',n?'重新推演':'開始測試','solid')+
        (n?btn('lab:export','匯出測試報告'):'')+
        '<p>'+(lab.strict?'依史實安排國策與宣戰，AI 交戰時另有戰役推進修正與攻守時程。固定決策跑一局，戰果仍可能偏離史實。':'自由發展允許架空選項。每局獨立開局，重跑會清除本頁上次的測試報告。')+'</p>'+
        (lab.error?'<p class="critical">'+lab.error+'</p>':'');
    if(!n)return html+'</div>';
    const current=lab.runs[lab.selected][lab.year];
    if(n>1){
        html+='<h3>1945 年底 · '+n+' 局彙整</h3><p>勝率按七國中最終勝利點最高計算，並列均算勝場。投降率按局內曾投降計算。</p>'+
            grid('國家 勝率 投降率 平均勝利點 平均領土 平均工廠 平均人力（萬） 平均陸軍損失',majors.map(i=>{
                const list=lab.runs.map(years=>years.at(-1).rows.find(r=>r.id===i));
                return [countries[i][0],pct(list.filter((r,k)=>r.vp===lab.runs[k].at(-1).rows[0].vp).length,n),pct(list.filter(r=>r.defeated).length,n),
                    ...['vp','areas','industry','men','loss'].map(key=>fmt(list.reduce((s,r)=>s+r[key],0)/n))];
            }))+lab.runs.map((_,j)=>pick('run'+j,'第 '+(j+1)+' 局',j===lab.selected)).join('');
    }
    html+='<h3>年度檔案 · '+current.date+'　世界緊張度 '+current.alert+'%　交戰組數 '+current.wars+'</h3>'+
        lab.runs[lab.selected].map((s,k)=>pick('year'+k,s.date.slice(0,4),k===lab.year)).join('')+
        grid('國家 陣營 領土 勝利點 工廠 軍力 人力（萬） 燃料 陸損 空損 艦損',current.rows.map(r=>[r.name+(r.defeated?' †':''),r.bloc,r.areas,r.vp,fmt(r.industry),fmt(r.power),fmt(r.men),fmt(r.fuel)+'%',fmt(r.loss),fmt(r.air),fmt(r.navy)]))+
        '<small>† 曾投降　人力為可用兵員。戰損為累計損失的抽象編制單位。</small><h3>戰略要地控制國</h3><div class="labTerritory">'+current.fronts.map(([name,owner])=>'<span>'+name+' <b>'+owner+'</b></span>').join('')+'</div>'+
        '<h3>國策進度與資源耗盡天數</h3><p>從開局至選定年度年底，統計各國仍在場時庫存歸零的天數。國策欄為累計完成數。</p>'+
        grid('國家 國策 燃料 鋼鐵 橡膠 鋁 鎢 鉻',current.rows.map(r=>[r.name,r.focus,...r.emptyDays]))+
        '<h3>史實決策核對</h3>'+grid('節點 史實日期 實際日期 核對',current.checks.map(q=>[q.label,q.date,q.actual,q.actual===q.date?'符合':q.actual==='尚未到期'?'待查':'<b class="critical">偏離</b>']));
    return html+'</div>';
}
