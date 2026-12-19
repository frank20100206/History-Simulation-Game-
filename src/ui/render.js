import {scopes,review,reviewPrompt} from '../core/review.js';
import {leader,portrait} from './leaders.js';
import {remember,awards,alternative,warRoom,councilView} from './campaign.js';
import { deals } from '../core/trade.js';
import { factoryNames, commandEffects, officers, equipmentCost } from '../data/command.js';
import { climateStudies, preparations, ids } from '../core/game.js';
import { strategies, commodities, priorities } from '../data/strategies.js';
import { operations, triggers, campaigns, doctrines } from '../data/doctrines.js';
import { terrainTable, profile, regions, routes, links, provinces, project } from '../data/mapData.js';
import { alternatives, mandates } from '../data/alternatives.js';
import { fields, science, staff, staffEffects, publicWorks, workEffects } from '../data/development.js';
import {
    seaIndex, ports, modifierDefs, profiles, phases, roles, units,
    sectors, policies, economies, drafts, civic, agencies,
    missions, duration
} from '../data/dispatches.js';
import { compass, banner } from './atlas.js';
import { countries, majors, blocs, hues } from '../data/countries.js';
import { tree, chinaPaths } from '../data/focuses.js';
import { flag } from './flags.js';

export const ui = {
    g: null,
    sel: 'de',
    playing: false,
    speed: 0, sub:{}, autoSlow:true, pauseFocus:false,
    popup: '',
    region: '',
    zoom: -1,
    political: false,
    timer: 0,
    logFilter: '',
    agencyTarget: 'fr',
    denounce: '',
    page: -1,
    previousPage: -1,
    landFilter: 0,
    target: '',
    reviewMode:'whole', essays:{},
    folded: false,
    rightPane: '',
    lastWar: '',
    lightMap: false,
    treeZoom: 1,
    unread: 0,
    resourceLayer: 0,
    mode: -1,
    commodity: 0,
    tradePartner: '',
    tradeQty: 3,
    deal: 'normal',
    selling: false,
    lineKey: '',
    highlightHistory: false,
    metricText: '',
    sector: 1,
    officeTab: 0,
    preview: '',
    shelf: 'base',
    expandedNode: '',
    lastMap: '',
    lastFront: '',
    showPlaces: true,
    showBorders: true,
    showLanes: true,
    city: '',
    searchText: '',
    scrollGrab: undefined,
    dragged: false,
    canvas: null,
    downItem: null
};
const app = document.querySelector('main'), tip = document.getElementById('tip'), toast = document.getElementById('toast');

function say(msg) { toast.textContent = msg; clearTimeout(ui.timer); ui.timer = window.setTimeout(() => toast.textContent = '', 2600); }

const resourceMarks = [
    'M4 20h16M6 17h12M7 8v9m5-9v9m5-9v9M3 7l9-5 9 5Z',
    'M12 2l8 3v6q0 7-8 11-8-4-8-11V5Z M8 11l3 3 5-6',
    'M5 22V3m0 1q4-3 8 0t7 0v10q-3 2-7 0t-8 0',
    'M8 12a4 4 0 1 0 0-8 4 4 0 1 0 0 8ZM1 21q0-7 7-7t7 7M15 5a3 3 0 1 1 0 6m1 4q6 0 6 6',
    'M2 21V4h4v9l7-5v5l8-5v13ZM6 17h2m3 0h2m3 0h2',
    'M12 2Q4 12 5 16a7 7 0 0 0 14 0Q20 12 12 2ZM9 15q0 3 3 3',
    'M3 6h18v14H3ZM3 10h18M8 6V3h8v3M7 10v10m10-10v10'
];

const serviceMarks = ['M2 19L9 7l4 6 3-4 6 10ZM6 13l3 1 2-3', 'M12 2v12m-4-9h8M3 12l9-3 9 3-4 6H7ZM2 21q3-2 5 0t5 0 5 0 5 0', 'M12 2q2 0 2 7l8 5v2l-8-2v4l3 3-5-1-5 1 3-3v-4l-8 2v-2l8-5q0-7 2-7Z'];

const icon = (d) => `<svg viewBox="0 0 24 24" class="ico" aria-hidden="true"><path d="${d}"/></svg>`;

const marks = ['M12 2l3 6 7 2-5 5 1 7-6-4-6 4 1-7-5-5 7-2z', 'M12 2l9 4v6q-1 7-9 10Q4 19 3 12V6z', 'M3 3h2v18H3zM6 4h15l-4 5 4 5H6z', 'M8 3a4 4 0 1 0 .1 0M1 21v-4q7-9 14 0v4zM15 4a3 3 0 1 0 .1 0M15 13Q23 11 23 21H17z', 'M2 21V4h4v9l7-5v5l9-5v13z'];

const btn = (a, t, cls = '', off = false) => `<button data-a="${a}" class="${cls}" ${off ? 'disabled' : ''}>${t}</button>`;

const bar = (v) => `<div class="bar"><i style="width:${v}%"></i></div>`;

const reg = (id) => regions.find(r => r.id === id);

const titles = ['歐洲', '東亞', '北美'];

const palette = ['#804846', '#416983', '#577d91', '#9a3933', '#ad6456', '#948350', '#45776a', '#937459', '#917e65', '#ac926a', '#6d7d6d', '#826859', '#9a865b', '#5b8092', '#877b61'];

const countryName = (i) => ui.g.title(i);

function nationalFlag(i) {
    const gov = ui.g.identity(i);
    if (!gov)
        return flag(i);
    const bands = gov[4].split(' ').map((color, k) => '<rect y="' + k * 14 + '" width="60" height="14" fill="#' + color + '"/>').join('');
    return '<i class="flag" title="架空政體旗幟"><svg viewBox="0 0 60 40" width="100%" height="100%" aria-hidden="true">' + bands + '<circle cx="30" cy="20" r="9" fill="#f0cc71" stroke="#544127"/><path d="M30 13L36 20L30 27L24 20Z" fill="#433b2e"/></svg></i>';
}

function alternativeBrief(i) {
    const s = ui.g.scenario(i);
    if (!s)
        return '';
    const rule = ui.g.mandate(i), peers = ui.g.partners(i, s);
    return '<details class="routeDossier"><summary>' + s.title + '</summary><p>' + s.story + '</p>' + (s.partners.length ? '<p>有效合作國 · ' + (peers.map(countryName).join('、') || '無') + '</p>' : '') + '<p>' + (rule ? mandates[rule] : '請在架空轉折中選擇後續制度') + '</p></details>';
}

const offered = () => Object.entries(doctrines).filter(([, d]) => d.side === ui.g.player && ui.g.windows[d.side + ':' + d.front] > ui.g.day);

function brief(i) {
    const c = ui.g.nations[i], lines = [];
    if (i === 'uk' && ui.g.union === 'merged')
        lines.push('聯邦凝聚力 ' + ui.g.cohesion + ' · ' + (ui.g.monthsLeft(i) ? '整編剩 ' + ui.g.monthsLeft(i) + ' 天，效率 65%' : '已完成整編'));
    if (i === ui.g.player && c.men < 3)
        lines.push('人力不足 · 開啟軍事調整補員');
    for (const p of Object.values(ui.g.plans)) {
        const d = doctrines[p.id];
        if (d.side !== i)
            continue;
        lines.push(d.title + ' · ' + (p.start < 0 ? '待開戰' : '餘 ' + (p.end - ui.g.day) + ' 天'));
        if (p.id === 'arden' && ui.g.exposed())
            lines.push('裝甲縱隊暴露 · −6%');
    }
    if (i === 'jp' && ui.g.unrest > ui.g.day)
        lines.push('軍部動盪 −20 · 餘 ' + (ui.g.unrest - ui.g.day) + ' 天');
    if (i === 'jp' && ui.g.has(i, 'north') && ui.g.day >= ui.g.unrest)
        lines.push('高寒作戰 +7% · 對蘇推進 +9%');
    if (i === 'jp' && ui.g.has(i, 'south'))
        lines.push('南洋資源 · 每日工廠工作日 +' + 3 * ['ind', 'saig', 'lao', 'is'].filter(r => ui.g.owners[r] === i).length);
    if (i === 'de' && ui.g.has(i, 'china'))
        lines.push('稀有物資補給 +15%');
    if (i === 'jp' && ui.g.embargo)
        lines.push('石油與工業封鎖 · 產出 −30%');
    if (i === 'fr' && ui.g.buff('fr', 'de', 1))
        lines.push('已破譯德國情報');
    if (i === 'cn' && ui.g.has(i, 'return'))
        lines.push('反攻大陸 · 推進 +15%');
    if (i === 'de' || i === 'fr') {
        const delta = c.control[5] - 50;
        lines.push('歐洲空域 · ' + (delta >= 10 ? '掌握制空權' : delta < -10 ? '喪失控制' : '爭奪中'));
    }
    if (c.debt)
        lines.push('待付民廠工作日 ' + Math.ceil(c.debt));
    return lines.map(t => '<small>' + t + '</small>').join('');
}

const ratioText = (v) => Math.round(v * 100) + '%';

const estimate = (n) => '約 ' + Math.max(0, Math.floor(n / 10) * 10 - 10) + '～' + (Math.floor(n / 10) * 10 + 20);

const labelPower = (i) => ui.g.known(i) ? Math.round(ui.g.power(i)) : estimate(ui.g.power(i));

const labelIndustry = (i) => ui.g.factories(i).map(n => ui.g.known(i) ? n : estimate(n)).join(' ／ ');

function profileCard(i) {
    const c = ui.g.nations[i], p = profiles[i], known = ui.g.known(i);
    const ranks = [c.infantry, c.armor, c.fighter, c.ship];
    const signal = (n) => n >= 60 ? '掌握優勢' : n >= 40 ? '爭奪中' : '喪失控制';
    const info = p ? '<details><summary>代表性裝備與編制</summary>' + units.map((u, k) => '<p>' + u + ' · ' + (known ? p[k + 1] + ' ／ ' + phases[Math.min(3, ranks[k])] + '<br>' + roles[k] : '情報未明') + '</p>').join('') + '</details>' : '';
    if (!ui.playing)
        return info;
    const details = modifierDefs.map(m => '<b>' + m.label + '</b>' + m.rules.map(r => '<p>' + r.triggerText + ' → ×' + ratioText(r.multiplier) + '<br>恢復條件 · ' + r.recoverText + '</p>').join('')).join('');
    const mods = c.activeModifiers.map(m => '<p class="effect" title="目前狀態 · ' + m.status + ' ｜ 可觸發的規則 · ' + m.rules.map(r => r.triggerText + ' ／ 恢復條件 · ' + r.recoverText).join('；') + '">' + m.label + ' ×' + ratioText(m.factor) + ' · ' + m.status + (m.warning ? '<small class="alarm">' + m.warning + '</small>' : '') + '</p>').join('');
    const lights = c.control.map((n, k) => '<small title="' + (k < 2 ? '租借援助' : k === 3 ? '南洋北運' : '戰線推進') + ' · 增強海空力量、掌握基地並改善油料供給">' + sectors[k] + ' · ' + signal(n) + (c.lost[k] ? ' ' + c.lost[k] + ' 週' : '') + '</small>').join('');
    return alternativeBrief(i) + info + '<b>生效中修正</b>' + (mods || '暫無') + '<details><summary>反制規則一覽</summary>' + details + '</details>';
}

function occupation(id) {
    if (!ui.g.occupied(id))
        return '';
    return ui.g.owners[id] === ui.g.player ? policyButtons(id) : '<p>' + countryName(ui.g.core(id)) + ' · ' + policies[ui.g.policy(id)] + '</p>';
}

function treaty(i) {
    const a = ui.g.player, c = ui.g.nations[a], b = ui.g.nations[i], score = ui.g.score(a, i), cease = ui.g.cease[[a, i].sort().join(':')] || 0;
    const found = !c.bloc ? (a === 'cn' && !ui.g.chinaAccepts(0) ? '<p>目前外交路線不允許自建陣營。</p>' : '<input id="blocName" maxlength="18" placeholder="新陣營名稱">' + btn('found', '建立陣營 · 100 政治點，穩定度 55%、緊張 25%', 'choice', ui.g.alert < 25 || c.pp < 100 || ui.g.stability(a) < 55)) : '';
    const leader = ui.g.boss(a), invite = ui.g.invitation(a, i);
    const invitation = '<div title="' + invite.detail + '">' + btn('invite', '邀請入盟 · 35 政治點 ／ 意願 ' + invite.score + '（需 ≥ 0）', 'choice', !!invite.reason) + '<small>' + (invite.reason || invite.detail) + '</small></div>';
    return '<h3>陣營與議和</h3>' + found + (leader && ui.g.friendly(a, i) ? btn('kick', '移出陣營') : invitation) + (cease > ui.g.day ? '<p>停戰剩 ' + (cease - ui.g.day) + ' 天</p>' : '') + (ui.g.war(a, i) ? '<p>戰爭分數 ' + score + ' · 佔領勝利點差與雙方耗損差</p>' + btn('white', '維持現狀 · 停戰 180 天（−10 分以上）', 'choice', score < -10) + btn('force', '強制退出戰爭（35 分）', 'choice', score < 35) + ui.g.land(a).filter(r => ui.g.core(r.id) === i).map(r => btn('cede:' + r.id, '要求割讓 ' + r.name + '（15 分，割讓後取得核心）', 'choice', score < 15)).join('') : '');
}

function choices(list, id, value) { return '<select id="' + id + '">' + list.map(i => '<option value="' + i + '" ' + (value === i ? 'selected' : '') + '>' + countryName(i) + '</option>').join('') + '</select>'; }

function channelStatus(enemy) {
    const i = ui.g.player, c = ui.g.nations[i], sea = c.control[1], air = c.control[5];
    const ports = ['nf', 'low'].filter(r => ui.g.owners[r] === i).length;
    const outbound = ui.g.owners.brit === enemy && ports > 0;
    if (!outbound && !(ui.g.owners.brit === i && ['nf', 'low'].some(r => ui.g.owners[r] === enemy)))
        return '';
    const tip = sea < 40 ? '北海失控，港口與空中支援失效。優先把艦隊調往北海。' : sea < 60 ? '北海仍在爭奪，優先調派艦隊。' : air < 60 ? '可調派空軍至歐洲，提高渡海效率。' : '若仍僵持，可提高此線兵力份額。';
    return '<p>英吉利海峽 · 北海 ' + sea + '% ／ 歐洲制空 ' + air + '%<br>渡海可用戰力 ' + ratioText(ui.g.transport(i, outbound ? 'brit' : 'nf', true, 1)) + '（上限 100%）。' + (outbound ? '前沿港口 ' + ports + '／2，每處 +7.5%。' : '') + '歐洲制空優勢 +10%。' + tip + ' 雙方無法渡海時，這條航線不扣陸軍。</p>';
}

function national() {
    const a = ui.g.player, c = ui.g.nations[a], p = ui.g.production(a);
    const hostile = majors.filter(i => i !== a && ui.g.active(i) && ui.g.rel(a, i) < -20);
    if (!hostile.includes(ui.denounce))
        ui.denounce = hostile[0] || '';
    return section('特別決議', ui.g.decisions().map(([t, cost, ok], k) => btn('decision:' + k, t + ' · ' + cost + ' 政治點', 'choice', !ok || c.pp < cost)).join('') || '暫無決議') + '<h3>經濟與徵兵法案</h3>' + ['興建民廠 · 40 政治點，800 工作日，建設及補給增加', '興建軍廠 · 40 政治點，950 工作日，補給與軍力提升', '擴編陸軍 · 軍力 +5，3 萬人、40 補給', '擴編海空力量 · 海軍 +4、空軍 +6，3 萬人、40 補給', economies[+c.econ] + ' → ' + economies[+!c.econ] + ' · 35 政治點，戰時經濟需緊張 50%、二階工業及支持 50%，補給 +35%、建設 −15%', drafts[+c.draft] + ' → ' + drafts[+!c.draft] + ' · 35 政治點，廣泛徵兵需緊張 25%、二階軍改及支持 40%，核心徵兵 +40%、回補加倍、工廠產出 −5%'].map((l, k) => k < 4 ? '' : btn('build:' + k, l, 'choice', k < 2 ? c.pp < 40 || c.projects.length >= 3 : k < 4 ? c.men < 3 || c.stock < 40 : c.pp < 35 || (k === 4 ? !c.econ && (ui.g.alert < 50 || c.ws < 50 || !ui.g.has(a, 'ii')) : !c.draft && (ui.g.alert < 25 || c.ws < 40 || !ui.g.has(a, 'mm'))))).join('') + '<h3>安定與動員決議</h3>' + civic.map(([l, cost, d, cd, h], k) => (k === 3 && hostile.length ? choices(hostile, 'enemy', ui.denounce) : '') + btn('reform:' + k, l + ' · ' + cost + ' 政治點<small>' + h + ' ／ ' + d + ' 天，冷卻 ' + cd + ' 天<br>生效剩 ' + Math.max(0, c.ends[k] - ui.g.day) + ' 天 · 冷卻剩 ' + Math.max(0, c.cool[k] - ui.g.day) + ' 天</small>', 'choice', c.pp < cost || c.cool[k] > ui.g.day || k === 3 && !hostile.length)).join('');
}

function agency() {
    const a = ui.g.player, c = ui.g.nations[a], list = ids.filter(i => i !== a && ui.g.active(i));
    if (!list.length)
        return '目前無其他政府。';
    if (!list.includes(ui.agencyTarget))
        ui.agencyTarget = list[0];
    return choices(list, 'intelTarget', ui.agencyTarget) + '<p>政治點 ' + Math.floor(c.pp) + ' · 變更任務會重新付費與計時。</p>' + c.slots.map((m, s) => '<h3>情報槽 ' + (s + 1) + ' · ' + (m ? countryName(m.target) + ' ' + agencies[m.k] + ' 餘 ' + (m.end - ui.g.day) + ' 天' : '空閒') + '</h3>' + agencies.map((l, k) => btn('agent:' + s + '-' + k, l + ' ' + missions[k] + ' 點 ／ ' + duration[k] + ' 天', '', c.pp < missions[k])).join('') + (m ? btn('cancel:' + s, '取消') : '')).join('') + '<p>偵察揭露軍工與國策 120 天。破譯使推進 +8%，持續 90 天。煽動期間每月穩定度 −1.2，完成時 −3。</p>' + Object.entries(c.buffs).filter(([, end]) => end > ui.g.day).map(([key, end]) => '<p>' + countryName(key.split(':')[0]) + agencies[+key.split(':')[1]] + ' · 生效剩 ' + (end - ui.g.day) + ' 天</p>').join('');
}

const escapeText = (t) => t.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

function historyData() {
    const a = ui.g.player, c = ui.g.nations[a], land = ui.g.land(a), total = regions.reduce((v, r) => v + r.vp, 0);
    const groups = new Map();
    for (const r of regions) {
        const b = ui.g.nations[ui.g.owners[r.id]].bloc;
        groups.set(b, (groups.get(b) || 0) + r.vp);
    }
    const ranking = Array.from(groups).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ name: k ? ui.g.faction(ids.find(j => ui.g.nations[j].bloc === k)) : '未結盟各國', v, percent: 100 * v / total, k }));
    const timeline = ui.g.archive.filter(x => ['戰報', '投降', '事件', '外交'].includes(x.group) || (x.group === '國策' && x.title.includes(countryName(a))) || (x.group==='政務' && x.title.startsWith('戰略打擊')));
    const rivals = ranking.filter(x => x.k), lead = ranking[0], foes = ui.g.foes(a).map(countryName), home = land.filter(r => !ui.g.occupied(r.id)).length;
    const title = countryName(a);
    const dossier = ui.g.date() + '　' + title + ' ／ ' + ui.g.faction(a) + '　' + land.length + ' 省 · ' + ui.g.total(a) + ' 勝利點　民廠／軍廠 ' + labelIndustry(a) + '　軍力 ' + labelPower(a) + '　穩定 ' + fixed(ui.g.stability(a)) + '%　支持 ' + c.ws + '%　燃料 ' + fixed(c.fuel) + '%';
    const selection=review(ui.reviewMode,timeline,ui.g.date(),title);
    const sections = [
        ['新世界秩序總論', '截至 ' + ui.g.date() + '，' + lead.name + '控制全球 ' + fixed(lead.percent) + '% 的勝利點。' + (lead.k ? '其影響力以工業中心與交通樞紐為基礎。' : '多數戰略要地仍分散在各自為政的政府手中。') + title + '掌握 ' + home + ' 個核心省份與 ' + (land.length - home) + ' 個佔領省份，' + (foes.length ? '戰事仍牽涉' + foes.join('、') + '。' : '目前已無交戰對象。')],
        [selection.label+' · 戰史回顧',selection.summary+'　現役以外尚有 '+fixed(c.men)+' 萬人。'+(ui.g.production(a).short?'彈藥與軍事補給不足。':c.fuel<20?'燃料儲備偏低。':'現有補給足以維持部隊。')],
        ['戰後冷戰前瞻', rivals.length >= 2 ? rivals[0].name + '與' + rivals[1].name + '相差 ' + (rivals[0].v - rivals[1].v) + ' 點。若現有邊界延續，' + (rivals[0].v > rivals[1].v * 2 ? '較弱一方可能尋求新的安全協議。' : '雙方可能將競爭轉向中立地區及海上通道。') : '世界尚未形成兩大對峙集團。未來秩序將取決於各政府是否願意維持現有協議。']
    ];
    return { ranking, timeline, dossier, sections,selection };
}

