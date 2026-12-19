import {tree} from '../data/focuses.js';
import {regions} from '../data/mapData.js';
import {majors,countries} from '../data/countries.js';

const zone=new Map(regions.map(r=>[r.id,r]));
const tones={de:'#99625b',jp:'#c17b61',us:'#5c937e',uk:'#577fa5',fr:'#749fbc',su:'#ab4843',cn:'#c7a556'};
const color=i=>tones[i]||['#8d866e','#ab997c','#9a8875','#847c68'][i.charCodeAt(1)%4]||'#9e9279';
export function theater(btn,inked){
    return '<div class="watchGrid"><div class="watchMap"><svg id="liveMap" viewBox="0 0 3600 1800">'+
        regions.map(r=>'<path data-land="'+r.id+'" d="'+inked.get(r.id)+'"><title></title></path>').join('')+
        '<g class="watchLabels" pointer-events="none">'+majors.map(i=>{
            const r=regions.find(z=>z.owner===i&&z.capital);
            return r?'<text x="'+r.x+'" y="'+(r.y-9)+'">★ '+countries[i][0]+'</text>':'';
        }).join('')+'</g><g id="liveFronts" pointer-events="none"></g></svg><div class="watchTools">'+
        ['全圖','歐洲','東亞','北美','＋','−'].map((s,k)=>btn('lab:view'+k,s)).join('')+
        '</div></div><div class="watchSide"><div class="watchFlags">'+majors.map(i=>btn('lab:see'+i,countries[i][0])).join('')+
        '</div><div id="liveCountry"></div><div id="livePolicy"></div></div></div>';
}
function camera(svg,x,y,k){
    const w=3600/k,h=1800/k;
    const limit=(n,m)=>Math.max(0,Math.min(n,m));
    svg.style.setProperty('--label', Math.max(9,40/k)+'px');
    svg.setAttribute('viewBox',[limit(x-w/2,3600-w),limit(y-h/2,1800-h),w,h].join(' '));
}
function bind(svg,lab){
    let drag;
    const point=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    svg.onpointerdown=e=>{
        if(e.button!==0)return;
        drag={at:point(e),id:e.target.dataset.land,x:e.clientX,y:e.clientY};
        svg.setPointerCapture(e.pointerId);
    };
    svg.onpointermove=e=>{
        if(!drag)return;
        if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4)drag.id=null;
        const p=point(e),v=svg.viewBox.baseVal;
        camera(svg,v.x+v.width/2+drag.at.x-p.x,v.y+v.height/2+drag.at.y-p.y,3600/v.width);
    };
    svg.onpointercancel=()=>drag=null;
    svg.onpointerup=()=>{
        if(drag?.id&&lab.frame){lab.country=lab.frame.owners[drag.id];paint(lab);}
        drag=null;
    };
    svg.onwheel=e=>{
        e.preventDefault();
        const p=point(e),v=svg.viewBox.baseVal;
        const k=Math.min(15,Math.max(1,3600/v.width*Math.exp(-e.deltaY*.0015)));
        const f=3600/k/v.width;
        camera(svg,p.x+(v.x+v.width/2-p.x)*f,p.y+(v.y+v.height/2-p.y)*f,k);
    };
}
export function viewRegion(k){
    const svg=document.getElementById('liveMap'),v=svg.viewBox.baseVal;
    if(k===0)return camera(svg,1800,900,1);
    if(k<=3){
        const r=zone.get(['','core','nc'][k]);
        const a=k===3?regions.find(x=>x.owner==='us'&&x.capital)||regions.find(x=>x.owner==='us'):r;
        return camera(svg,a.x,a.y,k===1?5:3);
    }
    camera(svg,v.x+v.width/2,v.y+v.height/2,Math.max(1,Math.min(15,3600/v.width*(k===4?1.5:1/1.5))));
}
export function paint(lab){
    const svg=document.getElementById('liveMap');
    if(!svg||!lab.frame)return;
    if(!svg.onwheel)bind(svg,lab);
    const {owners,nations,wars,fronts}=lab.frame;
    const i=lab.country,c=nations[i];
    for(const p of svg.querySelectorAll('[data-land]')){
        const id=p.dataset.land,j=owners[id];
        if(p.dataset.owner!==j){
            p.dataset.owner=j;
            p.setAttribute('fill',color(j));
            p.firstElementChild.textContent=zone.get(id).name+' · '+nations[j].name;
        }
        p.classList.toggle('watching',i===j);
    }
    for(const b of document.querySelectorAll('.watchFlags button'))b.classList.toggle('on',b.dataset.a==='lab:see'+i);
    const enemies=wars.map(w=>w.split(':')).filter(pair=>pair.includes(i)).map(pair=>nations[pair.find(j=>j!==i)].name);
    const lines=[];
    let marks='';
    for(const [key,v] of fronts){
        const [a,b]=(v>0?key.split(':'):key.split(':').reverse()).map(id=>zone.get(id));
        const ours=[owners[a.id],owners[b.id]].includes(i);
        if(ours)lines.push(a.name+' → '+b.name+' '+Math.round(Math.abs(v))+'%');
        marks+='<circle cx="'+b.x+'" cy="'+b.y+'" r="'+(ours?10:6)+'" fill="'+(ours?'#ffe18b':'#ee603b')+'" stroke="#372b21" stroke-width="2"/>';
    }
    document.getElementById('liveFronts').innerHTML=marks;
    document.getElementById('liveCountry').innerHTML='<h3>'+c.name+' · '+c.bloc+'</h3>'+c.vp+' 勝利點　補給 '+c.stock+'　燃料 '+c.fuel+'%<p>'+
        (c.defeated?'已投降':enemies.length?'交戰中 ／ '+enemies.join('、'):'和平')+'</p>'+lines.map(l=>'<div>'+l+'</div>').join('');
    const policy=document.getElementById('livePolicy'),scroll=policy.scrollTop;
    const list=tree(i),selected=new Set([...c.done,c.focus,c.second].filter(Boolean));
    const nodes=list.filter(f=>selected.has(f.id));
    // 完成項依前置節點串起，跨線條件另列於卡片。執行中的兩槽固定在最上面。
    const finished=nodes.filter(f=>c.done.includes(f.id));
    const parent=f=>f.needs?.find(id=>finished.some(q=>q.id===id));
    const branch=(id,depth=0)=>finished.filter(f=>parent(f)===id).flatMap(f=>[
        {...f,depth},...branch(f.id,depth+1)
    ]);
    const ordered=[...nodes.filter(f=>!c.done.includes(f.id)),...branch(undefined)];
    policy.innerHTML='<h3>國策樹 · 僅列 AI 已選路線</h3>'+ (ordered.map(f=>{
        const done=c.done.includes(f.id),aux=c.second===f.id;
        const prev=(f.needs||[]).filter(id=>selected.has(id)&&(!done||id!==parent(f))).map(id=>list.find(q=>q.id===id)?.title).filter(Boolean);
        return '<div class="watchNode" style="margin-left:'+Math.min(5,f.depth||0)*11+'px">'+(f.depth?'└ ':'')+(prev.length?'<small>'+prev.join(' ＋ ')+' ↓</small>':'')+
            (done?'✓ ':aux?'輔線 ／ ':'主線 ／ ')+f.title+
            (done?'':'<progress max="'+f.days+'" value="'+(aux?c.secondDays:c.progress)+'"></progress>'+(aux?c.secondDays:c.progress)+' ／ '+f.days+' 天')+'</div>';
    }).join('')||'尚未選定國策');
    policy.scrollTop=scroll;
}
