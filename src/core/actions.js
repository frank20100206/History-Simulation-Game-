// 可序列化的玩家指令，呼叫端負責更新畫面。
const commands = new Set(["appoint","resolveCivil","equip","negotiateEast","federate","sponsor","releaseLand","withdraw","startStrategy","stopStrategy","integrate","sanction","sign","mobilize","exitBloc","answerDual","launch","repair","policyChange","rename","officeAction","issue","updateModifiers","note","choose","decide","consent","delegateNews","agitation","reform","assign","diplomacy","record","act","start","resolve","tick"]);
export function dispatch(g, {type, args = []}) {
    if (commands.has(type)) return g[type](...args);
    const [arg,target] = args;
    switch(type){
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
        const t = g.sales(g.player)[+arg];
        if (t) {
            const b = g.nations[t.buyer];
            b.contracts = b.contracts.filter(q => q.source !== g.player || q.k !== t.k);
            g.syncTrade(t.buyer);
        } break; }
        case 'cancelDeal': {
        g.nations[g.player].contracts.splice(+arg, 1);
        g.syncTrade(g.player); break; }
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