function reviewPanel(h){
    return '<p>'+h.selection.description+'</p>'+section('查看選取紀錄',h.selection.timeline.map(t=>'<div>'+escapeText(t)+'</div>').join('')||'尚無紀錄')+
        '<h3>離線戰史總評</h3>'+h.sections.map(([t,p])=>'<h3>【'+t+'】</h3><p>'+escapeText(p)+'</p>').join('');
}
function switchReview(mode){
    if(!Object.hasOwn(scopes,mode)||ui.popup!=='report')return;
    ui.reviewMode=mode;
    for(const b of app.querySelectorAll('.reviewSwitch button')){
        const active=b.dataset.a==='review:'+mode;
        b.classList.toggle('on',active);
        b.setAttribute('aria-pressed',String(active));
    }
    document.getElementById('reviewPanel').innerHTML=reviewPanel(historyData());
    document.getElementById('essay').textContent=ui.essays[mode]||'';
    document.getElementById('aiStatus').textContent='';
    app.querySelector('[data-a="generate"]').textContent='生成「'+scopes[mode][0]+'」專論';
}
function report() {
    const h=historyData(),{ranking,timeline,dossier}=h;
    const rank = ranking.map(r => '<div>' + r.name + '　' + r.v + ' 點 ／ ' + fixed(r.percent) + '%' + bar(r.percent) + '</div>').join('');
    return '<div class="paper"><h3>最終國家檔案</h3>' + dossier + '<h3>全球陣營勝利點佔比</h3>' + rank + section('關鍵里程碑 · ' + timeline.length + ' 筆', '<ol>' + timeline.map(e => '<li>' + e.date + '　' + e.title + '</li>').join('') + '</ol>') +
        '<h3>評論視角</h3><div class="reviewSwitch">'+Object.entries(scopes).map(([id,[title]])=>btn('review:'+id,title,id===ui.reviewMode?'on':'')).join('')+
        '</div><div id="reviewPanel">'+reviewPanel(h)+'</div></div>' +
        section('自訂 AI 深度評析（選填）', '<p>按下生成後才傳送最終檔案、陣營分布與目前視角選取的紀錄至所選服務，可能產生費用。金鑰僅存於本機瀏覽器，請勿在共用裝置使用。離線模式不需要金鑰。預設模型為 gpt-4.1-mini 或 gemini-2.5-flash。</p><select id="provider"><option value="openai">OpenAI 相容</option><option value="gemini">Gemini</option></select><input id="endpoint" placeholder="相容服務網址，留空使用 OpenAI"><input id="model" placeholder="模型名稱，留空使用預設"><input type="password" autocomplete="off" id="secret" placeholder="輸入 API 金鑰，留空使用同一服務的已存金鑰">' + btn('generate', '生成「'+h.selection.label+'」專論') + btn('forget', '清除本機金鑰') + '<p id="aiStatus"></p><p id="essay">' + escapeText(ui.essays[ui.reviewMode]||'') + '</p>') + btn('copy', '複製分享') + btn('close', '返回繼續推演', 'choice', !ui.g.active(ui.g.player)) + btn('reset', '重新開局');
}

async function essay() {
    const out = document.getElementById('essay'), status = document.getElementById('aiStatus'), button = app.querySelector('[data-a="generate"]');
    try {
        const gem = fieldValue('provider') === 'gemini', model = fieldValue('model') || (gem ? 'gemini-2.5-flash' : 'gpt-4.1-mini');
        const url = new URL(gem ? 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent' : fieldValue('endpoint') || 'https://api.openai.com/v1/chat/completions');
        if (url.protocol !== 'https:' || url.username || url.password)
            throw Error();
        const storeKey = 'stormAI:' + url.origin, secret = fieldValue('secret') || localStorage.getItem(storeKey);
        if (!secret) {
            status.textContent = '請先輸入這個服務的金鑰。';
            return;
        }
        const mode=ui.reviewMode,{dossier,ranking,selection}=historyData();
        if (!window.confirm('將「'+selection.label+'」的 '+selection.timeline.length+' 筆紀錄、最終檔案、陣營分布與金鑰送至 ' + url.origin + ' 生成評論？'))
            return;
        localStorage.setItem(storeKey, secret);
        app.querySelector('#secret').value = '';
        const prompt=reviewPrompt(selection,dossier,ranking);
        const headers = { 'Content-Type': 'application/json' };
        headers[gem ? 'x-goog-api-key' : 'Authorization'] = gem ? secret : 'Bearer ' + secret;
        const body = gem ? { contents: [{ parts: [{ text: prompt }] }] } : { model, messages: [{ role: 'user', content: prompt }] };
        button.disabled = true;
        status.textContent = '史學評析生成中…';
        const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), redirect: 'error', signal: AbortSignal.timeout(60000) });
        if (!res.ok)
            throw Error();
        const data = await res.json(), result = gem ? data.candidates?.[0]?.content?.parts?.[0]?.text : data.choices?.[0]?.message?.content;
        if (typeof result !== 'string' || !result.trim())
            throw Error();
        if (out.isConnected) {
            ui.essays[mode]=result;
            if(mode!==ui.reviewMode)return;
            out.textContent=result;
            status.textContent = '專論已生成';
        }
    }
    catch {
        status.textContent = '生成失敗，請檢查金鑰、模型、HTTPS 完整端點與跨來源設定。離線總評仍可使用。';
    }
    finally {
        button.disabled = false;
    }
}

const tabs = ['國家', '國策', '經濟', '外交', '科技', '軍事', '情報', '決議', '領土', '統計'];

const tabOrder = [0, 1, 4, 2, 5, 3, 6, 7, 8];

const deskMarks = ['M2 9L12 3L22 9ZM3 21H21M5 10V18M10 10V18M14 10V18M19 10V18M3 18H21', 'M9 2H15V8H9ZM12 8V12M5 15V12H19V15M2 15H8V21H2ZM16 15H22V21H16Z', 'M3 21V4H7L8 12L14 8V12L21 8V21ZM6 17H9M12 17H15', 'M3 12A9 9 0 1 0 21 12A9 9 0 1 0 3 12M3 12H21M12 3Q4 12 12 21Q20 12 12 3', 'M8 3H16M10 3V10L4 20H20L14 10V3M8 14H16', 'M12 2L21 6V11Q21 18 12 22Q3 18 3 11V6ZM8 13L12 9L16 13', 'M2 12Q12 -2 22 12Q12 26 2 12ZM8 12A4 4 0 1 0 16 12A4 4 0 1 0 8 12', 'M5 3H19V21H5ZM9 8H15M9 12H15M9 16H13', 'M2 5L9 2L15 5L22 2V19L15 22L9 19L2 22ZM9 2V19M15 5V22', 'M3 2V21H22M8 18V10M13 18V4M18 18V8'];

function rail() {
    return '<nav class="rail">' + btn('fold', ui.folded ? '»' : '«', 'fold') + tabOrder.map(k => '<button title="' + tabs[k] + '" aria-label="' + tabs[k] + '" data-a="tab:' + k + '" class="' + (ui.page === k ? 'on' : '') + '">' + icon(deskMarks[k]) + '<span>' + tabs[k] + '</span></button>').join('') + '</nav>';
}

function ranking() {
    const i = ui.g.player, rank = ids.filter(j => ui.g.active(j)).sort((a, b) => ui.g.total(b) - ui.g.total(a));
    return '<h3>各國排名 · 勝利點</h3><p>我方累計人力耗損 ' + fixed(ui.g.nations[i].casualties) + ' 萬</p><table><tr><th>政府</th><th>勝利點</th><th>軍力</th><th>當前戰爭累計戰損</th></tr>' + rank.map(j => '<tr><td>' + btn('inspectGov:' + j, countryName(j)) + '</td><td>' + ui.g.total(j) + '</td><td>' + labelPower(j) + '</td><td>' + fixed(ui.g.foes(j).reduce((n, b) => n + (ui.g.losses[j + ':' + b] || 0), 0)) + '</td></tr>').join('') + contributions();
}

function contributions() {
    const i = ui.g.player;
    return ui.g.foes(i).map(j => {
        const allies = ids.filter(k => ui.g.war(k, j) && (k === i || ui.g.friendly(k, i)));
        const values = allies.map(k => ui.g.land(k).filter(r => r.owner === j).reduce((n, r) => n + r.vp, 0) + (ui.g.losses[k + ':' + j] || 0));
        const sum = values.reduce((a, b) => a + b, 0);
        return section('對' + countryName(j) + ' · 戰爭貢獻估計', '<small>以控制對方原有勝利點及己方投入損耗估算。</small>' + allies.map((k, n) => countryName(k) + '　' + (sum ? Math.round(values[n] / sum * 100) : 0) + '%').join('<br>'));
    }).join('');
}

const fieldValue = (id) => app.querySelector('#' + id)?.value.trim() || '';

const fixed = (x) => x.toFixed(1);

const section = (t, html, open = false) => '<details ' + (open ? 'open' : '') + '><summary>' + t + '</summary>' + html + '</details>';

const pages={
    0:['概況','裝備與修正'],2:['建設','資源與貿易','倉儲','公共工程'],
    3:['雙邊','陣營與議和','信用與聯邦','全球'],4:['研究','環境適應','裝備世代'],
    5:['戰線','作戰計畫','兵力與補員','將領與戰損'],6:['任務','煽動','回報'],
    7:['內政','戰地準備','內閣','國政'],8:['領土與建設','自治與整合']
};
function sidebar() {
    if (!ui.playing)
        return dossier();
    if (ui.page < 0 || ui.page === 1)
        return rail();
    const i = ui.g.player, c = ui.g.nations[i];
    const k=ui.sub[ui.page]||0;
    const tabsBar=pages[ui.page]?'<div class="subnav">'+pages[ui.page].map((name,n)=>btn('sub:'+n,name,n===k?'on':'')).join('')+'</div>':'';
    const panels = [
        () => dossier(), () => '',
        () => k===3?officePanel(3):domestic(),
        () => pressureDesk()+foreign(),
        () => k===0?officePanel(1):k===1?climatePanel():section('裝備與世代', units.map((u, k) => '<p>' + u + '　' + profiles[i][k + 1] + ' · ' + phases[Math.min(3, [c.infantry, c.armor, c.fighter, c.ship][k])] + '</p>').join('')),
        () => domestic(),
        () => k===0?agency():k===1?localRule(ui.agencyTarget, true):section('情報檔案', ui.g.archive.filter(e => e.group === '情報').reverse().map(e => section(e.date + ' ' + e.title, e.body)).join('') || '尚未收到回報'),
        () => [national,()=>climatePanel(true),()=>officePanel(2),()=>officePanel(0)][k](),
         () => k===0?territories():northernTreaty()+localRule(i)+btn('tabUnity','核心整合'), () => ranking()
    ];
    const body = panels[ui.page]();
    return rail() + '<div class="drawer"><header>' + icon(deskMarks[ui.page]) + tabs[ui.page] + '　／　' + countryName(ui.page === 0 ? ui.sel : i) + btn('dismiss', '收合 ×') + '</header>' + (ui.page === 0 ? body.replace('<aside>','<aside>'+tabsBar) : '<aside>' +tabsBar+ body + '</aside>') + '</div>';
}

const goods = commodities;

const effectLabels = { push: '推進', guard: '防禦', losses: '戰損', recover: '收復進度', oil: '全國耗油', upkeep: '全國補給維護', output: '全國工業產出', refill: '全國補員速度', recruit: '核心徵兵率', stability: '立即穩定度', enemySupply: '敵方補給需求', enemyUpkeep: '敵方補給維護', enemyPush: '敵方推進', otherGuard: '其他戰線防禦', air: '制空優勢時推進', fatigue: '結束後重整', scorch: '失地收益', all: '全線推進' };

function effectsOf(d) {
    return Object.entries(d).filter(([k]) => effectLabels[k]).map(([k, v]) => {
        const n = k === 'scorch' ? -Number(v) : Number(v);
        const bad = k === 'fatigue' || (['losses', 'oil', 'upkeep', 'enemyPush', 'scorch'].includes(k) ? n > 0 : n < 0);
        return '<span class="' + (bad ? 'costInk' : 'gainInk') + '">' + effectLabels[k] + (k === 'fatigue' ? ' ' + n + ' 天' : (n > 0 ? ' +' : ' ') + n + (k === 'stability' || k === 'recruit' ? ' 點' : '%')) + (k === 'scorch' ? ' · 90 天' : '') + '</span>';
    }).join('　');
}

function activeLine(key) {
    const d = ui.g.strategy(key);
    return d ? d.name + ' · ' + (ui.g.directives[key].end - ui.g.day) + ' 天' : ui.g.restUntil[key] > ui.g.day ? '重整 · ' + (ui.g.restUntil[key] - ui.g.day) + ' 天' : '無方針';
}

function objectivePanel(f){
    const g=ui.g,targets=g.objectivesFor(g.player,f.key),goal=g.objectives[f.key];
    const extra=targets[goal]||0;
    return '<h3>主攻地區</h3><p>同線兵力按接壤處分配。主攻地區每處權重加倍，其他方向兵力相應減少。下週結算生效。</p>'+
        btn('objective:'+f.key+':','均分',!extra?'on':'')+
        Object.entries(targets).map(([id,n])=>btn('objective:'+f.key+':'+id,reg(id).name+' '+ratioText(n*(id===goal?2:1)/(f.lines+extra)),id===goal?'on':'')).join('');
}
function strategyPanel() {
    const i = ui.g.player, f = ui.g.deployments(i).find(q => q.key === ui.lineKey);
    if (!f)
        return '這條戰線已結束。';
    const opposite = ui.g.frontKey(f.enemy, i, f.sea), active = ui.g.strategy(ui.lineKey);
    const pick = (country) => Object.entries(strategies).filter(([, d]) => country ? d.country === i : !d.country).map(([id, d]) => {
        const why = ui.g.planReason(i, ui.lineKey, id);
        return '<article><b>' + d.name + '</b><small>' + d.cost + ' 政治點 ／ 持續 ' + d.days + ' 天 ／ 冷卻 ' + d.cool + ' 天</small><p>' + effectsOf(d) + '</p>' + btn('strategy:' + id, why || '啟用方針', '', !!why) + '</article>';
    }).join('');
    const national = pick(true);
    return '<p>' + countryName(i) + ' 對 ' + countryName(f.enemy) + (f.sea ? ' · 海運' : ' · 陸路') + '　可用政治點 ' + Math.floor(ui.g.nations[i].pp) + '</p><p>我方 ' + activeLine(ui.lineKey) + '　敵方 ' + activeLine(opposite) + '</p>' +
        objectivePanel(f)+lineReport(ui.lineKey) + (active ? '<p>' + effectsOf(active) + '</p>' + btn('standDown', '提前取消 · 不退政治點') : '') +
        '<p>同線限一項，同名方針全國共用冷卻。提前取消重整至少 14 天，期間攻守 −20%。戰線消失即結束。敵方補給與維護增幅上限為 50% 和 45%。</p>' +
        (national ? '<h3>本國專屬</h3><div class="strategyCards">' + national + '</div>' : '') + '<h3>通用方針</h3><div class="strategyCards">' + pick(false) + '</div>';
}

function quotas() {
    const i = ui.g.player, c = ui.g.nations[i], p = ui.g.production(i);
    const gaps = [p.steelGap, p.rubberGap, p.aluminumGap, p.tungstenGap, p.chromeGap];
    return '<h3>戰略物資配給</h3>' + priorities.map((t, k) => btn('ration:' + k, t, c.priority === k ? 'on' : '')).join(' ') +
        '<small>優先兵種的缺料加價與補充、空域懲罰減半，其餘兵種增加 15%。全國產出與世代加成另計。</small>' +
        ['鋼鐵 · 步兵、裝甲及海軍擴編加價', '橡膠 · 裝甲補員減緩、空域貢獻下降', '鋁 · 空軍擴編加價且補充量減少', '鎢 · 中後期世代加成最多減半', '鉻 · 裝甲與艦隊擴編加價'].map((t, k) => '<small class="' + (gaps[k] ? 'costInk' : '') + '">' + t + ' ／ 缺口 ' + fixed(gaps[k] * 100) + '%</small>').join('') +
        '<small>實際擴編補給成本　' + ['步', '裝', '空', '海'].map((n, j) => n + ' ' + ui.g.expansion(i, j, p)).join('　') + '</small>';
}

function focusSlots(i) {
    const c = ui.g.nations[i], list = tree(i);
    const jobs = [c.focus, c.second].map((id, k) => { const f = list.find(q => q.id === id); return f ? btn('related:' + id, focusTime(i,f,k), 'choice') : ''; }).filter(Boolean);
    return '<p>國策槽 ' + (jobs.length + Number(!!ui.g.integration)) + ' / 2 · 主要 100% ／ 輔助 60%，穩定度低於 30% 暫停輔助</p>' + jobs.join('') + '<small>工業與運輸開發每項增加 3% 地區資源產出，目前 +' + Math.round((ui.g.extraction(i) - 1) * 100) + '%。</small>';
}

function unity() {
    const a = ui.g.player, c = ui.g.nations[a], job = ui.g.integration;
    if (job)
        return '<h3>統一國策 · ' + (job.kind === 'rome' ? '重建羅馬帝國' : job.kind === 'heritage' ? '歷史宣稱整合' : countryName(job.kind)) + ' · 剩 ' + (job.end - ui.g.day) + ' 天</h3>' + bar(100 - (job.end - ui.g.day) * 100 / (job.duration || 70));
    const eligible = ui.g.has(a, 'p') && !ui.g.integration && !c.second && ui.g.stability(a) >= 40;
    const roots = [...new Set(ui.g.land(a).filter(r => ui.g.occupied(r.id)).map(r => ui.g.core(r.id)))];
    const needed = ['it', 'nor', 'nap', 'gr', 'naf'].filter(id => ui.g.owners[id] !== a);
    return section('統一國策與核心領土', '<p>完成政治線首項國策、穩定度至少 40%，國策欄空閒。推行 70 天。限本國控制區，期間失守不予整合。</p>' +
        '<p>與原屬國和平且持有滿 90 天，可按原屬國統一入籍。每次 75 政治點。僅改變核心和徵用，投降依舊使用劇本初始勝利點。</p>' +
        (roots.map(j => { const sites = ui.g.claimsFor(j); return btn('unity:' + j, '整合 ' + countryName(j) + ' · ' + sites.length + ' 省' + (ui.g.war(a, j) ? '（仍在交戰）' : ''), 'choice', !eligible || !sites.length || c.pp < 75); }).join('') || '尚無非核心領土') +
        '<h3>歷史宣稱 · ' + countryName(a) + '</h3><p>與母國和平、控制 45 天，需 75 政治點。整合期 ' + (ui.g.has(a, 'charter') ? 35 : 70) + ' 天。宣稱為劇本設定。</p>' +
        ui.g.targets(a).map(r => '<small>' + r.name + ' · ' + (ui.g.owners[r.id] !== a ? '由' + countryName(ui.g.owners[r.id]) + '控制' : !ui.g.occupied(r.id) ? '已是核心' : ui.g.war(a, ui.g.core(r.id)) ? '仍在交戰' : ui.g.day - (ui.g.entered[r.id] || 0) < 45 ? '尚需控制 ' + (45 - ui.g.day + (ui.g.entered[r.id] || 0)) + ' 天' : '符合條件') + '</small>').join('') +
        btn('unity:heritage', '整合宣稱地區 · ' + ui.g.claimsFor('heritage').length + ' 省', 'choice', !eligible || !ui.g.claimsFor('heritage').length || c.pp < 75) +
        (a !== 'it' ? '' : '<h3>重建羅馬帝國</h3>' + (ui.g.roman === a ? '已完成' : btn('unity:rome', '120 政治點 · ' + (needed.length ? '尚缺 ' + needed.map(id => reg(id).name).join('、') : '建立帝國'), 'choice', !eligible || needed.length > 0 || c.pp < 120 || !ui.g.claimsFor('rome').length)) +
            '<small>可在戰時建立。將開工時持有的義大利、南法、北非、伊比利及東地中海指定省份納入核心，自訂國名優先。可整合 ' + (ui.g.claimsFor('rome').map(r => r.name).join('、') || '無') + '</small>'), true);
}

function colonies(i) {
    const bases = { uk: 'india mal bur suez nig eaf rho sud guy hk pal'.split(' '), fr: 'naf waf equ mad syr ind saig lao'.split(' '), jp: 'tw twc tws kr krn man jl hl'.split(' '), it: ['libya', 'eth', 'horn'], be: ['congo'], us: ['ph', 'pac'] };
    const list = ui.g.land(i).filter(r => bases[i]?.includes(r.id));
    if (!list.length)
        return '';
    const sum = list.reduce((s, r) => s + ui.g.areaFactories(r.id).reduce((x, y) => x + y, 0), 0);
    return section('海外與殖民地 · ' + list.length + ' 省 ／ 有效工廠 ' + fixed(sum), '<p>列入劇本核心的海外省份按核心規則計入工業、資源與人力，無額外百分比加成。特殊政體、戰損及海上封鎖另計。</p>' + list.map(r => '<small>' + r.name + ' · 徵用 ' + fixed(ui.g.rate(r.id) * 100) + '%　民／軍 ' + ui.g.areaFactories(r.id).map(fixed).join('/') + '　油田 ' + r.resources.oil + '</small>').join(''));
}

function resourceReport() {
    const a = ui.g.player, c = ui.g.nations[a], p = ui.g.production(a), cap = ui.g.capacity(a), fuel = c.fuel * cap / 100;
    const row = (label, n, max, income, out) => {
        const net = income - out;
        return '<tr><th>' + label + '</th><td>' + fixed(n) + '<small>／' + max + '</small></td><td>' + fixed(income) + '</td><td>' + fixed(out) + '</td><td class="' + (net < 0 ? 'deficit' : 'surplus') + '">' + (net >= 0 ? '+' : '') + fixed(net) + '</td><td>' + (net < 0 ? (n <= 0 ? '已耗盡' : Math.ceil(n / -net) + ' 日') : n >= max ? '已滿' : '穩定') + '</td></tr>';
    };
    return '<div class="economy"><h3>國家資源與經濟總覽</h3><div class="stockSheet"><table><thead><tr><th>資源</th><th>庫存</th><th>日產</th><th>日耗</th><th>淨額</th><th>可撐</th></tr></thead><tbody>' +
        row('燃料', fuel, cap, p.oil, p.burn + p.blockade) + row('彈藥補給', c.stock, p.stores.stock, p.stock, p.upkeep) +
        c.reserves.map((v, k) => row(goods[k + 1], v, p.stores.raw, [p.steel, p.rubber, p.aluminum, p.tungsten, p.chrome][k] - p.sales[k], [p.steelUse, p.rubberUse, p.aluminumUse, p.tungstenUse, p.chromeUse][k])).join('') +
        '</tbody></table></div><small>依現有規模估計，未含擴編、補員與一次性支出。日產已扣出口並含進口，庫滿後結餘不累加。</small>' +
        '<p>採集效率 ' + fixed(ui.g.extraction(a) * 100) + '% · 佔領壓力 −' + fixed(ui.g.occupationStress(a)) + '／月 · 低穩定回升 +' + fixed(ui.g.stabilizer(a)) + '／月</p>' +
        '<p>燃料 ' + fixed(c.fuel) + '%　' + (p.net >= 0 ? '+' : '') + (p.net * 100 / cap).toFixed(2) + ' 個百分點／日</p>' + bar(c.fuel) +
        '<small>產區與政策 ' + fixed(p.oil + p.exportOil - p.synthetic - p.imports - c.office.energy - 2 * c.office.tech[2]) + '　合成 ' + fixed(p.synthetic) + '　工程與科技 ' + (c.office.energy + 2 * c.office.tech[2]) + '　進口 ' + fixed(p.imports) + '　出口 ' + fixed(p.exportOil) + '<br>部隊 ' + fixed(p.burn) + (ui.g.foes(a).length ? '（戰時 ×1.5）' : '（平時）') + '　封鎖 ' + p.blockade + '</small>' +
        '<p class="' + (p.short ? 'costInk' : 'gainInk') + '">軍工負荷 ' + (p.capacity ? Math.round(p.upkeep / p.capacity * 100) + '%' : '無產出') + ' · ' + (p.short ? '不足，無法擴編' : p.upkeep>p.stock?'動用儲備':'足以維持現役') + ' ／ 每日差額 ' + (p.stock - p.upkeep).toFixed(2) + '</p>' +
        '<p>可用人力 ' + fixed(c.men) + ' 萬　現役 ' + fixed(p.pop.active) + ' 萬<br>剩餘民廠 ' + fixed(p.available) + ' ／ ' + fixed(p.v) + '　軍廠 ' + fixed(p.m) + '<br>補給需求 ' + fixed(p.need) + ' ／ 上限 ' + fixed(p.supply) + '</p>' +
        '<p>彈藥與軍事補給 · 用量 ×'+p.tempo.toFixed(2)+' ／ 滿載日產 '+p.capacity.toFixed(2)+'</p><small>和平 ×0.25、待命 ×0.6、固守 ×1、一般進攻 ×1.5、集中突破 ×2.2、大型攻勢 ×3。依各線兵力加權，庫存不足以支應當日缺口才扣戰力。</small>'+
        '<small>每單位補給耗鋼鐵 4，庫滿只補日耗。剩餘材料供各兵種生產，缺料僅影響相關裝備。交戰部隊每週依強度消耗裝備零件，戰損另計。</small>' +
        btn('market', '資源貿易') + btn('synth', '合成燃料廠 · 40 PP', '', !ui.g.site(a) || c.pp < 40 || c.projects.length >= 3) +
        '<small>自動選址，需 1 槽、1,100 民廠工日。每日燃料 +4、橡膠 +1。也可在領土總覽指定地點。</small>' + colonies(a) + quotas() + '</div>';
}

