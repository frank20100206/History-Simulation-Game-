import {splits} from '../data/campaigns.js';
import {countries,majors,initialRelations,initialOwners} from '../data/countries.js';
import {regions,provinceIndex} from '../data/mapData.js';
import {newOffice} from '../data/development.js';
import {tree,chinaPaths} from '../data/focuses.js';
import {events} from '../data/events.js';
import {factoryNames} from '../data/command.js';
export const ids = Object.keys(countries);
export function init(i) {
    const [, , , bloc, civ, mil, army, men, st, ws] = countries[i];
    return {
        tasks:Array(8).fill(0),
        credit: 60,
        sellSurplus: false,
        airDrill: 0,
        kits: [1, 1, 1, 1],
        weekWear: [0, 0, 0, 0, 0],
        command: [false, false, false],
        trainUntil: 0,
        wear: [0, 0, 0, 0, 0],
        contracts: [],
        priority: 0,
        reserves: [120, 80, 90, 60, 60],
        customName: '',
        shortName: '',
        fuel: 80,
        tanks: army * .15,
        casualties: 0,
        deployed: 0,
        pool: men + army * .438,
        isMinor: !majors.includes(i),
        office: newOffice(),
        ship: 0,
        reserve: men * .4,
        stock: 60,
        econ: false,
        draft: false,
        lastGain: 0,
        projects: [],
        ends: [0, 0, 0, 0],
        cool: [0, 0, 0, 0],
        slots: [null, null],
        buffs: {},
        control: Array(8).fill(50),
        lost: Array(8).fill(0),
        activeModifiers: [],
        base: 0,
        threshold: 100,
        air: army * .15,
        navy: army * .1,
        armor: 0,
        infantry: 0,
        fighter: 0,
        debt: 0, bloc, civ, mil,
        army: army * .75, men, st, ws,
        pp: 100,
        build: 0,
        focus: '',
        progress: 0,
        second: '',
        secondDays: 0,
        done: []
    };
}

export class CampaignState {
    learned = {};
    studyQueue = {};
    readyUntil = {};
    eastRetry = 0;
    eastAccord = false;
    lineReview = {};
    members = {};
    federalWait = {};
    movements = {};
    liberated = {};
    sponsored = {};
    reinforceChina = -1;
    supportAsk = '';
    nextRequest = 0;
    corps = [];
    corridor = null;
    accessUntil = {};
    directives = {};
    restUntil = {};
    planCooldown = {};
    deniedTrade = {};
    scorched = {};
    creditLog = [];
    boycotts = {};
    buyers = {};
    entered = {};
    shockUntil = {};
    shock = {};
    acquired = {};
    integration = null;
    roman = '';
    built = {};
    damage = {};
    policiesByCountry = {};
    weeklyLoss = {};
    strict = false;
    dualPending = false;
    joint = {};
    expedition = {};
    cooldown = {};
    pacts = {};
    claims = {};
    federal = [];
    customFactionName = {};
    shared = {};
    opQueue = [];
    operations = {};
    defeated = [];
    bulletins = [];
    federalDay = -1;
    cohesion = 70;
    formerFrance = false;
    day = 0;
    player = 'de';
    pending = -1;
    legacyAid = [];
    nations = Object.fromEntries(ids.map(i => [i, init(i)]));
    owners = {...initialOwners};
    relations = {...initialRelations};
    wars = [];
    guarantees = [];
    goals = {};
    fronts = {};
    log = [];
    civilChoice = '';
    deferStaff = 0;
    alertLog = [];
    embargoUntil = {};
    gains = {};
    aid = false;
    alert = 0;
    union = '';
    vote = '';
    unrest = 0;
    cipher = false;
    embargo = false;
    plans = {};
    windows = {};
    since = {};
    logistics = '';
    revolt = '';
    intel = {};
    intelPause = true;
    fallPause = false;
    intelInbox = [];
    archive = [];
    flashes = [];
    extras = [];
    autoPause = false;
    reportVersion = 1;
    lastExtra = -999;
    printed = {};
    seen = [];
    zonesClosed = 0;
    disrupt = 0;
    pact = false;
    occupations = {};
    cores = {};
    cease = {};
    losses = {};
    battles = {};
    factions = {};
    leaders = { 1: 'uk', 2: 'de', 3: 'su', 4: 'de', 5: 'us' };
    orders = {};

