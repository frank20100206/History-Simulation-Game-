import {Observer,snapshot} from './observer.js';

let paused=false, delay=0;
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function transmit(g,run){
    const nations={};
    for(const [i,c] of Object.entries(g.nations)){
        if(i==='observer')continue;
        nations[i]={name:g.title(i),bloc:g.faction(i),done:c.done,focus:c.focus,progress:c.progress,
            second:c.second,secondDays:c.secondDays,stock:Math.round(c.stock),fuel:Math.round(c.fuel),
            defeated:g.defeated.includes(i),vp:g.total(i)};
    }
    const fronts=Object.entries(g.fronts).filter(([key,value])=>{
        const [a,b]=key.split(':');
        return value&&g.war(g.owners[a],g.owners[b]);
    });
    self.postMessage({run,date:g.date(),day:g.day,frame:{owners:{...g.owners},nations,fronts,wars:g.wars}});
}
self.onmessage=async({data})=>{
    if(data.control){paused=data.paused;delay=data.delay;return;}
    const {strict,count}=data;
    delay=data.delay;
    try{
        for(let run=1;run<=count;run++){
            const g=new Observer(strict);
            const years=[];
            transmit(g,run);
            while(g.date()<'1945-12-31'){
                const start=performance.now();
                for(let k=0;k<7&&g.date()<'1945-12-31';k++){
                    g.advance();
                    const date=g.date();
                    if(date.endsWith('-12-31'))years.push(snapshot(g));
                }
                transmit(g,run);
                await wait(Math.max(0,delay-(performance.now()-start)));
                while(paused)await wait(60);
            }
            self.postMessage({run,years});
        }
        self.postMessage({done:true});
    }catch(e){
        self.postMessage({error:String(e.message)});
    }
};