function trading() {
    const g=ui.g,i=g.player,c=g.nations[i],p=g.production(i),k=ui.commodity,kind=ui.deal;
    const parties=j=>ui.selling?[j,i]:[i,j];
    const partners=ids.filter(j=>j!==i&&g.active(j)&&(ui.selling?g.nations[j].mil>0:g.exportLimit(j,k)>0));
    const options=partners.map(j=>{
        const [a,b]=parties(j),t=g.terms(a,b,k,kind);
        const cap=Math.min(t.quota,g.supplyLeft(b,k));
        const reason=t.reason||(g.nations[a].contracts.some(x=>x.source===b&&x.k===k)?'已有合約':!cap?'無配額':'');
        return {j,cap,reason};
    }).sort((a,b)=>Number(!!a.reason)-Number(!!b.reason)||b.cap-a.cap);
    const selected=options.find(x=>x.j===ui.tradePartner)||options[0];
    ui.tradePartner=selected?.j||'';
    const max=Math.max(1,selected?.cap||1);
    ui.tradeQty=Math.max(1,Math.min(ui.tradeQty,max));
    const qty=ui.tradeQty;
    let offer='<p>此項物資暫無供應。</p>';
    if(selected){
        const [a,b]=parties(selected.j),q=g.quote(a,b,k,qty,kind);
        const reason=selected.reason||q.reason;
        offer='<p>'+(ui.selling?'買方':'供應國')+' <select id="supplier">'+options.map(x=>'<option value="'+x.j+'" '+(x===selected?'selected':'')+'>'+countryName(x.j)+' · '+(x.reason||'最多 '+x.cap)+'</option>').join('')+'</select> 每日 <select id="quantity">'+
            Array.from({length:max},(_,j)=>'<option '+(qty===j+1?'selected':'')+'>'+(j+1)+'</option>').join('')+'</select></p>'+
            '<p>雙邊好感 '+g.rel(a,b)+' · 買方信用 '+g.credit(a)+' · '+deals[kind][1]+' 天'+
            (q.via?' · 經 '+countryName(q.via)+' 轉口':'')+'</p>'+
            (reason?'<p class="critical">'+reason+'</p>':
            '<p>運輸經過 '+q.route.name+' · 到貨率 '+Math.round(q.route.rate*100)+'% · 預計到貨 '+fixed(qty*q.route.rate)+'／日</p>'+
            '<small>價格 ×'+q.price.toFixed(2)+' · 買方每日支付 '+(q.arms?fixed(q.arms*q.route.rate)+' 補給':fixed(q.fee*q.route.rate)+' 民廠工日')+' · 簽約由'+countryName(q.payer)+'支付 '+q.cost+' 政治點</small>')+
            btn('contract','簽訂'+deals[kind][0],'solid',!!reason);
    }
    const row=(t,index,selling)=>{
        const buyer=selling?t.buyer:i,x=g.flow(buyer,t),type=t.kind||'normal';
        return '<article><b>'+countryName(selling?buyer:t.source)+' · '+goods[t.k]+' ／ '+deals[type][0]+'</b>'+
            '<small>剩 '+(t.end-g.day)+' 天 · '+(x.reason||x.road.name+(t.via?' · 轉口 '+countryName(t.via):''))+
            '<br>每日約定 '+t.qty+'　發運 '+fixed(x.dispatched)+'　抵達 '+fixed(x.units)+'　運損 '+fixed(x.dispatched-x.units)+
            '<br>'+(selling?'收入 ':'支出 ')+(type==='barter'?fixed(x.arms)+' 補給':fixed(selling?x.work:x.fee)+' 民廠工日')+'</small>'+
            btn((selling?'cancelExport:':'cancelDeal:')+index,'解約 · 信用 −'+(type==='long'?10:4))+'</article>';
    };
    return '<div class="tradeDesk"><p>世界緊張度 '+g.alert+'%　信用 '+g.credit(i)+'　可用民廠 '+fixed(p.available)+'　政治點 '+Math.floor(c.pp)+'</p>'+
        '<details><summary>市場、信用與運輸規則</summary><p>戰略物資為石油、橡膠、鎢、鉻。緊張度 25% 起戰略品加價 10%，50% 起非盟國加價 20%、異陣營戰略品每日上限 6；75% 起加價 35%、異陣營停止戰略品交易；100% 時加價 50%、異陣營停止一般交易。盟友免緊張加價。</p>'+
        '<p>信用低於 60 每點加價 1%。陸運全額抵達，海運按交戰國相關海區最低控制度估算，達 80／60／40／20% 時分別抵達 100／95／80／55%，更低為 25%。每 3 單位占用一座民廠，按到貨比例付款，簽約須保留一座民廠。</p></details>'+
        btn('sell:0','進口',ui.selling?'':'on')+btn('sell:1','出口',ui.selling?'on':'')+
        '<div class="marketTabs">'+goods.map((x,n)=>btn('product:'+n,x,n===k?'on':'')).join('')+'</div>'+
        '<div class="marketTabs">'+Object.entries(deals).map(([id,d])=>btn('deal:'+id,d[0],id===kind?'on':'')).join('')+'</div>'+
        '<small>'+deals[kind][3]+'</small>'+offer+'<h3>進口協議</h3>'+
        (c.contracts.map((t,n)=>row(t,n,false)).join('')||'尚未簽約')+'<h3>出口協議</h3>'+
        (g.sales(i).map((t,n)=>row(t,n,true)).join('')||'尚未簽約')+'</div>';
}

function creditPanel(a,i){
    const g=ui.g;
    return section('外交信用 · 我方 '+g.credit(a)+' ／ 對方 '+g.credit(i),
        '<p>信用低於 40 無法請求保障。低於 60 提高進口費，信用每差 2 點約影響 1 點入盟意願。和平每月回升 1 點至 60，每日到貨至少八成累計達 90 日（短約 89 日）的合約到期雙方各 +2。</p>'+
        '<small>未正當化宣戰 −20、撕約或攻擊受保障國 −25、共同戰時退盟 −12、提前解約 −4（長約 −10）。</small>'+
        (g.creditLog.filter(x=>x.i===a||x.i===i).slice(0,6).map(x=>'<p>'+x.date+' '+countryName(x.i)+' '+x.reason+' '+(x.delta>0?'+':'')+x.delta+'</p>').join('')||'<p>尚無信用變動</p>'))+
        btn('tradeWith:'+i,'洽談資源協議','choice')+
        (g.boss(a)?btn('collective:'+i,g.underBoycott(a,i)?'集體禁運中':'集體禁運 180 天 · 50 政治點，緊張度需 50%，雙邊關係 −25','choice',g.alert<50||g.nations[a].pp<50||g.friendly(a,i)||g.underBoycott(a,i)):'');
}

function focusTime(i,f,k){
    const c=ui.g.nations[i],rate=k?ui.g.auxRate(i):1;
    return (k?'輔助 · ':'主要 · ')+f.title+' · '+(rate?'剩 '+Math.ceil((f.days-(k?c.secondDays:c.progress))/rate)+' 天':'穩定度不足，暫停');
}

function overview() {
    const i = ui.g.player, c = ui.g.nations[i], p = ui.g.production(i), o = c.office;
    const low = c.fuel < 20 || p.net < 0, eta = p.net < 0 ? Math.ceil(c.fuel * ui.g.capacity(i) / 100 / -p.net) + ' 天耗盡' : '回補中';
    const stats = [
        ['政治點數', Math.floor(c.pp), '每日 +' + p.pp.toFixed(2) + '，穩定倍率 ' + ratioText(ui.g.stMult(i)) + ' ／ 維持 0，法案與決議另扣'],
        ['穩定度', fixed(ui.g.stability(i)) + '%', '和平補給充足每月 +0.5，至 80% ／ 佔領每月 −' + fixed(ui.g.occupationStress(i)) + '，厭戰 −' + (o.fatigue >= 60 ? .25 : 0) + ' ／ 低穩定回升 +' + ui.g.stabilizer(i) + ' ／ 工廠倍率 ' + ratioText(p.output)],
        ['戰爭支持度', c.ws + '%', '遭宣戰 +15，奪取高勝利點 +4 ／ 失守 −5，僵持半年後每月 −1 ／ 推進 ×' + ui.g.wsMult(i).toFixed(2)],
        ['可用人力（萬）', fixed(c.men), '核心 ' + fixed(p.pop.home) + ' ×' + (c.draft ? 1.4 : 1) + ' ＋ 佔領 ' + fixed(p.pop.occupied) + ' ／ 現役 ' + fixed(p.pop.active) + '，耗損 ' + fixed(c.casualties) + (p.thin ? '，兵源枯竭' : '')],
        ['民廠 ／ 軍廠 · ' + (p.short ? '短缺' : p.upkeep>p.stock?'動用儲備':'足額') + Math.round(100 * p.upkeep / Math.max(.001, p.capacity)) + '%', fixed(p.v) + ' / ' + fixed(p.m), '建設 +' + fixed(p.build) + '，補給 +' + p.stock.toFixed(2) + ' ／ 維護 −' + p.upkeep.toFixed(2) + '，貿易與工程占用 ' + p.used + ' 民廠' + (p.short ? '，補給短缺' : '')],
        ['燃料儲備' + (low ? ' ⚠ ' + eta : ''), fixed(c.fuel) + '% (' + (p.net >= 0 ? '+' : '') + (p.net * 100 / ui.g.capacity(i)).toFixed(2) + '%/日)', '控制區、科技與貿易 +' + fixed(p.oil) + ' ／ 每日消耗 ' + p.burn.toFixed(2) + '（步兵 ×0.05、裝甲 ×1.2、海空 ×0.8，戰時 ×1.5），封鎖 −' + p.blockade + (p.gap ? ' 油料赤字 ' + ratioText(p.gap) : '')]
    ];
    stats.push(['彈藥與軍事補給', fixed(c.stock), '作戰用量 ×'+p.tempo.toFixed(2)+' ／ 每日產出 ' + p.stock.toFixed(2) + ' ／ 維護 ' + p.upkeep.toFixed(2) + '，負荷 ' + Math.round(100 * p.upkeep / Math.max(.001, p.capacity)) + '%']);
    const cells = stats.map(([s, v, t], k) => '<button data-a="metric:' + k + '" class="cell ' + ((k === 5 && low || k === 6 && p.short || k === 3 && p.thin) ? 'warn' : '') + '" title="' + s + '　' + t + '"><small>' + icon(resourceMarks[k]) + ['政治點', '穩定度', '戰爭支持', '人力 · 萬', '民廠／軍廠', '燃料', '補給'][k] + '</small><b>' + v + '</b></button>').join('');
    if (ui.popup.startsWith('metric'))
        ui.metricText = '<h3>' + stats[+ui.popup.slice(6)][0] + '　' + stats[+ui.popup.slice(6)][1] + '</h3><p>' + stats[+ui.popup.slice(6)][2] + '</p>' + btn('metricGo:' + [7,7,7,'5:2',2,'2:1','2:1'][+ui.popup.slice(6)], '前往管理', 'solid');
    const alerts = [];
    if(ui.g.crisis)alerts.push({rank:0,html:btn('ultimatum','聯合最後通牒 · 剩 '+(ui.g.crisis.until-ui.g.day)+' 天','notice danger')});
    const alert = (action,label,level='')=>{
        const rank=label==='首都危急'||label==='燃料不足'&&!c.fuel?0:level==='danger'||level==='warn'||action==='plans'?1:level==='info'?3:2;
        alerts.push({rank,html:btn(action,label,'notice '+['danger','warn','','info'][rank])});
    };
    if(ui.g.foes(i).length&&ui.g.surrender(i)>=ui.g.limit(i)-10)alerts.push({rank:0,html:btn('home','接近投降','notice danger')});
    const todo=Object.keys(ui.g.windowsOpen);
    if(todo.length)alert('warRoom','作戰計畫 '+todo.length+' · 剩 '+(Math.min(...Object.values(ui.g.windowsOpen))-ui.g.day)+' 天','warn');
    const free = 2 - Number(!!c.focus) - Number(!!c.second) - Number(!!ui.g.integration);
    if (free && tree(i).some(f => ui.g.can(i, f)))
        alert('tab:1', c.focus?'輔助國策閒置':free===2?'主輔國策閒置':'主要國策閒置');
    if(c.second&&!ui.g.auxRate(i))alert('tab:1','輔助國策暫停，需穩定 30%');
    if (o.research < 0 && c.pp >= 25 && o.tech.some((v, k) => v < 7 && ui.g.techYear(i, k) <= +ui.g.date().slice(0, 4)))
        alert('go:4', '研究閒置');
    if (c.fuel < 20)
        alert('fuelHelp', '燃料不足', 'danger');
    if (p.short)
        alert('go:2:1', '補給短缺', 'danger');
    if (p.thin)
        alert('menHelp', '兵員不足', 'danger');
    if ([p.steelGap, p.rubberGap, p.aluminumGap, p.tungstenGap, p.chromeGap].some(v => v > 0))
        alert('market', '原料短缺', 'danger');
    const cap = ui.g.land(i).find(r => r.owner===i && r.capital && ui.g.threat(r.id) >= 60);
    if (cap)
        alert('locate:' + cap.id, '首都危急', 'danger');
    if (ui.unread)
        alert('readIntel', '情報回報 ' + ui.unread, 'info');
    if (ui.g.supportAsk)
        alert('go:3:1', '盟友請求', 'info');
    const missing = ui.g.deployments(i).filter(f => !ui.g.strategy(f.key));
    if (missing.length)
        alert(missing.length === 1 ? 'direct:' + missing[0].key : 'unassigned', '未指派戰線指令 ' + missing.length, 'danger');
    if (offered().length)
        alert('plans', '限時戰役方針');
    if (Object.keys(ui.g.groups(i)).some(j => ui.g.movements[i + ':' + j] >= 60))
        alert('go:8:1', '獨立危機', 'danger');
    const forecasts = ui.g.archive.slice(-150).filter(e => e.title.startsWith('30 天後進入') && e.date > ui.g.date(-30));
    if (forecasts.length)
        alert('go:7:1', forecasts[forecasts.length - 1].title.slice(6) + '將至');
    alerts.sort((a,b)=>a.rank-b.rank);
    ui.inbox=['緊急','重要','待辦','情報'].map((label,k)=>{
        const items=alerts.filter(a=>a.rank===k);
        return items.length?'<h3>'+label+'</h3>'+items.map(a=>a.html).join(''):'';
    }).join('');
    return '<div class="overview"><div class="ledger">' + btn('home', nationalFlag(i) + (c.shortName || countryName(i)), 'home') + cells + '</div><div class="timebox"><b>' + ui.g.date().replaceAll('-', ' . ') + (todo.length&&!ui.fastOrders&&ui.speed?' · 緩行':ui.slow?' · 半速':'') + '</b><div>' + [0,1,2,3,4,5].map(v => btn('speed:' + v, v ? v + '×' : '暫停', ui.speed === v ? 'on' : '')).join('') + '</div></div>' + btn('settings', '選單', 'menuKey') + '</div><div class="ticker"><strong>值勤簿</strong><button data-a="tension" title="' + alertSummary() + '">世界緊張度 ' + ui.g.alert + '%</button>' + (alerts.slice(0,3).map(a=>a.html).join('') || '<small>暫無待辦</small>') + '<em></em>' + btn('notices','通知中心 '+alerts.length) + btn('finish', '結束推演並結算') + '</div>';
}

function preferences() {
    return '<p>需你決定的外交與歷史事件會暫停。關閉下列暫停後，改以電報提示並存入日誌。</p>' + [['toggle', '決定性戰報', ui.g.autoPause], ['pauseIntel', '情報報告', ui.g.intelPause], ['pauseFall', '國家投降', ui.g.fallPause]].map(([cmd, name, on]) => btn(String(cmd), name + '　' + (on ? '暫停' : '電報'), 'choice')).join('');
}

const alertSteps = [[25, '自建陣營、廣泛徵兵、非盟國戰略品加價'], [50, '戰時經濟、提高軍費、集體禁運與戰略品限額'], [75, '無戰爭目標宣戰、共同敵人促成結盟、異陣營戰略品禁售'], [100, '主要 AI 國家補給配置至少 70%、異陣營一般貿易封鎖']];

function alertSummary() { return alertSteps.map(([n, t]) => n + '% ' + t + (ui.g.alert >= Number(n) ? ' ✓' : '')).concat(ui.g.alertLog.slice(-4).map(r => r.reason + ' ' + (r.delta > 0 ? '+' : '') + r.delta)).join(' ／ '); }

function warehousePanel() {
    const i = ui.g.player, c = ui.g.nations[i], p = ui.g.production(i), s = p.stores;
    return section('戰略倉儲 · 擴容與出口', '<p>原料各 ' + s.raw + '　燃料 ' + s.fuel + '<br>補給 ' + s.stock + '　各兵種 ' + s.kits + ' 批</p>' +
        factoryNames.slice(3).map((name, k) => '<p><b>' + name + ' × ' + s.counts[k] + '</b><small>' + ['五種原料各 +250', '燃料容量 +500，完工不附贈燃料', '補給 +300，各兵種 +1 批', '每座減免 40% 繳獲與轟炸損失，最高 80%'][k] + '</small></p>').join('') +
        '<small>各區有兩個獨立倉儲槽。戰時丟失有倉庫的區域，敵軍可繳獲全國庫存的 12%。戰略打擊損失 20%。超過剩餘容量的物資無法保留。</small>' +
        '<p>戰略儲備國策 · ' + (ui.g.has(i, 'storage') ? '容量已提高 25%' : '完成第二項工業國策後可研究，容量 +25%') + '</p>' +
        btn('go:8', '選址興建 · 每座 40 政治點', 'solid') +
        btn('surplus', '自動出口 · ' + (c.sellSurplus ? '開啟' : '關閉'), c.sellSurplus ? 'on' : '') +
        '<small>只出售超過九成容量的當日原料結餘。每 5 單位換 1 民廠建設力，每日最多 5。今日 +' + p.extraWork.toFixed(2) + '。</small>', true);
}

function factoryGuide() {
    return section('建築與工業用途', '<p>民用工廠推動建設與修復、支付進口與公共工程。軍用工廠生產彈藥與軍事補給、四類裝備。合成燃料廠每座提供石油 +4、橡膠 +1，受採掘、徵用與損毀影響。</p>' + btn('tab:8', '選址建廠'), true);
}

function dailyLedger() {
    const i = ui.g.player, c = ui.g.nations[i], p = ui.g.production(i);
    const use = [p.steelUse, p.rubberUse, p.aluminumUse, p.tungstenUse, p.chromeUse];
    return section('每日庫存收支', '<small>各項上限 ' + p.stores.raw + '。加成包含開發、採掘、徵用與損毀。生產時扣料，擴編不重扣。戰損另計。</small>' + [p.steel, p.rubber, p.aluminum, p.tungsten, p.chrome].map((v, k) => {
        let base = 0;
        for (const r of ui.g.land(i))
            base += [r.resources.steel, r.resources.rubber, r.resources.aluminum, r.resources.tungsten, r.resources.chrome][k];
        const add = k === 1 ? p.synthetic / 4 : 0, imp = p.incoming[k + 1], exp = p.outgoing[k + 1];
        return '<p><b>' + commodities[k + 1] + '　' + fixed(c.reserves[k]) + ' ／ 日淨額 ' + (v - use[k] - p.sales[k]).toFixed(2) + '</b><small>領地 ' + fixed(base) + '　加成 ' + fixed(v - base - add - imp + exp) + '　合成 ' + fixed(add) + '　進口 ' + fixed(imp) + '　出口 ' + fixed(exp) + '　自動售出 ' + fixed(p.sales[k]) + '　用料 ' + use[k].toFixed(2) + '</small></p>';
    }).join('') + '<p>補給 ' + fixed(c.stock) + ' ／ 日產 ' + p.stock.toFixed(2) + ' − 維護 ' + p.upkeep.toFixed(2) + '，自動補員另扣。</p>', true);
}

function officersDesk() {
    const a = ui.g.player, c = ui.g.nations[a];
    return section('軍事指揮部 · 戰時人選', '<small>代表將領依兵種各任命一人。人選跨越戰爭時期，任命時間與效果依劇本設定。</small>' + officers[a].map((name, k) => btn('commission:' + k, ['陸軍', '海軍', '空軍'][k] + ' · ' + (k?name:ui.g.general(a)[0]) + '　' + (c.command[k] ? '已任命' : '30 政治點') + '<small>' + commandEffects[k]+' · 實戰 +'+ui.g.experience(a,k)+'%'+(k?'':' · '+ui.g.general(a)[1]+'／'+ui.g.general(a)[4]+'推進 +'+Math.round(ui.g.general(a)[3]*100)+'%')+'</small>', 'choice', c.command[k] || c.pp < 30)).join('') + alternative(ui.g,btn)+'<p>戰損 · 本週 ／ 累計</p>' + c.wear.map((n, k) => '<small>' + ['步兵', '裝甲', '空軍', '海軍', '補給'][k] + '　' + c.weekWear[k].toFixed(2) + ' ／ ' + n.toFixed(2) + '</small>').join(''), true);
}

const releaseLabel = 'v0.13.0｜戰史三視角';
function fileMenu() {
    return btn('warRoom','作戰計畫')+btn('medals','勳章與成就')+btn('slowOrders','待決策時自動緩行 · '+(ui.fastOrders?'關':'開'))+btn('slow',ui.slow?'恢復正常速度':'啟用慢速推演（半速）')+btn('lightMap', ui.lightMap ? '切換深色地圖' : '切換淺色地圖') + btn('guide', '說明') + btn('save', '存檔') + btn('exportSave', '匯出存檔') + btn('load', '快速讀檔') + btn('importSave', '匯入 JSON') + btn('reset', '重新開局');
}

