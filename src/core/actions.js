// 可序列化的玩家指令，呼叫端負責更新畫面。
const commands = new Set(["answerDemand","assignMission","concentrate","draft","ratify","chooseOrder","commissionAlt","collective","appoint","resolveCivil","equip","negotiateEast","federate","sponsor","releaseLand","withdraw","startStrategy","stopStrategy","integrate","sanction","sign","mobilize","exitBloc","answerDual","launch","repair","policyChange","rename","officeAction","issue","updateModifiers","note","choose","decide","consent","delegateNews","agitation","reform","assign","diplomacy","record","act","start","resolve","tick"]);
export function dispatch(g, {type, args = []}) {
    if (commands.has(type)) return g[type](...args);
    const [arg,target] = args;
    switch(type){
        case 'partition': if(['de','su'].includes(g.player))g.partitionPlan=arg==='ask'?'':arg;break;
        case 'surplus': { g.nations[g.player].sellSurplus = !g.nations[g.player].sellSurplus; break; }
        case 'ration': { g.nations[g.player].priority = +arg; break; }
        case 'strict': { g.strict = !g.strict; break; }
        case 'pauseIntel': { g.intelPause = !g.intelPause; break; }
        case 'pauseFall': { g.fallPause = !g.fallPause; break; }
        case 'toggle': { g.autoPause = !g.autoPause; break; }
        case 'ackIntel': { g.intelInbox.shift(); break; }
        case 'ackNews': { g.bulletins.shift(); break; }
        case 'ackExtra': { g.extras.shift(); break; }
        case 'cancelExport': {
            const sale=g.sales(g.player)[+arg];
            if(sale)g.cancelContract(sale.buyer,g.nations[sale.buyer].contracts.find(t=>t.source===g.player&&t.k===sale.k));
            break;
        }
        case 'cancelDeal': g.cancelContract(g.player,g.nations[g.player].contracts[+arg]); break;
        case 'reply': {
        if (arg === '1')
            g.lend(g.player, g.supportAsk);
        else
            g.note('已婉拒支援');
        g.supportAsk = ''; break; }
        case 'pass': {
        if (arg === 'stop')
            g.corridor = null;
        else if (g.passage(target).some(r => r.id === arg))
            g.corridor = { via: target, dest: arg, progress: 0 }; break; }
        case 'begin': { g.player=arg;g.updateModifiers(); break; }
        default: throw new Error('未知指令 '+type);
    }
}