    static restore(v) {
        const g = new this(), n = g.nations, o = g.owners;
        Object.assign(g, v);
        g.damage ??= {};
        g.built ??= {};
        g.alertLog ??= [];
        if (g.roman !== 'it')
            g.roman = '';
        if (g.integration?.kind === 'rome' && g.player !== 'it')
            g.integration = null;
        for (const id of Object.keys(g.built))
            g.built[id] = factoryNames.map((_, k) => Math.max(0, Math.floor(Number(g.built[id]?.[k]) || 0)));
        if (events[g.pending]?.choices.some(o => o.war))
            g.pending = -1;
        if (g.union === 'merged' && v.federalDay === undefined)
            g.federalDay = g.day - 180;
        g.owners = { ...o, ...v.owners };
        for(const [id,parent] of Object.entries(splits)){
            if(v.owners?.[id] || !v.owners?.[parent])continue;
            g.owners[id]=v.owners[parent];
            for(const key of ['cores','damage','entered','occupations']){
                if(v[key]?.[parent]!=null)g[key][id]=structuredClone(v[key][parent]);
            }
        }
        for (const id of ['swest', 'scentral', 'baikal', 'yakut']) {
            if (v.owners?.fe && !v.owners[id]) {
                g.owners[id] = v.owners.fe;
                if (g.cores.fe)
                    g.cores[id] = g.cores.fe;
                if (g.entered.fe != null)
                    g.entered[id] = g.entered.fe;
                if (g.damage.fe)
                    g.damage[id] = g.damage.fe;
            }
        }
        for (const key of Object.keys(g.fronts)) {
            const [a, b] = key.split(':');
            if (!provinceIndex[a]?.neighbors.includes(b)) {
                delete g.fronts[key];
                delete g.battles[key];
            }
        }
        // 舊地圖中已完全退出的國家不因新省區復活。
        for (const [area, source] of [['naf', 'sf'], ['india', 'brit'], ['cau', 'mo']]) {
            if (v.owners?.[source] && !v.owners[area] && !Object.values(v.owners).includes(o[area]))
                g.owners[area] = v.owners[source];
        }
        for (const r of regions) {
            if (v.owners?.brit && !v.owners[r.id] && v.nations?.[r.owner] && !Object.values(v.owners).includes(r.owner)) {
                const old = regions.find(q => q.owner === r.owner && q.capital && v.owners?.[q.id]);
                if (old)
                    g.owners[r.id] = g.owners[old.id];
            }
        }
        g.nations = Object.fromEntries(ids.map(i => [i, { ...n[i], ...v.nations?.[i] }]));
        for(const c of Object.values(g.nations))c.tasks=Array.from({length:8},(_,k)=>[0,1,2,3].includes(c.tasks?.[k])?c.tasks[k]:0);
        if (!v.legacyAid) {
            const cn = g.nations.cn;
            const chosen = cn.bloc ? chinaPaths.find(p => p.bloc === cn.bloc || (cn.bloc >= 6 && !p.bloc)) :
                chinaPaths.find(p => p.ids.includes(cn.focus)) || chinaPaths.find(p => p.ids.some(id => cn.done.includes(id)));
            g.legacyAid = cn.done.filter(id => ['a', 'h', 'tiger', 'soviet'].includes(id) && !chosen?.ids.includes(id));
        }
        for (const i of ids) {
            const c = g.nations[i];
            if (!tree(i).some(f => f.id === c.focus)) {
                c.focus = '';
                c.progress = 0;
            }
        }
        for (const w of g.wars.slice())
            if (g.since[w] === undefined) {
                g.since[w] = g.day;
                g.offer(...w.split(':'));
            }
        if (v.embargo === undefined)
            g.embargo = g.war('jp', 'cn') && !g.has('jp', 'sea');
        if (!v.seen)
            g.seen = events.flatMap((e, k) => e.date < g.date() && k < 6 && k !== g.pending ? [k] : []);
        if (!v.archive)
            g.extras = [];
        if (!v.reportVersion)
            g.autoPause = false;
        g.fallPause = v.fallPause ?? g.autoPause;
        g.archive = (g.archive || []).map(x => x?.title ? x : { date: '', group: '政務', title: '舊版政務紀錄', body: '', id: '' });
        g.log = (g.log || []).filter(Boolean);
        g.extras = g.extras.filter(k => g.archive[k]?.group === '投降' ? g.fallPause : g.autoPause);
        if (!v.archive)
            for (const t of [...g.log].reverse())
                g.archive.push({ date: '', group: '舊紀錄', title: t, body: '', id: '' });
        if (v.pact === undefined)
            g.pact = g.has('de', 'pact') && !g.war('de', 'su');
        if (g.cipher) {
            g.nations.fr.buffs['de:1'] = g.day + 90;
            g.cipher = false;
        }
        for (const i of ids) {
            const c = g.nations[i];
            if (!v.nations?.[i]?.contracts && c.office?.trade && c.office.expires > g.day)
                c.contracts = [{ source: c.office.trade, k: 0, qty: 6, end: c.office.expires }];
            c.sellSurplus ??= false;
            c.kits = [1, 1, 1, 1].map((n, k) => c.kits?.[k] ?? n);
            c.wear = [0, 0, 0, 0, 0].map((n, k) => c.wear?.[k] ?? n);
            c.weekWear = [0, 0, 0, 0, 0].map((n, k) => c.weekWear?.[k] ?? n);
            c.command = [false, false, false].map((n, k) => c.command?.[k] ?? n);
            c.reserves = [120, 80, 90, 60, 60].map((n, k) => c.reserves?.[k] ?? n);
            if (c.contracts.length)
                g.buyers[i] = true;
            c.office = { ...newOffice(), ...c.office };
            c.slots = [c.slots?.[0] ?? null, c.slots?.[1] ?? null];
            c.cool = Array.from({ length: 4 }, (_, k) => c.cool?.[k] ?? 0);
            c.ends = Array.from({ length: 4 }, (_, k) => c.ends?.[k] ?? 0);
            c.control = Array.from({ length: 8 }, (_, k) => c.control?.[k] ?? 50);
            c.lost = Array.from({ length: 8 }, (_, k) => c.lost?.[k] ?? 0);
            if (!v.nations?.[i]?.activeModifiers)
                c.activeModifiers = [];
            if (v.nations?.[i]?.ship === undefined) {
                const tier = c.done.includes('mmm') ? 3 : c.done.includes('mm') ? 2 : c.done.includes('m') ? 1 : 0;
                for (const k of ['ship', 'fighter', 'armor', 'infantry'])
                    c[k] = Math.max(c[k], tier);
            }
            if (c.second && !tree(i).some(q => q.id === c.second)) {
                c.second = '';
                c.secondDays = 0;
            }
            if (c.focus)
                c.progress = Math.min(c.progress, (tree(i).find(q => q.id === c.focus)?.days || 1) - 1);
        }
        for (const i of ids) {
            const c = g.nations[i], old = v.nations?.[i];
            if (old && old.tanks === undefined) {
                const total = (old.army ?? countries[i][6]) + (old.navy || 0) + (old.air || 0);
                c.army = total * .75;
                c.tanks = total * .15;
                c.navy = total * .1;
                c.air = total * .15;
                const before = c.men, stats = g.population(i);
                if (stats.home > 0)
                    c.pool *= Math.max(0, (before + stats.active - stats.occupied) / (stats.home * (c.draft ? 1.4 : 1)));
            }
            const pending = Array.isArray(c.projects) ? c.projects.slice(0, 3) : [];
            c.projects = [];
            for (const q of pending) {
                if (!q || ![0, 1, 2, 3, 4, 5, 6, 8].includes(q.k) || !Number.isFinite(q.left))
                    continue;
                const site = q.site || g.site(i);
                if (site && g.owners[site] === i && g.free(site, q.k >= 3 && q.k !== 8) > 0)
                    c.projects.push({ ...q, site, k: q.k === 8 ? 2 : q.k });
            }
        }
        for (const [r, x] of Object.entries(g.occupations))
            if (g.owners[r] && g.occupied(r)) {
                const k = g.jurisdiction(r);
                if (!g.policiesByCountry[k] || g.policiesByCountry[k].next < x.next)
                    g.policiesByCountry[k] = x;
            }
        // 只有舊檔讀入當時已佔領、且沒有政策紀錄的母國沿用舊制。
        if (!v.policiesByCountry)
            for (const r of regions)
                if (g.occupied(r.id)) {
                    g.policiesByCountry[g.jurisdiction(r.id)] ??= { policy: 1, next: 0 };
                }
        g.occupations = {};
        for (const i of ids)
            g.population(i);
        g.intelInbox = Array.isArray(v.intelInbox) ? v.intelInbox.filter(k => Number.isInteger(k) && g.archive[k]?.group === '情報') : [];
        g.flashes = [];
        g.checkUnion();
        g.updateModifiers();
        if (g.pending >= 0 && (!events[g.pending] || !g.eligible(g.pending)))
            g.pending = -1;
        return g;
    }
}

export const key='storm1936.map2';
export const serialize = game => JSON.stringify(game);
export const save = (store,game) => store.setItem(key,serialize(game));
export const load = (store,Game) => {const data=store.getItem(key);return data?readCampaign(data,Game):null};
export function readCampaign(data,Game) {
    const v = JSON.parse(data.replace(/^\uFEFF/, ''), (k, x) => {
        if (['__proto__', 'prototype', 'constructor'].includes(k) || /[<>"']/.test(k))
            throw Error();
        if (typeof x === 'number' && !Number.isFinite(x))
            throw Error();
        if (typeof x === 'string')
            return x.replaceAll('<', '&lt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
        return x;
    });
    if (!v || !majors.includes(v.player) || !Number.isSafeInteger(v.day) || v.day < 0 || !v.nations?.[v.player] ||
        !v.owners || Array.isArray(v.owners) || !regions.some(r => Object.prototype.hasOwnProperty.call(v.owners, r.id)) ||
        Object.values(v.owners).some(i => typeof i !== 'string' || !ids.includes(i)) ||
        Object.keys(v).some(k => typeof Game.prototype[k] === 'function'))
        throw Error();
    const next = Game.restore(v);
    next.date();
    next.production(next.player);
    return next;
}