function editName(bloc = false) {
    const c = ui.g.nations[ui.g.player], k = bloc ? 'bloc' : 'nation';
    return section(bloc ? '自訂陣營名稱' : '自訂國家名稱', '<input id="newName" maxlength="20" placeholder="全稱，最多 20 字" value="' + (bloc ? ui.g.customFactionName[c.bloc] || '' : c.customName) + '">' + (bloc ? ui.g.federal.includes(c.bloc) ? '<label><input type="checkbox" id="shared" ' + (ui.g.shared[c.bloc] ? 'checked' : '') + '>未更名成員套用聯邦全稱</label>' : '' : '<input id="shortName" maxlength="8" placeholder="簡稱" value="' + c.shortName + '">') + btn('rename:' + k, '套用') + btn('restoreName:' + k, '恢復預設名稱'));
}

function policyButtons(id) {
    const all = id === 'all', cost = all ? 20 : 10;
    const rows = ui.g.land(ui.g.player).filter(r => ui.g.occupied(r.id) && (all || ui.g.core(id) === ui.g.core(r.id)));
    const left = Math.max(0, ...rows.map(r => (ui.g.policiesByCountry[ui.g.jurisdiction(r.id)]?.next || 0) - ui.g.day));
    return '<small>' + (all ? '全部佔領區' : countryName(ui.g.core(id)) + '全境') + ' · ' + rows.length + ' 省 ／ ' + cost + ' 政治點' + (left ? ' · 冷卻 ' + left + ' 天' : '') + '</small>' + policies.map((p, k) => btn('govern:' + id + '-' + k, p + ' ' + [40, 70, 100][k] + '%', !all && k === ui.g.policy(id) ? 'on' : '', !rows.some(r => ui.g.policy(r.id) !== k) || left > 0 || ui.g.nations[ui.g.player].pp < cost)).join('');
}

function temperament(i) {
    const d = ui.g.character(i);
    const delta = (n) => (n > 0 ? '+' : '') + Math.round(n);
    return '<p><b>' + d.name + '</b>　工業 ' + delta((d.output - 1) * 100) + '% ／ 基礎政治點 ' + delta((d.pp - 1) * 100) + '% ／ 合邦意願 ' + delta(d.will) + '</p>';
}

function federalCard(j) {
    const { why, score } = ui.g.federalOffer(j);
    return section('聯邦合併 · ' + countryName(j), temperament(j) +
        '<small>意願＝好感 −80 ＋ 性格 ＋ 我方勝利點不低於對方時 +10（否則 −10）＋ 同政體 10。達 0 即接受。合併後由我方接管領土與四軍，整合對方核心。遭拒扣 25 點，冷卻 180 天。</small>' +
        btn('unite:' + j, '主動提出聯邦合併 · 100 政治點<small>意願 ' + score + '　' + (why || (score >= 0 ? '預期接受' : '預期拒絕')) + '</small>', 'choice', !!why), !why);
}

function localRule(i, foreign = false) {
    const groups = Object.entries(ui.g.groups(i)), wait = (ui.g.sponsored[i] || 0) - ui.g.day;
    const rows = groups.map(([j, areas]) => {
        const v = ui.g.movements[i + ':' + j] || 0;
        const hint = foreign ? wait > 0 ? '冷卻 ' + wait + ' 天' : !ui.g.buff(ui.g.player, i, 2) ? '須先完成滲透煽動' : ui.g.nations[ui.g.player].pp < 30 ? '政治點不足' : '支援運動 +45% · 30 政治點' : ui.g.war(i, j) ? '交戰中，請使用撤離' : ui.g.active(j) ? '交還原屬國' : '釋放為獨立國';
        return '<article class="landRow"><b>' + countryName(j) + '　' + v + '%</b>' + bar(v) + '<small>' + areas.map(x => reg(x).name).join('、') + '</small>' + btn((foreign ? 'sponsor:' : 'freeLand:') + j, areas.length === ui.g.land(i).length ? '不得移交全部領土' : hint, 'choice', foreign ? !ui.g.canSponsor(i, j) : ui.g.war(i, j) || areas.length === ui.g.land(i).length) + '</article>';
    }).join('');
    return section((foreign ? '支援獨立運動' : '地方自治與獨立') + ' · ' + groups.length + ' 組', '<p>穩定度低於 30／20／10% 時，每月累積 14／24／35 點，達 30% 後每月減 12 點。滿 100 會脫離，每月自然脫離至多一組。</p>' + (foreign ? '<small>滲透完成後 120 天內可支援，關係 −15。每個目標冷卻 120 天。</small>' : '<small>主動釋放整組領土，新政府與我方停戰 180 天。戰時撤離請到領土總覽。</small>') + (rows || '目前無地方訴求。'), groups.some(([j]) => ui.g.movements[i + ':' + j] >= 60));
}

function territories() {
    const a = ui.g.player, c = ui.g.nations[a], land = ui.g.land(a), occ = land.filter(r => ui.g.occupied(r.id)), damaged = land.filter(r => ui.g.damage[r.id] > ui.g.day);
    const list = [land, occ, damaged, land.filter(r => r.resources.oil || r.industry >= 5)][ui.landFilter];
    return '<p>核心 ' + (land.length - occ.length) + '　佔領 ' + occ.length + '　損毀 ' + damaged.length + '</p>' + policyButtons('all') +
        '<p>政策依母國統一調整，冷卻 30 天。懷柔徵兵 25%，不扣穩定。軍管徵兵 18%，高勝利點每月 −0.2。高壓徵兵 10%，每省每月 −0.6，抵抗使防守與恢復 −10%。</p>' +
        ['全部', '佔領', '損毀', '油田與工業'].map((t, j) => btn('land:' + j, t, j === ui.landFilter ? 'on' : '')).join('') +
        list.map(r => {
            const id = r.id, days = (ui.g.damage[id] || 0) - ui.g.day, off = c.pp < 40 || ui.g.free(id) <= 0 || c.projects.length >= 3;
            return '<article class="landRow"><b>' + r.name + '</b> ' + btn('locate:' + id, '定位') + '<small>' + terrainTable[r.terrain][0] + '　' + ui.g.season(id).text + '　★ ' + r.vp + ' 勝利點　油 ' + r.resources.oil + '　工業 ' + r.industry + '　合成廠 ' + (ui.g.built[id]?.[2] || 0) + '<br>' + (ui.g.occupied(id) ? '非核心 · 原屬 ' + countryName(ui.g.core(id)) : '核心領土') + ' · 徵用 ' + fixed(ui.g.rate(id) * 100) + '%' + '<br>有效民／軍廠 ' + ui.g.areaFactories(id).map(fixed).join('／') + '　增建槽 ' + (r.slots - ui.g.free(id)) + '/' + r.slots + (days > 0 ? '　半產 ' + days + ' 天' : '') + '</small>' + btn('construct:' + id + '-0', '民廠 −40', '', off) + btn('construct:' + id + '-1', '軍廠 −40', '', off) + btn('construct:' + id + '-8', '合成廠 −40', '', off) + '<small>倉儲槽 ' + (2 - ui.g.free(id, true)) + '／2 · 每座 40 政治點</small>' + ['資源倉', '儲油槽', '軍械庫', '地下倉'].map((t, k) => btn('construct:' + id + '-' + (9 + k), t + ' ×' + (ui.g.built[id]?.[3 + k] || 0), '', c.pp < 40 || ui.g.free(id, true) <= 0 || c.projects.length >= 3)).join('') + (days > 0 ? btn('repair:' + id, '修復 15 天 · 45 民廠工日', '', c.debt > 0 || ui.g.factories(a)[0] < 3) : '') + ui.g.withdrawTargets(id).map(j => btn('withdraw:' + id + ':' + j, '撤離並由' + countryName(j) + '接管', 'choice')).join('') + (ui.g.occupied(id) ? policyButtons(id) : '') + '</article>';
        }).join('');
}

function deployment() {
    const a = ui.g.player, list = ui.g.deployments(a);
    return list.map(f => {
        const enemy = ui.g.deployments(f.enemy).find(e => e.enemy === a && e.sea === f.sea);
        const forces = (i, line) => {
            const c = ui.g.nations[i];
            return countryName(i) + '　步兵 ' + fixed((c.army - c.tanks) * line.share) + ' 師 ／ 裝甲 ' + fixed(c.tanks * line.share) + ' 部隊<br>現役 ' + ((.6 * c.army - .38 * c.tanks) * line.share).toFixed(2) + ' 萬 · 本週損失 ' + (ui.g.weeklyLoss[line.key] || 0).toFixed(2) + ' 單位';
        };
        return section(countryName(f.enemy) + (f.sea ? ' · 海運' : ' · 陸路') + '　' + ratioText(f.share) + ' · ' + activeLine(f.key), btn('direct:' + f.key, '戰鬥分析與戰線指令', 'solid') + '<p>敵方 ' + activeLine(enemy.key) + '</p><p>' + forces(a, f) + '</p><p>' + forces(f.enemy, enemy) + '</p>' + ['high', 'normal', 'low', '2'].map((k, j) => btn('order:' + f.key + '-' + k, ['重點進攻 ×1.5', '均衡', '守勢 ×0.5', '休整'][j], f.mode === [3, 0, 1, 2][j] ? 'on' : '')).join(''));
    }).join('') + (list.length ? btn('order:all-reset', '平均分配') + fronts().join('') : '尚無接壤或通航的交戰區。');
}

function climatePanel(prep = false) {
    const i = ui.g.player, c = ui.g.nations[i], job = ui.g.studyQueue[i];
    const studies = climateStudies.map(([name, info], k) => {
        const reason = ui.g.trained(i, k) ? '完成' : job?.k === k ? '剩 ' + (job.end - ui.g.day) + ' 天' : k === 1 && !ui.g.trained(i, 0) ? '須先研發冬季裝備' : job ? '研究中' : c.pp < 45 ? '政治點不足' : '';
        return btn('weatherTech:' + k, name + ' · ' + (reason || '研究') + '<small>' + info + '</small>', 'choice', !!reason);
    }).join('');
    const supplies = preparations.map(([name, info], k) => {
        const end = ui.g.readyUntil[i + ':' + k] - ui.g.day;
        return btn('weatherPrep:' + k, name + (end > 0 ? ' · 剩 ' + end + ' 天' : '') + '<small>' + info + '</small>', 'choice', end > 0 || c.pp < 30 || c.stock < 10);
    }).join('');
    if (prep)
        return section('季節準備', '<p>每項 30 政治點與 10 補給，立即生效 90 天。現有補給 ' + fixed(c.stock) + '</p>' + supplies, true);
    return section('環境適應科技' + (job ? ' · ' + climateStudies[job.k][0] + ' ' + (job.end - ui.g.day) + ' 天' : ''), '<h3>適應科技</h3><p>每項 45 政治點，研究 45 天，獨立一槽。氣候減免相加上限 90%。</p>' + studies, true);
}

function northernTreaty() {
    if (ui.g.player !== 'jp' || !ui.g.has('jp', 'north'))
        return '';
    const t = ui.g.eastTerms();
    if (!ui.g.war('jp', 'su'))
        return ui.g.eastAccord ? '<p>遠東停戰協定已簽訂 · 可推行遠東新秩序整合三區。</p>' : '';
    return section('遠東停戰協定 · ' + Math.min(90, t.held) + '／90 天', '<p>連續掌握遠東沿海、雅庫特與貝加爾 90 天。蘇方承認三區移交，其餘維持現狀，停戰一年。遭拒 30 天後可再提。</p><small>' + t.detail + ' ／ 意願 ' + t.score + '（達 0 接受）</small>' + btn('eastTreaty', t.cause || '向蘇聯提出局部議和', 'choice', !!t.cause), true);
}

function lineReport(key) {
    const rows = ui.g.lineReview[key] || [];
    if(!rows.length)return section('戰線分析 · 上週結算','尚無結算紀錄，交戰後每週更新。',true);
    const cards=rows.map(row=>{
        const lines=escapeText(row.replaceAll('&lt;br&gt;','<br>')).split('&lt;br&gt;');
        const title=lines.shift();
        const net=lines.at(-1)?.split('＝ ')[1]||'查看結算';
        const issue=lines.find(text=>text.startsWith('最大阻力')||text.includes('攻勢停滯')||text.includes('兵力不足'));
        return '<details><summary>'+title+'<b>'+net+'</b>'+(issue?'<small>'+issue+'</small>':'')+'</summary><p>'+lines.join('<br>')+'</p></details>';
    }).join('');
    return section('戰線分析 · 上週結算','<p>全國 25% ／ 局部 75%。點選戰區可查看調度、戰術倍率與敵軍反推。</p><div class="frontReports">'+cards+'</div>',true);
}

function domestic() {
    const a = ui.g.player, c = ui.g.nations[a], p = ui.g.production(a), o = c.office;
    const army = [c.army - c.tanks, c.tanks, c.air, c.navy];
    const warning = [p.short ? '補給短缺，停止擴編，推進 −' + ratioText(.65 * p.short) : '', p.thin ? '兵源枯竭，推進 −15%' : '', p.gap ? '油料赤字，裝甲 −' + ratioText(.95 * p.gap) + '，海空 −' + ratioText(.9 * p.gap) : ''].filter(Boolean);
    const tab=ui.sub[ui.page]||0;
    if(ui.page===2&&tab===1)return btn('market','資源貿易','solid')+btn('balance','收支明細')+dailyLedger()+resourceReport();
    if(ui.page===2&&tab===2)return warehousePanel();
    if (ui.page === 2)
        return btn('tab:8','選擇地區並建廠','solid') + factoryGuide() + '<h3>工業調度</h3>民建 ' + (100 - o.allocation) + '% ／ 補給 ' + o.allocation + '%<input aria-label="軍工重心" id="allocation" type="range" min="30" max="70" step="10" value="' + o.allocation + '"><small>每日建設 ' + fixed(p.build) + '　補給 ' + p.stock.toFixed(2) + ' − 維護 ' + p.upkeep.toFixed(2) + ' ／ 庫存 ' + fixed(c.stock) + '</small>' +
            warning.map(t => '<p class="critical">' + t + '</p>').join('') +
            section('建設佇列 · ' + c.projects.length + '／3', c.projects.filter(Boolean).map(q => '<p>' + icon(resourceMarks[[4, 6, 5][q.k] ?? 4]) + ' ' + (reg(q.site)?.name || '待選址') + ' · ' + (factoryNames[q.k] || '待確認') + ' · ' + (p.build > 0 ? '需 ' + Math.ceil(q.left / p.build) + ' 天（不含等候）' : '無可用民廠') + '</p>').join(''), true);
    if(tab===0)return (ui.g.foes(a).length ? brief(a)+section('戰線分配與週損',deployment(),true):'<p>尚未交戰。可先擴編部隊或任命將領。</p>')+btn('sub:1','查看作戰計畫')+section('海空控制',seaStrip());
    if(tab===1)return btn('warRoom','歷史行動與預案','solid')+planSummary(a)+section('限時戰役方針',planChoices()||'目前沒有待選方針',true);
    if(tab===3)return officersDesk();
    return section('兵種擴編', '<p>每次擴編使用一批裝備及整訓補給。裝備按日生產，批次滿倉即停產。整訓期間不能重複擴編。</p><div class="recruit">' + army.map((n, j) => btn('build:' + [2, 3, 6, 7][j], ['步兵師團', '裝甲部隊', '空軍聯隊', '海軍艦隊'][j] + ' ' + fixed(n) + ' ＋' + [5, 3, 4, 3][j] + '<small>' + [3, .66, .56, .72][j] + ' 萬人 · ' + ui.g.expansion(a, j, p) + ' 補給<br>每批生產用料 ／ ' + equipmentCost[j].map((n, k) => n ? commodities[k + 1] + n : '').filter(Boolean).join('、') + (j ? '、燃料 5%' : '') + '<br>備妥 ' + c.kits[j].toFixed(2) + '／' + p.stores.kits + ' 批，日產 ' + ui.g.kitRate(a, j, p).toFixed(3) + ' 批<br>' + (ui.g.trainReason(a, j, p) || '整訓 ' + [10, 21, 18, 28][j] + ' 天') + '</small>', '', !!ui.g.trainReason(a, j, p))).join('') + '</div>', true) +
        section('後備與自動補員', peoplePanel());
}

function coalition(i) {
    const a = ui.g.player, c = ui.g.nations[a], ally = ui.g.friendly(a, i), t = ui.g.corridor;
    const req = ui.g.supportAsk;
    return (req ? '<p class="critical">' + countryName(req) + '請求支援 · 剩 ' + (ui.g.nextRequest - 150 - ui.g.day) + ' 天</p>' + btn('reply:1', '派遣 5 師 · 120 天') + btn('reply:0', '婉拒') : '') +
        (c.bloc ? btn('leaveBloc', '退出陣營 · 50 政治點', '', c.pp < 50) : '') +
        (c.bloc ? btn('expedition', '請求盟軍支援 · 5 師／120 天', 'choice', ui.g.expedition[c.bloc] > ui.g.day || !ids.some(j => ui.g.canLend(j, a))) : '') +
        ui.g.corps.filter(q => [q.from, q.to].includes(a)).map(q => '<p>' + countryName(q.from) + ' → ' + countryName(q.to) + ' · 5 師，剩 ' + (q.until - ui.g.day) + ' 天</p>').join('') +
        (t ? '<p>借道 ' + countryName(t.via) + ' → ' + reg(t.dest).name + ' · ' + fixed(t.progress) + '%</p>' + btn('pass:stop', '中止借道') : '') +
        ((ally || ui.g.accessUntil[i] > ui.g.day) && !t ? section('借道聯合作戰', '<p>通行國穩定度須達 30%，且與共同敵人陸地接壤。每週 5 補給，同時限一條。取得地區由本國控制。</p>' + (ui.g.passage(i).map(r => btn('pass:' + r.id, '經 ' + countryName(i) + ' → ' + r.name)).join('') || '沒有合適的共同戰線'), true) : '');
}

function pressureDesk(){
    const g=ui.g,i=g.player,{recent,occupied,wars}=g.expansionRisk(i);
    const signers=g.signatories(i,wars);
    return section('國際干預風險 · 近期佔領 '+recent+' 區',
        '<p>世界緊張度 '+g.alert+'% ／ 75%　120 天內佔領 '+recent+' 區　非核心區 '+occupied+' 區</p>'+
        '<p>每週檢查。主動開戰且近期佔領至少 5 區，或持有 10 個非核心區並有新佔領時，至少兩國可聯署要求停戰。收件後有 14 天答覆。</p>'+
        '<p>主動戰爭　'+(wars.map(countryName).join('、')||'無')+'<br>可能干預　'+(signers.map(countryName).join('、')||'無')+'</p>'+
        (g.crisis?btn('ultimatum','答覆最後通牒','solid'):g.deadlines[i]>g.day?'干預冷卻 '+(g.deadlines[i]-g.day)+' 天':''),!!g.crisis);
}
function foreign() {
    const a = ui.g.player, c = ui.g.nations[a], list = ids.filter(i => i !== a && ui.g.active(i));
    if (!list.length)
        return '目前無其他政府';
    if (!list.includes(ui.target))
        ui.target = list.includes(ui.sel) ? ui.sel : list[0];
    const i = ui.target, leader = ui.g.boss(a), goal = ui.g.goals[i], power = Math.max(1, ui.g.power(a), ui.g.power(i));
    const compare = [a, i].map(j => '<div><b>' + countryName(j) + '</b><small>軍力 ' + labelPower(j) + '</small>' + bar(ui.g.power(j) / power * 100) + '<small>油料 ' + fixed(ui.g.nations[j].fuel) + '%</small>' + bar(ui.g.nations[j].fuel) + '</div>').join('');
    const terms = (j) => {
        const k = [a, j].sort().join(':'), p = ui.g.pacts[k] - ui.g.day, t = ui.g.cease[k] - ui.g.day;
        return [ui.g.war(a, j) ? '交戰' : ui.g.friendly(a, j) ? '盟友' : '和平', p > 0 ? '互不侵犯 ' + p + ' 天' : '', t > 0 ? '停戰 ' + t + ' 天' : '', ui.g.guarantees.includes(a + ':' + j) ? '我方保障對方' : '', ui.g.guarantees.includes(j + ':' + a) ? '對方保障我方' : '', ui.g.accessUntil[j] > ui.g.day ? '通行 ' + (ui.g.accessUntil[j] - ui.g.day) + ' 天' : ''].filter(Boolean).join(' ／ ');
    };
    const k=ui.sub[3]||0;
    if(k===3)return section('全球外交總表', '<table><tr><th>政府</th><th>陣營</th><th>好感</th><th>條約</th></tr>' + list.map(j => '<tr><td>' + btn('country:' + j, countryName(j)) + '</td><td>' + ui.g.faction(j) + '</td><td>' + ui.g.rel(a, j) + '</td><td>' + terms(j) + '</td></tr>').join('') + '</table>',true);
    const heading=choices(list,'nation',i);
    if(k===2)return heading+creditPanel(a,i)+federalCard(i);
    if(k===1)return heading+'<h3>'+ui.g.faction(a)+'</h3>'+(leader?editName(true):'')+(i==='su'?northernTreaty():'')+coalition(i)+section('陣營協同與議和', treaty(i) + (leader ? btn('call', '呼喚全體盟友參戰', 'choice', !ui.g.war(a, i)) + btn('joint', '聯合進攻此國 · 推進 +12%', 'choice', !ui.g.war(a, i)) + (ui.g.joint[c.bloc] ? '聯攻目標 ' + countryName(ui.g.joint[c.bloc]) : '') : '僅領袖可下達聯合指令'));
    return heading + '<div class="compare">' + compare + '</div>' + ui.g.faction(i) + ' · 好感 ' + ui.g.rel(a, i) + ' ／ ' + terms(i) + (goal === undefined ? '' : goal > ui.g.day ? ' · 正當化剩 ' + (goal - ui.g.day) + ' 天' : ' · 戰爭目標就緒') +
        section('外交行動', btn('sanction:' + i, ui.g.underBoycott(a,i)?'集體禁運期間不可解除':ui.g.forcedSanction(a, i) ? '反霸權制裁期間不可變更' : ui.g.tradeBlocked(a, i) ? '解除雙向禁運' : '實施雙向禁運 · 25 政治點，關係 −15', 'choice', ui.g.underBoycott(a,i)||ui.g.forcedSanction(a, i) || !ui.g.tradeBlocked(a, i) && c.pp < 25) + ui.g.actions(i).map(([l, cost, ok, h], k) => btn('act:' + k, l + ' −' + cost + ' 政治點<small>' + h + '</small>', 'choice', !ok || c.pp < cost)).join(''), true) +
        btn('tab:6', '對此國指派情報任務');
}

