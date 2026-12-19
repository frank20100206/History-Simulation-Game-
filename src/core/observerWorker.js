import {Observer,snapshot} from './observer.js';

self.onmessage=({data:{strict,count}})=>{
    try{
        for(let run=1;run<=count;run++){
            const g=new Observer(strict);
            const years=[];
            while(g.date()<'1945-12-31'){
                g.advance();
                const date=g.date();
                if(date.endsWith('-12-31'))years.push(snapshot(g));
                if(g.day%30===0)self.postMessage({run,date,day:g.day});
            }
            self.postMessage({run,years});
        }
        self.postMessage({done:true});
    }catch(e){
        self.postMessage({error:String(e.message)});
    }
};