function planSummary(i) {
    return Object.entries(ui.g.operations).filter(([, x]) => x.side === i && x.end > ui.g.day).map(([key, x]) => '<p>' + operations[key][0] + ' · 餘 ' + (x.end - ui.g.day) + ' 天<br>' + operations[key][1 + x.choice] + (x.failed ? ' · 受挫' : '') + '</p>').join('') + Object.values(ui.g.plans).filter(p => doctrines[p.id].side === i).map(p => '<small>' + doctrines[p.id].detail + '</small>').join('');
}

function planChoices() {
    return offered().map(([id, d]) => btn('plan:' + id, d.title + ' · ' + d.days + ' 天<small>' + d.detail + '</small>', 'choice', ui.g.nations[ui.g.player].pp < (d.cost || 0))).join('');
}

function records() {
    const filter = ui.logFilter || '全部';
    return ['全部', '戰報', '外交', '情報', '事件'].map(x => btn('filter:' + x, x, filter === x ? 'on' : '')).join('') + ui.g.archive.map((e, k) => ({ e, k })).reverse().filter(({ e }) => filter === '全部' || filter === (['戰報', '投降'].includes(e.group) ? '戰報' : e.group === '外交' || e.group === '情報' ? e.group : '事件')).map(({ e, k }) => '<details data-entry="' + k + '"><summary>' + e.date + '　' + e.title + '</summary><p>' + e.body + '</p>' + (e.id ? btn('locate:' + e.id, '檢視戰區') : '') + '</details>').join('');
}

function locate(id) {
    const p = reg(id);
    ui.zoom = 0;
    select(ui.g.owners[id], id);
    Object.assign(cameras[ui.zoom], { x: p.x, y: p.y, k: 11 });
    ui.popup = '';
}

function telegram() {
    if(ui.playing)remember(ui.g);
    let stack = document.getElementById('telegrams');
    if (!stack) {
        stack = document.createElement('div');
        stack.id = 'telegrams';
        app.append(stack);
    }
    while (stack.children.length < 2 && ui.g.flashes.length) {
        const f = ui.g.flashes.shift(), b = document.createElement('button');
        b.textContent = (f.text.includes('★')?'【授勳】':'【電報】') + f.text.split(' · 戰略區')[0].slice(0, 120);
        if (f.id)
            b.dataset.a = 'locate:' + f.id;
        stack.append(b);
        window.setTimeout(() => { b.remove(); telegram(); }, 4500);
    }
}

function linkage(id) {
    const names = modifierDefs.filter(m => m.targets.split(' ').includes(id)).map(m => m.label);
    return names.length ? '\n戰略連動 · ' + names.join(' ／ ') : '';
}

const light = (x) => x >= 60 ? '掌握優勢' : x < 40 ? '喪失控制' : '爭奪中';

const colorCode = (x) => x >= 60 ? 'up' : x < 40 ? 'down' : 'even';

function seaStrip() {
    const i = ui.g.player, c = ui.g.nations[i], peace = !ui.g.foes(i).length;
    return '<div class="watchbar">' + sectors.map((s, k) => {
        const v = c.control[k], fav = [c.office.airFocus, c.office.seaFocus].includes(k);
        return `<button data-a="watch:${k}" class="signal ${peace ? 'idle' : colorCode(v)}" title="${k < 5 ? '制海權' : '制空權'} · 點選查看原因與調整優先區"><small>${fav ? '★ ' : ''}${s}${k < 5 ? '' : '空域'}</small><b>${peace ? '待命' : v + '% ' + light(v)}</b><i style="width:${peace ? 0 : v}%"></i></button>`;
    }).join('') + '</div>';
}

function taskPanel(k){
    const g=ui.g,i=g.player,n=g.task(i,k),list=g.missionList(k),r=g.sorties[i]?.[k];
    const resource=k<5?'燃料':'補給';
    return (g.sectorReach(i,k)?'':'<p class="critical">本區沒有基地，請先優先派遣或取得據點。</p>')+'<h3>區域任務 · 下週執行</h3><div class="taskOrders">'+list.map(([title,,,detail],j)=>
        btn('mission:'+k+':'+j,title+'<small>'+detail+'</small>',j===n?'on':'')).join('')+'</div>'+
        '<p>破交、轟炸與支援在控制度 40% 起半效、60% 起全效。投入 3 單位且油料充足時支援最高 +24%。</p>'+
        (r&&g.foes(i).length?'<div class="sortieSummary"><b>上週 · '+list[r.n][0]+'</b>　出動 '+r.deployed.toFixed(2)+'　我損 '+r.loss.toFixed(2)+'　敵損 '+r.hit.toFixed(2)+
        '<br>'+resource+'損失　我方 '+r.received.toFixed(1)+' ／ 敵方 '+r.damage.toFixed(1)+'　推進支援 +'+ratioText(r.support)+'</div>':'')+
        section('近四週戰果',g.airSeaLog.map(x=>'<p>'+x.date+'　'+x.report[k]+'</p>').join('')||'尚無交戰紀錄');
}
function seaReport() {
    const i = ui.g.player, c = ui.g.nations[i], o = c.office, p = ui.g.production(i), k = ui.sector, isSea = k < 5, v = c.control[k], peace = !ui.g.foes(i).length;
    const bases = (u) => isSea ? ports[k].filter(r => ui.g.owners[r] === u) : ui.g.land(u).filter(r => r.t === k - 5).map(r => r.id);
    const fav = isSea ? o.seaFocus : o.airFocus;
    const note = isSea ? '低於 60% 時，登陸裝甲 −40%、步兵 −15%。運輸能力另會限制跨海進攻。' : '此戰區相鄰陸地推進在優勢時提高 6%。失控時沒有這項加成，德國的阿登方針另有暴露風險。';
    const link = k < 2 ? '連續兩週失控會使英國與蘇聯各自的租借援助折半。北海也影響聯邦向歐陸運輸。' : k === 3 ? '日本連續兩週失控，南洋北運加成折半。' : '';
    const effect = peace ? '尚未交戰，和平時不計勝負。' : isSea ? (v >= 60 ? '登陸無額外折減' : '登陸效率下降') : (v >= 60 ? '陸地推進 +6%' : '陸地推進無額外修正');
    const myBases = bases(i);
    return seaStrip() + `<div class="gazette"><h3>${sectors[k]}${isSea ? ' · 制海權' : ' · 制空權'}　${peace ? '待命' : light(v) + ' ' + v + '%'}</h3>
 <div class="gauge"><i style="left:${peace ? 50 : v}%"></i></div><div class="scale"><span>失控　0–39%</span><span>爭奪　40–59%</span><span>優勢　60–100%</span></div>
 <p><b>${effect}</b>　${c.lost[k] ? '已連續失控 ' + c.lost[k] + ' 週' : ''}</p>
 ${taskPanel(k)}<p>${note} ${link}</p>
 <h3>控制度從哪裡來？</h3>
 <p>沒有當地據點時需優先派遣才能遠程出擊。每週比較我方與所有交戰國的區域評分。我方佔總分的比例就是控制度。雙方各 100 分時為 50%，我方 150 分、敵方 100 分時為 60%。</p>
 <p>本國${isSea ? '海軍' : '空軍'} ${fixed(isSea ? c.navy : c.air)}　海空油料倍率 ${ratioText(p.fuel)}　區域調配及科技 ×${ui.g.sectorWeight(i, k).toFixed(2)}　基地 ${myBases.length} 座（最多計 6 座）</p>
 <p>我方據點 · ${myBases.map(r => reg(r).name).join('、') || '無'}<br>交戰國 · ${ui.g.foes(i).map(countryName).join('、') || '無'}</p>
 <p>${fav === -1 ? '目前平均分配' : '已優先支援 ' + sectors[fav]}。選定一區使評分提高 40%，其餘${isSea ? '海區降低 10%' : '空域降低 20%'}。每週重算，距下次結算 ${7 - ui.g.day % 7} 天。</p>
 ${btn('priority:' + k, fav === k ? '撤回優先支援' : '優先支援 ' + sectors[k], 'solid')}
 </div>`;
}

function peoplePanel() {
    const i = ui.g.player, c = ui.g.nations[i], o = c.office, p = ui.g.production(i);
    const can = c.army >= 15 && o.release <= ui.g.day;
    return `<div class="gazette"><h3>人力調度　${c.men < .1 ? '人力告急' : ''}</h3>
 <p>核心 ${fixed(p.pop.home)} 萬 × ${((c.draft ? 1.4 : 1) + p.pop.bonus / 100).toFixed(2)} ＋ 佔領徵兵 ${fixed(p.pop.occupied)} − 現役 ${fixed(p.pop.active)} − 未補耗損 ${fixed(c.casualties)} − 外派淨額 ${fixed(c.deployed)} 萬</p><p>可用 ${c.men.toFixed(2)} 萬　後備 ${c.reserve.toFixed(2)} 萬<br>下月新增後備 ${Math.round(ui.g.nextClass(i) * 10000)} 人　每日回補耗損 ${Math.round(p.men * 10000)} 人</p>
 <p>每月依保有的核心勝利點補入新兵，後備上限為開局人力的 40%。自動補員會預留 14 日補給，每補 1 軍力花費 0.6 萬人、0.2 批步兵裝備和 8 補給。戰時軍工補員速度加倍，上限由初始兵力的 125% 提升至 170%。暫停可累積人力。</p>
 ${btn('refill', o.refill ? '暫停自動補員' : '恢復自動補員')} ${btn('release', '部分復員 · 陸軍 −10，按兵種退還人力', '', !can)}
 <small>復員需 15 陸軍，冷卻 90 天。${o.release > ui.g.day ? '剩 ' + (o.release - ui.g.day) + ' 天' : ''}</small></div>`;
}

function federalPanel() {
    if (ui.g.union !== 'merged')
        return '';
    const left = ui.g.monthsLeft('uk'), o = ui.g.nations.uk.office;
    return `<div class="gazette"><b>英法聯邦　凝聚力 ${ui.g.cohesion} ／ 100</b>${bar(ui.g.cohesion)}
 <p>${left ? '整編剩 ' + left + ' 天，軍力效率 65%' : '已完成整編，軍力效率 100%'}。向法國本土、低地國與德國的陸路進攻仍受北海控制與運力限制。</p>
 <small>${ui.g.lostParis() ? '巴黎失守，每月凝聚力 −3、穩定度 −0.5' : '控制巴黎，每月凝聚力 +4'}。穩定低於 40 再減 4，達 65 加 2，厭戰超過 60 再減 3。降到 0 時聯邦解體。</small>
 ${ui.g.player === 'uk' ? btn('accord', '聯邦協商 · 75 政治點，凝聚力 +18，冷卻 90 天', 'choice', ui.g.nations.uk.pp < 75 || ui.g.day < o.accord || ui.g.cohesion === 100) : ''}</div>`;
}

function officePanel(officeTab) {
    const a = ui.g.player, c = ui.g.nations[a], o = c.office, p = ui.g.production(a), r = o.research;
    let body = '';
    if (officeTab === 0) {
        body = `<div class="gazette"><h3>政治與民心</h3>
  <p>穩定度 ${ui.g.stability(a).toFixed(1)}%　政治點與工廠基礎倍率 ${ratioText(ui.g.stMult(a))}　投降門檻 ${ui.g.limit(a)}%<br>支持度 ${c.ws}%　推進倍率 ${ratioText(ui.g.wsMult(a))}</p>
  <p>以 50% 為基準，穩定度每高 10 點，政治點和產出增加 5%，每低 10 點減少 6%。每滿 10 點另改變投降門檻 2 點。和平且補給足夠時每月回升 0.5，最多回到 80%。</p>
  <p>厭戰 ${o.fatigue} ／ 100 · 產出與軍力 −${(o.fatigue * .2).toFixed(1)}%。交戰每月增加 2 到 4，和平每月減少 6。達 60 後每月穩定 −0.5、支持 −1。</p>
 </div>` + federalPanel();
    }
    else if (officeTab === 1) {
        body = '<p>科技與國策獨立進行。每項有七級，1936 到 1948 每兩年開放一級。研究花費 25 政治點。</p><div class="policyGrid">' + science.map(([name, effect], k) => {
            const year = ui.g.techYear(a, k), days = ui.g.techDays(a, k), finished = o.tech[k] >= 7;
            const available = +ui.g.date().slice(0, 4) >= year;
            return btn('study:' + k, name + ' · ' + o.tech[k] + ' ／ 7<small>每級 ' + effect + '</small>' + (finished ? '全部完成' : k === r ? bar(o.progress / days * 100) + '剩 ' + Math.ceil((days - o.progress) / (o.staff[1] === 1 ? 1.2 : 1)) + ' 天' : available ? Math.ceil(days / (o.staff[1] === 1 ? 1.2 : 1)) + ' 天' : year + ' 年開放'), 'choice', finished || !available || c.pp < 25 || r >= 0);
        }).join('') + '</div>';
    }
    else if (officeTab === 2) {
        body = '<p>每個內閣職位首次任命免費。改任需 45 政治點，並取代前任加成。</p>' + staff.map(([type, ...names], x) => '<h3>' + type + '</h3><div class="policyGrid">' + names.map((n, y) => btn('appoint:' + (x * 3 + y), (o.staff[x] === y ? '◆ 在任 · ' : ui.g.cabinetCost(x) ? '改任 · 45 政治點 · ' : '免費任命 · ') + n + '<small>' + staffEffects[x][y] + '</small>', 'choice', o.staff[x] === y || c.pp < ui.g.cabinetCost(x))).join('') + '</div>').join('');
    }
    else {
        body = '<h3>公共建設</h3><p>60 政治點，占用 4 民廠 120 天，至少須有 5 座民廠。完工後可再次推行。</p>' + publicWorks.map((w, k) => btn('works:' + k, w + ' · ' + workEffects[k] + (o.works === k ? '　剩 ' + (o.due - ui.g.day) + ' 天' : ''), 'choice', o.works >= 0 || c.pp < 60 || p.available < 5)).join('') + btn('market', '資源貿易 · ' + c.contracts.length + ' 份協議');
    }
    return body;
}

function dossier() {
    const [name,role]=leader(ui.g,ui.sel);
    if(ui.playing&&ui.sub[0])return '<aside><h3>'+countryName(ui.sel)+'</h3>'+profileCard(ui.sel)+'</aside>';
    const c = ui.g.nations[ui.sel], d = countries[ui.sel], f = ui.g.known(ui.sel) && tree(ui.sel).find(x => x.id === c.focus), r = ui.region ? reg(ui.region) : null;
    const row = (k, v) => `<div class="row"><span>${k}</span><strong>${v}</strong></div>`;
    return `<aside><div class="folder">國家情報　№ ${String(ids.indexOf(ui.sel) + 1).padStart(2, '0')}</div>
 <div class="identity cabinet">${portrait(name)}<div>${majors.includes(ui.sel)?nationalFlag(ui.sel):''}<h2>${countryName(ui.sel)}</h2><b>${name}</b><small>${role}</small></div></div>
 ${temperament(ui.sel)}${ui.g.members[ui.sel]?.length ? '聯邦成員　' + ui.g.members[ui.sel].map(countryName).join('、') : ''}${row('意識形態', ui.g.identity(ui.sel)?.[2] ?? d[2])}${row('所屬陣營', ui.g.faction(ui.sel))}${row('民廠 ／ 軍廠', labelIndustry(ui.sel))}${row('綜合軍力', labelPower(ui.sel))}${row('可用人力', ui.g.known(ui.sel) ? c.men.toFixed(1) + ' 萬' : '情報未明')}
 ${row('穩定度', ui.g.stability(ui.sel).toFixed(1) + '%')}${bar(ui.g.stability(ui.sel))}${row('戰爭支持度', c.ws + '%')}${bar(c.ws)}
 ${row('外交關係', ui.sel === ui.g.player && ui.playing ? '本國' : ui.playing ? '對我方 ' + ui.g.rel(ui.g.player, ui.sel) : ids.filter(i => i !== ui.sel && ui.g.friendly(i, ui.sel)).map(countryName).join('、') || '無盟友')}
 ${row('交戰中', ui.g.foes(ui.sel).map(countryName).join('、') || '無')}
 ${ui.playing ? row('投降進度', ui.g.surrender(ui.sel) + '% ／ ' + ui.g.limit(ui.sel) + '%') + bar(ui.g.surrender(ui.sel)) : ''}
 <div class="focusline">${!ui.g.known(ui.sel) ? "情報未明" : f ? f.title + '　' + c.progress + ' / ' + f.days + ' 天' : '尚未推行國策'}${f ? bar(c.progress / f.days * 100) : ''}</div>
 ${ui.playing && ui.sel === ui.g.player ? editName() : ''}
 ${ui.playing ? '' : majors.includes(ui.sel) ? btn('begin', '開始推演　→', 'solid') : `<small>非玩家勢力，請選上方七國之一。</small>`}${ui.playing?'':profileCard(ui.sel)}</aside>`;
}

function guard(r) { const a = ui.g.owners[r]; return ui.g.known(a) ? Math.round(ui.g.nations[a].army / ui.g.land(a).length) : '情報未明'; }

function compassMark() { return `<svg viewBox="265 308 66 70">${compass}</svg>`; }

function top() {
    if (ui.playing)
        return overview();
    return `<div class="mast"><div class="seal">${compassMark()}</div><div><small>戰 略 推 演 局　 /　劇 本 ０１</small><h1>風暴前夕</h1></div><div class="year">1936<small class="releaseLabel">${releaseLabel}</small></div>${banner}<em></em>${btn('guide', '推演說明') + btn('load', '快速讀檔') + btn('importSave', '匯入 JSON')}</div>`;
}

function warDesk() {
    const a = ui.g.player, p = ui.g.production(a);
    return ui.g.foes(a).map(b => {
        const k = [a, b].sort().join(':'), lines = ui.g.deployments(a).filter(f => f.enemy === b);
        const net = Object.entries(ui.g.fronts).reduce((sum, [key, v]) => { const [x, y] = key.split(':').map(id => ui.g.owners[id]); return sum + (x === a && y === b ? v : x === b && y === a ? -v : 0); }, 0);
        const east = a === 'jp' && b === 'su' && ui.g.has('jp', 'north') ? '<p>遠東目標 ' + ['fe', 'baikal', 'yakut'].filter(id => ui.g.owners[id] === a).length + '／3 · 控制 ' + ui.g.eastTerms().held + ' 天</p>' : '';
        const air = [...new Set(lines.map(f => reg(f.home).t))].map(t => sectors[5 + t] + ' ' + light(ui.g.nations[a].control[5 + t])).join('、');
        return '<article><h3>' + countryName(a) + ' × ' + countryName(b) + '</h3><p>交戰 ' + (ui.g.day - (ui.g.since[k] ?? ui.g.day)) + ' 天　戰爭分數 ' + ui.g.score(a, b) + '<br>累計戰損 ' + fixed(ui.g.losses[a + ':' + b] || 0) + ' 單位　' + (net > 0 ? '推進中' : net < 0 ? '防線承壓' : '僵持') + '<br>補給 ' + (p.need > p.supply ? '不足' : '充足') + '　' + air + '</p>' + east + lines.map(f => btn('direct:' + f.key, f.sea ? '海路分析' : '陸路分析')).join('') + btn('milDesk', '兵力') + btn('peaceDesk:' + b, '議和') + '</article>';
    }).join('');
}

function dock() {
    if (ui.playing) {
        const r = ui.region ? reg(ui.region) : null;
        const war = ui.g.foes(ui.g.player).join(',');
        if (war !== ui.lastWar) {
            if (war)
                ui.rightPane = 'war';
            else if (ui.rightPane === 'war')
                ui.rightPane = '';
            ui.lastWar = war;
        }
        const panel = ui.rightPane === 'war' ? warDesk() : ui.rightPane === 'log' ? '<div class="journal">' + records() + '</div>' : ui.rightPane === 'region' ? (r ? '<b>' + r.name + '　／　' + countryName(ui.g.owners[ui.region]) + '</b><p>' + profile(ui.region) + '<br>' + ui.g.season(ui.region).text + '</p><small>全國平均兵力（非實際駐軍） ' + guard(ui.region) + ' · 可用槽位 ' + ui.g.free(ui.region) + '／' + r.slots + '　' + r.cities.map(p => (p.capital ? '★ ' : '') + p.name).join('、') + '</small>' + (ui.g.damage[ui.region] > ui.g.day ? '<p>戰火損毀 · 工業半產，剩 ' + (ui.g.damage[ui.region] - ui.g.day) + ' 天</p>' : '') + occupation(ui.region)+(ui.g.owners[r.id]!==ui.g.player&&!ui.g.friendly(ui.g.player,ui.g.owners[r.id])?btn('assess:'+r.id,'攻防評估','solid'):'') : '<b>區域檔案</b><p>點選地圖上的省區查閱資源、地形與駐軍。</p>') + (r ? btn('inspectGov:' + ui.g.owners[ui.region], '國家檔案') + btn('peaceDesk:' + ui.g.owners[ui.region], ui.g.owners[ui.region] === ui.g.player ? '本國外交' : '雙邊外交') : '') : '';
        return '<div class="dockKeys">' + (war ? btn('pane:war', '戰況 ' + ui.g.foes(ui.g.player).length, ui.rightPane === 'war' ? 'on' : '') : '') + btn('pane:region', '區域', ui.rightPane === 'region' ? 'on' : '') + btn('pane:log', '日誌', ui.rightPane === 'log' ? 'on' : '') + '</div>' + (panel ? '<div class="dispatchDock"><section>' + panel + '</section></div>' : '');
    }
    return `<div class="sectionlabel">選擇執政國　${btn('strict', '嚴格史實決策 · ' + (ui.g.strict ? '開' : '關'))}</div><div class="cards">${majors.map(i => btn('pick:' + i, flag(i) + `<div>${countryName(i)}<small>${ui.g.faction(i)}</small></div>`, ui.sel === i ? 'picked' : '')).join('')}</div><div class="fine">1936 年 1 月 1 日　／　點選國家或地圖查閱情報。陣營、旗幟、疆界與數據均為推演簡化設定。</div>`;
}

function fronts() { return Object.entries(ui.g.fronts).filter(([k]) => { const [x, y] = k.split(':'); return ui.g.war(ui.g.owners[x], ui.g.owners[y]); }).map(([k, v]) => { const [a, b] = k.split(':'); return `<small>${reg(v >= 0 ? a : b).name} → ${reg(v >= 0 ? b : a).name}　${Math.floor(Math.abs(v))}% ${ui.g.buff(ui.g.owners[v >= 0 ? a : b], ui.g.owners[v >= 0 ? b : a], 1) ? '已破譯' : ''}</small>`; }); }

function bonus(b) {
    const labels = { pp: '政治點', civ: '民廠', mil: '軍廠', ws: '戰爭支持', army: '軍力', men: '人力', st: '穩定度', bloc: '陣營' };
    return Object.entries(b).map(([k, v]) => k === 'bloc' ? blocs[v] : labels[k] + (v < 0 ? ' ' : ' +') + v).join(' · ');
}

const focusPage = (f) => f.scenario ? 'alternate' : f.year ? 'late' : 'base';

const openLanes = new Set();

function focusBook(a) {
    const c = ui.g.nations[a], list = tree(a);
    const item = (id) => list.find(f => f.id === id);
    const done = (id) => c.done.includes(id);
    const parents = (f) => [...f.needs, ...f.any ?? []];
    const locks = (f) => [...new Set([f.lock, ...f.locks ?? []].filter((x) => !!x))];
    const available = list.filter(f => ui.g.can(a, f));
    const selected = item(ui.preview) || item(c.focus) || available[0] || list[0];
    const id = selected.id;
    const next = list.filter(f => parents(f).includes(id));
    const upstream = new Set(), downstream = new Set();
    function trace(f, up) {
        const set = up ? upstream : downstream;
        for (const child of up ? parents(f).map(item) : list.filter(x => parents(x).includes(f.id)))
            if (!set.has(child.id)) {
                set.add(child.id);
                trace(child, up);
            }
    }
    trace(selected, true);
    trace(selected, false);
    const denied = (f) => ui.g.unavailable(a, f);
    const lost = ui.g.can(a, selected) ? ui.g.exclusions(a, id) : [];
    const missing = (f, after = '') => {
        const has = (k) => done(k) || k === after;
        const reasons = f.needs.filter(k => !has(k)).map(k => item(k).title);
        if (f.any && !f.any.some(has))
            reasons.push(f.any.map(k => item(k).title).join(' 或 '));
        return reasons;
    };
    const status = (f) => {
        if (done(f.id))
            return a === 'cn' && ui.g.legacyAid.includes(f.id) ? '✓ 舊有援助 · 不鎖定路線' : '✓ 已完成';
        if (c.second === f.id)
            return focusTime(a,f,1);
        if (c.focus === f.id)
            return '推行中 · ' + c.progress + ' / ' + f.days + ' 天';
        if (denied(f))
            return '× 永久互斥';
        if (ui.g.can(a, f))
            return c.focus&&ui.g.auxiliary(f)?'輔助 60% · '+Math.ceil(f.days/.6)+' 天':'主要 100% · '+f.days+' 天';
        const gate = ui.g.condition(a, f.id);
        return gate ? '暫鎖 · ' + gate : missing(f).length ? '缺前置 ' + missing(f).length + ' 項' : c.focus&&!ui.g.auxiliary(f)?'僅限主槽':c.focus&&!ui.g.auxRate(a)?'輔槽暫停 · 需穩定 30%':'等待現行國策完成';
    };
    const change = {
        de: ['歐洲戰略', 'pact barb axis woo west'], uk: ['帝國與歐陸', 'appease rearm empire proposal'],
        fr: ['大陸防線', 'wall intervene union extend'], su: ['工業與動員', 'heavy purge ural'],
        cn: ['抗戰、整訓與外援', 'rectify unifyStaff incorporate autarky unify delay road return'], jp: ['擴張方向', 'north kwan manDev coldCorps railEast sibDev eastOrder south sea'],
        us: ['對外政策', 'isolation lease fortress arsenal manhattan']
    };
    const [heading, route] = change[a];
    const branch = (f) => f.scenario ? 9 : f.year ? 4 + f.x : route.split(' ').includes(f.id) ? 3 :
        a === 'cn' && chinaPaths.some(p => p.ids.includes(f.id)) ? 1 :
            ['p', 'h', 'a', 'japan', 'china', 'defend', 'export'].includes(f.id) ? 1 :
                ['i', 'ii', 'iii'].includes(f.id) || f.needs.includes('iii') || f.needs[0] === 'ii' && f.id !== 'mmm' ? 0 : 2;
    const labels = ['工業建設', '政治外交', '軍備改革', heading, ...fields, '架空轉折'];
    const jump = (k, hint = '') => btn('related:' + k, item(k).title + (hint ? '<small>' + hint + '</small>' : ''), 'jumpFocus');
    const explain = (f) => {
        if (done(f.id) || denied(f) || c.focus === f.id || c.second === f.id)
            return status(f);
        if (locks(f).includes(id))
            return '選定後封鎖';
        const left = missing(f, id), gate = ui.g.condition(a, f.id);
        return [left.length ? '還需 ' + left.join('、') : '', gate].filter(Boolean).join(' · ') || (done(id) ? status(f) : '完成後可接續');
    };
    const path = alternatives[a]?.find(p => p.key === selected.scenario);
    const lawGate = path && !done('alt_' + path.key + '_law') ? ui.g.alternateCondition(a, 'alt_' + path.key + '_law') : '';
    const context = path ? '<div class="routeTerms"><b>' + path.title + '</b>' + (id.endsWith('_law') ? '' : '<p>' + path.story + '</p>') + (lawGate && !id.endsWith('_law') ? '<p>下一階段條件 · ' + lawGate + '</p>' : '') + (path.identity ? '<p>新國號 · ' + path.identity[0] + '<br>' + path.identity[2] + ' ／ ' + path.identity[1] + '</p>' : '') + (path.partners.length ? '<p>合作國 ' + ui.g.partners(a, path).length + ' ／ 最少 ' + path.minimum + ' 國<br>和平且關係達 40 即可合作。</p>' + path.partners.map(j => '<small>' + countryName(j) + '　' + (!ui.g.active(j) ? '已退出' : ui.g.war(a, j) ? '交戰中' : ui.g.rel(a, j) + (ui.g.rel(a, j) >= 40 ? ' ✓' : '')) + '</small>').join('') : '') + '</div>' : '';
    const detail = `<section class="focusInfo"><small>${labels[branch(selected)]}　／　${selected.days} 天</small>
 <h3>${selected.title}</h3><p>${selected.historical ? "本國策符合歷史走向" : selected.badge + "路線"} · ${selected.historicalNote}</p><b>${status(selected)}</b>
 ${triggers[id] ? '<p class="critical">完成後自動觸發 · ' + triggers[id] + '</p>' : ''}
 ${c.focus === id ? bar(100 * c.progress / selected.days) : c.second === id ? bar(100 * c.secondDays / selected.days) : ''}
 ${['ii', 'iii'].includes(id) || id.startsWith('long0') || id.startsWith('long1') ? '<p>地區資源效率 +3%</p>' : ''}
 <p>${[selected.desc, selected.year ? '' : bonus(selected.bonus)].filter(Boolean).join(' · ') || selected.category}</p>
 ${context}
 ${lost.length ? '<div class="lockWarning"><b>完成後永久封鎖 ' + lost.length + ' 項</b><p>' + lost.map(f => f.title).join('、') + '</p></div>' : ''}
 ${ui.g.can(a, selected) ? btn('focus:' + id, c.focus&&ui.g.auxiliary(selected)?'輔助推行 · '+Math.ceil(selected.days/.6)+' 天':'主要推行 · '+selected.days+' 天'+(c.focus?'（原項轉輔助，保留進度）':''), 'solid launch') : ''}
 ${selected.needs.length ? '<h4>必須全部完成</h4>' + selected.needs.map(k => jump(k, status(item(k)))).join('') : '<h4>無必修前置</h4>'}
 ${selected.any ? '<h4>另需擇一完成</h4>' + selected.any.map(k => jump(k, status(item(k)))).join('') : ''}
 ${!done(id) && ui.g.condition(a, id) ? '<p>局勢條件 · ' + ui.g.condition(a, id) + '</p>' : ''}
 <h4>後續國策</h4>${next.map(f => jump(f.id, explain(f))).join('') || '本支線終點'}
 ${locks(selected).length ? '<h4 class="exclude">互斥路線</h4>' + locks(selected).map(k => jump(k, status(item(k)))).join('') : ''}
 </section>`;
    const node = (f) => {
        const relation = upstream.has(f.id) ? '前置' : downstream.has(f.id) ? '後續' : locks(selected).includes(f.id) ? '互斥' : '';
        return `<button title="${f.historicalNote}" class="node ${f.historical ? "canon" : "fiction"} ${done(f.id) ? 'done' : [c.focus, c.second].includes(f.id) ? 'working' : denied(f) ? 'shut' : ui.g.can(a, f) ? 'ready' : ui.g.condition(a, f.id) ? 'temporary' : 'waiting'} ${f.id === id ? 'pickedFocus' : relation ? 'relatedNode' : ''}" data-a="preview:${f.id}" aria-pressed="${f.id === id}">
  <small><b class="routeBadge">${f.badge}</b> ${f.year ? '' : '第 ' + (f.y + 1) + ' 階　'}${triggers[f.id] ? '◆ 世界事件 ' : ''}${relation ? '<strong>' + relation + '</strong> ' : ''}${f.year ? f.year + ' 年' : f.category}</small>${f.title}
  <small>${status(f)}</small>${ui.expandedNode === f.id ? '<small class="nodeMore">' + f.days + ' 天 · ' + [f.desc, bonus(f.bonus)].filter(Boolean).join(' · ') + '<br>接續 ' + (next.map(q => q.title).join('、') || '本支線終點') + '</small>' : ''}</button>`;
    };
    const lane = (key, title, members, content) => {
        const code = a + '-' + key;
        if (ui.shelf === 'jump' && members.includes(selected))
            openLanes.add(code);
        const count = members.filter(f => done(f.id)).length;
        const ready = members.filter(f => available.includes(f)).length;
        const active = members.find(f => [c.focus, c.second].includes(f.id));
        const state = active ? '推行中 · ' + active.title : ready ? '可選 ' + ready : count === members.length ? '全數完成' : members.every(denied) ? '已互斥' : '暫無可選';
        return `<details class="focusLane" data-lane="${code}" ${openLanes.has(code) ? 'open' : ''}>
   <summary><span>${title}</span><small class="${active ? 'running' : ready ? 'canStart' : ''}">${state}</small><small>已完成 ${count} / ${members.length}</small></summary>
   <div class="laneBody">${content}</div></details>`;
    };
    const group = (k) => {
        const members = list.filter(f => branch(f) === k);
        if (a === 'cn' && k === 1) {
            const paths = chinaPaths.map(p => lane(p.ids[0], p.name + '路線', p.ids.map(item), p.ids.map((key, j) => '<div class="focusStep"><small>第 ' + (j + 1) + ' 步</small>' + node(item(key)) + '</div>').join('')));
            return lane(String(k), labels[k], members, '<div class="pathList">' + node(item('p')) + '<p class="exclude">完成統合地方政府後，四條外交路線擇一。</p>' + paths.join('') + '</div>');
        }
        const depth = (f) => Math.max(0, ...parents(f).map(item).filter(x => members.includes(x)).map(x => 1 + depth(x)));
        const sorted = [...members].sort((a, b) => depth(a) - depth(b) || Number(!!parents(a).length) - Number(!!parents(b).length));
        const rows = [];
        for (const f of sorted) {
            const row = rows.find(r => parents(r[0]).join('|') === parents(f).join('|') && locks(r[0]).includes(f.id) && r.every(x => locks(f).includes(x.id)));
            if (row)
                row.push(f);
            else
                rows.push([f]);
        }
        return lane(String(k), labels[k], members, rows.map(row => {
            const exclusive = row.length > 1 && row.every(f => row.every(q => f === q || locks(f).includes(q.id)));
            const head = [row[0].needs.map(n => item(n).title).join(' ＋ '), row[0].any ? '（' + row[0].any.map(n => item(n).title).join(' 或 ') + '）' : ''].filter(Boolean).join(' ＋ ');
            return `<div class="focusStep"><small>${head ? '前置 · ' + head : '起點'}</small>${exclusive ? '<small class="exclude">互斥 · 僅能擇一</small>' : ''}${row.map(node).join('')}</div>`;
        }).join(''));
    };
    const alternateLanes = () => [...alternatives[a]].sort((p, q) => Number(done('alt_' + q.key)) - Number(done('alt_' + p.key))).map(p => {
        const members = list.filter(f => f.scenario === p.key);
        return lane(p.key, p.title, members, '<p class="routeIntro">' + p.story + '</p>' + members.map((f, j) => '<div class="focusStep"><small>' + ['一 · 籌備', '二 · 制度轉折', '三 · 方案甲（擇一）', '三 · 方案乙（擇一）', '四 · 常設會議', '五 · 戰後章程'][j] + '</small>' + node(f) + '</div>').join(''));
    }).join('');
    const page = ui.shelf === 'jump' ? focusPage(selected) : ui.shelf;
    const body = page === 'now' ? available.map(node).join('') || '<p>目前沒有可推行的國策。請查看正在推行的項目或其他路線。</p>' : page === 'alternate' ? alternateLanes() : (page === 'base' ? [0, 1, 2, 3] : [4, 5, 6, 7, 8]).map(group).join('');
    ui.shelf = page;
    return `<div class="focusTabs">${btn("historical", "高亮史實路線", ui.highlightHistory ? "on" : "")}${[['base', '主要路線'], ['alternate', '架空轉折'], ['late', '長期建設'], ['now', '現在可選 · ' + available.length]].map(([k, t]) => btn('shelf:' + k, t, ui.shelf === k ? 'on' : '')).join('')}<span><i class="chip" style="--tone:#395c48"></i>已完成 <i class="chip" style="--tone:#e7c474"></i>可選 <i class="chip" style="--tone:#335e80"></i>推行中 <i class="chip" style="--tone:#bcb9ac"></i>待解鎖 <i class="chip" style="--tone:#864138"></i>互斥 <i class="chip" style="--tone:#745385"></i>架空 </span></div>
 <div class="focusHelp">${ui.shelf === 'now' ? '只顯示現在可以推行的國策。' : (ui.shelf === 'alternate' ? '每局擇一路線。跨國合作保留各國領土，關係不足或開戰會失去合作加成。' : '點路線名稱展開或收合，可同時比較多條路線。') + '<span>' + btn('lanesOpen:all', '全部展開') + btn('lanesOpen:none', '全部收合') + '</span>'}</div>
 <div class="focusBook ${ui.highlightHistory ? "trace" : ""}">${detail}<div class="treeScroll"><div class="focusGrid ${ui.shelf}" style="zoom:${ui.treeZoom}">${body}</div></div></div>`;
}

function dialog() {
    const a = ui.g.player, c = ui.g.nations[a], e = ui.g.currentEvent();
    const box = (title, content, wide = false, lock = false) => `<div class="veil"><section role="dialog" aria-label="${title}" class="modal ${wide ? 'wide' : ''}">${lock ? '' : btn('close', '關閉 ×', 'close')}<small>${ui.g.date().replaceAll('-', ' . ')}　／　${e ? '特別號外' : '戰略推演局'}</small><h2>${title}</h2>${content}</section></div>`;
    if(ui.playing&&ui.g.councils.length)return box(countryName(ui.g.councils[0].loser)+' · 戰後和平會議',councilView(ui.g,btn),true,true);
    if(ui.playing&&ui.g.crisis&&(!ui.g.crisis.seen||ui.popup==='ultimatum')){
        const q=ui.g.crisis;
        return box('聯合最後通牒','<div class="gazette"><h3>限期停火 · 尚餘 '+(q.until-ui.g.day)+' 天</h3>'+
            '<p>聯署國　'+q.signers.map(countryName).join('、')+'</p><p>要求與以下國家停火　'+q.wars.map(countryName).join('、')+'</p>'+
            '<p>接受後保留目前控制區，簽署 180 天停戰協議，世界緊張度 −8。其他戰爭繼續。</p>'+
            '<p class="critical">拒絕或期限屆滿未答覆，仍符合參戰條件的聯署國將立即宣戰。</p></div>'+
            btn('demand:yes','接受現狀停戰','solid')+btn('demand:later','稍後答覆 · 從值勤簿重開')+btn('demand:no','拒絕並迎戰','choice'),false,true);
    }
    if(ui.popup==='warRoom')return box('作戰計畫',warRoom(ui.g,btn));
    if(ui.popup==='medals')return box('榮譽檔案 · 跨局成就',awards(ui.g),true);
    if (ui.playing && ui.g.civilChoice === 'pending')
        return box('內政危機 · 日本入侵', '<p>蘇援已中斷。是否暫緩整訓，集中力量抵抗入侵？</p>' + btn('civil:no', '先清內 · 政治點 +45，戰爭支持 −6', 'choice') + btn('civil:yes', '抗日統一戰線 · 穩定 +8，支持 +5，對蘇 +25，延後整訓 90 天', 'choice'), false, true);
    if (ui.playing && ui.g.dualPending)
        return box('中日雙核心聯邦', '<p>日本提出停戰與合邦。接受後成立東亞雙核心共榮邦聯。</p>' + btn('dual:1', '接受合邦', 'solid') + btn('dual:0', '斷然拒絕 · 加入同盟國，日本取得宣戰理由', 'choice'), false, true);
    if (ui.g.bulletins.length) {
        const entry = ui.g.archive[ui.g.bulletins[0]];
        return box('號外 · ' + entry.title, '<div class="paper">' + entry.date + '<p>' + entry.body + '</p></div>' + btn('ackNews', '確認', 'solid'), false, true);
    }
    if (ui.g.opQueue.length) {
        const k = ui.g.opQueue[0], d = operations[k];
        return box(d[0], '<div class="paper">' + countryName(a) + ' · ' + d[3] + ' 天 ／ 現有燃料 ' + fixed(c.fuel) + '% ／ 北海 ' + c.control[1] + '% · 歐洲空域 ' + c.control[5] + '%</div>' + btn('launch:0', d[1] + '<small>' + d[4] + ' 政治點 · ' + d[5] + ' 燃料</small>', 'choice', c.pp < d[4] || c.fuel < d[5]) + btn('launch:1', d[2], 'choice'), false, true);
    }
    if (ui.g.extras.length && ui.popup !== 'report') {
        const n = ui.g.archive[ui.g.extras[0]];
        return box('號外 · ' + n.title, '<div class="paper"><b>' + n.date + '　軍部特別電訊</b><p>' + n.body + '</p></div>' + btn('ack', '確認', 'choice') + (n.id ? btn('inspect:' + n.id, '檢視戰區', 'choice') : ''), false, true);
    }
    if (ui.popup === 'report')
        return box('戰後檔案 · 世界局勢與史學總評', report(), true);
    if (ui.popup === 'finish')
        return box('結束推演並結算？', '<p>結算不會清除本局，你仍可返回繼續推演。</p>' + btn('report', '確認結算', 'solid'));
    if (ui.popup === 'watch')
        return box('制海權與制空權', seaReport(), true);
    if (ui.playing && ui.g.vote === ui.g.player)
        return box('英法聯邦合併', `<p>法國北部失守，投降進度達 ${ui.g.surrender('fr')}%。雙方同意後整併剩餘領土、工業及海空軍。任一方否決即成立維琪政權。${ui.g.has('uk', 'proposal') ? '英方已備妥合併提案，合併後政治點 +50。' : ''}${ui.g.has('fr', 'union') ? '法方已完成協商，合併後穩定度 +8。' : ''}</p><h3>${ui.g.vote === 'fr' ? '英國已同意，請代表法國表決' : '請代表英國表決'}</h3>${btn('consent:1', '同意組成英法聯邦', 'choice')}${btn('consent:0', '拒絕合併', 'choice')}`, false, true);
    if (ui.playing && ui.g.revolt)
        return box('歐洲邊境危機 · ' + countryName(ui.g.revolt), '<p>滲透煽動已達臨界值，請決定事態發展。</p>' + btn('revolt:1', '親蘇政變 · 加入蘇聯陣營，穩定度 −12', 'choice') + btn('revolt:0', '赤潮內亂 · 穩定度 −30，軍力 −12', 'choice'), false, true);
    if (ui.playing && ui.g.intelInbox.length) {
        const entry = ui.g.archive[ui.g.intelInbox[0]], next = ui.g.intelInbox.length - 1;
        const caption = next ? '下一份報告 · 還有 ' + next + ' 份' : ui.speed ? '確認並繼續 ' + ui.speed + '×' : '確認收悉';
        return box('情報報告', '<article class="paper"><small>機密　／　' + escapeText(entry.date) + '</small><h3>' + escapeText(entry.title) + '</h3><p>' + escapeText(entry.body) + '</p></article><p>已存入右下角日誌的「情報」分類。</p>' + btn('ackIntel', caption, 'solid') + (ui.speed && !next ? btn('holdIntel', '確認並保持暫停') : ''), false, true);
    }
    if (ui.popup === 'unassigned')
        return box('待辦 · 未指派戰線指令', '<p>每條戰線可各選一項方針，例如以空間換時間或集中突破。到期後將重新提醒。</p>' + ui.g.deployments(ui.g.player).filter(f => !ui.g.strategy(f.key)).map(f => btn('direct:' + f.key, countryName(f.enemy) + (f.sea ? ' · 海上戰線' : ' · 陸上戰線') + '　選擇方針', 'choice')).join(''));
    if (ui.popup === 'plans' && offered().length)
        return box('戰役方針', planChoices() + '<p>亦可在國策路線分頁於限期內選擇。</p>');
    if (e && ui.playing)
        return box(e.title, `<p>${e.body}</p>${e.choices.map((o, i) => btn('event:' + i, o.label + '<small>' + o.desc + '</small>', 'choice')).join('')}<small>以推演者身分決定歷史分歧。同陣營或已退出的國家不會互相宣戰。</small>`, false, true);
    if (ui.playing && !ui.g.active(a) && ui.popup !== 'reset')
        return box('政府失去全部領土', ui.g.log.slice(0, 4).map(t => '<p>' + t + '</p>').join('') + btn('report', '戰後結算') + btn('load', '快速讀檔') + btn('importSave', '匯入 JSON') + btn('restart', '返回劇本'), false, true);
    if (ui.popup === 'routes')
        return box('跨洋航線', routes.map(([x, y]) => '<p>' + reg(x).name + '　⇄　' + reg(y).name + '</p>').join('') + '跨越太平洋的航線從世界圖另一側接續。');
    if (ui.popup === 'reset')
        return box('重新開局？', '<p>未儲存進度將遺失，保留快速存檔。</p>' + btn('restart', '返回劇本選擇', 'solid'));
    if (ui.popup === 'direct')
        return box('戰時特殊方針', strategyPanel(), true);
    if(ui.popup==='layers')return box('戰略圖層',strategicLayers.map(([name,...labels],k)=>'<article class="landRow">'+btn('theater:'+(4+k),name,ui.mode===4+k?'on':'')+'　'+labels.join('／')+'</article>').join('')+btn('political','返回政治圖'));
    if(ui.popup==='assess')return box(reg(ui.assessed).name+' · 攻防評估',assessment(ui.assessed));
    if (ui.popup === 'notices')
        return box('通知中心','<div class="inbox">'+(ui.inbox||'暫無待辦')+'</div><h3>速度與暫停</h3>'+btn('autoSlow','宣戰、首都危急降至 1× · '+(ui.autoSlow?'開':'關'),'choice')+btn('pauseFocus','國策完成暫停 · '+(ui.pauseFocus?'開':'關'),'choice')+preferences());
    if (ui.popup === 'settings')
        return box('指揮室選單', '<p class="releaseLabel">' + releaseLabel + '</p>' + fileMenu());
    if (ui.popup.startsWith('metric'))
        return box('資源明細', ui.metricText);
    if (ui.popup === 'balance')
        return box(countryName(a) + ' · 收支檔案', resourceReport());
    if (ui.popup === 'tension')
        return box('世界緊張度 · ' + ui.g.alert + '%', alertSteps.map(([n, t]) => '<p>' + n + '% · ' + t + '　' + (ui.g.alert >= Number(n) ? '已開放' : '未達標') + '</p>').join('') + '<p>120 天內攻占 4 省或控制 8 個非核心省會引發 180 天制裁。' + (ui.g.embargoUntil[a] > ui.g.day ? '我方制裁剩 ' + (ui.g.embargoUntil[a] - ui.g.day) + ' 天' : '') + '</p><h3>變動紀錄</h3>' + (ui.g.alertLog.slice().reverse().map(r => '<p>' + r.date + '　' + r.reason + '　' + (r.delta > 0 ? '+' : '') + r.delta + '</p>').join('') || '尚無變動紀錄'));
    if (ui.popup === 'fuelHelp' || ui.popup === 'menHelp') {
        const p = ui.g.production(a);
        return ui.popup === 'fuelHelp' ? box('燃料不足', '<p>儲備 ' + fixed(c.fuel) + '%，每日產油 ' + fixed(p.oil) + '、消耗與封鎖 ' + fixed(p.burn + p.blockade) + '，淨額 ' + fixed(p.net) + '。赤字缺口 ' + fixed(100 * p.gap) + '%。</p><p>先進口石油或增建合成燃料廠。暫緩裝甲與海空擴編，調整高耗油攻勢，研究能源與寒地補給。</p>' + btn('go:8', '建築選址') + btn('market', '進口石油') + btn('go:4', '科技') + btn('go:5', '軍事')) : box('兵員不足', '<p>現役 ' + fixed(p.pop.active) + ' 萬，可用 ' + fixed(c.men) + ' 萬。距安全線還差 ' + Math.ceil(Math.max(0, p.pop.active * .1 - c.men) * 10000) + ' 人，每日回補 ' + Math.round(p.men * 10000) + ' 人。</p><p>可改廣泛徵兵、暫停自動補員、部分復員，或以懷柔自治提高佔領區徵兵。</p>' + btn('go:7', '徵兵法案') + btn('go:5:2', '補員與復員') + btn('go:8', '佔領政策'));
    }
    if (ui.popup === 'market')
        return box('資源貿易', trading());
    if (ui.popup === 'fullTree')
        return box(countryName(a) + ' · 國策路線', '<div class="treeHead"><div class="slotRow">' + [c.focus, c.second].map((id, k) => { const f = tree(a).find(q => q.id === id); return f ? btn('related:' + id, focusTime(a,f,k)) : k === 1 && ui.g.integration ? btn('tabUnity', '核心整合中') : btn('shelf:now', (k?'輔助 60%':'主要 100%')+' · 閒置'); }).join('') + btn('tabUnity', '領土統一') + '</div><small>大戰略限主槽。工業、補給與開發可轉輔槽，保留進度。穩定度低於 30% 暫停輔槽。</small><form id="findFocus"><input type="search" aria-label="搜尋國策" list="focusNames" placeholder="搜尋國策"><datalist id="focusNames">' + tree(a).map(f => '<option value="' + f.title + '"></option>').join('') + '</datalist><button>定位</button></form>' + btn('scale:out', '−') + btn('scale:reset', Math.round(ui.treeZoom * 100) + '%') + btn('scale:in', '＋') + '</div>' + focusBook(a), true);
    if (ui.popup === 'unify')
        return box('領土統一與外交目標', unity() + northernTreaty() + btn('fullTree', '返回國策'));
    if (ui.popup === 'guide')
        return box('推演說明', `<p>左側點選功能，再點一次收合。上方資源可查收支，值勤簿可直達待辦。國策可搜尋定位與縮放。下方切換陸、海、空作戰圖，右側查閱戰況與日誌。</p><p>地圖操作：按住拖移、滾輪縮放、雙擊放大。手機可雙指縮放。按歐洲、東亞或北美可快速移動到該區。星號為劇本首都，圓點為城市。搜尋後按定位，點倍率復位。</p><h3>戰線指揮</h3><p>交戰後，開啟戰線指揮，調整投入份額和防守方式。同一條線的接壤邊界越多，力量越分散。主動防守只會奪回敵軍已推進的部分。休整減少耗損，但防守較弱。停戰後清除該線命令。</p><h3>一、選擇政府</h3><p>點選七國之一並開始推演。選定國策，按 1×～5× 推進，每天約 2、1、0.5、0.25、0.1 秒。通知中心可調整自動降速。空白鍵暫停或繼續，彈窗期間時間凍結。</p><h3>二、維持工業與人力</h3><p>人力依控制區、徵兵法案、現役與耗損結算。陸軍擴編與補員都需要人力及補給，每週交戰消耗兵力與補給。無建設排程時，每累積 1,200 民廠工作日自動增加一座工廠。國策可開闢新路線，其他政府每月決策。</p><h3>三、改變歷史</h3><p>點外國地區後開啟「外交」，正當化 30 天後可宣戰。與敵方接壤或有航線時，每週依軍力、戰爭支持、補給及控制區數量結算，推進滿 100% 即接管。失去的初始勝利點達投降門檻時，戰勝方接管餘下轄區。</p><p>戰役方針於開戰後選擇，戰略決議可提升裝備與空域控制。空域與海區每週重算，達六成掌握優勢，未達四成即喪失控制。自由推演無固定終局。快速存檔僅留在此瀏覽器、此網址，讀檔後暫停。跨裝置或跨網址時請先匯出存檔，再用「匯入 JSON」選取下載的檔案。匯入後按「存檔」才會更新本機快速存檔。</p>`);
    return '';
}

function refreshPanel(parent, source) {
    const children = Array.from(source.childNodes);
    for (let j = 0; j < children.length; j++) {
        const old = parent.childNodes[j], next = children[j];
        if (!old) {
            parent.appendChild(next);
            continue;
        }
        if (old.isEqualNode(next))
            continue;
        if (old.nodeType === 3 && next.nodeType === 3) {
            old.nodeValue = next.nodeValue;
            continue;
        }
        if (!(old instanceof Element) || !(next instanceof Element) || old.tagName !== next.tagName || old.getAttribute('data-a') !== next.getAttribute('data-a')) {
            parent.replaceChild(next, old);
            continue;
        }
        for (const name of old.getAttributeNames())
            if (!next.hasAttribute(name) && !(name === 'open' && old.tagName === 'DETAILS'))
                old.removeAttribute(name);
        for (const a of Array.from(next.attributes))
            if (old.getAttribute(a.name) !== a.value)
                old.setAttribute(a.name, a.value);
        refreshPanel(old, next);
    }
    while (parent.childNodes.length > children.length)
        parent.removeChild(parent.lastChild);
}

function render(auto = false) {
    ui.g.built ??= {};
    ui.g.damage ??= {};
    for (const c of Object.values(ui.g.nations))
        c.projects ??= [];
    if (ui.playing)
        ui.g.delegateNews();
    const scroll = app.querySelector('.sheets')?.scrollLeft || 0;
    if (!auto || ui.g.pending >= 0 || ui.g.extras.length || ui.g.intelInbox.length)
        tip.hidden = true;
    const openSections = Array.from(app.querySelectorAll('aside details:not(.focusLane)')).map(el => el.hasAttribute('open'));
    const lastScroll = app.querySelector('aside')?.scrollTop || 0;
    const stamp = JSON.stringify([ui.playing, ui.g.owners, ui.political, ui.mode, ui.g.wars, ui.g.cores, [4,6,8].includes(ui.mode)?ids.map(i=>strategicTint('',ui.g.player,i)):null, ui.mode === 3 ? [ui.resourceLayer, ui.g.built, ui.g.nations.jp.done.includes('sibDev')] : null, ui.mode >= 0 ? [ui.sector, ui.g.wars, ui.g.nations[ui.g.player].control, ui.g.nations[ui.g.player].office.airFocus, ui.g.nations[ui.g.player].office.seaFocus] : null, ids.map(i => ui.g.nations[i].bloc)]);
    if (!app.querySelector('.layout'))
        app.innerHTML = '<div id="head"></div><div class="layout"><div id="info"></div><div id="board"></div></div><div id="dock"></div><div id="overlay"></div>';
    const fill = (id, html) => {
        const box = document.getElementById(id);
        if (!box || box.dataset.last === html)
            return;
        if (auto && (id === 'head' || id === 'info') && box.childNodes.length) {
            const temp = document.createElement('template');
            temp.innerHTML = html;
            refreshPanel(box, temp.content);
        }
        else
            box.innerHTML = html;
        box.dataset.last = html;
    };
    app.classList.toggle('playing', ui.playing);
    app.classList.toggle('collapsed', ui.folded);
    app.classList.toggle('daymap', ui.lightMap);
    app.classList.toggle('hasDrawer', ui.page >= 0 && ui.playing);
    if (ui.playing && !ui.g.intelPause && ui.g.intelInbox.length) {
        ui.unread += ui.g.intelInbox.length;
        ui.g.intelInbox = [];
    }
    const dockEl = document.getElementById('dock'), dest = ui.playing ? app.querySelector('.layout') : app;
    if (dockEl.parentElement !== dest)
        dest.append(dockEl);
    fill('head', top());
    fill('info', sidebar());
    if (ui.previousPage === ui.page && ui.playing && ui.lastSub===ui.sub[ui.page]) {
        app.querySelectorAll('aside details:not(.focusLane)').forEach((el, k) => { if (openSections[k] !== undefined)
            el.toggleAttribute('open', openSections[k]); });
        const aside = app.querySelector('aside');
        if (aside)
            aside.scrollTop = lastScroll;
    }
    ui.lastSub=ui.sub[ui.page];
    ui.previousPage = ui.page;
    const scrollLog = app.querySelector('.journal')?.scrollTop || 0, expanded = Array.from(app.querySelectorAll('.journal details[open]')).map(el => el.getAttribute('data-entry'));
    fill('dock', dock());
    const journal = app.querySelector('.journal');
    if (journal) {
        journal.querySelectorAll('details').forEach(el => { if (expanded.includes(el.getAttribute('data-entry')))
            el.setAttribute('open', ''); });
        journal.scrollTop = scrollLog;
    }
    const councilScroll=app.querySelector('.modal:has([data-a="ratify"])')?.scrollTop;
    fill('overlay', dialog());
    if(councilScroll&&ui.g.councils.length){
        const modal=app.querySelector('.modal');
        if(modal)modal.scrollTop=councilScroll;
    }
    telegram();
    const rebuilt = ui.lastMap !== stamp;
    if (rebuilt) {
        ui.lastMap = stamp;
        document.getElementById('board').innerHTML = map();
        fill('fieldDesk', commandBar());
        app.querySelector('.sheets').scrollLeft = scroll;
    }
    else {
        fill('fieldDesk', commandBar());
        app.querySelectorAll('.area').forEach(path => {
            const r = path.dataset.r;
            path.classList.toggle('selected', ui.g.owners[r] === ui.sel);
            path.classList.toggle('chosen', ui.region === r);
        });
    }
    fill('watch', '');
    const frontStamp = JSON.stringify([ui.g.day, ui.g.operations, ui.g.fronts, ui.g.plans, ui.g.wars, ui.g.exposed()]);
    if (!auto || rebuilt || frontStamp !== ui.lastFront)
        refreshAll();
    ui.lastFront = frontStamp;
}

function select(i, r = '') { if (ui.playing && r) {
    ui.rightPane = 'region';
    if (innerWidth < 950)
        ui.page = -1;
} ui.sel = i; if (i !== ui.g.player)
    ui.target = ui.agencyTarget = i; ui.region = r; ui.city = ''; }

const homeView = (_t) => ({ x: 1800, y: 845, k: 1 });

const cameras = [homeView(0)];

const riverLines = [
    ['9 47 8 48 7.6 49 8.4 50 6.9 51 5.5 52 4 52', '8 48 11 49 13.5 48.6 16.4 48.2 19 47.8 19 46 20.4 44.8 25 43.7 29 45', '35 55 30 54 30.5 50.5 35 48 33 46.5', '20 49.5 20 50 22 50.8 21 52.2 18.7 53 18.9 54.3'],
    ['98 33 100 27 103 28.7 104.6 28.8 106.5 29.5 108 30.6 110 31 112 30 113.4 29.6 114.3 30.6 116 29.8 118.8 32 120.6 32 121.6 31.5', '96 35 102 34 103.8 36 106.4 39 107 40.6 111 40 110.5 35 113 34.9 115 35 117 36.7 119 37.7', '103 25 106 24 108.5 23.8 111 23.5 113.5 22.5'],
    ['-95 47 -93 45 -91 42 -91.5 40 -90 38 -89.2 37 -91 34 -91.1 31 -90 30 -89 29', '-112 46 -110 48 -104 48 -100 47 -100 44 -96 42 -94.6 39 -90.3 38.6', '-83 42 -80 43 -76 44 -73.5 45.5 -71 47 -66 49']
];

function lines(t, s) { return 'M' + s.split(' ').map(i => { const [x, y] = i.split(',').map(Number); return project(t, x, y).join(','); }).join('L'); }

const hills = [
    [[6, 45, 15, 47], [12, 44, 16, 39], [14, 45, 21, 41], [17, 49, 25, 47.7], [-1.5, 43, 2.7, 42.5], [5.7, 59, 9.4, 62], [12, 50, 15, 51]],
    [[97, 31, 102, 23], [104, 34, 111, 33], [113, 36, 114, 40], [118, 28, 116, 25], [127, 41, 129, 36], [136, 35, 140, 38], [131, 45, 137, 48], [110, 27, 112, 25], [121, 24.8, 120.9, 22.7]],
    [[-128, 58, -116, 50], [-116, 50, -106, 39], [-122, 42, -117, 35], [-107, 38, -104, 28], [-86, 34, -72, 44], [-80, 54, -68, 49]]
];

const geography = [0].map(t => {
    const list = regions;
    const inked = new Map();
    const outline = new Map();
    const paths = list.map(r => {
        const path = r.pieces.map(part => part.map(([x, y, u, v, key], idx) => {
            const flip = x > u || (x === u && y > v), dx = u - x, dy = v - y, len = Math.hypot(dx, dy);
            const pts = [];
            const count = Math.min(100, Math.ceil(len / 3.4)), amp = (r.t === 2 && (Math.abs(dx) < .01 || Math.abs(dy) < .01)) ? .04 : Math.min(1.65, len / 15);
            for (let j = 1; j < count; j++) {
                const f = j / count, seed = (flip ? count - j : j) + Math.min(x, u) * 73 + Math.min(y, v) * 11;
                const d = amp * (flip ? -1 : 1) * (.6 * Math.sin(seed * 23) + .4 * Math.cos(seed * 5) + Math.sin(seed * .39) * Math.sin(f * Math.PI));
                pts.push((x + dx * f + d * dy / len).toFixed(2) + ',' + (y + dy * f - d * dx / len).toFixed(2));
            }
            const tail = pts.map(p => 'L' + p).join('') + 'L' + u + ',' + v;
            const start = 'M' + x + ',' + y;
            outline.set(key, start + tail);
            return (idx ? '' : start) + tail;
        }).join('') + 'Z').join('');
        inked.set(r.id, path);
        return path;
    }).join('');
    const shore = [...outline].filter(([k]) => provinces.get(k).length === 1).map(a => a[1]).join('');
    const mountains = hills.flat().map(([x, y, u, v]) => {
        const [a, b] = project(t, x, y), [c, d] = project(t, u, v), n = Math.ceil(Math.hypot(a - c, b - d) / 5);
        return Array.from({ length: n }, (_, j) => `<use href="#summit${t}" transform="translate(${a + (c - a) * j / n + 3 * Math.sin(j * 37)} ${b + (d - b) * j / n + 5 * Math.sin(j * 5)}) scale(${.6 + .24 * Math.cos(j * 16)})"/>`).join('');
    }).join('');
    const under = `<defs><pattern id="net${t}" width="46" height="46" patternUnits="userSpaceOnUse"><path d="M0 46V0H46" fill="none" stroke="#bfd3c6" opacity=".29"/></pattern><clipPath id="dry${t}"><path d="${paths}"/></clipPath>
 <g id="summit${t}"><path d="M-10 5L0-8 10 5 1 2-4 4Z" fill="#332e27"/><path d="M-10 5L0-8-2 0-6 2Z" fill="#fff1bc"/><path d="M2-3L6 4M0-2L3 3" stroke="#efe6c2" stroke-width=".7"/></g>
 <pattern id="hatch${t}" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6L6 0" stroke="#352917" opacity=".21" stroke-width=".55"/><circle cx="3" cy="2" r=".54" fill="#fbecc8" opacity=".4"/></pattern></defs>
 <rect x="-4000" y="-4000" width="11600" height="9600" fill="url(#net${t})"/>
 <g fill="none" stroke="#cedbb4" pointer-events="none" stroke-linejoin="round">${[21, 12, 6].map((w, j) => `<path d="${shore}" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-width="${w}" opacity="${.07 + j * .055}"/>`).join('')}</g>`;
    const over = `<g pointer-events="none"><g clip-path="url(#dry${t})"><rect width="3600" height="2200" fill="url(#hatch${t})"/><g class="peaks" opacity=".54">${mountains}</g>${riverLines.flat().map(s => `<path d="${lines(t, s.replace(/(-?[\d.]+) (-?[\d.]+)/g, '$1,$2'))}" vector-effect="non-scaling-stroke" stroke="#9bcace" stroke-width="1.25" opacity=".8" fill="none"/>`).join('')}</g>
 </g>`;
    return { list, inked, outline, under, over };
});

function view(t) {
    const { list, inked, outline, under, over } = geography[t];
    let border = '', province = '', coast='', hostile='';
    for (const [key, d] of outline) {
        const [a, b] = provinces.get(key);
        if(!b)coast+=d;
        else if(ui.g.war(ui.g.owners[a],ui.g.owners[b]))hostile+=d;
        if (!b || ui.g.owners[a] !== ui.g.owners[b])
            border += d;
        else
            province += d;
    }
    const areas = list.map(r => {
        const i = ui.g.owners[r.id], fill = ui.mode >= 0 ? battleTint(r.id) : ui.political ? palette[ids.indexOf(i) % palette.length] : hues[ui.g.nations[i].bloc];
        return `<path class="area ${i === ui.sel ? 'selected' : ''} ${ui.region === r.id ? 'chosen' : ''}" data-r="${r.id}" tabindex="0" role="button" aria-label="${r.name}" fill="${fill}" stroke="${fill}" d="${inked.get(r.id)}"/>`;
    }).join('');
    const lanes = routes.map(([a, b]) => {
        const p = reg(a), q = reg(b);
        const dx = q.x - p.x, shift = Math.abs(dx) > 1800 ? Math.sign(dx) * 3600 : 0;
        return (shift ? [0, shift] : [0]).map(v => `<path d="M${p.x + v} ${p.y} q${(dx - shift) / 2} ${(q.y - p.y) / 2 - Math.min(125, Math.abs(dx - shift) * .21)} ${dx - shift} ${q.y - p.y}"/>`).join('');
    }).join('');
    return `<article class="sheet globe"><header><b>世界全圖</b><div>${titles.map((name, k) => btn('zoom:' + k, name)).join('')}${btn('fit', '全圖')}</div></header><div class="pane"><svg class="geo" data-t="0" tabindex="0" aria-label="世界互動地圖" viewBox="0 0 3600 1720">
 ${under}<defs><pattern id="milHatch" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M0 9L9 0" stroke="#251e18" opacity=".32"/></pattern></defs>${areas}<g pointer-events="none">${ui.mode<0?list.filter(r=>ui.g.occupied(r.id)).map(r=>'<path fill="url(#milHatch)" d="'+inked.get(r.id)+'"/>').join(''):''}<path class="coastline" d="${coast}"/></g>${over}<path class="internal" d="${province}"/><path class="outer" d="${border}"/><g class="lanes">${lanes}</g><path class="hostileLine" d="${hostile}"/><g class="markers"></g></svg>
 <div class="tools">${btn('minus:' + t, '−')}${btn('resetview:' + t, '100%', 'ratio')}${btn('plus:' + t, '＋')}</div>
 <div class="north">${compassMark()}</div></div></article>`;
}

function zoneInk(k) {
    const c = ui.g.nations[ui.g.player], n = c.control[k];
    return !ui.g.foes(ui.g.player).length ? '#637779' : n >= 60 ? '#438974' : n < 40 ? '#aa5345' : '#ac8446';
}

const strategicLayers = [
    ['外交關係','盟友','友善 ≥ 20','敵對 ≤ −20','中立'],
    ['戰爭局勢','盟友','他國交戰','我方敵人','和平'],
    ['貿易往來','雙向','出口','封鎖或停貿','無往來','進口'],
    ['核心宣稱','已整合','可宣稱','核心失守','其他','非核心佔領'],
    ['投降進度','低於 15%','15% 起','距門檻 ≤ 10%','無損失','40% 起']
];
const inks=['#5779a1','#b59145','#a94c3e','#596660','#895f89','#438668'];
function strategicTint(id,a,i){
    const g=ui.g, mine=i===a;
    if(ui.mode===7){
        if(g.core(id)===a)return inks[!mine?2:reg(id).owner===a?5:0];
        return inks[g.targets(a).some(r=>r.id===id)?1:mine?4:3];
    }
    if(ui.mode===8){
        const n=g.surrender(i);
        return inks[n>=g.limit(i)-10?2:n>=40?4:n>=15?1:n>0?0:3];
    }
    if(mine)return inks[5];
    if(ui.mode===6){
        if(g.war(a,i)||g.tradeBlocked(a,i)||g.rel(a,i)<0)return inks[2];
        const buys=g.nations[a].contracts.some(t=>t.source===i&&t.end>g.day);
        const sells=g.sales(a).some(t=>t.buyer===i);
        return inks[buys?(sells?0:4):sells?1:3];
    }
    if(g.war(a,i))return inks[2];
    if(g.friendly(a,i))return inks[0];
    if(ui.mode===5)return inks[g.foes(i).length?1:3];
    return inks[g.rel(a,i)>=20?1:g.rel(a,i)<=-20?2:3];
}
function assessment(id){
    const g=ui.g,a=g.player,i=g.owners[id],c=g.nations[a],r=reg(id),p=g.production(a);
    const ready=g.foes(a).length>0;
    const zone=k=>{
        const active=(k<5?c.office.seaFocus:c.office.airFocus)===k;
        return '<p><b>'+sectors[k]+' · '+(ready?c.control[k]+'% '+light(c.control[k]):'和平待命')+'</b> '+
            btn('priority:'+k,active?'撤回支援':'優先派遣')+'</p>';
    };
    const origins=r.neighbors.filter(n=>g.owners[n]===a);
    const air=5+r.t;
    const approaches=origins.map(n=>{
        const sea=routes.some(l=>l.includes(id)&&l.includes(n)),z=seaIndex(n,id);
        const penalty=sea?(c.control[z]<60?'制海不足，裝甲 −40%、步兵 −15%':'已達登陸制海門檻'):(c.control[air]>=60?'空優推進 +6%':'未取得空優加成');
        const key=g.frontKey(a,i,sea);
        return '<article class="landRow">'+reg(n).name+' → '+r.name+' · '+(sea?'跨海':'陸路')+
            (sea?zone(z):'')+(ready?'<p>'+penalty+' · 運輸倍率 ×'+g.transport(a,id,sea,z).toFixed(2)+'</p>':'')+
            (g.war(a,i)?btn('direct:'+key,'檢視戰線與方針'):'')+'</article>';
    }).join('');
    return '<b>'+countryName(i)+' · '+(g.war(a,i)?'交戰中':'未交戰，僅供規劃')+'</b>'+
        '<p>燃料 '+fixed(c.fuel)+'% · 補給缺口 '+fixed(p.short*100)+'%'+(p.thin?' · 兵源不足':'')+'</p>'+
        zone(air)+(approaches||'<p>沒有相鄰的本國據點或直達航線。請先取得前進基地。</p>')+
        '<p>每週更新。優先派遣會減少其他戰區的支援。'+(!ready?'開戰後才有交戰控制度。':'')+'</p>'+
        (g.known(i)?'敵情已掌握':btn('scout:'+i,'前往情報處指派偵察'));
}
function battleTint(id) {
    if(ui.mode>=4)return strategicTint(id,ui.g.player,ui.g.owners[id]);
    const a = ui.g.player, i = ui.g.owners[id];
    if (ui.mode === 3) {
        const amount = ui.g.yields(id)[ui.resourceLayer];
        return amount >= 8 ? '#ffdb79' : amount >= 4 ? '#d49c43' : amount >= 2 ? '#92743e' : amount > 0 ? '#625c3c' : '#364340';
    }
    if (ui.mode === 0)
        return i === a ? (ui.g.contested(id) ? '#70bc9c' : '#4f826a') : ui.g.war(a, i) ? (ui.g.contested(id) ? '#ce6548' : '#8e5145') : ui.g.friendly(a, i) ? '#526e86' : '#595f56';
    if (ui.mode === 2)
        return zoneInk(5 + reg(id).t);
    const k = ports[ui.sector]?.includes(id) ? ui.sector : ports.findIndex(set => set.includes(id));
    return k === -1 ? '#555b51' : zoneInk(k);
}

function commandBar() {
    if(ui.playing&&ui.mode>=4){
        const [name,...labels]=strategicLayers[ui.mode-4];
        if(ui.mode!==8)labels[5]=ui.mode===7?'本土':'本國';
        return '<div class="resourceKey"><b>'+name+'</b>'+labels.map((t,k)=>'<span><i style="background:'+inks[k]+'"></i>'+t+'</span>').join('')+btn('political','返回政治圖')+'</div>';
    }
    if (!ui.playing || ui.mode < 0)
        return '';
    const i = ui.g.player, c = ui.g.nations[i], o = c.office;
    if (ui.mode === 3) {
        const ranked = regions.map(r => ({ r, n: ui.g.yields(r.id)[ui.resourceLayer] })).filter(v => v.n > 0).sort((a, b) => b.n - a.n);
        return '<div class="resourceKey"><b>基礎日產</b> ' + commodities.map((t, k) => btn('mineral:' + k, t, ui.resourceLayer === k ? 'on' : '')).join('') + '<div>主要產區　' + ranked.slice(0, 3).map(({ r, n }) => btn('locate:' + r.id, r.name + ' ' + fixed(n))).join('') + '</div></div>';
    }
    if (ui.mode === 0)
        return '<div class="resourceKey"><b>陸路戰線</b> ' + (ui.g.deployments(i).filter(f => !f.sea).map(f => '<div>' + countryName(f.enemy) + '　' + ratioText(f.share) + ' ' + btn('order:' + f.key + '-high', '主攻', f.mode === 3 ? 'on' : '') + btn('order:' + f.key + '-normal', '均衡', f.mode === 0 ? 'on' : '') + btn('order:' + f.key + '-low', '防守', f.mode === 1 ? 'on' : '') + btn('direct:' + f.key, activeLine(f.key) === '無方針' ? '分析與方針' : activeLine(f.key)) + '</div>').join('') || '目前沒有陸路交戰') + '</div>';
    const sea = ui.mode === 1, fav = sea ? o.seaFocus : o.airFocus;
    return '<div class="resourceKey">' + sectors.map((t, k) => (k < 5) !== sea ? '' : btn('zone:' + k, (fav === k ? '★ ' : '') + t + ' ' + (ui.g.foes(i).length ? c.control[k] + '%' : '待命'), ui.sector === k ? 'on' : '')).join('') +
        '<div class="mapOrders"><b>' + sectors[ui.sector] + ' · ' + (ui.g.foes(i).length ? light(c.control[ui.sector]) : '和平待命') + '</b>　' + (sea ? '艦隊 ' : '聯隊 ') + fixed(sea ? c.navy : c.air) + '　基地 ' + (sea ? ports[ui.sector].filter(id => ui.g.owners[id] === i).length : ui.g.land(i).filter(r => r.t === ui.sector - 5).length) + '　' + btn('priority:' + ui.sector, fav === ui.sector ? '撤回支援' : '優先派遣 +40%', 'solid') + btn('watch:' + ui.sector, '任務與戰果 · '+ui.g.missionList(ui.sector)[ui.g.task(i,ui.sector)][0]) +
        '<small>其餘' + (sea ? '海區 −10%' : '空域 −20%') + ' · 每週結算</small></div>' +
        (sea ? ui.g.deployments(i).filter(f => f.sea).map(f => btn('direct:' + f.key, countryName(f.enemy) + ' · ' + activeLine(f.key))).join('') : '') + '</div>';
}

function map() {
    return `<div class="chart ${ui.mode >= 0 ? 'resourceChart' : ''}"><div class="mapbar"><b>局勢總圖</b>
 <form id="locate"><input id="query" aria-label="尋找地點" placeholder="城市、省區或國家" autocomplete="off" list="places"><datalist id="places">${regions.map(r => [r.name, ...r.cities.map(p => p.name)]).flat().concat(ids.map(countryName)).map(n => '<option value="' + n + '"></option>').join('')}</datalist><button>定位</button></form>
 ${(ui.playing ? ['陸戰', '海戰', '空戰'].map((x, k) => btn('theater:' + k, icon(serviceMarks[k]) + x, ui.mode === k ? 'on' : '')).join('') + btn('theater:3', '資源', ui.mode === 3 ? 'on' : '')+btn('layers','圖層',ui.mode>=4?'on':'') : '') + btn('layer', ui.political ? '國別色' : '陣營色') + btn('borders', '省界', ui.showBorders ? 'on' : '') + btn('towns', '城市', ui.showPlaces ? 'on' : '') + btn('lanes', '航線', ui.showLanes ? 'on' : '') + btn('fit', '重置視角')}</div>
 <div id="fieldDesk"></div>
 <div id="watch"></div><div class="sheets zoom">${view(0)}</div>
 <div class="routes"><span>★ 劇本首都　● 城市　━ 控制界　┄ 省區界</span>　滾輪縮放 · 拖曳平移 · 雙擊放大 · 點倍率復位 ${btn('routes', '航線表 ↗')}</div>
 <div class="legend">${ui.mode>=4?strategicLayers[ui.mode-4][0]:ui.mode === 3 ? commodities[ui.resourceLayer] + ' 日產　灰綠 無　深褐 低　金色 4 以上　亮金 8 以上' : ui.mode === 0 ? '綠 我方　紅 敵方　亮色為接戰省份' : ui.mode > 0 ? '綠 優勢　黃 爭奪　紅 失控　灰藍 待命　★ 優先支援' : ui.political ? '依控制方分色' : blocs.map((b, i) => `<span><i style="background:${hues[i]}"></i>${b}</span>`).join('')}　圖界與省區經簡化</div></div>`;
}

const clampMap = (x, a, b) => Math.max(a, Math.min(b, x));

function panel(svg) {
    const t = Number(svg.dataset.t), c = cameras[t], r = svg.getBoundingClientRect();
    const unit = Math.min(r.width / 3630, r.height / 1730), s = c.k * unit;
    return { t, c, r, s, unit };
}

function repaint(svg) {
    const { t, c, r, s } = panel(svg);
    if (!s)
        return;
    const level = Math.max(0, Math.floor(Math.log2(s)));
    svg.querySelector('#hatch' + t)?.setAttribute('patternTransform', 'scale(' + 1 / Math.pow(2, level) + ')');
    svg.querySelector('#net' + t)?.setAttribute('patternTransform', 'scale(' + 1 / Math.pow(2, level) + ')');
    svg.querySelector('#summit' + t)?.setAttribute('transform', 'scale(' + Math.min(1, 1.65 / s) + ')');
    c.x = clampMap(c.x, 0, 3600);
    c.y = clampMap(c.y, 0, 1750);
    const w = r.width / s, h = r.height / s;
    svg.setAttribute('viewBox', [c.x - w / 2, c.y - h / 2, w, h].join(' '));
    svg.parentElement.querySelector('.ratio').textContent = Math.round(c.k * 100) + '%';
    svg.classList.toggle('noBorders', !ui.showBorders);
    svg.classList.toggle('noLanes', !ui.showLanes);
    const used = [], markers = [], labels = [];
    for (const [name, x, y] of [['太 平 洋', 420, 790], ['大 西 洋', 1430, 675], ['印 度 洋', 2620, 1040], ['北 太 平 洋', 3380, 545], ['南 大 西 洋', 1520, 1280]]) {
        if (s < 1.2)
            labels.push(`<text x="${(x - c.x) * s + r.width / 2}" y="${(y - c.y) * s + r.height / 2}" class="ocean" text-anchor="middle">${name}</text>`);
    }
    const visible = (x, y) => x >= 1 && x <= r.width - 1 && y > 1 && y < r.height - 1;
    const list = geography[t].list;
    const places = list.flatMap(d => d.cities.map(p => ({ ...p, id: d.id })));
    const focus = (p) => p.id === ui.region && (!ui.city || ui.city === p.name);
    places.sort((a, b) => Number(focus(b)) - Number(focus(a)) || Number(b.capital) - Number(a.capital) || Number(majors.includes(ui.g.owners[b.id])) - Number(majors.includes(ui.g.owners[a.id])));
    function write(x, y, name, cls, size, attrs, offsets) {
        const width = size * name.length + 5;
        for (const [dx, dy] of offsets) {
            const left = x + dx - (dx < 0 ? width : dx === 0 ? width / 2 : 0), top = y + dy - size * .62;
            if (left < 2 || left + width > r.width - 2 || top < 2 || top + size + 4 > r.height - 4)
                continue;
            if (used.some(([l, u, a, b]) => left < a && left + width > l && top < b && top + size + 5 > u))
                continue;
            used.push([left, top, left + width, top + size + 4]);
            labels.push(`<text class="${cls}" ${attrs} x="${left + width / 2}" y="${y + dy + size * .34}" font-size="${size}">${name}</text>`);
            return;
        }
    }
    if (ui.mode === 1 || ui.mode === 2) {
        const anchors = ui.mode === 1 ? [[1320, 545], [1760, 405], [1950, 775], [3280, 895], [2620, 1150]] : [[2010, 430], [2960, 660], [775, 530]];
        anchors.forEach(([mx, my], index) => {
            const k = index + (ui.mode === 2 ? 5 : 0), x = (mx - c.x) * s + r.width / 2, y = (my - c.y) * s + r.height / 2, army = ui.g.nations[ui.g.player];
            if (!visible(x, y))
                return;
            const title = ([army.office.seaFocus, army.office.airFocus].includes(k) ? '★ ' : '') + sectors[k] + ' ' + (ui.g.foes(ui.g.player).length ? army.control[k] + '%' : '待命');
            labels.push(`<g class="zoneMarker" data-a="zone:${k}" transform="translate(${x} ${y})"><rect x="-55" y="-12" width="110" height="39" rx="4" fill="${zoneInk(k)}" stroke="${ui.sector === k ? '#ffe298' : '#31342b'}" stroke-width="2"/><text text-anchor="middle" y="4" fill="white" font-size="12">${title}</text><text text-anchor="middle" y="20" fill="#fff2c1" font-size="11">${ui.g.missionList(k)[ui.g.task(ui.g.player,k)][0]}</text></g>`);
            used.push([x - 55, y - 12, x + 55, y + 27]);
        });
    }
    if (Object.keys(ui.g.directives).length || Object.keys(ui.g.plans).length || Object.keys(ui.g.operations).length) {
        const marked = new Set();
        function tag(a, b, mx, my) {
            const i = ui.g.owners[a], j = ui.g.owners[b];
            if (!ui.g.war(i, j))
                return;
            const x = (mx - c.x) * s + r.width / 2, y = (my - c.y) * s + r.height / 2;
            if (!visible(x, y))
                return;
            const bySea = routes.some(l => l.includes(a) && l.includes(b));
            for (const line of [ui.g.frontKey(i, j, bySea), ui.g.frontKey(j, i, bySea)]) {
                if (marked.has(line) || !ui.g.strategy(line))
                    continue;
                const before = used.length;
                write(x, y, countryName(line.split('_')[0]) + ' · ' + activeLine(line), 'operation', 12, 'pointer-events="none"', [[0, 16], [0, -16], [0, 34], [0, -34]]);
                if (used.length > before)
                    marked.add(line);
            }
            for (const [key, op] of Object.entries(ui.g.operations)) {
                if (marked.has(key) || op.end <= ui.g.day || ![i, j].includes(op.side))
                    continue;
                const relevant = { lion: ['brit', 'scot', 'wal'], typhoon: ['mo', 'by', 'ua'], storm: ['man', 'hl', 'jl'], torch: ['naf', 'suez'], olympic: ['kyu', 'jp', 'kan', 'hok'], final: ['kyu', 'jp', 'kan', 'hok'] }[key];
                if (relevant?.some(r => r === a || r === b)) {
                    write(x, y, operations[key][0] + ' ' + (op.end - ui.g.day) + '天', 'operation', 12, 'pointer-events="none"', [[0, 20], [0, -20], [0, 0]]);
                    marked.add(key);
                }
            }
            for (const { id, end } of Object.values(ui.g.plans)) {
                const d = doctrines[id], [u, v] = campaigns[d.front];
                if (!ui.g.running(id) || marked.has(id))
                    continue;
                const match = [i, j].includes(u) && ([i, j].includes(v) || v === 'fr' && ui.g.union === 'merged' && [i, j].includes('uk'));
                if (id === 'lowlands' ? !([a, b].some(r => ['be', 'low', 'lu'].includes(r)) && [i, j].includes('de')) : !match)
                    continue;
                const before = used.length;
                write(x, y, id === 'arden' && ui.g.exposed() ? '縱隊暴露' : d.tag + ' ' + (end - ui.g.day) + '天', 'operation', 12, 'pointer-events="none"', [[0, -13], [0, 14], [9, 0], [-9, 0], [0, 0]]);
                if (used.length > before)
                    marked.add(id);
            }
        }
        for (const k of geography[t].outline.keys()) {
            const [a, b] = provinces.get(k);
            if (!b || !ui.g.war(ui.g.owners[a], ui.g.owners[b]))
                continue;
            const [[x, y], [u, v]] = k.split(' ').map(pt => pt.split(',').map(Number));
            tag(a, b, (x + u) / 2, (y + v) / 2);
        }
        for (const [a, b] of links) {
            const l = reg(a), h = reg(b);
            tag(a, b, (l.x + h.x) / 2, (l.y + h.y) / 2);
        }
    }
    for (const [k, v] of Object.entries(ui.g.fronts)) {
        const [a, b] = k.split(':'), i = ui.g.owners[a], j = ui.g.owners[b], p = reg(v >= 0 ? b : a);
        if (!ui.g.war(i, j))
            continue;
        const x = (p.x - c.x) * s + r.width / 2, y = (p.y - c.y) * s + r.height / 2;
        if(Math.abs(v)>1&&visible(x,y)){
            const from=reg(v>=0?a:b),dx=p.x-from.x;
            const angle=Math.atan2(p.y-from.y,Math.abs(dx)>1800?dx-Math.sign(dx)*3600:dx)*180/Math.PI;
            labels.push(`<path class="advanceArrow" transform="translate(${x} ${y}) rotate(${angle})" d="M-37 -3H-23V-7L-12 0L-23 7V3H-37Z"/>`);
        }
        const decoded = ui.g.buff(v >= 0 ? i : j, v >= 0 ? j : i, 1);
        const front = [i, j].includes(ui.g.player) ? ui.g.frontKey(ui.g.player, i === ui.g.player ? j : i, routes.some(l => l.includes(a) && l.includes(b))) : '';
        write(x, y, Math.floor(Math.abs(v)) + '%' + (decoded ? ' 已破譯' : ''), 'progress', 12, front ? 'data-line="' + front + '" style="pointer-events:all;cursor:pointer"' : 'pointer-events="none"', [[0, 12], [0, -12], [8, 0], [-8, 0], [0, 26]]);
    }
    const low = s < 1.08;
    if (ui.showPlaces)
        for (const p of places) {
            const x = (p.x - c.x) * s + r.width / 2, y = (p.y - c.y) * s + r.height / 2;
            if (s < .65 && !focus(p))
                continue;
            if (low && p.capital && !majors.includes(ui.g.owners[p.id]) && !focus(p))
                continue;
            if (!visible(x, y) || !p.capital && !focus(p) && s < 1.15)
                continue;
            if (!focus(p) && used.some(([l, u, a, b]) => x > l - 3 && x < a + 3 && y > u - 3 && y < b + 3))
                continue;
            used.push([x - 5, y - 5, x + 5, y + 5]);
            const tag = `data-r="${p.id}" data-city="${p.name}"`;
            const css = focus(p) ? 'marked' : p.capital ? 'capital' : 'town';
            markers.push(`<g class="${css}" ${tag} transform="translate(${x} ${y})">${focus(p) ? '<circle r="11" class="ring"/>' : ''}${p.capital ? '<path d="M0-7L2-2.3 7-2.2 3 1 4.3 6 0 3.2-4.3 6-3 1-7-2.2-2-2.3Z"/>' : '<circle r="3.4"/>'}</g>`);
            if (focus(p) || p.capital && (!low || majors.includes(ui.g.owners[p.id])) || s >= 1.55) {
                write(x, y, p.name, css, p.capital ? 13 : s > 3 ? 14 : 12, tag, [[9, 0], [-9, 0], [0, -14], [0, 15], [7, 14], [-7, -14]]);
            }
        }
    if (low) {
        const keys = [...new Set(['core', 'brit', 'nf', 'jp', 'nc', 'mo', 'mid', 'br', 'aus', 'india', 'waf', 'arg', 'za', 'iran', 'mx', 'ce', 'ua', 'it', 'ib', ...list.filter(p => p.capital).map(p => p.id)])];
        for (const id of keys) {
            const d = reg(id), x = (d.x - c.x) * s + r.width / 2, y = (d.y - c.y) * s + r.height / 2;
            if (!visible(x, y))
                continue;
            if (s < .18 && !['mo', 'mid', 'nc', 'core', 'jp', 'aus', 'br', 'ce'].includes(id))
                continue;
            if (id === 'ak' || id === 'pac' || s < .38 && !['br', 'mo', 'mid', 'nc', 'aus', 'india', 'core', 'waf', 'arg', 'za', 'iran', 'mx', 'ce', 'it', 'ib'].includes(id))
                continue;
            if (id === 'mo' && s < .65) {
                write((2610 - c.x) * s + r.width / 2, (167 - c.y) * s + r.height / 2, countryName(ui.g.owners.swest), 'state', 15, 'data-r="swest"', [[0, 0]]);
                continue;
            }
            const group = d.capital || ['brit', 'nf', 'core', 'pl', 'mo', 'it', 'ib', 'nc', 'jp', 'ce', 'mid', 'mx'].includes(id);
            if(!group&&s<.52)continue;
            write(x, y, group ? countryName(ui.g.owners[id]) : d.name.split('與')[0], group ? 'state' : 'district', group ? (s < .18 ? 12 : 15) : 11, `data-r="${id}"`, [[0, 0], [0, 18], [0, -20], [0, 31]]);
        }
    }
    else if (ui.showBorders) {
        for (const d of list) {
            const x = (d.x - c.x) * s + r.width / 2, y = (d.y - c.y) * s + r.height / 2;
            if (visible(x, y))
                write(x, y, d.name, 'district', 13, `data-r="${d.id}"`, [[0, -20], [0, 21], [0, -36]]);
        }
    }
    svg.querySelector('.markers').innerHTML = `<g transform="translate(${c.x - w / 2} ${c.y - h / 2}) scale(${1 / s})">${labels.join('')}${markers.join('')}</g>`;
}

function refreshAll() {
    app.querySelectorAll('svg.geo').forEach(repaint);
    const q = document.querySelector('#query');
    if (q && q !== document.activeElement)
        q.value = ui.searchText;
}

function magnify(svg, ratio, x, y) {
    const { c, s, r } = panel(svg), k = clampMap(c.k * ratio, 1, 64);
    const fx = ((x ?? r.left + r.width / 2) - r.left - r.width / 2) / s, fy = ((y ?? r.top + r.height / 2) - r.top - r.height / 2) / s;
    c.x += fx * (1 - c.k / k);
    c.y += fy * (1 - c.k / k);
    c.k = k;
    tip.hidden = true;
    repaint(svg);
}

function jump(q) {
    const canon = (s) => s.trim().replaceAll('台', '臺').replace('北京', '北平').replace('首爾', '京城').replace('長春', '新京');
    const term = canon(q);
    if (!term)
        return;
    const places = regions.flatMap(d => d.cities.map(p => ({ p, d })));
    const match = places.find(a => a.p.name === term) || places.find(a => a.d.name === term) || places.find(a => countryName(a.d.owner) === term && a.p.capital) || places.find(a => a.p.name.includes(term) || a.d.name.includes(term));
    if (!match) {
        say('沒有符合的地點，請選擇建議清單');
        return;
    }
    const { p, d } = match;
    ui.zoom = 0;
    ui.showPlaces = true;
    select(ui.g.owners[d.id], d.id);
    ui.city = p.name;
    ui.searchText = p.name;
    Object.assign(cameras[ui.zoom], { x: p.x, y: p.y, k: d.id.startsWith('tw') ? 38 : 15 });
    ui.lastMap = '';
    render();
    app.querySelector('.chart')?.scrollIntoView({ block: 'nearest' });
}

const pointers = new Map();
export { app, tip, say, reg, countryName, offered, historyData, report, switchReview, essay, fieldValue, fixed, unity, locate, linkage, dossier, guard, top, focusPage, openLanes, render, select, homeView, cameras, map, clampMap, panel, repaint, refreshAll, magnify, jump, pointers };
