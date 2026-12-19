import {historyDay,strictFocus,historicalAssault,historicalOrders} from './historyAI.js';
import { WarCommand } from './warCommand.js';
import { init, ids } from './state.js';
import { factoryNames, coreTargets, equipmentCost, officers } from '../data/command.js';
import { localGovernments, blocs, countries, names, majors } from '../data/countries.js';
import { strategies, commodities } from '../data/strategies.js';
import { terrainTable, profile, provinceIndex, routes, regions, links } from '../data/mapData.js';
import { operations, triggers, campaigns, doctrines } from '../data/doctrines.js';
import { alternatives, mandates } from '../data/alternatives.js';
import {
    modifierDefs, policies, agencies, missions, duration, civic,
    economies, drafts, ports, sectors, seaIndex, special,
    theatre, commentary, liberation, history
} from '../data/dispatches.js';
import { tree, chinaPaths } from '../data/focuses.js';
import { events, bridgeCrisis, bridgeAccord } from '../data/events.js';
import { science, staff, publicWorks } from '../data/development.js';

export {ids};
const pair = (a, b) => [a, b].sort().join(':');
const clamp = (v, l = 0) => Math.max(l, Math.min(v, 100));
const homeStats = Object.fromEntries(ids.map(i => {
    const land = regions.filter(r => r.owner === i);
    return [i, { people: land.reduce((a, r) => a + r.resources.people, 0) || 1, industry: land.reduce((a, r) => a + r.industry, 0) || 1 }];
}));
const temperaments = [
    { name: '擴張主義', output: 1.06, pp: .90, will: -10 },
    { name: '孤立主義', output: .96, pp: 1.12, will: -20 },
    { name: '機會主義', output: 1.04, pp: .94, will: 0 },
    { name: '勢力均衡', output: .98, pp: 1.08, will: 5 },
    { name: '復興主義', output: 1.05, pp: .93, will: -5 },
    { name: '理想主義', output: .97, pp: 1.10, will: 15 }
];
const easternGoal = ['fe', 'yakut', 'baikal'];
const siberia = [...easternGoal, 'swest', 'scentral'];
const manchuria = ['man', 'jl', 'hl'];
export const climateStudies = [
    ['冬季裝備研發', '寒冬與嚴寒懲罰減免 40%'],
    ['極地後勤體系', '需冬季裝備，再減免 25%'],
    ['山地部隊訓練', '山地叢林局部進攻強度 +20%'],
    ['叢林適應訓練', '雨季及季風區山地攻擊損失減免 40%'],
    ['沙漠後勤體系', '酷暑懲罰減免 50%'],
    ['工兵與道路建設', '泥濘懲罰減免 50%'],
    ['城市作戰訓練', '都市局部進攻強度 +15%'],
    ['冬季燃料改良', '有寒冬陸戰前線時全國油耗 −15%']
];
export const preparations = [
    ['冬季物資儲備', '寒冬減免 +25%'], ['雨季補給準備', '雨季減免 +35%'],
    ['高寒地區適應訓練', '嚴寒減免 +25%'], ['遠征後勤準備', '遠距損失減少 35%'], ['戰區鐵路擴建', '調度損失減少 40%']
];
export class Game extends WarCommand {
    trained(i, k) { return !!this.learned[i]?.includes(k); }
    ready(i, k) { return (this.readyUntil[i + ':' + k] || 0) > this.day; }
    equip(k, prep = false, i = this.player) {
        const c = this.nations[i], cost = prep ? 30 : 45;
        if (!Number.isInteger(k) || !(prep ? preparations : climateStudies)[k] || c.pp < cost || !this.active(i))
            return false;
        if (prep) {
            if (this.ready(i, k) || c.stock < 10)
                return false;
            c.stock -= 10;
            this.readyUntil[i + ':' + k] = this.day + 90;
        }
        else {
            if (this.studyQueue[i] || this.trained(i, k) || k === 1 && !this.trained(i, 0))
                return false;
            this.studyQueue[i] = { k, end: this.day + 45 };
        }
        c.pp -= cost;
        if (i === this.player)
            this.record('事件', (prep ? '啟動' : '開始研究') + (prep ? preparations : climateStudies)[k][0], prep ? '90 天有效' : '45 天後完成', '', true);
        return true;
    }
    climateDay() {
        for (const [i, q] of Object.entries(this.studyQueue))
            if (q.end <= this.day) {
                ;
                (this.learned[i] ??= []).push(q.k);
                delete this.studyQueue[i];
                if (i === this.player)
                    this.record('事件', '研究完成 · ' + climateStudies[q.k][0], climateStudies[q.k][1], '', true);
            }
        const a = this.player, areas = new Set();
        if (this.foes(a).length)
            for (const r of this.land(a))
                for (const n of r.neighbors)
                    if (this.war(a, this.owners[n])) {
                        areas.add(n);
                        areas.add(r.id);
                    }
        if (a === 'jp' && (this.has(a, 'north') || [this.nations.jp.focus, this.nations.jp.second].includes('north')))
            areas.add('fe');
        if (this.war('jp', 'su') && a === 'jp' && this.has(a, 'north') && this.eastTerms().held === 90)
            this.record('外交', '遠東三區守滿 90 天', '可在國策路線檢視蘇方意願並提案。', 'fe', true);
        if (!areas.size || !this.date(30).endsWith('-01'))
            return;
        const warnings = new Map();
        for (const id of areas) {
            const later = this.season(id, a, 30);
            if (later.factor < this.season(id, a, 29).factor)
                warnings.set(later.weather, id);
        }
        for (const [w, id] of warnings)
            this.record('事件', '30 天後進入' + w, provinceIndex[id].name + ' · 可至內政與軍事進行準備', id, true);
    }
    coldLine(i) {
        if (!this.trained(i, 7) || !this.foes(i).length)
            return false;
        return this.land(i).some(r => r.neighbors.some(n => this.war(i, this.owners[n]) && !routes.some(l => l.includes(n) && l.includes(r.id)) && (this.season(r.id, i).cold || this.season(n, i).cold)));
    }
    logisticsFactor(i, id, enemy) {
        const r = provinceIndex[id], capital = regions.find(x => x.owner === i && x.capital) ?? this.land(i)[0];
        if (!capital)
            return 1;
        const dx = Math.abs(r.x - capital.x), distance = Math.hypot(Math.min(dx, 3600 - dx) * .7, r.y - capital.y) / 10;
        const far = Math.min(.22, Math.max(0, distance - 16) * .004);
        const elapsed = this.day - (this.since[pair(i, enemy)] ?? this.day);
        const mobilizing = Math.min(.14, far) * Math.max(0, 1 - elapsed / 56);
        const rail = i === 'jp' && siberia.includes(id) && this.has(i, 'railEast');
        return 1 - (far * (this.ready(i, 3) ? .65 : 1) + mobilizing) * (rail ? .5 : 1) * (this.ready(i, 4) ? .6 : 1) * Math.max(.5, 1 - this.nations[i].office.tech[3] * .05);
    }
    eastTerms() {
        const missing = easternGoal.filter(id => this.owners[id] !== 'jp');
        const held = missing.length ? 0 : Math.max(0, this.day - Math.max(this.since['jp:su'] ?? this.day, ...easternGoal.map(id => this.entered[id] ?? this.day)));
        const cause = !this.war('jp', 'su') ? '未與蘇聯交戰' : !this.has('jp', 'north') ? '須完成北進論' : missing.length ? '尚缺 ' + missing.map(id => provinceIndex[id].name).join('、') : held < 90 ? '已連續控制 ' + held + '／90 天' : this.eastRetry > this.day ? '再次談判剩 ' + (this.eastRetry - this.day) + ' 天' : '';
        const europe = this.foes('su').some(j => j !== 'jp' && this.land(j).some(r => r.t === 0));
        const fatigue = Math.round(this.nations.su.office.fatigue * .4);
        const strength = Math.max(-30, Math.min(20, Math.round((this.power('jp') / Math.max(1, this.power('su')) - 1) * 40)));
        const time = Math.min(45, Math.floor(Math.max(0, held - 90) / 7) * 3);
        const score = 5 + (europe ? 25 : 0) + fatigue + strength + time;
        return { cause, score, held, detail: '基礎 5 ／ 歐洲戰事 ' + (europe ? 25 : 0) + ' ／ 蘇方疲勞 ' + fatigue + ' ／ 軍力差 ' + strength + ' ／ 持續控制 ' + time };
    }
    negotiateEast() {
        if (this.player !== 'jp')
            return false;
        const { cause, score, detail } = this.eastTerms();
        if (cause)
            return false;
        if (score < 0) {
            this.eastRetry = this.day + 30;
            this.record('外交', '蘇聯拒絕遠東協定', detail + '，30 天後可再提。', 'fe', true);
            return false;
        }
        this.peace('jp', 'su');
        this.cease['jp:su'] = this.day + 365;
        this.eastAccord = true;
        for (const id of easternGoal)
            this.liberated[id] = 'jp';
        this.record('外交', '遠東停戰協定生效', '蘇聯承認三區移交日本，其餘維持現狀，雙方停戰 365 天。遠東新秩序可將三區整合為核心。', 'fe', true);
        this.updateModifiers();
        return true;
    }
    character(i) {
        const kind = { de: 0, jp: 0, us: 1, it: 2, uk: 3, fr: 3, cn: 4, su: 5 };
        return temperaments[kind[i] ?? (ids.indexOf(i) % 6)];
    }
    federalOffer(j) {
        const i = this.player, c = this.nations[i], left = (this.federalWait[j] || 0) - this.day;
        const why = i === j || !this.active(j) || !this.active(i) ? '政府不存在' :
            !this.friendly(i, j) ? '須先加入同一陣營' : this.boss(j) && ids.some(x => x !== i && x !== j && this.active(x) && this.friendly(i, x)) ? '對方領導多國陣營' :
                this.foes(i).length || this.foes(j).length ? '雙方須處於和平' : this.rel(i, j) < 65 ? '雙邊好感須達 65' :
                    Math.min(this.stability(i), this.stability(j)) < 40 ? '雙方穩定度須達 40%' :
                        this.corps.some(q => [q.from, q.to].some(x => x === i || x === j)) ? '先召回雙方遠征軍' :
                            this.vote || this.dualPending || this.integration ? '請先完成現有整合或表決' :
                                left > 0 ? '再等 ' + left + ' 天' : c.pp < 100 ? '需要 100 政治點' : '';
        const score = Math.round(this.rel(i, j) - 80 + this.character(j).will + (this.total(i) >= this.total(j) ? 10 : -10) + (countries[i][2] === countries[j][2] ? 10 : 0));
        return { why, score };
    }
    federate(j) {
        const { why, score } = this.federalOffer(j);
        if (why)
            return false;
        const i = this.player, c = this.nations[i], d = this.nations[j], title = this.title(i) + '與' + this.title(j);
        this.federalWait[j] = this.day + 180;
        if (score < 0) {
            c.pp -= 25;
            this.record('外交', title + '合併未通過', '意願 ' + score + '，花費 25 政治點，180 天後可再提。', '', true);
            return false;
        }
        c.pp -= 100;
        const areas = this.land(j);
        if (this.boss(j))
            this.leaders[d.bloc] = i;
        this.members[i] = [...new Set([...(this.members[i] || []), j, ...(this.members[j] || [])])];
        delete this.members[j];
        for (const r of areas) {
            if (this.core(r.id) === j) {
                this.cores[r.id] = i;
                this.liberated[r.id] = j;
            }
            this.transfer(r.id, i, '聯邦合併');
        }
        for (const k of ['army', 'tanks', 'air', 'navy', 'reserve', 'stock', 'casualties']) {
            c[k] += d[k];
            d[k] = 0;
        }
        d.bloc = 0;
        d.focus = d.second = '';
        d.slots = [null, null];
        this.population(i);
        this.updateModifiers();
        this.record('外交', title + '組成聯邦', '整合 ' + areas.length + ' 區與四軍，原佔領區維持非核心。', '', true);
        return true;
    }
    claimant(id) {
        const i = this.owners[id], core = this.core(id), r = provinceIndex[id];
        if (!r)
            return '';
        if (core !== i)
            return core;
        if (this.liberated[id])
            return this.liberated[id] === i ? '' : this.liberated[id];
        if (r.owner !== i)
            return r.owner;
        return localGovernments[id] || '';
    }
    groups(i) {
        const result = {};
        for (const r of this.land(i)) {
            const j = this.claimant(r.id);
            if (j && j !== i)
                (result[j] ??= []).push(r.id);
        }
        return result;
    }
    releaseLand(i, j, revolt = false) {
        const areas = this.groups(i)[j], fresh = !this.active(j);
        if (!areas || areas.length >= this.land(i).length || (!revolt && this.war(i, j)))
            return false;
        if (fresh) {
            const prev = this.nations[j], d = init(j);
            d.bloc = 0;
            d.army = Math.min(8, 2 * areas.length);
            d.air = d.navy = d.tanks = 0;
            d.civ = prev.civ;
            d.mil = prev.mil;
            d.pool = prev.pool;
            d.customName = prev.customName;
            this.nations[j] = d;
            delete this.treatyHomes[j];
            this.defeated = this.defeated.filter(x => x !== j);
            this.cease[pair(i, j)] = this.day + 180;
        }
        for (const id of areas) {
            this.cores[id] = j;
            this.liberated[id] = j;
            this.transfer(id, j, revolt ? '獨立運動' : '和平移交');
        }
        if (this.members[i])
            this.members[i] = this.members[i].filter(x => x !== j);
        delete this.movements[i + ':' + j];
        this.change(i, j, revolt ? -35 : 25);
        this.record('外交', this.title(j) + (fresh ? '宣布獨立' : '收回領土'), this.title(i) + '移交 ' + areas.map(id => provinceIndex[id].name).join('、') + (fresh ? '，停戰 180 天' : ''), areas[0], true);
        this.checkUnion();
        this.capitulate(i);
        this.updateModifiers();
        return true;
    }
    movementMonth() {
        const keep = {};
        let released = '';
        for (const i of ids) {
            if (!this.active(i))
                continue;
            const st = this.stability(i), groups = this.groups(i);
            for (const [j, areas] of Object.entries(groups)) {
                const key = i + ':' + j, old = this.movements[key] || 0;
                const v = clamp(old + (st < 10 ? 35 : st < 20 ? 24 : st < 30 ? 14 : -12));
                if (v >= 100 && released !== i && this.releaseLand(i, j, true)) {
                    released = i;
                    continue;
                }
                if (v)
                    keep[key] = v;
                if (old < 60 && v >= 60)
                    this.record('外交', this.title(i) + '境內獨立運動升溫', this.title(j) + ' · ' + v + '% ，穩定度回到 30% 可逐月降溫。', areas[0], true);
            }
        }
        this.movements = keep;
    }
    canSponsor(j, b) {
        const i = this.player;
        return i !== j && !!this.groups(j)[b] && this.groups(j)[b].length < this.land(j).length && this.buff(i, j, 2) && this.nations[i].pp >= 30 && !(this.sponsored[j] > this.day);
    }
    sponsor(j, b) {
        if (!this.canSponsor(j, b))
            return false;
        const i = this.player, k = j + ':' + b;
        this.nations[i].pp -= 30;
        this.sponsored[j] = this.day + 120;
        this.change(i, j, -15);
        this.movements[k] = clamp((this.movements[k] || 0) + 45);
        this.record('情報', '支援' + this.title(b) + '地方運動', '進度 ' + this.movements[k] + '% · 與' + this.title(j) + '關係 −15', '', true);
        if (this.movements[k] >= 100)
            this.releaseLand(j, b, true);
        return true;
    }
    withdrawTargets(id) {
        const i = this.player;
        if (this.owners[id] !== i || this.land(i).length < 2)
            return [];
        return [...new Set(provinceIndex[id].neighbors.filter(n => !routes.some(l => l.includes(id) && l.includes(n))).map(n => this.owners[n]).filter(j => this.war(i, j)))];
    }
    withdraw(id, j) {
        if (!this.withdrawTargets(id).includes(j))
            return false;
        this.capture(id, j);
        this.record('戰報', this.title(this.player) + '撤離' + provinceIndex[id].name, this.title(j) + '接管，已重新核算領土與投降進度。', id, true);
        return true;
    }
    extraction(i) { return 1 + this.nations[i].done.filter(k => ['ii', 'iii'].includes(k) || k.startsWith('long0') || k.startsWith('long1')).length * .03; }
    delegateNews() {
        const player = this.player;
        if (this.vote && !['uk', 'fr'].includes(player)) {
            for (let n = 0; n < 2 && this.vote && this.union === 'vote'; n++)
                this.consent(this.strict ? this.vote==='uk' : Math.random()<.65);
        }
        else if (this.vote && this.vote !== player)
            this.consent(!this.strict||this.vote==='uk');
        if (this.revolt && ![this.revolt, 'su'].includes(player))
            this.agitation(!this.strict&&Math.random()<.5);
        if (this.pending < 0)
            return;
        const parties = ['de uk fr', 'jp cn', 'de uk fr cz it', 'de pl uk fr', 'us uk', 'jp us', 'cn jp', 'cn', 'de cz', 'uk fr', 'de su', 'uk de', 'fr de', 'fr', 'de su', 'su de', 'su de', 'su', 'uk de', 'cn uk', 'us', 'jp', 'jp', 'su de'];
        const event = events[this.pending];
        if (event && !(event.parties ?? parties[this.pending])?.split(' ').includes(player)) {
            const choice = this.strict ? 0 : Math.floor(Math.random() * event.choices.length);
            this.resolve(choice);
        }
    }
    canLend(i, j) {
        const c = this.nations[i];
        return i !== j && this.active(i) && this.active(j) && this.friendly(i, j) && c.army - c.tanks >= 10 && this.stability(i) >= 30 && !this.corps.some(q => q.from === i || q.to === i || q.to === j || q.from === j);
    }
    lend(i, j) {
        if (!this.canLend(i, j))
            return false;
        const from = this.nations[i], to = this.nations[j];
        from.army -= 5;
        to.army += 5;
        from.deployed += 3;
        to.deployed -= 3;
        this.corps.push({ from: i, to: j, until: this.day + 120 });
        this.population(i);
        this.population(j);
        this.record('外交', this.title(i) + '支援' + this.title(j), '遠征軍 5 師，120 天後歸建', '', true);
        return true;
    }
    recall() {
        this.corps = this.corps.filter(q => {
            if (q.until > this.day && this.friendly(q.from, q.to) && this.active(q.from) && this.active(q.to))
                return true;
            const c = this.nations[q.to], d = this.nations[q.from], n = Math.max(0, Math.min(5, c.army - c.tanks));
            c.army -= n;
            d.army += n;
            c.deployed += 3;
            d.deployed -= 3;
            this.population(q.to);
            this.population(q.from);
            this.record('外交', '遠征軍歸建', this.title(q.from) + '回收 ' + n.toFixed(1) + ' 師', '', true);
            return false;
        });
    }
    askSupport() {
        if (!this.nations[this.player].bloc || this.day < this.nextRequest || this.supportAsk)
            return;
        const j = ids.find(j => this.canLend(this.player, j) && this.foes(j).length && (this.surrender(j) > 10 || this.foes(j).some(k => this.power(k) > this.power(j))));
        if (j) {
            this.supportAsk = j;
            this.nextRequest = this.day + 180;
            this.record('外交', this.title(j) + '請求遠征軍', '可在外交與情報中回覆，30 天後到期', '', true);
        }
    }
    exitBloc() {
        const i = this.player, c = this.nations[i], b = c.bloc;
        if (!b || c.pp < 50)
            return false;
        if (this.boss(i)) {
            const next = ids.find(j => j !== i && this.friendly(i, j) && this.active(j));
            if (next)
                this.leaders[b] = next;
            else
                delete this.leaders[b];
            delete this.joint[b];
        }
        if(this.foes(i).some(j=>ids.some(x=>x!==i&&this.friendly(x,i)&&this.war(x,j))))
            this.reputation(i,-12,'共同作戰期間退出陣營');
        c.pp -= 50;
        c.bloc = 0;
        this.corridor = null;
        this.supportAsk = '';
        this.recall();
        this.record('外交', this.title(i) + '退出陣營', '現有戰爭仍持續', '', true);
        return true;
    }
    canTransit(via) {
        const a = this.player;
        return via !== a && this.active(via) && this.active(a) && !this.war(a, via) && this.stability(via) >= 30 &&
            (this.friendly(a, via) || this.accessUntil[via] > this.day);
    }
    passage(via) {
        const i = this.player;
        if (!this.canTransit(via))
            return [];
        return regions.filter(r => this.war(i, this.owners[r.id]) && this.war(via, this.owners[r.id]) && r.neighbors.some(h => this.owners[h] === via && !routes.some(l => l.includes(r.id) && l.includes(h))));
    }
    transitDay() {
        const t = this.corridor;
        if (!t)
            return;
        const i = this.player, j = this.owners[t.dest], c = this.nations[i];
        if (!this.passage(t.via).some(r => r.id === t.dest)) {
            this.corridor = null;
            this.record('外交', '借道作戰終止', '通行權失效、盟友動盪或共同戰線已消失', t.dest, true);
            return;
        }
        if (c.stock < 5 || c.army < 5 || this.production(i).thin)
            return;
        c.stock -= 5;
        t.progress += Math.max(0, Math.min(15, 10 * this.power(i) / Math.max(1, this.power(j)) - 3));
        if (t.progress >= 100) {
            this.corridor = null;
            this.capture(t.dest, i);
        }
    }
    strategy(key) {
        const active = this.directives[key];
        return active?.end > this.day ? strategies[active.id] : undefined;
    }
    policiesAt(i, enemy = false) {
        return Object.keys(this.directives).filter(key => key.split('_')[enemy ? 1 : 0] === i).map(key => this.strategy(key)).filter((x) => !!x);
    }
    planReason(i, key, id) {
        const d = strategies[id], c = this.nations[i];
        if (!d || d.country && d.country !== i || key.split('_')[0] !== i)
            return '無權使用';
        if (this.strategy(key))
            return '本線已有方針';
        if (this.restUntil[key] > this.day)
            return '重整中';
        if (this.planCooldown[i + ':' + id] > this.day)
            return '冷卻 ' + (this.planCooldown[i + ':' + id] - this.day) + ' 天';
        if (id === 'winter' && ![11, 12, 1, 2].includes(+this.date().slice(5, 7)))
            return '限 11 月至 2 月';
        if (id === 'rear' && this.owners.scch !== i)
            return '須控制西南';
        if (id === 'southSea' && this.owners.is !== i)
            return '須控制南洋群島';
        if (c.pp < d.cost)
            return '政治點不足';
        return '';
    }
    startStrategy(i, key, id) {
        if (!this.deployments(i).some(f => f.key === key) || this.planReason(i, key, id))
            return false;
        const d = strategies[id];
        this.nations[i].pp -= d.cost;
        if (d.stability)
            this.grant(i, { st: d.stability });
        this.directives[key] = { id, end: this.day + d.days };
        this.planCooldown[i + ':' + id] = this.day + d.days + d.cool;
        this.population(i);
        this.record('戰報', this.title(i) + '啟動「' + d.name + '」', '對' + this.title(key.split('_')[1]) + ' · ' + d.days + ' 天');
        return true;
    }
    stopStrategy(key, cancel = false) {
        const a = this.directives[key];
        if (!a)
            return;
        const i = key.split('_')[0], d = strategies[a.id];
        delete this.directives[key];
        this.planCooldown[i + ':' + a.id] = this.day + d.cool;
        const rest = Math.max(cancel ? 14 : 0, d.fatigue || 0);
        if (rest)
            this.restUntil[key] = this.day + rest;
        this.population(i);
        if (i === this.player)
            this.note(d.name + (cancel ? '提前取消' : '結束') + (rest ? ' · 戰線重整 ' + rest + ' 天' : ''));
    }
    reviewStrategies() {
        for (const key of Object.keys(this.directives)) {
            const [i] = key.split('_');
            if (!this.strategy(key) || !this.deployments(i).some(f => f.key === key))
                this.stopStrategy(key);
        }
    }
    // 國家效果以當前戰線計入一次。跨線壓力不按邊界省份數重複計費。
    economicOrders(i) {
        const own = this.policiesAt(i), enemy = this.policiesAt(i, true);
        const sum = (list, k) => list.reduce((n, q) => n + Number(q[k] || 0), 0) / 100;
        return { fuel: Math.max(.5, 1 + sum(own, 'oil')), upkeep: 1 + sum(own, 'upkeep') + Math.min(.45, sum(enemy, 'enemyUpkeep')), factory: 1 + sum(own, 'output'), recovery: 1 + sum(own, 'refill'), need: 1 + Math.min(.5, sum(enemy, 'enemySupply')) };
    }
    tradeBlocked(i, j) { return this.underBoycott(i,j) || !!this.deniedTrade[pair(i, j)] || this.forcedSanction(i, j); }
    forcedSanction(i, j) { return !this.friendly(i, j) && (this.embargoUntil[i] > this.day || this.embargoUntil[j] > this.day); }
    sanction(j) {
        const i = this.player, k = pair(i, j);
        if (!this.active(j) || i === j || this.underBoycott(i,j) || this.forcedSanction(i, j))
            return;
        if (this.deniedTrade[k]) {
            delete this.deniedTrade[k];
            this.note('解除對' + this.title(j) + '的禁運');
            return;
        }
        if (this.nations[i].pp < 25)
            return;
        this.nations[i].pp -= 25;
        this.change(i, j, -15);
        this.deniedTrade[k] = true;
        this.sever(i, j);
        this.record('外交', '對' + this.title(j) + '實施禁運', '雙向貿易中止，關係 −15');
    }
    sever(i, j) {
        for (const [a, b] of [[i, j], [j, i]]) {
            const c = this.nations[a];
            c.contracts = c.contracts.filter(t => t.source !== b);
            this.syncTrade(a);
        }
    }
    sales(i) {
        return Object.keys(this.buyers).flatMap(j => this.nations[j].contracts.filter(t => t.source === i && t.end > this.day && !this.tradeBlocked(i, j) && !this.war(i, j) && this.rel(i, j) >= 0).map(t => ({ ...t, buyer: j })));
    }
    supplyLeft(i, k) {
        return Math.max(0, this.exportLimit(i, k) - this.sales(i).reduce((n, t) => n + (t.k === k ? t.qty : 0), 0));
    }
    delivery(i, k, qty) {
        const total = this.sales(i).reduce((n, t) => n + (t.k === k ? t.qty : 0), 0);
        return qty * Math.min(1, this.exportLimit(i, k) / Math.max(1, total));
    }
    expansion(i, j, p = this.production(i)) {
        const extra = [p.steelGap * .35, p.steelGap * .45 + p.chromeGap * .35, p.aluminumGap * .55, p.steelGap * .35 + p.chromeGap * .4][j];
        return Math.ceil([20, 55, 40, 60][j] * (1 + extra * this.ration(i, j)));
    }
    ration(i, j) {
        const priority = this.nations[i].priority;
        return !priority ? 1 : priority === j + 1 ? .5 : 1.15;
    }
    claimsFor(kind) {
        const a = this.player;
        if (kind === 'rome' && a !== 'it')
            return [];
        if (kind === 'heritage')
            return this.targets(a).filter(r => this.owners[r.id] === a && this.occupied(r.id) && this.day - (this.entered[r.id] ?? 0) >= 45 && !this.war(a, this.core(r.id)));
        return this.land(a).filter(r => this.occupied(r.id) && (kind === 'rome' ? this.roman !== a && 'it nor nap sf naf suez gr al libya ib cat syr pal'.split(' ').includes(r.id) : this.core(r.id) === kind && !this.war(a, kind) && this.day - (this.entered[r.id] ?? 0) >= 90));
    }
    targets(i) { return (coreTargets[i] || '').split(' ').map(id => provinceIndex[id]).filter(Boolean); }
    integrate(kind) {
        if (kind === 'rome' && this.player !== 'it')
            return false;
        const a = this.player, c = this.nations[a], rome = kind === 'rome', sites = this.claimsFor(kind).map(r => r.id);
        if (c.second || this.integration || !sites.length || c.pp < (rome ? 120 : 75) || this.stability(a) < 40 || !this.has(a, 'p'))
            return false;
        if (rome && !['it', 'nor', 'nap', 'gr', 'naf'].every(id => this.owners[id] === a))
            return false;
        c.pp -= rome ? 120 : 75;
        const duration = kind === 'heritage' && this.has(a, 'charter') ? 35 : 70;
        this.integration = { kind, sites, end: this.day + duration, duration };
        this.note(rome ? '開始重建羅馬帝國' : kind === 'heritage' ? '啟動歷史宣稱整合' : '推行統一國策 · ' + this.title(kind));
        return true;
    }
    finishIntegration() {
        const job = this.integration;
        if (!job || job.end > this.day)
            return;
        this.integration = null;
        const a = this.player, rome = job.kind === 'rome';
        if (rome && !['it', 'nor', 'nap', 'gr', 'naf'].every(id => this.owners[id] === a)) {
            this.note('羅馬統一中止 · 關鍵省份失守');
            return;
        }
        const sites = this.claimsFor(job.kind).filter(r => job.sites.includes(r.id) && this.day - (this.entered[r.id] ?? 0) >= 70);
        if (!sites.length) {
            this.note('統一中止 · 領土或外交條件已改變');
            return;
        }
        if (rome)
            this.roman = a;
        for (const r of sites) {
            this.cores[r.id] = a;
            delete this.occupations[r.id];
        }
        this.population(a);
        this.record('事件', rome ? '羅馬帝國重建' : '領土統一完成', sites.length + ' 省取得核心 · ' + sites.map(r => r.name).join('、'), sites[0].id, true);
    }
    legacy(i, k) {
        const p = this.scenario(i);
        return p && this.has(i, 'alt_' + p.key + '_legacy') && this.has(i, 'alt_' + p.key + '_' + k);
    }
    occupationStress(i) {
        return (this.legacy(i, 1) ? .5 : 1) * Math.min(1.2, this.land(i).reduce((v, r) => v + (this.occupied(r.id) ? [0, r.vp >= 10 ? .2 : 0, .6][this.policy(r.id)] : 0), 0));
    }
    stabilizer(i) {
        const st = this.stability(i);
        return st < 20 ? 1.5 : st < 40 ? .8 : st < 55 ? .35 : 0;
    }
    spoils(i, areas) {
        let civil = 0, military = 0;
        const totals = commodities.map(() => 0);
        for (const id of areas) {
            const [v, m] = this.areaFactories(id);
            civil += v;
            military += m;
            const rate = this.extraction(i) * this.rate(id) * (this.damage[id] > this.day ? .5 : 1);
            this.yields(id).forEach((value, k) => totals[k] += value * rate * (k === 0 && ports.some((l, h) => l.includes(id) && this.nations[i].lost[h] >= 2) ? .5 : 1));
        }
        return areas.length + ' 省、' + areas.reduce((n, id) => n + provinceIndex[id].vp, 0) + ' 勝利點。有效民廠 ' + civil.toFixed(1) + '、軍廠 ' + military.toFixed(1) + '。每日新增產能（已計徵用與損毀） ' + totals.map((v, k) => commodities[k] + ' ' + v.toFixed(1)).join('、') + '。';
    }
    rename(kind, name, short = '', shared = false) {
        const c = this.nations[this.player], b = c.bloc;
        name = name.trim();
        short = short.trim();
        if (![name, short].every(x => /^[\p{L}\p{N} ·—-]{0,20}$/u.test(x)) || short.length > 8)
            return false;
        const faction = kind === 'bloc';
        if (faction && !this.boss(this.player))
            return false;
        const old = faction ? this.faction(this.player) : this.title(this.player);
        if (faction) {
            this.customFactionName[b] = name;
            this.shared[b] = shared;
        }
        else {
            c.customName = name;
            c.shortName = name ? short : '';
        }
        const now = faction ? this.faction(this.player) : this.title(this.player);
        for (const e of this.archive) {
            e.title = e.title.replaceAll(old, now);
            e.body = e.body.replaceAll(old, now);
        }
        this.log = this.log.map(s => s.replaceAll(old, now));
        for (const e of this.flashes)
            e.text = e.text.replaceAll(old, now);
        this.record('政務', now + ' · 完成更名');
        return true;
    }
    boss(i) { return !!this.nations[i].bloc && (this.leaders[this.nations[i].bloc] === i || i === 'uk' && this.union === 'merged'); }
    free(id, warehouse = false) {
        if (!provinceIndex[id] || !this.nations[this.owners[id]])
            return 0;
        const built = this.built[id] || [];
        return (warehouse ? 2 : provinceIndex[id].slots) - (warehouse ? built.slice(3) : built.slice(0, 3)).reduce((a, b) => a + b, 0) - (this.nations[this.owners[id]].projects || []).filter(q => q?.site === id && (q.k >= 3) === warehouse).length;
    }
    site(i) { return this.land(i).find(r => this.free(r.id) > 0)?.id || ''; }
    addBuilding(id, k) {
        if (!factoryNames[k] || this.free(id, k >= 3) <= 0)
            return false;
        const i = this.owners[id], litres = this.volume(i), b = this.built[id] ??= factoryNames.map(() => 0);
        b[k] = (b[k] || 0) + 1;
        if (k === 4)
            this.setVolume(i, litres);
        return true;
    }
    areaFactories(id) {
        const r = provinceIndex[id], src = this.nations[r.owner], built = this.built[id] || [0, 0];
        let share = r.industry / homeStats[r.owner].industry;
        if (r.owner === 'su' && this.has('su', 'ural') && this.owners.ural === 'su')
            share = share * .5 + (id === 'ural' ? .5 : 0);
        return [src.civ, src.mil].map((n, k) => (n * share + (built[k] || 0)) * this.manBonus(id) * this.rate(id) * (this.damage[id] > this.day ? .5 : 1));
    }
    repair(id) {
        const i = this.player, c = this.nations[i];
        if (this.owners[id] !== i || !(this.damage[id] > this.day) || this.factories(i)[0] < 3 || c.debt > 0)
            return false;
        c.debt += 45;
        this.damage[id] = Math.max(this.day, this.damage[id] - 15);
        this.note(provinceIndex[id].name + '加速修復');
        return true;
    }
    jurisdiction(r) { return this.owners[r] + ':' + this.core(r); }
    policy(id) { return this.policiesByCountry[this.jurisdiction(id)]?.policy ?? 0; }
    policyChange(id, k) {
        const a = this.player, c = this.nations[a], all = id === 'all', cost = all ? 20 : 10;
        if (c.pp < cost || !policies[k] || !all && this.owners[id] !== a)
            return false;
        const keys = [...new Set(this.land(a).filter(r => this.occupied(r.id) && (all || this.core(id) === this.core(r.id)) && this.policy(r.id) !== k).map(r => this.jurisdiction(r.id)))];
        if (!keys.length || keys.some(key => this.policiesByCountry[key]?.next > this.day))
            return false;
        for (const key of keys)
            this.policiesByCountry[key] = { policy: k, next: this.day + 30 };
        c.pp -= cost;
        this.population(a);
        this.note((all ? '全部佔領區' : this.title(this.core(id))) + ' · ' + policies[k]);
        return true;
    }
    population(i) {
        const c = this.nations[i];
        let home = 0, occupied = 0;
        for (const r of this.land(i)) {
            const base = this.nations[r.owner].pool * r.resources.people / homeStats[r.owner].people;
            if (!this.occupied(r.id))
                home += base;
            else
                occupied += base * [.25, .18, .10][this.policy(r.id)];
        }
        c.tanks = Math.min(c.army, c.tanks);
        const active = (c.army - c.tanks) * .6 + c.tanks * .22 + c.air * .14 + c.navy * .24;
        const bonus = (this.has(i, 'incorporate') ? 10 : 0) + this.policiesAt(i).reduce((n, d) => n + (d.recruit || 0), 0);
        c.men = Math.max(0, home * ((c.draft ? 1.4 : 1) + bonus / 100) + occupied - c.casualties - active - c.deployed);
        return { home, occupied, active, bonus };
    }
    invitation(a, b) {
        const c = this.nations[a], d = this.nations[b], k = pair(a, b), rel = this.rel(a, b);
        const group = (i) => /民主|共和|議會/.test(countries[i][2]) ? 1 : /法西斯|軍國|國家社會/.test(countries[i][2]) ? 2 : /共產/.test(countries[i][2]) ? 3 : 0;
        const threat = ids.some(j => j !== a && j !== b && (this.claims[j + ':' + b] >= this.day || j === this.player && this.goals[b] != null) && this.power(j) > this.power(b) && this.land(b).some(r => r.neighbors.some(n => this.owners[n] === j)));
        const parts = { 外交信用: Math.round((this.credit(a)-60)*.5), 中立抗拒: -50, 好感: (rel - 35) * .8, 政體: countries[a][2] === countries[b][2] || group(a) && group(a) === group(b) ? 20 : group(a) && group(b) ? -35 : 0, 共同敵人: this.foes(a).some(j => this.war(b, j)) ? 40 : 0, 強鄰威脅: threat ? 25 : 0, 戰局劣勢: this.surrender(a) > 30 ? -30 : 0, 勝利點領先: this.total(a) >= Math.max(...ids.map(j => this.total(j))) ? 15 : 0, 滲透: this.buff(a, b, 2) ? 25 : 0 };
        const reason = b === 'cn' && !this.chinaAccepts(c.bloc) ? '中方已有其他外交承諾' : !this.boss(a) ? '須為陣營領袖' : d.bloc ? '已有陣營' : this.war(a, b) || this.foes(b).some(j => this.friendly(a, j)) ? '仍與陣營交戰' : this.cease[k] > this.day ? '停戰期未滿' : rel < 35 ? '關係不足 +35' : c.pp < 35 ? '需 35 政治點' : this.cooldown[k] > this.day ? '冷卻 ' + (this.cooldown[k] - this.day) + ' 天' : '';
        return { reason, score: Math.round(Object.values(parts).reduce((s, v) => s + v, 0) * 10) / 10, detail: Object.entries(parts).map(([n, v]) => n + ' ' + v.toFixed(1)).join(' ／ '), refusal: parts.戰局劣勢 ? '忌憚我方戰局劣勢' : parts.政體 < 0 ? '政體對立' : '堅持中立路線' };
    }
    coordinate(op, b) {
        const a = this.player, c = this.nations[a], bloc = c.bloc;
        const allies = ids.filter(j => j !== a && this.active(j) && this.friendly(a, j));
        if (!allies.length)
            return false;
        if (op === 'expedition') {
            const j = [b, ...allies].find(j => allies.includes(j) && this.canLend(j, a));
            if (!j || this.expedition[bloc] > this.day)
                return false;
            this.expedition[bloc] = this.day + 120;
            return this.lend(j, a);
        }
        if (!this.boss(a))
            return false;
        if (!this.war(a, b))
            return false;
        if (op === 'joint')
            this.joint[bloc] = b;
        for (const j of allies) {
            const k = pair(j, b), bound = this.federal.includes(bloc);
            const why = !bound && !this.war(j, b) ? this.stability(j) < 30 ? '穩定度不足' : this.cease[k] > this.day || this.pacts[k] > this.day ? '條約仍有效' : '' : '';
            if (!why) {
                if (bound) {
                    delete this.cease[k];
                    delete this.pacts[k];
                }
                this.declare(j, b, false);
            }
            this.record('外交', this.title(j) + (why ? '婉拒參戰 · ' + why : this.war(j, b) ? '響應聯合行動 · ' + this.title(b) : '無法參戰'));
        }
        return true;
    }
    dualReason() {
        const c = this.nations.cn;
        if (!this.active('cn') || !this.active('jp'))
            return '一方已退出';
        if (c.bloc || ['h', 'tiger', 'joinAllies', 'joinAxis', 'joinComintern'].some(k => this.has('cn', k) || c.focus === k))
            return '中華民國已有陣營或外交承諾';
        if (![0, 2].includes(this.nations.jp.bloc))
            return '日本已改變陣營';
        return '';
    }
    answerDual(yes) {
        if (!this.dualPending)
            return;
        this.dualPending = false;
        if (this.dualReason()) {
            this.record('外交', '雙核心提案失效', this.dualReason());
            return;
        }
        if (this.war('jp', 'cn'))
            this.peace('jp', 'cn');
        if (yes) {
            const b = 6 + Object.keys(this.factions).length;
            this.factions[b] = '東亞雙核心共榮邦聯';
            this.leaders[b] = 'jp';
            this.federal.push(b);
            this.nations.cn.bloc = this.nations.jp.bloc = b;
            this.relations['cn:jp'] = 85;
            this.embargo = false;
            delete this.goals.cn;
            delete this.goals.jp;
            for (const r of ['nc', 'sd', 'ec'])
                if (this.owners[r] === 'jp')
                    this.capture(r, 'cn');
        }
        else {
            for (const j of this.foes('cn'))
                if (this.nations[j].bloc === 1)
                    this.peace('cn', j);
            this.nations.cn.bloc = 1;
            this.relations['cn:jp'] = -85;
            this.claims['jp:cn'] = this.day + 180;
            if (this.player === 'jp')
                this.goals.cn = this.day;
        }
        this.record('外交', yes ? '東亞雙核心共榮邦聯成立' : '中方拒絕，加入同盟國，日本取得宣戰理由');
    }
    bulletin(title, body) {
        this.record('戰報', title, body);
        this.bulletins.push(this.archive.length - 1);
    }
    activeOp(key, k, side = '') {
        const o = this.operations[key];
        return !!o && o.end > this.day && o.choice === k && (!side || o.side === side);
    }
    requestOp(key, i) {
        if (this.operations[key] || this.opQueue.includes(key) || !this.active(i))
            return;
        if (this.player === i)
            this.opQueue.push(key);
        else
            this.launch(key, key === 'lion' && (this.nations.de.control[1] < 60 || this.nations.de.control[5] < 60) ? 1 : 0, i);
    }
    launch(key, k, i = this.player) {
        const d = operations[key], c = this.nations[i];
        if (!d || this.operations[key] || i === this.player && this.opQueue[0] !== key)
            return false;
        if (!k && (c.pp < d[4] || c.fuel < d[5])) {
            if (i === this.player)
                return false;
            k = 1;
        }
        if (!k) {
            c.pp -= d[4];
            c.fuel -= d[5];
        }
        const failed = !k && key === 'lion' && (c.control[1] < 60 || c.control[5] < 60);
        this.operations[key] = { side: i, choice: k, end: this.day + d[3], failed };
        this.opQueue = this.opQueue.filter(x => x !== key);
        if (failed)
            c.navy *= .5;
        if (key === 'storm') {
            if (!k)
                this.declare('su', 'jp');
            else
                this.grant(i, { st: 5 });
        }
        if (key === 'torch' && k)
            c.navy += 3;
        if (key === 'final') {
            if (!k)
                this.grant(i, { st: -5 });
            else {
                for (const r of this.land(i))
                    if (this.occupied(r.id) && this.active(this.core(r.id)))
                        this.transfer(r.id, this.core(r.id), '停戰撤離');
                for (const j of this.foes(i)) {
                    this.peace(i, j);
                    this.cease[pair(i, j)] = this.day + 180;
                }
            }
        }
        if (i !== this.player)
            this.record('戰報', this.title(i) + ' · ' + d[0], String(d[k + 1]), '', true);
        else
            this.bulletin(this.title(i) + ' · ' + d[0], (failed ? '制海或制空不足，登陸受挫，艦隊折損一半。' : '') + d[k + 1]);
        if (key === 'olympic')
            this.requestOp('final', 'jp');
        return true;
    }
    operationCheck() {
        const o = this.owners, holds = (a, s) => s.split(' ').every(r => o[r] === a);
        if (this.war('de', 'uk') && o.nf === 'de' && (o.low === 'de' || o.no === 'de'))
            this.requestOp('lion', 'de');
        if (this.war('de', 'su') && holds('de', 'ua lt lv ee') && o.mo === 'su' && (o.by === 'de' || this.contested('mo')))
            this.requestOp('typhoon', 'de');
        if ((!this.strict||this.player==='su'||this.date()>='1945-08-09') && this.defeated.includes('de') && this.foes('jp').length && !this.friendly('su', 'jp') && !(this.cease['jp:su'] > this.day))
            this.requestOp('storm', 'su');
        const allies = ['us', 'uk', 'fr', 'cn'].filter(i => this.active(i)).sort((a, b) => Number(b === this.player) - Number(a === this.player));
        const lead = allies.find(i => (this.nations[i].bloc === 1 || ['us', 'uk'].includes(i)) && this.war(i, 'jp') && this.nations[i].control[3] >= 55 && [o.is, o.tw === i || this.friendly(i, o.tw) ? o.tw : o.ec].every(j => i === j || this.friendly(i, j)));
        if (lead)
            this.requestOp('olympic', lead);
        const land = allies.find(i => ['us', 'uk'].includes(i) && [o.naf,o.moroc,o.tunis,o.suez].some(j => this.nations[j].bloc === 2 && this.war(i, j)));
        if (land && this.foes('us').length && this.foes('uk').length)
            this.requestOp('torch', land);
        for (const [key, op] of Object.entries(this.operations)) {
            if (!this.active(op.side) || !this.foes(op.side).length || key === 'lion' && !this.war('de', 'uk') || key === 'typhoon' && !this.war('de', 'su') || ['olympic', 'storm'].includes(key) && !this.war(op.side, 'jp'))
                op.end = Math.min(this.day, op.end);
            if (key === 'olympic' && this.activeOp(key, 0))
                this.grant(op.side, { ws: -2 });
        }
    }
    opPush(u, v, r, x) {
        if (this.activeOp('lion', 0, u) && v === 'uk' && ['brit', 'wal', 'scot'].includes(r))
            x += this.operations.lion.failed ? -10 : 16;
        if (this.activeOp('typhoon', 0, u) && r === 'mo')
            x += 18;
        if (this.activeOp('typhoon', 1, u) && v === 'su')
            return 0;
        if (this.activeOp('typhoon', 1, v) && u === 'su')
            x *= .5;
        if (this.activeOp('storm', 0, u) && ['man', 'jl', 'hl'].includes(r))
            x += 18;
        if (this.activeOp('torch', 0, u) && ['naf','suez','moroc','tunis'].includes(r))
            x += 16;
        if (v === 'jp' && this.core(r) === 'jp') {
            if (this.activeOp('olympic', 0, u))
                x += 20;
            if (this.activeOp('final', 0))
                x *= .55;
        }
        return Math.max(0, x);
    }
    monthsLeft(i) { return i === 'uk' && this.union === 'merged' ? Math.max(0, this.federalDay + 180 - this.day) : 0; }
    efficiency(i) { return this.monthsLeft(i) > 0 ? .65 : 1; }
    lostParis() { return this.union === 'merged' && this.owners.nf !== 'uk'; }
    federationMonth() {
        if (this.union !== 'merged' || !this.active('uk'))
            return;
        const c = this.nations.uk;
        if (this.lostParis())
            this.grant('uk', { st: -.5 });
        const change = (this.lostParis() ? -3 : 4) + (c.st < 40 ? -4 : c.st >= 65 ? 2 : 0) + (c.office.fatigue > 60 ? -3 : 0);
        this.cohesion = clamp(this.cohesion + change);
        if (this.player !== 'uk' && this.cohesion < 45 && c.pp >= 75 && c.st >= 40)
            this.conference('uk');
        if (this.cohesion <= 25)
            this.record('外交', '英法聯邦面臨解體', '凝聚力 ' + this.cohesion + '，可在國政會議召開協商。', '', true);
        if (this.cohesion > 0)
            return;
        const territory = this.land('uk').filter(r => r.owner === 'fr');
        this.union = 'dissolved';
        const f = this.nations.fr;
        if (territory.length) {
            const foes = this.foes('uk'), share = Math.min(.42, territory.reduce((v, r) => v + r.industry, 0) / Math.max(1, c.base));
            for (const r of territory) {
                delete this.cores[r.id];
                this.transfer(r.id, 'fr', '法國恢復自治');
            }
            for (const k of ['army', 'men', 'reserve', 'navy', 'air', 'stock', 'tanks']) {
                const v = Math.floor(c[k] * share);
                f[k] = v;
                c[k] -= v;
            }
            f.bloc = c.bloc;
            f.st = 45;
            f.base = territory.reduce((v, r) => v + r.industry, 0);
            c.base = Math.max(1, c.base - f.base);
            for (const j of foes)
                this.declare('fr', j, false);
            if (this.formerFrance) {
                this.player = 'fr';
                this.goals = {};
            }
        }
        for (const r of regions)
            if (r.owner === 'fr' && this.cores[r.id] === 'uk')
                delete this.cores[r.id];
        this.record('外交', '英法聯邦解體', territory.length ? '法國恢復自治，按保有工業比例分配資源。' : '法國無剩餘轄區，聯邦政府解散。', '', true);
    }
    conference(i) {
        const c = this.nations[i];
        if (i !== 'uk' || this.union !== 'merged' || c.pp < 75 || c.office.accord > this.day || this.cohesion === 100)
            return false;
        c.pp -= 75;
        c.office.accord = this.day + 90;
        this.cohesion = clamp(this.cohesion + 18);
        this.note('英法協商 · 凝聚力 +18');
        return true;
    }
    transport(i, r, sea, z) {
        const c = this.nations[i], o = provinceIndex[r];
        const westernFront = i === 'uk' && this.union === 'merged' && ['fr', 'de', 'low', 'be', 'lu'].includes(o.owner) && o.t === 0 && r !== 'naf';
        const control = c.control[sea ? z : 1];
        if (!sea && !westernFront)
            return 1;
        const channel = sea && z === 1 && ['brit', 'nf', 'low'].includes(r);
        const portsHeld = ['nf', 'low'].filter(id => this.owners[id] === i).length;
        const support = channel && control >= 40 ? (r === 'brit' ? portsHeld * .075 : 0) + (c.control[5] >= 60 ? .10 : 0) : 0;
        const capacity = Math.min(1, .52 + c.navy / 150 + control * .003 + support);
        return Math.min(westernFront ? .84 : 1, capacity) * (control < 40 ? .72 : control >= 60 ? 1 : .9);
    }
    nextClass(i) {
        const c = this.nations[i];
        const coreVP = this.land(i).filter(r => this.core(r.id) === i).reduce((s, r) => s + r.vp, 0);
        const size = countries[i][7];
        return Math.max(0, Math.min(size * .4 - c.reserve, size * .004 * Math.min(1, coreVP / 55) * (c.draft ? 1.4 : 1)));
    }
    storage(i, land = this.land(i)) {
        const counts = [0, 0, 0, 0];
        for (const r of land) {
            const b = this.built[r.id];
            if (b)
                for (let j = 0; j < 4; j++)
                    counts[j] += b[j + 3] || 0;
        }
        const factor = this.has(i, 'storage') ? 1.25 : 1;
        return { counts, raw: (500 + 250 * counts[0]) * factor, fuel: Math.round((Math.max(180, Math.round(countries[i][6] * .41 * 36)) + 500 * counts[1]) * factor),
            stock: (500 + 300 * counts[2]) * factor, kits: (2 + counts[2]) * factor, shield: Math.min(.8, .4 * counts[3]) };
    }
    capacity(i) { return this.storage(i).fuel; }
    volume(i) { return this.nations[i].fuel * this.capacity(i) / 100; }
    setVolume(i, n) { this.nations[i].fuel = clamp(100 * n / this.capacity(i)); }
    storageLoss(i, rate, to = '', site = '', before = this.volume(i), shield = this.storage(i).shield) {
        const a = this.nations[i], b = to ? this.nations[to] : undefined, cap = this.storage(i), dest = b ? this.storage(to) : cap;
        const fraction = rate * (1 - shield), report = [];
        function move(name, n, max, other, limit) {
            const taken = n * fraction, kept = Math.min(max, n - taken), gain = b ? Math.min(taken, Math.max(0, limit - other)) : 0;
            if (n - kept > .001)
                report.push(name + ' −' + (n - kept).toFixed(1) + (b ? '／+' + gain.toFixed(1) : ''));
            return [kept, other + gain];
        }
        const [oil, loot] = move('燃料', before, cap.fuel, b ? this.volume(to) : 0, dest.fuel);
        this.setVolume(i, oil);
        if (b)
            this.setVolume(to, loot);
        const [stock, guns] = move('軍備', a.stock, cap.stock, b?.stock || 0, dest.stock);
        a.stock = stock;
        if (b)
            b.stock = guns;
        for (const group of ['reserves', 'kits']) {
            const key = group === 'kits' ? 'kits' : 'raw';
            a[group].forEach((n, k) => {
                const [left, gain] = move(key === 'raw' ? commodities[k + 1] : ['步兵', '裝甲', '空軍', '海軍'][k] + '批', n, cap[key], b?.[group][k] || 0, dest[key]);
                a[group][k] = left;
                if (b)
                    b[group][k] = gain;
            });
        }
        if (report.length)
            this.record('戰報', this.title(i) + (b ? '庫存損失 ／ ' + this.title(to) + '繳獲' : '遭戰略轟炸'), (site ? provinceIndex[site].name + ' · ' : '') + '地下防護 ' + Math.round(shield * 100) + '% · ' + report.join('、'), site, i === this.player || to === this.player);
    }
    manBonus(id) { return this.owners[id] === 'jp' && manchuria.includes(id) && this.has('jp', 'manDev') ? 1.2 : 1; }
    yields(id) {
        const r = provinceIndex[id].resources, n = this.built[id]?.[2] || 0;
        const bonus = this.owners[id] === 'jp' && this.has('jp', 'sibDev') && siberia.includes(id) ? 2 : 0;
        return [r.oil + 4 * n + bonus, r.steel + bonus, r.rubber + n, r.aluminum, r.tungsten, r.chrome].map(v => v * this.manBonus(id));
    }
    market(i, k) {
        const suppliers = new Set();
        for (const r of regions)
            if (this.yields(r.id)[k] > 0)
                suppliers.add(this.owners[r.id]);
        return [...suppliers].filter(j => !this.tradeBlocked(i, j) && i !== j && this.active(j) && !this.war(i, j) && this.rel(i, j) >= 0);
    }
    exportLimit(j, k) {
        return Math.floor(this.land(j).reduce((n, r) => n + this.yields(r.id)[k] * this.extraction(j) * this.rate(r.id) * (this.damage[r.id] > this.day ? .5 : 1) * (k === 0 && ports.some((l, h) => l.includes(r.id) && this.nations[j].lost[h] >= 2) ? .5 : 1), 0));
    }
    syncTrade(i) {
        const c = this.nations[i], t = c.contracts.find(t => !t.k);
        if (c.contracts.length)
            this.buyers[i] = true;
        else
            delete this.buyers[i];
        c.office.trade = t?.source || '';
        c.office.expires = t?.end || 0;
    }
    oilMarket(i) {
        return ids.filter(j => i !== j && this.active(j) && !this.war(i, j) && this.rel(i, j) >= 0 && this.land(j).some(r => r.resources.oil > 0));
    }
    techYear(i, k) { return 1936 + this.nations[i].office.tech[k] * 2; }
    techDays(i, k) { return 90 + this.nations[i].office.tech[k] * 15; }
    study(i, k) {
        const c = this.nations[i], o = c.office;
        if (!science[k] || o.research !== -1 || c.pp < 25 || o.tech[k] >= 7 || Number(this.date().slice(0, 4)) < this.techYear(i, k))
            return false;
        o.research = k;
        o.progress = 0;
        c.pp -= 25;
        return true;
    }
    cabinetCost(col) {
        return this.nations[this.player].office.staff[col] === -1 ? 0 : 45;
    }
    officeAction(op, arg) {
        const i = this.player, c = this.nations[i], o = c.office, k = Number(arg);
        let label = '';
        if (op === 'study')
            return this.study(i, k);
        if (op === 'accord')
            return this.conference(i);
        if (op === 'refill') {
            o.refill = !o.refill;
            label = o.refill ? '恢復自動補員' : '暫停自動補員';
        }
        if (op === 'release' && c.army >= 15 && this.day >= o.release) {
            c.tanks *= 1 - 10 / c.army;
            c.army -= 10;
            this.population(i);
            o.release = this.day + 90;
            label = '部分復員 · 陸軍 −10、人力 +5 萬';
        }
        if (op === 'appoint' && Number.isInteger(k) && k >= 0 && k < 9) {
            const col = Math.floor(k / 3), v = k % 3;
            const cost = this.cabinetCost(col);
            if (o.staff[col] === v || c.pp < cost)
                return false;
            o.staff[col] = v;
            c.pp -= cost;
            label = (cost ? '改任' : '任命') + staff[col][v + 1] + (cost ? ' · −45 政治點' : ' · 首次免費');
        }
        if (op === 'allocate' && [30, 40, 50, 60, 70].includes(k)) {
            o.allocation = k;
            label = '軍備分配 ' + k + '%';
        }
        if (op === 'trade')
            return this.sign(i, arg, 0, 6);
        if (op === 'works' && publicWorks[k] && o.works < 0 && c.pp >= 60 && this.production(i).available >= 5) {
            c.pp -= 60;
            o.works = k;
            o.due = this.day + 120;
            label = '開工 · ' + publicWorks[k];
        }
        if (op === 'priority' && sectors[k]) {
            const key = k < 5 ? 'seaFocus' : 'airFocus';
            o[key] = o[key] === k ? -1 : k;
            label = o[key] === -1 ? '恢復平均分配' : '優先支援 ' + sectors[k];
        }
        if (label)
            this.note(label);
        return !!label;
    }
    officeDay(i) {
        const c = this.nations[i], o = c.office, k = o.research;
        if (k >= 0) {
            o.progress += o.staff[1] === 1 ? 1.2 : 1;
            if (o.progress + .00001 >= this.techDays(i, k)) {
                o.tech[k]++;
                o.research = -1;
                o.progress = 0;
                if (i === this.player)
                    this.record('政務', '研究完成 · ' + science[k][0], science[k][1] + '，可選下一項。', '', true);
            }
        }
        if (c.contracts.length) {
            c.contracts = c.contracts.filter(t => {
                if (t.end > this.day && this.active(t.source) && !this.war(i,t.source) && this.rel(i,t.source)>=0)
                    return true;
                if(t.end===this.day&&t.fulfilled>=(t.kind==='aid'||t.kind==='transit'?89:90)){
                    this.reputation(i,2,'如期履行貿易協議');
                    this.reputation(t.source,2,'如期履行貿易協議');
                }
                if (i === this.player)
                    this.note('進口協議結束 · ' + this.title(t.source) + ' · ' + commodities[t.k]);
                return false;
            });
            this.syncTrade(i);
        }
        if (o.works >= 0 && this.day >= o.due) {
            if (o.works === 0)
                c.civ += 2;
            if (o.works === 1)
                o.energy += 2;
            if (o.works === 2) {
                o.fatigue = clamp(o.fatigue - 20);
                this.grant(i, { st: 4 });
            }
            this.note(this.title(i) + '完成' + publicWorks[o.works]);
            o.works = -1;
        }
    }
    officeMonth(i) {
        const c = this.nations[i], o = c.office;
        c.reserve += this.nextClass(i);
        const fronts = this.foes(i).length;
        o.fatigue = clamp(o.fatigue + (fronts ? 2 + Math.min(2, fronts - 1) : -6) - (o.staff[0] === 1 ? 2 : 0));
        if (o.fatigue >= 60)
            this.grant(i, { st: -.25, ws: -1 });
        if (i !== this.player && majors.includes(i) && o.research < 0) {
            for (const k of [0, 3, 2, 4, 5, 1].sort((a, b) => o.tech[a] - o.tech[b]))
                if (this.study(i, k))
                    break;
        }
    }
    sectorWeight(i, k) {
        const o = this.nations[i].office, target = k < 5 ? o.seaFocus : o.airFocus;
        return (k === 1 && this.has(i, 'alt_nord_law') ? 1.15 : 1) * (target < 0 ? 1 : target === k ? 1.4 : k < 5 ? .9 : .8) * (1 + o.tech[k < 5 ? 4 : 5] * .05) * (o.staff[2] === (k < 5 ? 1 : 2) ? 1.2 : 1);
    }
    chinaCrisis() {
        if (this.civilChoice || this.has('cn', 'incorporate') || !this.has('cn', 'rectify') || !this.war('cn', 'jp'))
            return;
        this.civilChoice = 'pending';
        if (this.player !== 'cn')
            this.resolveCivil(true);
    }
    resolveCivil(united) {
        if (this.civilChoice !== 'pending')
            return;
        this.civilChoice = united ? 'front' : 'first';
        this.grant('cn', united ? { st: 8, ws: 5 } : { pp: 45, ws: -6 });
        if (united)
            this.change('cn', 'su', 25);
        this.record('事件', united ? '抗日統一戰線' : '優先安內', united ? '穩定 +8、戰爭支持 +5、對蘇 +25，整訓延後 90 日' : '政治點 +45、戰爭支持 −6，維持整訓', '', true);
        if (united)
            this.deferStaff = this.day + 90;
    }
    tension(delta, reason) {
        const old = this.alert;
        this.alert = clamp(old + delta);
        if (old !== this.alert)
            this.alertLog.push({ date: this.date(), reason, delta: this.alert - old });
    }
    reaction(i) {
        const recent = (this.gains[i] || []).filter(day => day > this.day - 120);
        this.gains[i] = recent;
        if (this.embargoUntil[i] > this.day || recent.length < 4 && this.land(i).filter(r => this.occupied(r.id)).length < 8)
            return;
        this.embargoUntil[i] = this.day + 180;
        this.tension(8, this.title(i) + '引發反霸權制裁');
        for (const j of majors)
            if (j !== i && this.active(j) && !this.friendly(i, j)) {
                this.change(j, i, -20);
                this.grant(j, { ws: 10 });
            }
        this.record('事件', '反霸權制裁 · ' + this.title(i), '180 天內非盟國停止貿易。其他非友好大國戰爭支持 +10、關係 −20。', '', true);
    }

    title(i) { const c = this.nations[i]; if (c.customName)
        return c.customName; if (this.members[i]?.length)
        return names(i) + '聯邦'; if (this.roman === i)
        return '羅馬帝國'; if (this.shared[c.bloc] && this.federal.includes(c.bloc))
        return this.faction(i); return i === 'uk' && this.union === 'merged' ? '英法聯邦' : i === 'fr' && this.union === 'vichy' ? '維琪法國' : (this.identity(i)?.[0] ?? names(i)); }
    has(i, k) { return this.nations[i].done.includes(k); }
    blocked(i, f) { return [f.lock, ...f.locks ?? []].some(k => k && this.has(i, k) && !(i === 'cn' && this.legacyAid.includes(k))); }
    // 以假設完成的節點推算間接封鎖，保留仍有其他可行前置的分支。
    unavailable(i, f, after = '') {
        if (this.has(i, f.id) || f.id === after)
            return false;
        if (this.blocked(i, f) || after && (f.lock === after || f.locks?.includes(after)))
            return true;
        const lost = (k) => this.unavailable(i, tree(i).find(x => x.id === k), after);
        return f.needs.some(lost) || !!f.any?.every(lost);
    }
    exclusions(i, id) {
        return tree(i).filter(f => !this.unavailable(i, f) && this.unavailable(i, f, id));
    }
    chinaAccepts(bloc) {
        if (bloc && this.independentChina())
            return false;
        return !chinaPaths.some(p => p.bloc !== bloc && p.ids.some(id => this.has('cn', id) && !this.legacyAid.includes(id)));
    }
    independentChina() {
        return ['monroe', 'nonaligned', 'qing'].some(k => this.has('cn', 'alt_' + k));
    }
    concession() { return ['ec', 'zj', 'ah', 'sd', 'fj'].find(r => this.owners[r] === 'jp'); }
    scenario(i) {
        return alternatives[i]?.find(p => this.has(i, 'alt_' + p.key + '_law'));
    }
    identity(i) {
        return i === 'fr' && ['vichy', 'merged'].includes(this.union) || i === 'uk' && this.union === 'merged' ? undefined : this.scenario(i)?.identity;
    }
    partners(i, p) {
        return p.partners.filter(j => this.active(j) && !this.war(i, j) && this.rel(i, j) >= 40);
    }
    mandate(i) {
        const p = this.scenario(i);
        return p?.ends.find((_, k) => this.has(i, 'alt_' + p.key + '_' + k))?.[1];
    }
    alternateCondition(i, id) {
        const [, key, step] = id.split('_'), p = alternatives[i].find(q => q.key === key);
        if (i === 'fr' && (this.union === 'vichy' || this.union === 'merged'))
            return '須由獨立的法國政府推行';
        if (i === 'uk' && this.union === 'merged')
            return '英法已合併';
        if (['nonaligned', 'monroe', 'qing'].includes(key) && this.nations.cn.bloc && this.leaders[this.nations.cn.bloc] !== 'cn')
            return '須保持中立或領導自主陣營';
        if (!step && p.partners.filter(j => this.active(j)).length < p.minimum)
            return '仍在局的候選合作國不足';
        if (!step && this.nations[i].pp < 30)
            return '需 30 政治點';
        if (step !== 'law')
            return '';
        if (key === 'world' && this.date() < '1942')
            return '1942 年開放';
        if (key === 'imperial' && this.owners.india !== 'uk')
            return '須保有英屬印度';
        if (key === 'qing' && this.owners.nc !== 'cn')
            return '須控制河北';
        if (key === 'tsar' && this.owners.mo !== 'su')
            return '須控制莫斯科';
        if (i === 'fr' && this.owners.nf !== 'fr')
            return '須控制法國北部';
        if (key === 'taisho' && (!this.active('cn') || this.war('jp', 'cn')))
            return '須先與中華民國和平共處';
        if (key === 'pacificUnion' && this.war('jp', 'cn'))
            return '須先結束對華戰爭';
        const count = this.partners(i, p).length;
        if (count < p.minimum)
            return '合作國 ' + count + '／' + p.minimum + '，須關係達 40 且和平';
        return '';
    }
    enact(i, f) {
        const p = alternatives[i].find(q => q.key === f.scenario), step = f.id.split('_')[2];
        if (!step) {
            this.nations[i].pp -= 30;
            for (const j of p.partners)
                if (this.active(j) && !this.war(i, j))
                    this.change(i, j, 20);
            return;
        }
        if (step === 'forum' || step === 'legacy') {
            const peers = this.partners(i, p);
            if (step === 'forum') {
                for (const j of peers) {
                    this.change(i, j, 15);
                    this.pacts[pair(i, j)] = Math.max(this.pacts[pair(i, j)] || 0, this.day + 365);
                }
                if (!peers.length)
                    this.grant(i, { pp: 30, st: 3 });
                this.record('事件', p.title + '常設會議', peers.length ? peers.map(j => this.title(j)).join('、') + ' 關係 +15，互不侵犯至少一年' : '國內代表協商，政治點 +30、穩定 +3', '', true);
            }
            else {
                const works = this.has(i, 'alt_' + p.key + '_0');
                this.record('事件', p.title + '章程生效', works ? '聯合生產 · 軍備日產 +12%' : '地方自治 · 佔領穩定壓力減半', '', true);
            }
            return;
        }
        if (step !== 'law') {
            this.record('國策', p.title + ' · ' + f.title, mandates[p.ends[Number(step)][1]], '', true);
            return;
        }
        const peers = this.partners(i, p);
        const treaty = (j) => { const k = pair(i, j); this.pacts[k] = Math.max(this.pacts[k] || 0, this.day + 365); };
        for (const j of peers)
            treaty(j);
        switch (p.key) {
            case 'nanjing':
                this.grant('cn', { mil: 4, civ: 3 });
                this.change(i, 'jp', -35);
                break;
            case 'monroe':
                for (const j of ['uk', 'fr'])
                    this.change(i, j, -25);
                break;
            case 'taisho':
                treaty('cn');
                this.embargo = false;
                break;
            case 'pacificUnion':
                this.embargo = false;
                break;
            case 'dual':
                this.embargo = false;
                for (const r of ['nc', 'sd', 'ec'])
                    if (this.owners[r] === i)
                        this.capture(r, 'cn');
                this.grant('cn', { civ: 3 });
                this.grant(i, { civ: 3 });
                break;
            case 'atlantic':
                for (const j of ['uk', 'us'])
                    this.grant(j, { civ: 3 });
                break;
            case 'rhine':
                for (const j of ['fr', 'de'])
                    this.grant(j, { civ: 4 });
                break;
            case 'commune':
                this.change(i, 'su', -25);
                break;
            case 'redEurope':
                for (const j of peers)
                    this.change(i, j, 15);
                break;
            case 'free':
                for (const j of p.partners)
                    if (this.active(j) && !this.war(i, j))
                        this.change(i, j, 30);
                break;
        }
        this.record('事件', p.title + ' · ' + this.title(i), p.story + (peers.length ? '　協議簽署國：' + peers.map(j => this.title(j)).join('、') : ''), '', true);
    }
    condition(i, id) {
        if (['unifyStaff', 'incorporate', 'autarky'].includes(id) && this.deferStaff > this.day)
            return '統一戰線協商剩 ' + (this.deferStaff - this.day) + ' 天';
        if (id === 'rectify' && this.nations.cn.pp < 30)
            return '需要 30 政治點';
        if (i === 'cn' && this.has(i, 'rectify') && ['soviet', 'joinComintern'].includes(id))
            return '蘇聯已中斷合作';
        if (id === 'congress' && this.land(i).filter(r => this.occupied(r.id)).length < 8 && this.land(i).filter(r => r.owner !== i && this.core(r.id) === i).length < 5)
            return '需 8 個佔領省或 5 個新核心';
        if (id === 'railEast' && this.owners.fe !== 'jp')
            return '須控制遠東沿海';
        if (id === 'eastOrder' && (this.war('jp', 'su') || easternGoal.some(r => this.owners[r] !== 'jp')))
            return '須與蘇聯停戰且持有遠東三區';
        if (id === 'alt_dual')
            return this.dualReason() || (this.nations.jp.pp < 30 ? '需 30 政治點' : '');
        if (id === 'alt_dual_law' && !this.federal.includes(this.nations.jp.bloc))
            return '尚未合邦';
        if (id === 'peace' && this.foes(i).some(j => ['uk', 'fr', 'pl', 'su'].includes(j)))
            return '須先結束歐洲戰事';
        if (id === 'axis' && (![0, 3].includes(this.nations.su.bloc) || ![0, 2].includes(this.nations.de.bloc)))
            return '已有其他陣營承諾';
        const target = { invasion: 'cn', poland: 'pl', north: 'su' }[id];
        if (target && (!this.active(target) || this.friendly(i, target) || this.war(i, target) || this.cease[pair(i, target)] > this.day))
            return '目標已退出、同盟、交戰中或停戰中';
        if (id.startsWith('alt_'))
            return this.alternateCondition(i, id);
        const c = this.nations[i];
        if (i === 'cn') {
            const path = chinaPaths.find(p => p.ids.includes(id));
            if (path) {
                if (c.bloc && c.bloc !== path.bloc && !(path.bloc === 0 && c.bloc >= 6 && this.leaders[c.bloc] === i))
                    return '目前屬於' + this.faction(i) + '，與' + path.name + '路線不相容';
                if (path.partner && (!this.active(path.partner) || this.war(i, path.partner)))
                    return '須與仍在局的' + this.title(path.partner) + '維持和平';
                if (path.partner === 'us' && (this.has('us', 'fortress') || this.nations.us.focus === 'fortress'))
                    return '美洲堡壘政策限制對外援助';
                if (id === 'soviet' && this.friendly(i, 'jp'))
                    return '中日同盟期間不能聯蘇制日';
                if (id === 'normalize' && (!this.active('jp') || this.war(i, 'jp') || !this.friendly(i, 'jp')))
                    return '中日須同盟且未交戰';
                if (id.startsWith('join')) {
                    const leader = this.leaders[path.bloc];
                    if (!leader || !this.active(leader) || this.nations[leader].bloc !== path.bloc)
                        return '目標陣營已失去領袖';
                    if (this.foes(i).some(j => this.nations[j].bloc === path.bloc))
                        return '須先與目標陣營的交戰國議和';
                }
            }
        }
        if (i === 'de' && ['china', 'japan'].includes(id)) {
            const partner = id === 'china' ? 'cn' : 'jp';
            if (this.war(i, partner) || !this.active(partner))
                return '須與仍在局的' + this.title(partner) + '維持和平';
        }
        if (i === 'jp' && id === 'north' && this.friendly(i, 'su'))
            return '與蘇聯同盟期間不能北進';
        if (i === 'fr' && ['wall', 'extend', 'intervene'].includes(id) && (this.union === 'vichy' || this.union === 'merged' || this.owners.nf !== 'fr'))
            return '須由法國政府控制法國北部';
        if (i === 'uk' && id === 'appease' && this.war(i, 'de'))
            return '對德交戰期間無法綏靖';
        if (['union', 'proposal'].includes(id) && (!this.active('fr') || !this.active('uk') || !this.friendly('uk', 'fr')))
            return '英法須同屬一個陣營';
        if (i === 'us' && id === 'lease' && (!this.active('uk') || this.war(i, 'uk')))
            return '英國須仍在局且與美國和平';
        if (i === 'su' && id === 'export' && this.has('de', 'axis') && this.friendly(i, 'de'))
            return '歐亞同盟期間暫停輸出革命';
        if (i === 'fr' && this.union === 'vichy' && ['h', 'a', 'union'].includes(id))
            return '維琪政權已退出同盟';
        const gate = tree(i).find(f => f.id === id)?.year;
        if (gate && Number(this.date().slice(0, 4)) < gate)
            return gate + ' 年開放';
        if (i === 'uk' && ['proposal', 'empire'].includes(id) && !this.has(i, 'appease') && !this.has(i, 'rearm'))
            return '先完成綏靖或提早整軍';
        if (['proposal', 'union'].includes(id) && this.union)
            return '合併議題已結案';
        if (['axis', 'pact'].includes(id) && (!this.active('su') || this.war('de', 'su')))
            return '須與蘇聯和平共存';
        if (id === 'fortress' && this.aid)
            return '已通過租借援助';
        if (id === 'woo' && (!this.active('pl') || this.war('pl', 'de')))
            return '須與波蘭和平共存';
        if (id === 'west' && (!this.active('fr') || this.friendly('de', 'fr') || this.day < (this.cease['de:fr'] || 0)))
            return '須能與法國交戰';
        if (id === 'barb' && this.day < (this.cease['de:su'] || 0))
            return '仍在停戰協議期間';
        if (id === 'barb' && (this.friendly('de', 'su') || !this.active('su')))
            return '須有非盟國的蘇聯';
        if (id === 'sea') {
            if (this.war(i, 'uk') || this.war(i, 'us') || !this.active('uk') || !this.active('cn'))
                return '須與英美和平且中英仍在';
            if (!this.concession())
                return '須能歸還一個華東占領區';
        }
        if (id === 'ural' && !this.foes(i).length)
            return '須處於戰時';
        if (id === 'return') {
            const age = this.day - (this.since[pair('jp', 'cn')] ?? this.day);
            if (!this.war('cn', 'jp') || age < 180)
                return '對日抗戰滿 180 天（現 ' + age + '）';
            if (!['scch', 'yn', 'nw'].some(k => this.owners[k] === i))
                return '需守住川、滇或西北';
        }
        if (id === 'china' && !this.active('cn'))
            return '中華民國已退出';
        if (id === 'empire' && (this.owners.india !== 'uk' || !this.active('ca') || this.nations.ca.bloc === 5 || this.war('uk', 'ca')))
            return '須保有印度及可合作的加拿大';
        if (id === 'h' && i === 'us' && c.bloc === 5)
            return '美洲防禦限定';
        return '';
    }
    alarm(v) {
        this.tension(v, v === 32 ? '歐亞同盟成立' : '低地國戰役');
        for (const i of ids)
            if (this.nations[i].bloc === 1 || i === 'us')
                this.grant(i, { ws: v });
    }
    intervene(a, b) { return a !== 'us' || !this.has('us', 'fortress') || ['ca', 'mx', 'cb', 'caa'].includes(b); }
    effect(i, id) {
        const c = this.nations[i], n = this.nations;
        if (i === 'cn') {
            if (id === 'h') {
                this.change(i, 'uk', 25);
                this.record('事件', '英美援華協調會議', '中英關係 +25、中美關係 +35，後續可爭取志願航空隊。', '', true);
            }
            if (id === 'rectify') {
                this.change(i, 'su', -55);
                this.deniedTrade[pair(i, 'su')] = true;
                this.sever(i, 'su');
                this.record('事件', '蘇聯中止援助', '外交 −55，停止雙邊貿易與後續蘇援。整訓前陸軍戰力 −10%。', '', true);
                this.chinaCrisis();
            }
            const path = chinaPaths.find(p => p.ids.includes(id));
            if (path?.partner && path.ids[0] === id)
                this.change(i, path.partner, 35);
            if (path && id.startsWith('join'))
                this.grant(i, { bloc: path.bloc });
            if (id === 'germanAid')
                c.armor = Math.min(3, c.armor + 1);
            if (id === 'normalize') {
                this.change(i, 'jp', 45);
                this.cease['cn:jp'] = Math.max(this.cease['cn:jp'] || 0, this.day + 365);
            }
            if (id === 'eastBloc' && !c.bloc) {
                c.bloc = 6 + Object.keys(this.factions).length;
                this.factions[c.bloc] = Object.values(this.factions).includes('東亞自主陣營') ? '東亞自主陣營 ' + c.bloc : '東亞自主陣營';
                this.leaders[c.bloc] = i;
            }
        }
        if (id === 'alt_dual') {
            this.dualPending = true;
            if (this.player !== 'cn')
                this.answerDual(this.rel('jp', 'cn') >= 0);
        }
        if (id === 'peace')
            for (const j of ['uk', 'fr', 'pl', 'su']) {
                if (this.war(i, j))
                    this.peace(i, j);
                this.pacts[pair(i, j)] = this.day + 365;
                this.change(i, j, 35);
            }
        if (id === 'invasion') {
            this.change('jp', 'us', -25);
            this.change('jp', 'uk', -25);
            this.declare('jp', 'cn');
            this.reinforceChina = this.day;
        }
        if (id === 'poland')
            for (const j of this.strict&&i!==this.player?['pl']:['pl','uk','fr'])
                this.declare(i, j);
        if (id === 'north')
            this.declare(i, 'su');
        if (id === 'south')this.declare(i,'uk');
        switch (id) {
            case 'pact':
                this.pact = true;
                this.pacts['de:su'] = this.day + 365;
                this.change('de', 'su', 60);
                break;
            case 'barb':
                if(this.pacts['de:su']>this.day)this.reputation('de',-25,'撕毀蘇德互不侵犯條約');
                delete this.pacts['de:su'];
                this.declare('de', 'su');
                break;
            case 'axis':
                this.nations.de.bloc = this.nations.su.bloc = 4;
                for (const r of ['vil', 'lw', 'poz', 'pl', 'kra']) {
                    const to = ['vil', 'lw'].includes(r) ? 'su' : 'de';
                    if (['pl', 'su', 'de'].includes(this.owners[r]))
                        this.capture(r, to);
                }
                this.alarm(32);
                this.note('歐亞同盟成立，東波蘭劃入蘇聯勢力圈，西部由德國接管');
                break;
            case 'japan':
                this.change(i, 'jp', 55);
                break;
            case 'china':
                this.change(i, 'cn', 65);
                this.grant('cn', { mil: 5, army: 8 });
                n.cn.armor++;
                n.cn.infantry++;
                break;
            case 'north':
                this.unrest = this.day + 30;
                this.note('日本軍部動盪，穩定度暫降 20');
                break;
            case 'south':
                for (const j of new Set(['ind', 'saig', 'lao', 'is'].map(r => this.owners[r])))
                    if (j !== i && j!=='us' && !this.friendly(i, j)) {
                        this.declare(i, j);
                    }
                break;
            case 'sea':
                this.capture(this.concession(), 'cn');
                this.embargo = false;
                this.grant(i, { bloc: n.uk.bloc || 1 });
                if (!n.uk.bloc)
                    n.uk.bloc = 1;
                this.change(i, 'uk', 85);
                break;
            case 'export':
                this.infiltrate('pl');
                break;
            case 'soviet':
                this.change(i, 'su', 60);
                break;
            case 'tiger':
                c.air += 30;
                c.fighter++;
                this.change(i, 'us', 60);
                break;
            case 'return':
                delete this.plans['cn:east'];
                break;
            case 'appease':
                this.change(i, 'de', 30);
                break;
            case 'empire': {
                const recruits = Math.min(20, n.ca.men);
                n.ca.casualties += recruits;
                this.population("ca");
                this.grant(i, { men: 45 + recruits, civ: 6, mil: Math.ceil(this.factories('ca')[1] / 2) });
                this.grant('ca', { bloc: c.bloc });
                break;
            }
            case 'proposal':
            case 'union':
                this.change('uk', 'fr', 45);
                break;
            case 'lease':
                if (!this.aid) {
                    this.change(i, 'uk', 35);
                    this.aid = true;
                }
                break;
            case 'fortress':
                for (const j of this.foes(i))
                    this.peace(i, j);
                for (const j of ['us', 'ca', 'mx', 'cb', 'caa'])
                    this.grant(j, { bloc: 5 });
                this.guarantees = this.guarantees.filter(x => !x.startsWith('us:'));
                for (const j of ['ca', 'mx', 'cb', 'caa'])
                    this.guarantees.push('us:' + j);
                break;
        }
        if (id === 'mmm')
            c.air += 15;
        if (id === 'sea')
            c.bloc = n.uk.bloc;
        if (id === 'fortress')
            c.bloc = 5;
    }
    stability(i) { return clamp(this.nations[i].st - (i === 'jp' && this.unrest > this.day ? 20 : 0)); }
    record(group, title, body = '', id = '', flash = false) {
        this.archive.push({ date: this.date(), group, title, body, id });
        this.log.unshift(this.date() + '　' + title);
        this.log.length = Math.min(this.log.length, 60);
        if (flash)
            this.flashes.push({ text: this.date() + '　' + title + (body ? '　' + body : ''), id });
    }
    faction(i) { const k = this.nations[i].bloc; return this.customFactionName[k] || this.factions[k] || blocs[k] || '中立國'; }
    core(id) { return this.cores[id] || provinceIndex[id].owner; }
    occupied(id) { return this.core(id) !== this.owners[id]; }
    rate(id) { if (this.scorched[id] > this.day && this.occupied(id))
        return .25 * this.baseRate(id); return this.baseRate(id); }
    baseRate(id) {
        if (this.owners[id] === 'uk' && this.has('uk', 'alt_free_law') && ['india', 'bur', 'mal', 'suez', 'nig'].includes(id))
            return .4;
        if (!this.occupied(id))
            return 1;
        return [.4, .7, 1][this.policy(id)];
    }
    total(i) { return this.land(i).reduce((s, r) => s + r.vp, 0); }
    surrender(i) {
        const home = regions.filter(r => this.treatyHomes[i]
            ? this.treatyHomes[i].includes(r.id) || this.liberated[r.id]===i
            : (this.liberated[r.id] || r.owner) === i);
        if (!home.length)
            return 0;
        return Math.round(1000 * home.reduce((s, r) => s + (this.owners[r.id] === i ? 0 : r.vp), 0) / home.reduce((s, r) => s + r.vp, 0)) / 10;
    }
    rear(i) {
        const o = this.owners;
        return i === 'fr' ? o.naf === i : i === 'su' ? o.ural === i : i === 'uk' && (o.india === i || o.ce === i || this.friendly(i, o.ce));
    }
    exile(i) { return this.rear(i) && !this.land(i).some(r => r.owner === i && r.cities.some(p => p.capital)); }
    limit(i) {
        const c = this.nations[i];
        return Math.max(50, Math.min(80, 65 + 2 * Math.trunc((this.stability(i) - 50) / 10) + (this.exile(i) ? 10 : 0) - (c.threshold < 100 ? 10 : 0)));
    }
    capitulate(i) {
        if (this.vote || this.surrender(i) < this.limit(i) || !this.foes(i).length)
            return;
        this.defeated.push(i);
        const victor = this.foes(i).sort((a, b) => this.score(b, i) - this.score(a, i))[0];
        const winners = this.foes(i), remaining = this.land(i).map(r => r.id);
        for (const j of winners)
            this.peace(i, j);
        for (const id of remaining)
            this.transfer(id, victor, '投降移交');
        this.openCouncil(i,winners,victor,remaining);
        const summary = winners.map(j => {
            const land = [...new Set([...(this.acquired[j + ':' + i] || []), ...(j === victor ? remaining : [])])].filter(id => this.owners[id] === j);
            return land.length ? this.title(j) + '取得 ' + this.spoils(j, land) : '';
        }).filter(Boolean).join(' ');
        this.record('投降', this.title(i) + '投降 · ' + this.title(victor) + '勝利', '本次戰爭含先前攻佔與投降移交。' + summary, remaining[0] || '', !this.fallPause);
        if (this.fallPause)
            this.extras.push(this.archive.length - 1);
    }
    score(a, b) {
        const count = (x, y) => this.land(x).filter(r => this.core(r.id) === y).reduce((s, r) => s + r.vp, 0);
        return Math.round(count(a, b) - count(b, a) + ((this.losses[b + ':' + a] || 0) - (this.losses[a + ':' + b] || 0)) * 2);
    }
    willingness(a, b) { return this.invitation(a, b).score; }
    diplomacy(op, b, value = '') {
        const a = this.player, c = this.nations[a], target = this.nations[b], boss = this.boss(a);
        if (['joint', 'call', 'expedition'].includes(op))
            return this.coordinate(op, b);
        if (op === 'found' && a === 'cn' && !this.chinaAccepts(0))
            return false;
        if (op === 'invite' && b === 'cn' && !this.chinaAccepts(c.bloc))
            return false;
        if (op === 'found' && this.alert >= 25 && !c.bloc && c.pp >= 100 && this.stability(a) >= 55) {
            const name = value.trim().slice(0, 18);
            if (!/^[\p{L}\p{N} ·—-]{1,18}$/u.test(name) || [...blocs, ...Object.values(this.factions)].includes(name))
                return false;
            c.pp -= 100;
            c.bloc = 6 + Object.keys(this.factions).length;
            this.factions[c.bloc] = name;
            this.leaders[c.bloc] = a;
            this.note('建立陣營 · ' + name);
            return true;
        }
        if (!target || a === b || !this.active(b))
            return false;
        if (op === 'invite') {
            const x = this.invitation(a, b);
            if (x.reason)
                return false;
            c.pp -= 35;
            if (x.score < 0) {
                this.cooldown[pair(a, b)] = this.day + 60;
                this.record('外交', this.title(b) + '拒絕 · ' + x.refusal, x.detail, '', true);
                return false;
            }
            target.bloc = c.bloc;
            this.record('外交', this.title(b) + '加入' + this.faction(a), x.detail);
            return true;
        }
        if (op === 'kick' && boss && this.friendly(a, b)) {
            target.bloc = 0;
            this.change(a, b, -30);
            this.note(this.title(b) + '被移出陣營');
            return true;
        }
        if (!this.war(a, b))
            return false;
        const score = this.score(a, b);
        if (op === 'cede' && score >= 15 && this.owners[value] === a && this.core(value) === b) {
            this.cores[value] = a;
            delete this.occupations[value];
        }
        else if (op === 'force' && score >= 35) {
            for (const j of this.foes(b)) {
                this.peace(b, j);
                this.cease[pair(b, j)] = this.day + 180;
            }
        }
        else if (op !== 'white' || score < -10)
            return false;
        this.peace(a, b);
        this.cease[pair(a, b)] = this.day + 180;
        this.record('外交', this.title(a) + '與' + this.title(b) + '達成議和', op === 'cede' ? '割讓' + provinceIndex[value].name : op === 'force' ? '退出全部戰爭' : '維持現狀，停戰 180 天');
        this.updateModifiers();
        return true;
    }
    known(i) { return i === this.player || this.friendly(i, this.player) || this.buff(this.player, i, 0); }
    buff(i, j, k) { return (this.nations[i].buffs[j + ':' + k] || 0) > this.day; }
    assign(slot, target, k) {
        const a = this.player, c = this.nations[a];
        if (slot !== 0 && slot !== 1)
            return false;
        if (k === -1) {
            c.slots[slot] = null;
            return true;
        }
        if (!agencies[k] || !this.active(target) || target === a || c.pp < missions[k])
            return false;
        c.pp -= missions[k];
        c.slots[slot] = { target, k, end: this.day + duration[k] };
        this.note(agencies[k] + ' · ' + this.title(target));
        return true;
    }
    taskDay(i) {
        const c = this.nations[i];
        c.slots.forEach((m, s) => {
            if (!m || m.end > this.day)
                return;
            const { target: j, k } = m;
            if (k < 2)
                c.buffs[j + ':' + k] = this.day + (k === 0 ? 120 : 90);
            else {
                c.buffs[j + ":2"] = this.day + 120;
                this.grant(j, { st: -3 });
                if (i === 'su' && this.has(i, 'export'))
                    this.infiltrate(j);
            }
            const target = this.nations[j];
            if (i === this.player) {
                const focus = [target.focus, target.second].map((id, index) => {
                    const f = tree(j).find(x => x.id === id);
                    return f ? f.title + '（' + (index ? target.secondDays : target.progress) + '／' + f.days + ' 天）' : '';
                }).filter(Boolean).join('、') || '未執行國策';
                const results = [
                    '綜合軍力 ' + this.power(j).toFixed(1) + '，民廠／軍廠 ' + this.factories(j).map(n => n.toFixed(1)).join('／') + '。國策進度：' + focus + '。精確情報維持 120 天。',
                    '破譯優勢維持 90 天。交戰時對該國每週基礎推進 +8 點。',
                    '目標穩定度 −3，目前 ' + this.stability(j).toFixed(1) + '%。120 天內可在外交與情報查看可支援的地方運動。'
                ];
                this.record('情報', '情報回報 · ' + this.title(j) + ' · ' + agencies[k], '情報槽 ' + (s + 1) + '　' + results[k] + ' 有效至 ' + this.date(k === 1 ? 90 : 120) + ' 前。');
                this.intelInbox.push(this.archive.length - 1);
                if (!this.intelPause)
                    this.flashes.push({ text: this.date() + '　' + this.archive[this.archive.length - 1].title, id: '' });
            }
            else if (j === this.player && k === 2)
                this.record('情報', '國內騷動', '穩定度 −3', '', true);
            c.slots[s] = null;
        });
        for (const k of [0, 2])
            if (c.ends[k] === this.day) {
                this.grant(i, k === 0 ? { st: 10 } : { ws: 8 });
                this.note(civic[k][0] + '完成 · ' + this.title(i));
            }
    }
    reform(k, j = '') {
        const i = this.player, c = this.nations[i], d = civic[k];
        if (!d || c.pp < d[1] || this.day < c.cool[k] || k === 3 && (!majors.includes(j) || j === i || !this.active(j) || this.rel(i, j) >= -20))
            return false;
        c.pp -= d[1];
        c.cool[k] = this.day + d[3];
        c.ends[k] = this.day + d[2];
        if (k === 1)
            this.grant(i, { st: 5 });
        if (k === 3) {
            this.change(i, j, -15);
            this.grant(i, { ws: 5 });
        }
        this.note(d[0]);
        return true;
    }
    appoint(k) {
        const c = this.nations[this.player];
        if (!officers[this.player]?.[k] || c.pp < 30 || c.command[k])
            return false;
        c.pp -= 30;
        c.command[k] = true;
        this.note('任命 ' + officers[this.player][k]);
        return true;
    }
    kitRate(i, j, p = this.production(i)) {
        const c = this.nations[i], raw = [p.steel, p.rubber, p.aluminum, p.tungsten, p.chrome], use = [p.steelUse, p.rubberUse, p.aluminumUse, p.tungstenUse, p.chromeUse];
        const materials = Math.min(1, ...equipmentCost[j].map((cost, k) => cost ? Math.max(0, c.reserves[k] + raw[k] - use[k]) / cost : 1));
        const factor = c.priority === j + 1 ? 1.3 : c.priority ? .9 : 1;
        return materials * factor * Math.min(1.5, Math.max(0, p.stock - p.upkeep)) / [10, 21, 18, 28][j];
    }
    trainReason(i, j, p = this.production(i)) {
        const c = this.nations[i];
        const treaty=this.settlements[i];
        if(treaty?.terms==='demil'&&treaty.end>this.day)return '和平條約限制擴軍';
        if (c.trainUntil > this.day)
            return '整訓中，剩 ' + (c.trainUntil - this.day) + ' 天';
        if (p.short || p.upkeep + [.02, .06, .056, .054][j] > p.stock)
            return '軍工無法負擔新增維護費';
        if (c.kits[j] < 1)
            return '裝備未齊，至少需要一批';
        if (j && c.fuel < 5)
            return '機械化訓練需燃料儲備 5%';
        if (c.men < [3, .66, .56, .72][j] || p.thin)
            return '兵源不足';
        if (c.stock < this.expansion(i, j, p))
            return '軍備不足';
        return equipmentCost[j].some((n, k) => c.reserves[k] < n) ? '原料庫存不足' : '';
    }
    mobilize(k, i = this.player, site = this.site(i)) {
        const c = this.nations[i];
        c.projects ??= [];
        this.population(i);
        if (k === 0 || k === 1 || k >= 8 && k <= 12) {
            if (!site || this.owners[site] !== i || this.free(site, k >= 9) <= 0 || c.pp < 40 || c.projects.length >= 3)
                return false;
            c.projects.push({ site, k: k >= 8 ? k - 6 : k, left: k >= 9 ? 700 : k === 8 ? 1100 : k ? 950 : 800 });
            c.pp -= 40;
        }
        else if ([2, 3, 6, 7].includes(k)) {
            const j = [2, 3, 6, 7].indexOf(k), cost = this.expansion(i, j), amount = [5, 3, 4, 3][j];
            if (this.trainReason(i, j))
                return false;
            equipmentCost[j].forEach((n, k) => c.reserves[k] -= n);
            c.kits[j] -= 1;
            c.trainUntil = this.day + [10, 21, 18, 28][j];
            if (j)
                c.fuel -= 5;
            c.stock -= cost;
            if (j < 2)
                c.army += amount;
            if (j === 1)
                c.tanks += amount;
            if (j === 2)
                c.air += amount;
            if (j === 3)
                c.navy += amount;
        }
        else if (k === 4 || k === 5) {
            if (c.pp < 35)
                return false;
            if (k === 4) {
                if (!c.econ && (this.alert < 50 || c.ws < 50 || !this.has(i, 'ii')))
                    return false;
                c.econ = !c.econ;
            }
            if (k === 5) {
                if (!c.draft && (this.alert < 25 || c.ws < 40 || !this.has(i, 'mm')))
                    return false;
                c.draft = !c.draft;
            }
            c.pp -= 35;
        }
        else
            return false;
        this.population(i);
        if (i === this.player)
            this.note([factoryNames[0] + '開工', factoryNames[1] + '開工', '擴編步兵', '擴編裝甲', economies[+c.econ], drafts[+c.draft], '擴編空軍', '擴編海軍', ...factoryNames.slice(2).map(t => t + '開工')][k]);
        return true;
    }
    stMult(i) { const d = this.stability(i) - 50; return 1 + d * (d >= 0 ? .005 : .006); }
    wsMult(i) { const d = this.nations[i].ws - 50; return 1 + d * (d >= 0 ? .004 : .005); }
    mod(i, key) {
        return this.nations[i].activeModifiers.reduce((v, m) => v + (m.base[key] || 0) * m.factor, 0);
    }
    production(i) {
        const c = this.nations[i], [v, m] = this.factories(i);
        const o = c.office;
        const level = (x) => c.done.filter(id => id.startsWith('long' + x)).length;
        const rule = this.mandate(i), partners = rule ? this.partners(i, this.scenario(i)).length : 0;
        const orders = this.economicOrders(i);
        const st = this.stMult(i), output = this.character(i).output * st * orders.factory * (rule === 'industry' ? 1.1 : 1) * (1 + .04 * o.tech[0] + .03 * level(0)) * (1 - o.fatigue * .002) * (c.ends[0] > this.day ? .95 : 1) * (c.draft ? .95 : 1) * (i === 'jp' && this.embargo ? .7 : 1) * (1 + this.mod(i, 'output'));
        let people = 0, oil = this.mod(i, 'oil'), materials = 0, steel = 0, rubber = 0, aluminum = 0, tungsten = 0, chrome = 0, synthetic = 0;
        const holdings = this.land(i);
        for (const r of holdings) {
            const w = this.rate(r.id);
            const f = this.extraction(i) * w * (this.damage[r.id] > this.day ? .5 : 1), n = this.built[r.id]?.[2] || 0;
            const [o, s, b, a, t, h] = this.yields(r.id);
            tungsten += t * f;
            chrome += h * f;
            steel += s * f;
            rubber += b * f;
            aluminum += a * f;
            synthetic += 4 * n * f * this.manBonus(r.id);
            people += r.resources.people * w;
            oil += (o - 4 * n * this.manBonus(r.id)) * f * (ports.some((l, k) => l.includes(r.id) && c.lost[k] >= 2) ? .5 : 1);
            materials += r.resources.strategic * w;
        }
        const incoming = [0, 0, 0, 0, 0, 0], outgoing = [0, 0, 0, 0, 0, 0];
        let exportWork = 0;
        for (const t of this.sales(i)) {
            const flow=this.flow(t.buyer,t);
            outgoing[t.k]+=flow.dispatched;
            exportWork+=flow.work;
        }
        oil -= outgoing[0];
        steel -= outgoing[1];
        rubber -= outgoing[2];
        aluminum -= outgoing[3];
        tungsten -= outgoing[4];
        chrome -= outgoing[5];
        let tradeCost = 0;
        for (const t of c.contracts)
            if (this.day < t.end && !this.tradeBlocked(i, t.source) && !this.war(i, t.source) && this.rel(i, t.source) >= 0) {
                const flow=this.flow(i,t);
                incoming[t.k]+=flow.units;
                tradeCost+=flow.fee;
            }
        steel += incoming[1];
        rubber += incoming[2];
        aluminum += incoming[3];
        tungsten += incoming[4];
        chrome += incoming[5];
        oil += (rule === 'trade' ? partners * 2 : 0) + o.energy + 2 * o.tech[2] + synthetic + incoming[0];
        const supply = (this.has(i, 'congress') ? 1.12 : 1) * (i === 'jp' && this.has(i, 'railEast') && siberia.some(id => this.owners[id] === i) ? 1.12 : 1) * (rule === 'league' ? 1 + .07 * partners : 1) * (1 + .05 * (level(1) + o.tech[3])) * (20 + v * 2 + m * 1.5 + materials + oil) * (1 + this.mod(i, 'supply')) * (this.has(i, 'china') ? 1.15 : 1);
        const need = (c.army * .65 + c.air * .1 + c.navy * .2) * orders.need;
        const burn = (this.coldLine(i) ? .85 : 1) * orders.fuel * (c.tanks * 1.2 + c.air * .8 + c.navy * .8 + (c.army - c.tanks) * .05) * (this.foes(i).length ? 1.5 : 1);
        const blockade = i === 'uk' && this.activeOp('lion', 1) ? 3 : i === 'jp' && this.activeOp('olympic', 1) ? 4 : 0;
        const net = oil - burn - blockade, gap = c.fuel <= 0 && net < 0 ? Math.min(1, -net / Math.max(.001, burn + blockade)) : 0, fuel = 1 - .9 * gap;
        const used = tradeCost + (o.works >= 0 ? 4 : 0), available = Math.max(0, v - used);
        const demand = m * o.allocation / 50 * (c.econ ? 1.35 : 1);
        const steelUse = demand * .65, rubberUse = demand * .08, aluminumUse = demand * .25;
        const tungstenUse = (c.armor >= 2 || c.infantry >= 2 || c.fighter >= 2 || c.ship >= 2) ? demand * .06 : 0;
        const chromeUse = (c.tanks + c.navy) * .04;
        const [steelGap, rubberGap, aluminumGap, tungstenGap, chromeGap] = [steelUse, rubberUse, aluminumUse, tungstenUse, chromeUse].map((d, k) => d ? Math.max(0, 1 - ([steel, rubber, aluminum, tungsten, chrome][k] + c.reserves[k]) / d) : 0);
        const industrial = Math.max(.05, (1 - .75 * steelGap) * (1 - .3 * rubberGap) * (1 - .3 * aluminumGap) * (1 - .25 * tungstenGap) * (1 - .25 * chromeGap));
        const stores = this.storage(i, holdings);
        const sales = [steel, rubber, aluminum, tungsten, chrome].map((n, k) => {
            const net = n - [steelUse, rubberUse, aluminumUse, tungstenUse, chromeUse][k];
            return c.sellSurplus ? Math.max(0, Math.min(this.marketDemand(i,k+1),net, c.reserves[k] + net - .9 * stores.raw)) : 0;
        });
        const offeredUnits = sales.reduce((v, n) => v + n, 0);
        if (offeredUnits > 25)
            sales.forEach((n, k) => sales[k] = n * 25 / offeredUnits);
        const extraWork = Math.min(5, offeredUnits / 5);
        exportWork += extraWork;
        const build = (rule === 'works' ? 1.18 : 1) * (available + exportWork) * output * (c.econ ? .85 : 1) * (2 - o.allocation / 50) * (1 + o.tech[1] * .05) * (o.staff[1] === 0 ? 1.12 : 1) * (o.staff[0] === 2 ? .9 : 1);
        const stock = (this.legacy(i, 0) ? 1.12 : 1) * (this.has(i, 'autarky') ? 1.15 : 1) * industrial * m * output * (c.econ ? 1.35 : 1) * .1 * (o.allocation / 50) * (o.staff[0] === 2 ? 1.15 : 1) * (i === 'jp' && this.activeOp('olympic', 1) ? .65 : 1);
        const pop = this.population(i), upkeep = ((c.army - c.tanks) * .004 + c.tanks * .020 + c.air * .014 + c.navy * .018) * orders.upkeep;
        const short = upkeep > 0 ? Math.max(0, 1 - stock / upkeep) : 0, thin = c.men < pop.active * .1;
        const men = Math.min(c.reserve, c.casualties, people * .00024 * (c.draft ? 2 : 1));
        return { stores, sales, extraWork, incoming, outgoing, steelGap, rubberGap, aluminumGap, tungstenGap, chromeGap, tungstenUse, chromeUse, tungsten, chrome, exportWork, exportOil: outgoing[0], available, used, industrial, steel, rubber, aluminum, steelUse, rubberUse, aluminumUse, synthetic, imports: incoming[0], pop, upkeep, short, thin, net, burn, gap, blockade, v, m, people, oil, materials, supply, need, fuel, build, stock, men, pp: (rule === 'cabinet' ? .35 : rule === 'pact' ? .15 * partners : 0) + 1.1 * this.character(i).pp * st * (o.staff[0] === 0 ? 1.15 : 1) + this.mod(i, 'pp'), output };
    }
    daily(i) {
        this.officeDay(i);
        const c = this.nations[i], p = this.production(i);
        c.kits = c.kits.map((n, j) => Math.min(p.stores.kits, n + this.kitRate(i, j, p)));
        c.reserves = c.reserves.map((v, k) => Math.min(p.stores.raw, Math.max(0, v - p.sales[k] + [p.steel, p.rubber, p.aluminum, p.tungsten, p.chrome][k] - [p.steelUse, p.rubberUse, p.aluminumUse, p.tungstenUse, p.chromeUse][k])));
        c.fuel = clamp(c.fuel + p.net * 100 / p.stores.fuel);
        c.casualties -= p.men;
        c.pp += p.pp;
        c.men += p.men;
        c.reserve = Math.max(0, c.reserve - p.men);
        c.stock = Math.max(0, Math.min(p.stores.stock, c.stock + p.stock - p.upkeep + (this.activeOp('typhoon', 1, i) ? 1 : 0)));
        const work = Math.max(0, p.build - c.debt);
        c.debt = Math.max(0, c.debt - p.build);
        const project = (c.projects ??= [])[0];
        if (project) {
            project.left -= work;
            if (project.left <= 0) {
                c.projects.shift();
                if (this.owners[project.site] === i && this.addBuilding(project.site, project.k)) {
                    if (i === this.player)
                        this.flashes.push({ text: this.date() + '　' + factoryNames[project.k] + '完工 · ' + (provinceIndex[project.site]?.name || '本土'), id: project.site });
                    this.note(this.title(i) + '完成' + factoryNames[project.k]);
                }
                else
                    this.note('建設取消 · 地點失效');
            }
        }
        else {
            c.build += work;
            if (c.build >= 1200) {
                const site = this.site(i);
                if (site) {
                    c.build -= 1200;
                    this.addBuilding(site, +(p.v > p.m * 1.5));
                }
                else
                    c.build = 1200;
            }
        }
        const wartime = this.foes(i).length > 0;
        const refill = this.economicOrders(i).recovery * (1 - .45 * p.rubberGap * this.ration(i, 1) * c.tanks / Math.max(1, c.army));
        const gain = !c.office.refill || p.short || p.thin ? 0 : Math.min(c.men / .6, c.stock / 8, c.kits[0] * 5, refill * ((wartime ? .004 : .002) * p.m + this.mod(i, 'restore')), Math.max(0, countries[i][6] * (wartime ? 1.7 : 1.25) - c.army));
        c.kits[0] = Math.max(0, c.kits[0] - gain / 5);
        c.army += gain;
        c.men = Math.max(0, c.men - gain * .6);
        c.stock = Math.max(0, c.stock - gain * 8);
        this.taskDay(i);
    }
    monthEffects() {
        this.federationMonth();
        for (const i of ids) {
            if (!this.active(i))
                continue;
            const c = this.nations[i], p = this.production(i);
            if (this.land(i).filter(r => this.occupied(r.id)).length >= 8)
                this.reaction(i);
            this.officeMonth(i);
            const rule = this.mandate(i);
            if (rule === 'relief')
                c.office.fatigue = Math.max(0, c.office.fatigue - 3);
            if (rule === 'autonomy' && c.st < 90)
                c.st = Math.min(90, c.st + .6);
            if (rule === 'mediation')
                for (const j of this.scenario(i).partners)
                    if (this.active(j) && !this.war(i, j))
                        this.change(i, j, 4);
            if (!this.foes(i).length && p.supply >= p.need && c.st < 80)
                c.st = Math.min(80, c.st + .5);
            if (this.foes(i).length && this.day - c.lastGain >= 180)
                this.grant(i, { ws: -1 });
            this.grant(i, { st: this.stabilizer(i) - this.occupationStress(i) });
            this.shock[i] = 0;
            for (const m of c.slots)
                if (m?.k === 2)
                    this.grant(m.target, { st: -1.2 });
            c.st = Math.round(c.st * 10) / 10;
        }
    }
    threat(id) {
        let v = 0;
        for (const [k, x] of Object.entries(this.fronts)) {
            const [a, b] = k.split(':');
            if (this.war(this.owners[a], this.owners[b]))
                v = Math.max(v, id === a ? -x : id === b ? x : 0);
        }
        return Math.floor(v);
    }
    contested(id) { return provinceIndex[id].neighbors.some(r => this.war(this.owners[id], this.owners[r])); }
    sea() {
        const force = Object.fromEntries(ids.map(i => {
            const c = this.nations[i], p = this.production(i);
            return [i, sectors.map((_, k) => {
                    const reach=this.sectorReach(i,k);
                    return this.missionList(k)[this.task(i,k)][1] * (k >= 5 && c.airDrill > this.day ? 1.2 : 1) * (c.command[k < 5 ? 1 : 2] ? 1.15 : 1) * this.theaterRate(i,'',k) * (1+this.experience(i,k<5?1:2)*.01) * this.sectorWeight(i, k) * this.efficiency(i) * (k < 5 ? c.navy * (1 + .1 * c.ship * (c.ship >= 2 ? 1 - .5 * p.tungstenGap : 1)) : c.air * (1 + .1 * c.fighter * (c.fighter >= 2 ? 1 - .5 * p.tungstenGap : 1)) * (1 - .25 * p.rubberGap * this.ration(i, 2))) * p.fuel * reach;
                })];
        }));
        const tasks=Object.fromEntries(ids.map(i=>[i,sectors.map((_,k)=>this.task(i,k))]));
        for (const i of ids) {
            const c = this.nations[i], foes = this.foes(i);
            c.control = sectors.map((_, k) => {
                const x = force[i][k], y = foes.reduce((n, j) => n + force[j][k], 0);
                const v = foes.length && x+y>0 ? clamp(Math.round(100 * x / (x + y))) : 50;
                c.lost[k] = v < 40 ? c.lost[k] + 1 : 0;
                return v;
            });
        }
        this.resolveSorties(force,tasks);
    }
    updateModifiers() {
        const fleet = this.germanFleet();
        if (!fleet)
            this.disrupt = 0;
        const o = this.owners, axis = (r) => o[r] === 'de' || this.nations[o[r]].bloc === 2;
        for (const i of majors) {
            const c = this.nations[i], old = c.activeModifiers, next = [];
            const add = (k, x = -1, warn = '', active = true, cause = '', recover = '') => {
                const def = modifierDefs[k], rule = def.rules[x];
                const factor = active ? (rule?.multiplier ?? 1) : 0, status = active ? (cause || rule?.statusLabel || '正常生效') : '尚未觸發';
                const previous = old.find(m => m.id === def.id);
                if ((previous?.factor ?? 0) !== factor || previous && previous.status !== status) {
                    const r = rule || def.rules[0];
                    this.record('修正', this.title(i) + ' · ' + def.label + ' ' + status + ' ×' + Math.round(factor * 100) + '%', rule ? (cause || r.triggerText) + '。' + (recover || r.recoverText) : '補給條件達成，原有限制解除。', '', true);
                }
                next.push({ ...def, factor, status, warning: warn });
            };
            const danger = (k, s) => {
                const v = Math.max(...s.split(' ').map(r => this.threat(r)));
                return v >= 60 ? modifierDefs[k].rules[0].warningHint + ' · ' + v + '%' : '';
            };
            if (this.aid && ['uk', 'su', 'cn'].includes(i) && !this.war(i, 'us') && this.active('us')) {
                const blocked = (r, z) => o[r] !== i || this.contested(r) && c.lost[z] >= 2;
                const raid = fleet && this.disrupt > this.day;
                const lost = [0, 1].filter(k => c.lost[k] >= 2 && this.foes(i).some(j => this.active(j)));
                const causes = [raid ? '德國海戰破交' : '', fleet && o.green === 'de' && o.no === 'de' ? '德國控制挪威與格陵蘭' : '', ...lost.map(k => sectors[k] + '連續失控兩週')].filter(Boolean);
                const rule = i === 'uk' && axis('brit') ? 1 : i === 'su' && blocked('len', 1) && blocked('fe', 3) ? 2 : i !== 'cn' && causes.length ? 0 : -1;
                const repairs = [raid ? '破交剩 ' + (this.disrupt - this.day) + ' 天或德國退出戰爭' : '', fleet && o.green === 'de' && o.no === 'de' ? '奪回挪威或格陵蘭' : '', lost.length ? '恢復相關海區至 40% 以上' : ''].filter(Boolean);
                add(0, rule, i === 'cn' ? '' : danger(0, 'no green brit len fe') || (rule === 0 && raid ? '破交剩 ' + (this.disrupt - this.day) + ' 天' : ''), true, rule === 0 ? causes.join('、') : '', repairs.join('，'));
            }
            if (i === 'cn' && this.has(i, 'road')) {
                const open = ['ind', 'india'].filter(r => o[r] === i || this.friendly(i, o[r]) || !this.nations[o[r]].bloc && this.rel(i, o[r]) >= 20 && !this.war(i, o[r]));
                add(1, open.length ? -1 : 0, open.length === 1 && this.contested(open[0]) ? modifierDefs[1].rules[0].warningHint + ' · ' + this.threat(open[0]) + '%' : '');
            }
            if (i === 'de' && this.war(i, 'su')) {
                const age = this.day - this.since[pair(i, 'su')], miss = o.mo !== i && o.cau !== i;
                const warn = age >= 150 && age < 180 && miss ? '距後勤衰減剩 ' + (180 - age) + ' 天，' + modifierDefs[2].rules[0].warningHint : age >= 60 && age < 90 ? '奇襲期剩 ' + (90 - age) + ' 天' : '';
                if (age === 150 && miss && !old.some(m => m.warning.startsWith('距後勤')))
                    this.record('修正', warn, '', 'mo', true);
                add(2, age < 90 ? -1 : age >= 180 && miss ? 0 : 1, warn);
            }
            if (i === 'jp' && o.is === 'jp') {
                const allied = (r) => this.nations[o[r]].bloc === 1;
                add(3, allied('canal') && allied('ak') && allied('pac') || o.tw !== i || o.ind !== i || c.lost[3] >= 2 ? 0 : -1, danger(3, 'tw ind'));
            }
            if (['uk', 'fr', 'su'].includes(i)) {
                const warn = danger(4, i === 'uk' ? 'brit' : i === 'fr' ? 'nf' : 'mo');
                if (warn || this.exile(i))
                    add(4, 0, warn, this.exile(i));
            }
            for (const m of old)
                if (m.factor !== 0 && !next.some(x => x.id === m.id))
                    this.record('修正', this.title(i) + ' · ' + m.label + '解除', '局勢改變。' + m.rules[0].recoverText, '', true);
            c.activeModifiers = next;
        }
    }
    transfer(r, i, reason = '', source = '') {
        const old = this.owners[r], d = provinceIndex[r], war = this.war(old, i);
        if (old === i)
            return;
        let weeks = 0, effort = 0;
        for (const k of Object.keys(this.fronts))
            if (k.split(':').includes(r)) {
                const b = this.battles[k];
                if (b && (!source || k.split(':').includes(source)) && b.weeks > weeks) {
                    weeks = b.weeks;
                    effort = b.effort;
                }
                delete this.fronts[k];
                delete this.battles[k];
            }
        this.entered[r] = this.day;
        for(const [key,id] of Object.entries(this.objectives))if(id===r)delete this.objectives[key];
        if (war) {
            const key = i + ':' + old, list = this.acquired[key] ??= [];
            if (!list.includes(r))
                list.push(r);
        }
        const incomingOil = this.volume(i), oldOil = this.volume(old), protection = this.storage(old).shield;
        const depot = (this.built[r] || []).slice(3).some(Boolean);
        this.owners[r] = i;
        if(r==='nf'&&old==='fr')this.parisLost=true;
        delete this.occupations[r];
        if (depot) {
            this.setVolume(i, incomingOil);
            this.storageLoss(old, war ? .12 : 0, war ? i : '', r, oldOil, protection);
        }
        if (war && this.occupied(r)) {
            this.tension(2, this.title(i) + '佔領' + provinceIndex[r].name);
            (this.gains[i] ??= []).push(this.day);
            this.reaction(i);
        }
        if (this.occupied(r))
            this.damage[r] = this.day + 45;
        else
            delete this.damage[r];
        this.nations[old].projects = this.nations[old].projects.filter(q => q.site !== r);
        this.population(i);
        this.population(old);
        const a = this.nations[i], b = this.nations[old], aw = a.ws, bw = b.ws, bs = b.st;
        if (war) {
            a.lastGain = this.day;
            const key = old + ':' + r;
            if (this.core(r) === old && !(this.shockUntil[key] > this.day)) {
                const drop = Math.min(3 - (this.shock[old] || 0), d.capital ? 2 : d.vp >= 10 ? 1 : .4);
                this.shock[old] = (this.shock[old] || 0) + drop;
                this.shockUntil[key] = this.day + 120;
                this.grant(old, { st: -drop });
            }
            if (d.vp >= 10) {
                this.grant(i, { ws: 4 });
                this.grant(old, { ws: -5 });
            }
        }
        const capital = d.cities.some(p => p.capital), decisive = weeks > 6 && effort >= 120;
        const sea = war && decisive && i === 'de' && this.germanFleet() && !!source && routes.some(l => l.includes(source) && l.includes(r)) && ['brit', 'no', 'green', 'scot'].includes(r);
        if (sea)
            this.disrupt = this.day + 120;
        const extra = war && (capital || decisive || d.vp >= 10 || !!special[r]) && this.day - (this.printed[r] ?? -999) > 180 && (capital || this.day - this.lastExtra >= 30);
        if (['聯邦合併', '獨立運動', '和平移交'].includes(reason))
            return;
        const title = sea ? '大西洋／北海海戰大捷' : special[r] || theatre[d.t] + ' · ' + d.name + (d.resources.oil ? '油區' : d.industry >= 4 ? '工業區' : '防區') + '易手';
        const msg = this.title(i) + '自' + this.title(old) + '接管' + d.name;
        const body = [reason || title, profile(r), '拉鋸 ' + weeks + ' 週', '戰爭支持度 ' + this.title(i) + ' ' + (a.ws - aw) + ' ／ ' + this.title(old) + ' ' + (b.ws - bw), '原控制國穩定度 ' + (b.st - bs), commentary[r] || '當地資源將依新政策重新分配。'].join(' · ');
        this.record('戰報', extra || sea ? title + ' ｜ ' + msg : msg, body, r, !extra || !this.autoPause);
        if (extra) {
            this.printed[r] = this.day;
            if (!capital)
                this.lastExtra = this.day;
            if (this.autoPause)
                this.extras.push(this.archive.length - 1);
        }
    }
    frontKey(i, j, sea) { return i + '_' + j + '_' + (sea ? 'sea' : 'land'); }
    deployments(i) {
        const groups = new Map();
        for (const [a, b] of links) {
            const [home, away] = this.owners[a] === i ? [a, b] : [b, a], enemy = this.owners[away];
            if (this.owners[home] !== i || !this.war(i, enemy))
                continue;
            const sea = routes.some(l => l.includes(a) && l.includes(b)), key = this.frontKey(i, enemy, sea);
            const order = this.orders[key], threat = this.threat(home);
            const f = groups.get(key) ?? { key, enemy, sea, lines: 0, home, threat, weight: order?.weight ?? (this.joint[this.nations[i].bloc] === enemy ? 4.5 : 3), mode: order?.mode ?? 0, share: 0 };
            f.lines++;
            if (threat > f.threat) {
                f.threat = threat;
                f.home = home;
            }
            groups.set(key, f);
        }
        const all = [...groups.values()];
        if(this.strict&&i!==this.player){
            const d=this.date();
            for(const f of all){
                if(this.orders[f.key])continue;
                if(['de','fr','uk'].includes(i)&&['de','fr','uk'].includes(f.enemy)&&d<'1940-05-10'){
                    f.weight=1;f.mode=1;
                }else if(i==='de'&&!f.sea&&['pl','fr','su'].includes(f.enemy)){
                    f.weight=9;f.mode=3;
                }else if(i==='jp'&&f.enemy==='cn'&&!f.sea){
                    f.weight=7;
                }else if(f.sea&&this.nations[i].navy<1){
                    f.weight=1;f.mode=1;
                }
                historicalOrders(this,i,f);
            }
        }
        const total = all.reduce((s, f) => s + f.weight, 0);
        for (const f of all)
            f.share = f.weight / total;
        return all;
    }
    issue(key, action) {
        const list = this.deployments(this.player);
        if (action === 'reset') {
            for (const f of list){
                delete this.orders[f.key];delete this.objectives[f.key];
            }
            return;
        }
        const f = list.find(x => x.key === key);
        if (!f)
            return;
        if (['high', 'normal', 'low'].includes(action)) {
            this.orders[key] = action === 'high' ? { weight: 4.5, mode: 3 } : action === 'normal' ? { weight: 3, mode: 0 } : { weight: 1.5, mode: 1 };
            return;
        }
        const weight = Math.max(1, Math.min(9, f.weight + (action === 'more' ? 1 : action === 'less' ? -1 : 0)));
        const mode = ['0', '1', '2', '3'].includes(action) ? Number(action) : f.mode;
        this.orders[key] = { weight, mode };
    }
    germanFleet() {
        return this.nations.de.navy > 0 && this.foes('de').some(i => this.active(i)) && this.land('de').some(p => p.owner === 'de');
    }
    season(id, i = this.player, offset = 0) {
        const r = provinceIndex[id], lat = 84 - r.y / 12, m = Number(this.date(offset).slice(5, 7)), month = (m - 1 + (lat < 0 ? 6 : 0)) % 12 + 1;
        const name = ['冬', '春', '夏', '秋'][Math.floor((month % 12) / 3)] + '季';
        const cold = 'swest scentral baikal yakut fe ural mo len fi no se cw ce ak green'.split(' ').includes(id);
        const wet = 'ind saig lao mal bur india yn scch gz tw twc tws ph is'.split(' ').includes(id);
        const hot = 'naf suez libya iraq arab sud'.split(' ').includes(id);
        const [weather, penalty] = cold && (month >= 11 || month <= 2) ? ['嚴寒', 22] :
            wet && m >= 5 && m <= 9 ? ['雨季', 15] : hot && month >= 6 && month <= 8 ? ['酷暑', 14] :
                Math.abs(lat) >= 40 && (month === 12 || month <= 2) ? ['寒冬', 10] :
                    (cold || Math.abs(lat) >= 48) && (month === 3 || month === 4 || month === 10) ? ['泥濘', 12] : ['平穩', 0];
        const loss = penalty ? penalty + (r.terrain === 'mountain' ? 6 : r.terrain === 'forest' ? 3 : r.terrain === 'urban' ? -4 : 0) : 0;
        const frost = ['嚴寒', '寒冬'].includes(weather);
        const north = i === 'jp' && this.has(i, 'north') && this.day + offset >= this.unrest;
        const resist = frost ? (this.trained(i, 0) ? 40 : 0) + (this.trained(i, 1) ? 25 : 0) + (north ? this.has(i, 'coldCorps') ? 65 : 35 : 0) + (this.readyUntil[i + ':0'] > this.day + offset ? 25 : 0) + (weather === '嚴寒' && this.readyUntil[i + ':2'] > this.day + offset ? 25 : 0) :
            weather === '雨季' ? (this.trained(i, 3) ? 40 : 0) + (this.readyUntil[i + ':1'] > this.day + offset ? 35 : 0) :
                weather === '酷暑' && this.trained(i, 4) || weather === '泥濘' && this.trained(i, 5) ? 50 : 0;
        const net = Math.round(loss * (1 - Math.min(90, resist) / 100) * 10) / 10;
        return { weather, cold: frost, wet, factor: 1 - net / 100, text: name + ' · ' + weather + ' ｜ 我方陸戰推進 ' + (net?'−':'') + net + '%' + (loss !== net ? '（原 −' + loss + '%）' : '') };
    }
    weekly() {
        this.reviewStrategies();
        this.weeklyLoss = {};
        this.lineReview = {};
        for (const i of ids)
            this.nations[i].weekWear.fill(0);
        this.sea();
        this.updateModifiers();
        this.operationCheck();
        const count = {};
        const hot = links.filter(([a, b]) => {
            const i = this.owners[a], j = this.owners[b], k = a + ':' + b;
            if (!this.war(i, j)) {
                delete this.fronts[k];
                delete this.battles[k];
                return false;
            }
            count[i] = (count[i] || 0) + 1;
            count[j] = (count[j] || 0) + 1;
            return true;
        });
        for (const i of Object.keys(count))this.commandWeek(i);
        const weekSupply = Object.fromEntries(Object.keys(count).map(i => [i, this.production(i)]));
        const forces = Object.fromEntries(Object.keys(count).map(i => [i, this.power(i)]));
        const positions = new Map(Object.keys(count).flatMap(i => this.deployments(i).map(f => [f.key, f])));
        for(const f of positions.values()){
            const side=f.key.split('_')[0];
            if(this.strict&&side==='de'&&side!==this.player&&f.enemy==='fr'&&!f.sea){
                const targets=this.objectivesFor(side,f.key);
                const chosen=['nf','norm','als'].find(id=>targets[id]);
                if(chosen)this.objectives[f.key]=chosen;
            }
            const id=this.objectives[f.key];
            if(!id)continue;
            f.priorityLines=this.objectivesFor(side,f.key)[id];
            if(!f.priorityLines)delete this.objectives[f.key];
        }
        const updates = [];
        for (const [a, b] of hot) {
            const i = this.owners[a], j = this.owners[b], key = a + ':' + b;
            const recovery = (r) => this.occupied(r) ? [1.1, 1, .9][this.policy(r)] : 1;
            const x = forces[i] * (this.occupied(a) && this.policy(a) === 2 ? .9 : 1), y = forces[j] * (this.occupied(b) && this.policy(b) === 2 ? .9 : 1);
            const battle = this.battles[key] ??= { weeks: 0, effort: 0 };
            const prev = this.fronts[key] || 0;
            const sea = routes.some(l => l.includes(a) && l.includes(b));
            const haul = (u) => sea ? 1 : this.logisticsFactor(u, u === i ? a : b, u === i ? j : i);
            const z = sea ? seaIndex(a, b) : 5 + provinceIndex[a].t;
            const advance = (u, v, dest, base, home) => {
                const c = this.nations[u], control = c.control[z];
                const line = position(u).key, own = this.strategy(line), enemy = this.strategy(position(v).key);
                const global = this.policiesAt(u).reduce((n, d) => n + (d.all || 0), 0);
                const air = c.control[5 + provinceIndex[dest].t] >= 60;
                const reverse = u === i ? prev < 0 : prev > 0;
                const scale = own?.push === -100 ? 0 : Math.max(0, 1 + ((own?.push || 0) + global + (enemy?.enemyPush || 0) + (air ? own?.air || 0 : 0) - (this.restUntil[line] > this.day ? 20 : 0)) / 100);
                const p = weekSupply[u], defensive = position(u).mode === 1 || c.isMinor && !c.bloc && u !== this.player && forces[u] < forces[v] * .5;
                const explain = text => {
                    if (u !== this.player) return;
                    const rows = this.lineReview[line];
                    rows[rows.length - 1] += '<br>' + text;
                };
                if (position(u).mode === 2 || defensive && (u === i ? prev >= 0 : prev <= 0)) {
                    explain('固守陣地，本週不主動進攻。');
                    return 0;
                }
                const amount = this.opPush(u, v, dest, historicalAssault(this,u,v,dest,sea,this.pressure(u, v, dest, base)) + (this.buff(u, v, 1) ? 8 : 0));
                if (c.army < 1 || !c.men && c.army < 4) {
                    explain('兵力不足，須先補充陸軍。');
                    return 0;
                }
                const joint = this.joint[c.bloc] === v && this.war(this.leaders[c.bloc], v) ? 1.12 : 1;
                const factors = [
                    ['海空支援',1+(this.sorties[u]?.[z]?.support||0)], ['戰線姿態',[1,.85,0,1.18][position(u).mode]], ['將領',this.commandRate(u,dest,sea)],
                    ['歷史行動',this.theaterRate(u,dest)], ['戰爭支持',this.wsMult(u)], ['協同',joint],
                    ['軍備',1-.3*p.short], ['兵源',p.thin?.85:1], ['裝甲缺油',1-.95*p.gap*c.tanks/c.army],
                    ['燃料',1-p.gap*(sea?.95:.55)], ['維護',1-.55*p.short], ['空優',!sea && control>=60?1.06:1],
                    ['東線後勤',1+(u==='de' && v==='su'?this.mod(u,'push'):0)], ['佔領政策',this.threat(home)>0?recovery(home):1],
                    ['作戰方針與整補',scale], ['季節',sea?1:this.season(dest,u).factor], ['北進',u==='jp'&&v==='su'&&!sea&&this.has(u,'kwan')?1.12:1]
                ];
                const capped = Math.max(0,factors.reduce((x,[,n])=>x*n,amount));
                if (u===this.player) {
                    const active=factors.filter(([,n])=>n!==1).sort((a,b)=>a[1]-b[1]);
                    explain('基礎 '+base.toFixed(1)+' → 戰役與情報 '+amount.toFixed(1)+' → 修正後 '+capped.toFixed(1));
                    if(active.length) explain(active.map(([name,n])=>name+' ×'+n.toFixed(2)).join(' · '));
                    if(amount<=0) explain('攻勢停滯，請集中兵力或另選突破口。');
                    else if(active[0]?.[1]<1) explain('最大阻力 · '+active[0][0]);
                }
                return (defensive ? Math.min(Math.abs(prev), capped) : capped) + (reverse ? Math.min(Math.abs(prev), capped) * (own?.recover || 0) / 100 : 0);
            };
            // 海上運力限制進攻，守方不因海峽而削弱本土防衛。
            const offense = (u, dest, strength, other) => {
                const v = u === i ? j : i, c = this.nations[u], d = this.nations[v], r = provinceIndex[dest];
                const [, ta, td, ia, id] = terrainTable[r.terrain];
                const landing = sea && c.control[z] < 60;
                const local = (i, t, h) => {
                    const n = this.nations[i], tank = n.tanks * 1.8 * (1 - .95 * weekSupply[i].gap);
                    return (tank * t + (n.army - n.tanks) * h) / Math.max(.01, tank + n.army - n.tanks);
                };
                const adjust = r.terrain === 'mountain' && this.season(dest, u).wet && this.trained(u, 3) ? .4 : 0;
                const terrainGain = r.terrain === 'mountain' && this.trained(u, 2) ? 1.2 : r.terrain === 'urban' && this.trained(u, 6) ? 1.15 : 1;
                const attack = strength * terrainGain * local(u, (ta + (1 - ta) * adjust) * (landing ? .6 : 1), (ia + (1 - ia) * adjust) * (landing ? .85 : 1)) * this.transport(u, dest, sea, z) * (!sea && c.office.staff[2] === 0 ? 1.08 : 1);
                const defend = other * local(v, td, id);
                const breakthrough = r.terrain === 'plains' && c.tanks * position(u).share > d.tanks * position(v).share;
                const shield = this.core(dest) === v ? (breakthrough ? .10 : .20) : 0;
                const diff = (l, r) => (l - r) / Math.max(1, l + r);
                const total = 32 * .25 * diff(forces[u] * haul(u), forces[v] * haul(v)), edge = 32 * .75 * diff(attack * haul(u), defend * haul(v) * (this.has(v, 'incorporate') ? 1.12 : 1));
                if (u === this.player) {
                    const label = position(u).key;
                    const details = (this.lineReview[label] ??= []);
                    details.push(provinceIndex[u === i ? a : b].name + ' → ' + r.name + ' ｜ ' + terrainTable[r.terrain][0] + '<br>局部攻防 '+attack.toFixed(1)+' ／ '+defend.toFixed(1)+'<br>總量 ' + total.toFixed(1) + ' ／ 局部 ' + edge.toFixed(1) + ' ／ 核心減傷 ' + Math.round(shield * 100) + '%<br>調度損失 我 ' + Math.round((1 - haul(u)) * 100) + '% · 敵 ' + Math.round((1 - haul(v)) * 100) + '%' + (sea ? ' · 登陸制海 ' + Math.round(c.control[z]) + '%' : '<br>' + this.season(dest, u).text) + '<br>國策與方針基礎修正 ' + (this.pressure(u, v, dest, 0)).toFixed(1) + ' ／ 破譯 ' + (this.buff(u, v, 1) ? 8 : 0));
                }
                return (total + edge) * (1 - shield);
            };
            const position = (u) => positions.get(this.frontKey(u, u === i ? j : i, sea));
            // 依戰線分配總兵力，同一線再依相鄰邊界數折減效率。攻守雙方採同一尺度。
            const force = (u, base) => {
                const f=position(u), goal=this.objectives[f.key], dest=u===i?b:a;
                const weight=goal===dest?2:1;
                return base*f.share*weight/(f.lines+(f.priorityLines||0));
            };
            const guard = (u) => {
                const line = position(u).key, d = this.strategy(line);
                const elsewhere = this.policiesAt(u).some(f => f.otherGuard && f !== d);
                return [1, 1.25, .84, .9][position(u).mode] * (1 + (d?.guard || 0) / 100 - (elsewhere ? .15 : 0) - (this.restUntil[line] > this.day ? .2 : 0));
            };
            const left = force(i, x), right = force(j, y);
            const forward = advance(i, j, b, offense(i, b, left, right * guard(j)), a);
            const reverse = advance(j, i, a, offense(j, a, right, left * guard(i)), b);
            const value = prev + forward - reverse;
            if (i === this.player || j === this.player) {
                const report = this.lineReview[position(this.player).key];
                report[report.length - 1] += '<br>我方 ' + (i === this.player ? forward : reverse).toFixed(1) + ' − 敵方 ' + (i === this.player ? reverse : forward).toFixed(1) + ' ＝ 本週淨推進 ' + ((value - prev) * (i === this.player ? 1 : -1)).toFixed(1) + ' 點';
            }
            // 雙方都無法渡海時，陸軍留在岸上，不累積會戰週數或傷亡。
            if (sea && forward === 0 && reverse === 0) {
                this.fronts[key] = prev;
                continue;
            }
            battle.weeks++;
            battle.effort += left + right;
            this.fronts[key] = value;
            if (Math.abs(value) >= 100)
                updates.push(value > 0 ? [a, b, i] : [b, a, j]);
            for (const [u, v] of [[i, j], [j, i]]) {
                const c = this.nations[u], front = position(u);
                const exposure = (1 + (this.strategy(front.key)?.losses || 0) / 100) * [1, .8, .45, 1.35][front.mode];
                const surge = this.activeOp('typhoon', 0, u) || this.activeOp('olympic', 0, u) ? 2 : 1;
                const pressureLoss = (.12 + Math.min(1.5, force(v, forces[v]) * haul(v) / 150)) / Math.sqrt(count[u]) / (sea ? front.lines : 1);
                // 依現役規模與接壤數分攤損失，保留高風險作戰的額外代價。
                const ceiling = Math.max(.02, c.army * .025 / count[u]);
                const loss = Math.min(c.army, Math.min(ceiling, pressureLoss) * exposure * surge);
                const share = c.tanks / Math.max(.001, c.army);
                const gear = Math.min(c.stock, loss * (2 + share * 5));
                c.stock -= gear;
                [loss * (1 - share), loss * share, 0, 0, gear].forEach((v, k) => { c.weekWear[k] += v; c.wear[k] += v; });
                c.tanks = Math.max(0, c.tanks - loss * share);
                c.army = Math.max(0, c.army - loss);
                c.casualties += loss * (.6 - .38 * share);
                this.population(u);
                const line = position(u).key;
                this.weeklyLoss[line] = (this.weeklyLoss[line] || 0) + loss;
                this.losses[u + ':' + v] = (this.losses[u + ':' + v] || 0) + loss;
            }
        }
        for (const [a, b, i] of updates)
            if (this.owners[a] === i && this.war(i, this.owners[b]))
                this.capture(b, i, a);
        this.transitDay();
        for (const i of ids)
            this.capitulate(i);
        this.updateModifiers();
    }
    bridgeAccordActive() { return this.has('cn', 'normalize') || this.has('jp', 'alt_dual_law') || this.has('jp', 'alt_taisho_law'); }
    currentEvent() {
        const e = events[this.pending];
        if (e?.when?.flag !== 'bridge')
            return e;
        if (this.day < this.cease['cn:jp'] && this.bridgeAccordActive())
            return bridgeAccord;
        if (!this.friendly('cn', 'jp'))
            return e;
        const leader = this.leaders[this.nations.cn.bloc];
        const mediator = leader && !['cn', 'jp'].includes(leader) && this.active(leader) && this.friendly('cn', leader) ? this.title(leader) : '陣營理事會';
        const leaving = leader === 'jp' || (this.player === 'cn' && leader !== 'cn') ? 'cn' : 'jp';
        return bridgeCrisis(this.faction('cn'), mediator, leaving, this.title(leaving));
    }
    // 模擬條件與事件文案分離。載入舊檔及按下決議時也會重新檢查。
    easternEvent(id) {
        const o = this.owners;
        const blocked = (a,b) => !this.active(a) || !this.active(b) || this.friendly(a,b) ||
            this.war(a,b) || this.pacts[pair(a,b)] > this.day || this.cease[pair(a,b)] > this.day;
        if (id === 'partition') {
            return this.pact && this.pacts['de:su'] > this.day && !this.war('de','su') &&
                this.active('de') && this.active('su') && this.war('de','pl') &&
                !this.has('de','axis') && !this.has('de','woo') && !this.has('de','peace') &&
                !this.friendly('su','pl') && !this.war('su','pl') && !(this.cease['pl:su'] > this.day) &&
                !(this.pacts['pl:su'] > this.day) && !this.guarantees.includes('su:pl') &&
                ['pl','poz','kra'].some(r=>o[r]==='de') && ['vil','lw'].every(r=>['de','pl'].includes(o[r]));
        }
        if (id === 'winterWar') {
            return this.date() < '1940-03-13' && o.len==='su' && o.fi==='fi' &&
                !blocked('su','fi') && !this.foes('fi').length && !this.war('de','su') &&
                !this.nations.fi.bloc && !this.guarantees.includes('su:fi') &&
                this.losses['su:fi'] === undefined && this.rel('su','fi') < 30;
        }
        return id === 'winterPeace' && this.war('su','fi') && o.fi==='fi' && o.len==='su' &&
            this.winterStart !== undefined && this.since['fi:su']===this.winterStart && this.day-this.winterStart>=42;
    }
    easternDecision(id, choice) {
        if (id === 'partition') {
            if (choice===0) {
                for (const r of ['vil','lw']) this.transfer(r,'su','秘密議定書');
                this.change('su','de',15);
                this.tension(10,'瓜分波蘭');
                this.capitulate('pl');
            } else {
                this.change('su','de',-25);
                this.grant('pl',{ws:10});
            }
        } else if (id === 'winterWar') {
            if (choice===0) {
                this.declare('su','fi');
                this.winterStart=this.day;
                this.nations.fi.stock=Math.min(this.storage('fi').stock,this.nations.fi.stock+20);
                this.change('su','uk',-15);
            } else {
                this.pacts['fi:su']=this.day+365;
                this.grant('su',{st:3,ws:-5});
            }
        } else if (id === 'winterPeace') {
            if (choice===0) {
                this.peace('su','fi');
                this.cease['fi:su']=this.day+180;
                this.grant('su',{st:4});
                this.tension(-4,'莫斯科和談');
            } else {
                this.grant('su',{ws:5,st:-5});
                this.nations.fi.stock=Math.min(this.storage('fi').stock,this.nations.fi.stock+15);
            }
        }
    }
    eligible(index) {
        const e = events[index], w = e.when, o = this.owners;
        if (this.date() < e.date || this.seen.includes(index))
            return false;
        if (e.id) return this.easternEvent(e.id);
        if (e.choices.some(c => c.war) || ['巴巴羅薩計畫', '法國戰役', '租借法案', '蘇德互不侵犯條約'].includes(e.title))
            return false;
        if ((this.has('de', 'peace') || this.has('de', 'china')) && /慕尼黑|萊茵蘭|波蘭戰役/.test(e.title))
            return false;
        const viable = (i) => this.active(i) && !this.defeated.includes(i);
        if (w?.focus && !viable(w.focus[0]) || w?.war && !w.war.every(viable))
            return false;
        if (['慕尼黑協定', '歐洲安全會議', '萊茵蘭非軍事區危機'].includes(e.title)) {
            if (!['de', 'uk', 'fr'].every(viable) || this.union || o.core !== 'de' || o.brit !== 'uk' || o.nf !== 'fr')
                return false;
            if (['uk', 'fr'].some(j => this.war('de', j) || this.friendly('de', j) || this.losses['de:' + j] !== undefined) || this.war('uk', 'fr'))
                return false;
            if (e.title === '萊茵蘭非軍事區危機')
                return o.rh === 'de' && this.date() < '1937';
            if (this.date() >= '1939-03-15')
                return false;
            if (e.title === '慕尼黑協定' && (!viable('cz') || o.cz !== 'cz' || this.foes('cz').length || this.friendly('de', 'cz')))
                return false;
        }
        if (e.title === '中歐邊境危機' && (!viable('de') || this.war('de', 'at') || this.date() >= '1939'))
            return false;
        if (w?.flag === 'aid' && this.aid)
            return false;
        if (w?.after && !this.seen.some(k => events[k]?.title === w.after))
            return false;
        if (w?.owner && o[w.owner[0]] !== w.owner[1] || w?.war && !this.war(...w.war) || w?.focus && !this.has(...w.focus))
            return false;
        if (e.choices[0].war) {
            const [a, b] = e.choices[0].war;
            if (!this.active(a) || !this.active(b) || this.war(a, b))
                return false;
            if (this.day < (this.cease[pair(a, b)] || 0) && !(w?.flag === 'bridge' && this.bridgeAccordActive()))
                return false;
            if (this.friendly(a, b) && w?.flag !== 'bridge')
                return false;
        }
        switch (w?.flag) {
            case 'pact': return this.pact;
            case 'poland': return !this.has('de', 'woo');
            case 'aid': return this.active('us') && this.active('uk') && !this.war('us', 'uk') && !['fortress', 'a', 'alt_americas'].some(id => this.has('us', id) || this.nations.us.focus === id);
            case 'pacific': return !this.has('jp', 'alt_pacificUnion_law') && !this.has('us', 'fortress') && !this.has('jp', 'sea');
            case 'vichy': return this.union === 'vichy';
            case 'moscow': return o.by === 'de' || this.contested('mo') || o.mo === 'de';
            case 'ukraine': return this.contested('ua') || o.ua === 'de';
        }
        return true;
    }
    snapshot(i) {
        const c = this.nations[i];
        return { 民廠: c.civ, 軍廠: c.mil, 軍力: Math.floor(c.army), 政治點: Math.floor(c.pp), 穩定度: c.st, 支持度: c.ws, 人力: Math.floor(c.men), 海軍: c.navy, 空軍: c.air, 陣營: this.faction(i), 戰爭: this.foes(i).map(j => this.title(j)).join('、') || '無', 勝利點: this.total(i), 世代: [c.infantry, c.armor, c.fighter, c.ship].join('/') };
    }
    changes(i, before) {
        return Object.entries(this.snapshot(i)).filter(([k, v]) => before[k] !== v).map(([k, v]) => k + ' ' + before[k] + ' → ' + v).join(' · ');
    }
    finish(i, f) {
        if (f.id === 'eastOrder')
            for (const id of easternGoal)
                if (this.owners[id] === i) {
                    this.cores[id] = i;
                    this.liberated[id] = i;
                    delete this.occupations[id];
                }
        const c = this.nations[i];
        if (f.scenario)
            this.enact(i, f);
        if (f.id.startsWith('long2'))
            c.navy += 5;
        if (f.id.startsWith('long3'))
            c.air += 7;
        if (f.id.startsWith('long4'))
            c.office.fatigue = clamp(c.office.fatigue - 12);
        if (f.id === 'pact' && (!this.strict||i===this.player))
            this.pact = true;
        if (f.id === 'woo') {
            if (!c.bloc)
                c.bloc = 2;
            this.grant('pl', { bloc: c.bloc });
            this.change(i, 'pl', 60);
        }
        if (f.id === 'west')
            this.declare('de', 'fr');
        if (f.id === 'intervene')
            this.guarantees.push('fr:pl');
        if (f.id === 'oceans')
            c.navy += 24;
        if (f.title.includes('航空'))
            c.air += 15;
        if (['m', 'mm', 'mmm'].includes(f.id)) {
            const rank = ['m', 'mm', 'mmm'].indexOf(f.id) + 1;
            for (const key of ['armor', 'infantry', 'fighter', 'ship'])
                c[key] = Math.max(rank, c[key]);
        }
    }
    audit() {
        return history.map(([label, r, initial, date, after]) => {
            const expected = this.date() < date || this.date() >= (liberation[r] || '9999') ? initial : after;
            const ok = this.owners[r] === expected && (r !== 'sf' || this.date() < '1940-06-22' || this.date() >= '1944-08-25' || this.union === 'vichy');
            return { label, ok, actual: this.title(this.owners[r]), expected: r === 'sf' && this.date() >= '1940-06-22' && this.date() < '1944-08-25' ? '維琪法國' : this.title(expected) };
        });
    }
    checkUnion() {
        if (!this.union && !this.identity('uk') && !this.identity('fr') && !this.has('uk', 'empire') && this.friendly('uk', 'fr') && this.owners.nf !== 'fr' && this.surrender('fr') > 45 && this.active('fr') && this.active('uk') && !this.war('uk', 'fr')) {
            this.union = 'vote';
            this.vote = 'uk';
        }
    }
    consent(yes) {
        if (this.union !== 'vote')
            return;
        this.note(this.title(this.vote) + (yes ? '同意英法合併' : '否決英法合併'));
        if (yes && this.vote === 'uk') {
            this.vote = 'fr';
            return;
        }
        this.vote = '';
        const n = this.nations, u = n.uk, f = n.fr;
        if (!yes) {
            this.union = 'vichy';
            f.bloc = 0;
            f.focus = '';
            f.progress = 0;
            for (const j of this.foes('fr'))
                this.peace('fr', j);
            this.note('維琪政權成立，法國退出戰事');
            return;
        }
        const [v, m] = this.factories('fr'), [b, d] = this.factories('uk'), foes = this.foes('fr');
        this.union = 'merged';
        this.federalDay = this.day;
        this.formerFrance = this.player === 'fr';
        this.cohesion = 65 + (this.has('fr', 'union') ? 10 : 0) + (this.has('uk', 'proposal') ? 10 : 0);
        if (this.has('uk', 'proposal'))
            u.pp += 50;
        if (this.has('fr', 'union'))
            this.grant('uk', { st: 8 });
        for (const r of this.land('fr')) {
            this.transfer(r.id, 'uk', '聯邦合併');
            this.cores[r.id] = 'uk';
        }
        u.base = this.land('uk').reduce((s, r) => s + r.industry, 0);
        for (const r of this.land('uk'))
            if (r.owner === 'fr')
                delete this.damage[r.id];
        for (const k of ['army', 'tanks', 'men', 'navy', 'air', 'build', 'reserve', 'stock']) {
            u[k] += f[k];
            f[k] = 0;
        }
        this.population('uk');
        f.focus = '';
        for (const j of foes) {
            this.peace('fr', j);
            this.declare('uk', j);
        }
        if (this.player === 'fr') {
            this.player = 'uk';
            this.integration = null;
            this.corridor = null;
            this.goals = {};
        }
        this.record('外交', '英法聯邦成立', '整編 180 天，軍力效率 65%。巴黎失守期間凝聚力每月承壓。', 'nf', true);
    }
    infiltrate(j) {
        if (!this.active(j) || this.friendly('su', j) || this.revolt)
            return;
        this.intel[j] = (this.intel[j] || 0) + (this.has('su', 'export') ? 50 : 25);
        if (this.intel[j] >= 100) {
            this.revolt = j;
            this.intel[j] = 0;
        }
    }
    agitation(coup) {
        const i = this.revolt;
        if (!i)
            return;
        if (coup) {
            this.grant(i, { bloc: this.nations.su.bloc, st: -12 });
            this.change(i, 'su', 80);
        }
        else
            this.grant(i, { st: -30, army: -12 });
        this.note(this.title(i) + (coup ? '發生親蘇政變' : '爆發赤潮內亂'));
        this.revolt = '';
    }
    offer(a, b) {
        if (!this.war(a, b))
            return;
        for (const [front, [x, y, name]] of Object.entries(campaigns)) {
            if (pair(a, b) !== pair(x, y) || this.friendly(x, y) || !this.active(x) || !this.active(y))
                continue;
            for (const side of [x, y]) {
                const key = side + ':' + front, plan = this.plans[key];
                if (plan) {
                    if (plan.start < 0 && this.war(a, b))
                        this.activate(key);
                    continue;
                }
                if(this.strict&&front==='west'&&side!==this.player&&this.date()<'1940-05-10')continue;
                const options = Object.keys(doctrines).filter(k => doctrines[k].side === side && doctrines[k].front === front);
                if (side === 'cn' && this.has('cn', 'return'))
                    continue;
                if (!options.length || this.windows[key] > this.day)
                    continue;
                this.windows[key] = this.day + 30;
                if (this.player === side)
                    this.note(name + ' · 可於戰役方針選擇計畫');
                else
                    this.choose(options[0], side);
            }
        }
    }
    choose(id, i = this.player) {
        const d = doctrines[id];
        if (!d || i !== d.side)
            return false;
        const k = i + ':' + d.front, c = this.nations[i], cost = d.cost || 0;
        if (!(this.windows[k] > this.day) || this.plans[k] || c.pp < cost)
            return false;
        c.pp -= cost;
        if (cost)
            c.debt += 300;
        this.plans[k] = { id, start: -1, end: this.windows[k] };
        delete this.windows[k];
        const [a, b] = campaigns[d.front];
        if (this.war(a, b))
            this.activate(k);
        this.note(this.title(i) + '選定' + d.title);
        return true;
    }
    activate(k) {
        const p = this.plans[k];
        p.start = this.day;
        p.end = this.day + doctrines[p.id].days;
        if (doctrines[p.id].side !== this.player)
            this.record('戰報', this.title(doctrines[p.id].side) + ' · ' + doctrines[p.id].title, doctrines[p.id].detail, '', true);
        else
            this.bulletin(this.title(doctrines[p.id].side) + ' · ' + doctrines[p.id].title, doctrines[p.id].detail);
        if (p.id === 'lowlands') {
            this.alarm(8);
            for (const i of ['be', 'low', 'lu'])
                if (this.nations[i])
                    this.declare('de', i);
        }
        if (['wing', 'center'].includes(p.id))
            this.logistics = p.id;
    }
    running(id) {
        const d = doctrines[id], p = this.plans[d.side + ':' + d.front];
        return !!p && p.id === id && p.start >= 0 && p.end > this.day;
    }
    exposed() { return this.buff('fr', 'de', 1) || this.nations.de.control[5] < 40; }
    pressure(i, j, r, v) {
        const o = this.owners;
        if (i === 'de' && ['be', 'low', 'lu'].includes(r) && this.running('lowlands'))
            v += 8;
        if (i === 'de' && (j === 'fr' || j === 'uk' && this.union === 'merged') && ['nf', 'norm', 'als'].includes(r)) {
            if (this.running('arden'))
                return v + (this.exposed() ? -6 : this.running('reserve') ? 6 : 12);
            const c = this.nations.de;
            const lost = o.be === 'de' || o.low === 'de';
            if (this.running('reserve') || (this.running('frontal') || this.running('hold')) && (!lost || this.has('fr', 'extend'))) {
                v *= this.running('frontal') && c.armor >= 2 && c.infantry >= 2 && c.control[5] >= 60 ? .92 : .75;
            }
        }
        if (i === 'jp' && j === 'cn') {
            if (this.day - this.since[pair(i, j)] < 180 && this.has(i, 'invasion') && this.nations[i].fuel > 0)
                v *= 1.12;
            if (this.running('blitz') && ['ec', 'ah', 'zj', 'cc', 'jx', 'hn'].includes(r))
                v += 12;
            if (!this.has('cn', 'return')) {
                if (this.has('cn', 'delay'))
                    v *= .7;
                if (this.running('space'))
                    v *= .5;
            }
            if (this.nations.cn.air > this.nations.jp.air)
                v *= .85;
        }
        if (i === 'cn' && j === 'jp' && this.has(i, 'return') && 'nc sd sx cha man jl hl tw twc tws'.split(' ').includes(r))
            v += 15;
        if (i === 'jp' && this.has(i, 'north') && this.day >= this.unrest) {
            if (j === 'su')
                v += 9;
            if (siberia.includes(r) || ['hl', 'jl', 'hok'].includes(r))
                v += 7;
        }
        if (i === 'jp' && this.has(i, 'south') && ['ind', 'saig', 'lao', 'is'].includes(r))
            v += 12;
        if (i === 'de' && j === 'su') {
            if (this.running('center') && ['by', 'mo', 'vil'].includes(r) || this.running('wing') && ['ua', 'crime', 'cau', 'lw'].includes(r))
                v += 10;
        }
        return v;
    }
    shortage() {
        return this.war('de', 'su') && this.day - this.since[pair('de', 'su')] >= 180 && this.owners.mo !== 'de' && this.owners.cau !== 'de';
    }
    decisions() {
        const a = this.player, c = this.nations[a];
        const out = [
            ['空中協同演習 · 30 天制空貢獻 +20%，需 5% 燃料、10 軍備' + (c.airDrill > this.day ? '（剩 ' + (c.airDrill - this.day) + ' 天）' : ''), 45, c.airDrill <= this.day && c.air > 0 && c.fuel >= 5 && c.stock >= 10, () => { c.airDrill = this.day + 30; c.fuel -= 5; c.stock -= 10; }],
            ['更新裝甲與步砲世代', 60, c.armor < 3 || c.infantry < 3, () => { c.armor = Math.min(3, c.armor + 1); c.infantry = Math.min(3, c.infantry + 1); }]
        ];
        if (a === 'us')
            for (const j of this.foes(a)) {
                const t = this.nations[j];
                out.push(['戰略打擊 · ' + this.title(j) + '（須完成威懾計畫並到達 1943 年）', 100, this.has(a, 'manhattan') && this.date() >= '1943' && t.threshold === 100, () => {
                        this.storageLoss(j, .2);
                        t.civ = Math.ceil(t.civ * .7);
                        t.mil = Math.ceil(t.mil * .7);
                        t.threshold = 70;
                        this.capitulate(j);
                    }]);
            }
        return out;
    }
    decide(index) {
        const action = this.decisions()[index], c = this.nations[this.player];
        if (!action || !action[2] || c.pp < action[1])
            return false;
        c.pp -= action[1];
        action[3]();
        this.note(action[0]);
        return true;
    }
    date(offset = 0) { return new Date(Date.UTC(1936, 0, 1 + (this.day + offset))).toISOString().slice(0, 10); }
    note(m) { if (m)
        this.record('政務', m); }
    land(i) { return regions.filter(r => this.owners[r.id] === i); }
    active(i) { return Object.values(this.owners).includes(i); }
    factories(i) {
        const areas = this.land(i).map(r => this.areaFactories(r.id));
        const market = this.mandate(i) === 'market' ? 2 * this.partners(i, this.scenario(i)).length : 0;
        return [0, 1].map(k => Math.round(100 * (areas.reduce((s, r) => s + r[k], 0) + (k ? 0 : market))) / 100);
    }
    power(i) {
        if (!this.active(i))
            return 0;
        const c = this.nations[i], p = this.production(i);
        return (i === 'cn' && this.has(i, 'rectify') && !this.has(i, 'incorporate') ? (this.has(i, 'unifyStaff') ? .95 : .90) : 1) * (c.command[0] ? 1.08 : 1) * (1 - .45 * p.short) * this.efficiency(i) * (1 - c.office.fatigue * .002) * (c.army - c.tanks + c.tanks * 1.8 * (1 - .95 * p.gap) + .12 * (c.navy + c.air) * p.fuel) * Math.min(1.1, p.supply / Math.max(1, p.need)) * (1 + .035 * (c.armor * (c.armor >= 2 ? 1 - .5 * p.tungstenGap : 1) + c.infantry * (c.infantry >= 2 ? 1 - .5 * p.tungstenGap : 1))) * (.85 + Math.min(.25, p.m / 160)) * (c.stock < 5 ? .75 : 1) * (c.bloc === 5 ? 1.15 : 1);
    }
    friendly(a, b) { return !!this.nations[a].bloc && this.nations[a].bloc === this.nations[b].bloc; }
    rel(a, b) { return this.relations[pair(a, b)] ?? (this.friendly(a, b) ? 55 : 0); }
    change(a, b, v) { this.relations[pair(a, b)] = clamp(this.rel(a, b) + v, -100); }
    war(a, b) { return this.wars.includes(pair(a, b)); }
    foes(a) {
        const result = [];
        for (const k of this.wars) {
            if (k.startsWith(a + ':'))
                result.push(k.slice(a.length + 1));
            else if (k.endsWith(':' + a))
                result.push(k.slice(0, -a.length - 1));
        }
        return result;
    }
    declare(a, b, call = true) {
        if (call && !this.intervene(a, b) || a === b || this.war(a, b) || !this.active(a) || !this.active(b) || this.friendly(a, b))
            return;
        if (this.day < (this.cease[pair(a, b)] || 0))
            return;
        if (this.pacts[pair(a, b)] > this.day)
            return;
        if (!this.foes(a).length)
            this.nations[a].lastGain = this.day;
        if (!this.foes(b).length)
            this.nations[b].lastGain = this.day;
        if (pair(a, b) === 'de:su')
            this.pact = false;
        this.merits[a+':'+b]=this.merits[b+':'+a]=0;
        if([a,b].includes(this.player))this.peaceDays=0;
        this.losses[a + ':' + b] = this.losses[b + ':' + a] = 0;
        this.tension(call ? 8 : 3, this.title(a) + '對' + this.title(b) + '宣戰');
        this.grant(b, { ws: 15 });
        this.acquired[a + ':' + b] = [];
        this.acquired[b + ':' + a] = [];
        if(this.guarantees.includes(a+':'+b))this.reputation(a,-25,'侵略受保障國');
        this.guarantees = this.guarantees.filter(k => k !== a + ':' + b && k !== b + ':' + a);
        if (a === this.player || b === this.player)
            delete this.accessUntil[a === this.player ? b : a];
        this.sever(a, b);
        this.aggressors[pair(a,b)]=a;
        this.wars.push(pair(a, b));
        this.chinaCrisis();
        this.since[pair(a, b)] = this.day;
        this.offer(a, b);
        if (pair(a, b) === 'cn:jp' && !this.has('jp', 'sea'))
            this.embargo = true;
        this.relations[pair(a, b)] = -100;
        this.record('外交', this.title(a) + '向' + this.title(b) + '宣戰');
        this.updateModifiers();
        if (call)
            for (const i of ids)
                if (this.guarantees.includes(i + ':' + b)&&!this.war(i,a)){
                    this.declare(i, a, false);
                    delete this.aggressors[pair(i,a)];
                }
    }
    peace(a, b) {
        for (const sea of [false, true])
            for (const key of [this.frontKey(a, b, sea), this.frontKey(b, a, sea)])
                this.stopStrategy(key);
        for (const [i, j] of [[a, b], [b, a]])
            if (this.boss(i) && this.joint[this.nations[i].bloc] === j)
                delete this.joint[this.nations[i].bloc];
        for (const sea of [false, true]) {
            delete this.orders[this.frontKey(a, b, sea)];
            delete this.orders[this.frontKey(b, a, sea)];
        }
        for (const sea of [false, true]) {
            delete this.lineReview[this.frontKey(a, b, sea)];
            delete this.lineReview[this.frontKey(b, a, sea)];
        }
        delete this.aggressors[pair(a,b)];
        for(const sea of [false,true]){
            delete this.objectives[this.frontKey(a,b,sea)];
            delete this.objectives[this.frontKey(b,a,sea)];
        }
        delete this.since[pair(a, b)];
        for (const k of Object.keys(this.fronts)) {
            const [x, y] = k.split(':');
            if (pair(this.owners[x], this.owners[y]) === pair(a, b)) {
                delete this.fronts[k];
                delete this.battles[k];
            }
        }
        if (pair(a, b) === 'cn:jp')
            this.embargo = false;
        if (pair(a, b) === 'de:su')
            this.logistics = '';
        for (const [front, [x, y]] of Object.entries(campaigns))
            if (pair(a, b) === pair(x, y))
                for (const i of [x, y]) {
                    delete this.plans[i + ':' + front];
                    delete this.windows[i + ':' + front];
                }
        this.wars = this.wars.filter(w => w !== pair(a, b));
        for (const u of [a, b])
            if (!this.foes(u).length) {
                this.nations[u].lost.fill(0);
                this.nations[u].control.fill(50);
            }
        this.relations[pair(a, b)] = 0;
        this.updateModifiers();
    }
    grant(i, b) {
        const c = this.nations[i];
        for (const k of Object.keys(b)) {
            const v = b[k];
            if (k === 'bloc') {
                if (c.bloc && c.bloc !== v || v && this.foes(i).some(j => this.nations[j].bloc === v))
                    continue;
                c.bloc = v;
                for (const j of this.foes(i))
                    if (this.friendly(i, j))
                        this.peace(i, j);
            }
            else if (k === 'men') {
                c.pool += v;
                this.population(i);
            }
            else if (k === 'st' || k === 'ws')
                c[k] = Math.round(clamp(c[k] + v) * 10) / 10;
            else {
                c[k] = Math.max(1, c[k] + v);
                if (k === 'army')
                    this.population(i);
            }
        }
    }
    auxiliary(f) {
        return !!f && !f.scenario && !triggers[f.id] &&
            (['i','ii','iii','m','mm','mmm','storage'].includes(f.id) ||
            f.id.startsWith('development') || f.id.startsWith('long') && f.x<4);
    }
    auxRate(i) { return this.stability(i)<30?0:.6; }
    can(i, f) {
        const c = this.nations[i];
        const running = [c.focus, c.second].filter(Boolean);
        if (running.length + Number(i === this.player && !!this.integration) >= 2 || running.includes(f.id))
            return false;
        if (c.focus && (!this.auxRate(i) ||
            (!this.auxiliary(f) && !this.auxiliary(tree(i).find(q=>q.id===c.focus)))))return false;
        if (running.some(id => this.unavailable(i, f, id)))
            return false;
        return (!f.any || f.any.some(k => c.done.includes(k))) && !c.done.includes(f.id) && f.needs.every(k => c.done.includes(k)) && !this.blocked(i, f) && !this.condition(i, f.id);
    }
    start(i, id) {
        const f = tree(i).find(x => x.id === id);
        if (!f || !this.can(i, f) || !this.active(i))
            return false;
        const c = this.nations[i];
        if (!c.focus) {
            c.focus = id;
            c.progress = 0;
        }
        else {
            // 先選建設再選大戰略時，將建設移至輔槽並保留進度。
            if (!this.auxiliary(f)) {
                c.second = c.focus;
                c.secondDays = c.progress;
                c.focus = id;
                c.progress = 0;
            } else {
                c.second = id;
                c.secondDays = 0;
            }
        }
        return true;
    }
    actions(i) {
        const a = this.player, c = this.nations[a], b = this.nations[i], g = this.goals[i];
        const ok = this.intervene(a, i) && i !== a && this.active(i) && this.active(a) && !this.war(a, i);
        return [
            ['改善關係', 15, ok && this.rel(a, i) < 100, '雙邊關係 +25'],
            ['請求加入陣營', 40, ok && !!b.bloc && !c.bloc && (a !== 'cn' || this.chinaAccepts(b.bloc)) && this.rel(a, i) >= 40 && !this.foes(a).some(j => this.friendly(i, j)), a === 'cn' && !this.chinaAccepts(b.bloc) ? '與已選外交路線互斥' : '我方中立、對方有陣營且關係至少 40'],
            ['保證獨立', 25, ok && !this.guarantees.includes(a + ':' + i), '對方遭宣戰時自動介入'],
            ['正當化戰爭目標', 35, ok && !this.friendly(a, i) && g === undefined, '準備 30 天，雙邊關係 −30'],
            ['宣戰', 10, ok && this.day >= (this.pacts[pair(a, i)] || 0) && this.day >= (this.cease[pair(a, i)] || 0) && !this.friendly(a, i) && (this.alert >= 75 || g !== undefined && this.day >= g), '須完成正當化或緊張度 75%，不得違反條約或攻擊盟友'],
            ['請求保障獨立', 25, ok && this.credit(a)>=40 && this.intervene(i, a) && !this.guarantees.includes(i + ':' + a) && this.rel(a, i) >= 40 && this.stability(i) >= 30 && !this.foes(a).some(j => this.friendly(i, j)), this.guarantees.includes(i + ':' + a) ? '已獲對方保障' : '己方信用至少 40、好感至少 40、對方穩定至少 30%，不可與我方敵人結盟或受孤立政策限制。日後遇襲時對方將參戰，受既有條約與陣營限制。'],
            ['請求借道作戰', 20, ok && !this.friendly(a, i) && !(this.accessUntil[i] > this.day) && this.rel(a, i) >= 30 && this.stability(i) >= 30 && this.foes(a).some(j => this.war(i, j)), this.friendly(a, i) ? '盟友可直接借道' : this.accessUntil[i] > this.day ? '通行剩 ' + (this.accessUntil[i] - this.day) + ' 天' : '須有共同敵人、好感至少 30、對方穩定至少 30%。取得 180 天通行權。']
        ];
    }
    act(i, k) {
        const [label, cost, allow] = this.actions(i)[k], a = this.player, c = this.nations[a];
        if (!allow || c.pp < cost)
            return false;
        c.pp -= cost;
        if (k === 0)
            this.change(a, i, 25);
        if (k === 1)
            c.bloc = this.nations[i].bloc;
        if (k === 2)
            this.guarantees.push(a + ':' + i);
        if (k === 5)
            this.guarantees.push(i + ':' + a);
        if (k === 6)
            this.accessUntil[i] = this.day + 180;
        if (k === 3) {
            this.offer(a, i);
            this.goals[i] = this.day + 30;
            this.change(a, i, -30);
        }
        if (k === 4) {
            if(this.goals[i]===undefined||this.goals[i]>this.day)this.reputation(a,-20,'未完成正當化即宣戰');
            this.declare(a, i);
            delete this.goals[i];
        }
        else
            this.note(this.title(i) + ' · ' + label);
        return true;
    }
    capture(r, i, source = '') {
        const old = this.owners[r];
        if (old === i || !this.active(i))
            return;
        const line = this.frontKey(old, i, routes.some(l => l.includes(r) && l.includes(source)));
        if (this.strategy(line)?.scorch)
            this.scorched[r] = this.day + 90;
        else
            delete this.scorched[r];
        this.transfer(r, i, '', source);
        if(old==='pl'&&this.partitionPlan&&this.easternEvent('partition')){
            const k=events.findIndex(e=>e.id==='partition');
            if(!this.seen.includes(k)){
                this.seen.push(k);
                this.easternDecision('partition',this.partitionPlan==='yes'?0:1);
                this.record('外交','瓜分波蘭 · 預案執行',this.partitionPlan==='yes'?'東部兩區交由蘇聯':'拒絕劃界');
            }
        }
        this.checkUnion();
        this.capitulate(old);
        if (!this.active(old))
            for (const j of this.foes(old))
                this.peace(old, j);
        this.updateModifiers();
    }
    resolve(k) {
        const e = this.currentEvent();
        if (!e)
            return;
        if (!this.eligible(this.pending)) {
            this.pending = -1;
            return;
        }
        const o = e.choices[k];
        if (!o)
            return;
        this.seen.push(this.pending);
        const before = Object.fromEntries(ids.map(i => [i, this.snapshot(i)]));
        if (e.id) this.easternDecision(e.id,k);
        if (o.leave && !this.nations[o.leave].bloc)
            this.grant(o.leave, { bloc: 0 });
        if (o.truce) {
            const [a, b, days] = o.truce;
            this.cease[pair(a, b)] = this.day + days;
        }
        if (e.title === '租借法案' && k === 0)
            this.aid = true;
        if (o.move && !this.friendly(o.move[1], o.move[2]) && this.owners[o.move[0]] === o.move[2])
            this.capture(o.move[0], o.move[1]);
        if (o.grant && !(e.title === '租借法案' && k === 0))
            this.grant(...o.grant);
        if (o.peace)
            this.peace(o.peace[0], o.peace[1]);
        if (o.rel)
            this.change(...o.rel);
        if (o.truce || o.peace)
            this.tension(-4, e.title + ' · ' + o.label);
        else if (o.move || o.rel && o.rel[2] < 0 || o.war)
            this.tension(3, e.title + ' · ' + o.label);
        if (o.war)
            for (const j of o.war.slice(1))
                this.declare(o.war[0], j);
        this.record('事件', e.title + ' · ' + o.label, [o.desc, ...ids.map(i => { const diff = this.changes(i, before[i]); return diff ? this.title(i) + ' ' + diff : ''; })].filter(Boolean).join(' ／ '));
        this.pending = -1;
        this.updateModifiers();
    }
    monthly() {
        for(const i of ids)if(this.active(i)&&!this.foes(i).length&&this.credit(i)<60)this.reputation(i,1,'和平恢復');
        this.movementMonth();
        this.monthEffects();
        this.askSupport();
        if (this.running('space') && !this.has('cn', 'return'))
            this.grant('jp', { ws: -3 });
        if (this.player !== 'su' && this.has('su', 'export') && this.active('su')) {
            const j = ['pl', 'ro', 'fi', 'lv', 'ee'].find(j => this.active(j) && !this.friendly('su', j) && this.intel[j] !== 0);
            if (j)
                this.infiltrate(j);
        }
        for (const i of ids) {
            if (i === this.player || !this.active(i))
                continue;
            const c = this.nations[i], dual = tree(i).find(x => x.id === 'alt_dual');
            const f = this.strict ? strictFocus(this,i) : dual &&  this.can(i, dual) && Math.random() < (this.rel(i, 'cn') >= 20 ? .6 : .16) ? dual : tree(i).find(x => !['peace'].includes(x.id) && (x.id !== 'poland' || this.date() >= '1939-07') && (x.id !== 'invasion' || this.date() >= '1937-05') && !x.scenario && (!this.strict || !['rectify', 'congress'].includes(x.id)) && this.can(i, x) && !['woo', 'west', 'axis', 'china', 'north', 'sea', 'export', 'fortress', 'empire'].includes(x.id) && (x.id !== 'barb' || this.date() >= '1941-05') && (x.id !== 'south' || this.date() >= '1941-12') && (x.id !== 'lease' || this.date() >= '1941-03'));
            if (f)
                this.start(i, f.id);
            if (c.focus && !c.second && majors.includes(i)) {
                const dev = tree(i).find(q => (q.id.startsWith('long') || ['i', 'ii', 'iii', 'm', 'mm', 'mmm'].includes(q.id)) && this.can(i, q));
                if (dev)
                    this.start(i, dev.id);
            }
            if(majors.includes(i)){
                const p=this.production(i);
                if(p.net<0&&c.pp>=80&&c.projects.length<2)this.mobilize(8,i);
                if(c.office.research<0&&c.pp>=75&&p.net<0)this.study(i,2);
                if(this.foes(i).length){
                    c.office.airFocus=['cn','jp'].includes(i)?6:5;
                    c.office.seaFocus=['us','jp','cn'].includes(i)?3:1;
                    if(i==='us'&&this.war('us','jp'))c.office.airFocus=6;
                }
            }
            if (this.foes(i).length && c.pp >= 65) {
                for (const front of this.deployments(i)) {
                    if (this.strategy(front.key))
                        continue;
                    if(this.strict&&front.mode===3&&this.strategy(front.key)==null){
                        if(['blitz','spear','limit'].some(id=>this.startStrategy(i,front.key,id)))break;
                        continue;
                    }
                    const weak = front.threat >= 30 || this.power(i) < this.power(front.enemy);
                    const options = c.fuel < 15 ? ['continental', 'rebuild', 'elastic'] : weak ? ['depth', 'long', 'fort', 'britain', 'save', 'islands', 'elastic', 'hold'] : ['winter', 'blitz', 'arsenal', 'national', 'spear', 'limit'];
                    if (options.some(id => this.startStrategy(i, front.key, id)))
                        break;
                }
            }
            if (this.alert >= 25 && c.ws >= 40 && !c.draft)
                this.mobilize(5, i);
            if (this.alert >= 50 && c.ws >= 50 && !c.econ)
                this.mobilize(4, i);
            if (this.alert >= 50 && majors.includes(i))
                c.office.allocation = Math.max(c.office.allocation, this.alert >= 100 ? 70 : 60);
            if (this.alert >= 75 && !c.bloc && !this.strict && i !== 'cn' && this.foes(i).length) {
                const ally = majors.find(j => j !== this.player && j !== i && this.nations[j].bloc && this.rel(i, j) >= 35 && !this.war(i, j) && this.foes(i).some(t => this.war(j, t)) && !this.foes(i).some(t => this.friendly(j, t)));
                if (ally) {
                    c.bloc = this.nations[ally].bloc;
                    this.record('外交', this.title(i) + '與共同交戰國結盟', this.faction(i));
                }
            }
            if (c.army < countries[i][6] * (1.2 + .005 * this.alert))
                this.mobilize(2, i);
            if (i === 'jp' && this.claims['jp:cn'] > this.day)
                this.declare('jp', 'cn');
            if (this.strict || ['de', 'jp'].includes(i) || !majors.includes(i) || this.day < 1000 || this.foes(i).length)
                continue;
            for (const [x, y] of links) {
                const t = this.owners[x] === i ? this.owners[y] : this.owners[y] === i ? this.owners[x] : i;
                if (t === i || this.friendly(i, t))
                    continue;
                if ((this.rel(i, t) <= -50 && this.power(i) > this.power(t))) {
                    this.declare(i, t);
                    break;
                }
            }
        }
    }
    tick() {
        if(this.councils.length)return;
        if(this.crisis&&!this.crisis.seen)return;
        this.delegateNews();
        if (this.civilChoice === 'pending' || this.dualPending || this.opQueue.length || this.bulletins.length || this.extras.length || this.vote || this.revolt || this.pending !== -1 || !this.active(this.player))
            return;
        this.day++;
        if(this.strict)historyDay(this);
        if (this.reinforceChina >= 0 && this.day > this.reinforceChina && (this.day - this.reinforceChina) % 60 === 0 && this.day - this.reinforceChina <= 300 && this.war('jp', 'cn'))
            this.grant('cn', { army: 3 });
        this.settleBarter();
        this.treatyDay();
        this.climateDay();
        this.finishIntegration();
        this.recall();
        if (this.supportAsk && (this.day >= this.nextRequest - 150 || !this.canLend(this.player, this.supportAsk) || !this.foes(this.supportAsk).length))
            this.supportAsk = '';
        this.reviewStrategies();
        if (this.union === 'merged' && this.day === this.federalDay + 180)
            this.record('外交', '英法聯邦完成整編', '軍力效率恢復至 100%，海外部署仍受運力限制。', 'brit', true);
        for (const [k, p] of Object.entries(this.plans))
            if (p.end <= this.day && (p.start >= 0 || p.end < this.day))
                delete this.plans[k];
        for (const [k, end] of Object.entries(this.windows))
            if (end <= this.day)
                delete this.windows[k];
        if (this.unrest === this.day)
            this.note('日本軍部動盪平息，高寒作戰加成生效');
        for (const i of ids) {
            if (!this.active(i))
                continue;
            const c = this.nations[i];
            this.daily(i);
            for (const second of [false, true]) {
                const id = second ? c.second : c.focus;
                if (!id)
                    continue;
                const clear = () => { if (second) {
                    c.second = '';
                    c.secondDays = 0;
                }
                else {
                    c.focus = '';
                    c.progress = 0;
                } };
                const f = tree(i).find(x => x.id === id);
                if (!f) {
                    clear();
                    continue;
                }
                if(second)c.secondDays=Math.round((c.secondDays+this.auxRate(i))*10)/10;
                else c.progress++;
                if ((second ? c.secondDays : c.progress) >= f.days) {
                    const reason = this.blocked(i, f) ? '與已完成國策互斥' : this.condition(i, f.id);
                    if (reason) {
                        this.note(f.title + '中止 · ' + reason);
                        clear();
                        continue;
                    }
                    const before = this.known(i) ? Object.fromEntries(ids.map(j => [j, this.snapshot(j)])) : null;
                    const litres = this.volume(i);
                    c.done.push(f.id);
                    if (f.id === 'storage')
                        this.setVolume(i, litres);
                    clear();
                    const bonus = { ...f.bonus };
                    if (c.bloc >= 6 || i === 'su' && this.has('de', 'axis') || i === 'de' && this.has('de', 'axis') || i === 'jp' && this.has(i, 'sea') || i === 'us' && this.has(i, 'fortress') || c.bloc === 5)
                        delete bonus.bloc;
                    if (!majors.includes(i)) {
                        if (bonus.army)
                            bonus.army = Math.ceil(bonus.army * .15);
                        if (bonus.mil)
                            bonus.mil = 1;
                        if (bonus.civ)
                            bonus.civ = 1;
                        delete bonus.men;
                    }
                    this.grant(i, bonus);
                    if(!(this.strict&&i!==this.player&&f.id==='pact'&&this.date()<'1939-08-23'))this.effect(i, f.id);
                    this.finish(i, f);
                    this.updateModifiers();
                    if (['north', 'south', 'poland', 'invasion', 'barb', 'export'].includes(f.id))
                        this.tension(5, this.title(i) + ' · ' + f.title);
                    if (triggers[f.id] && f.id !== 'alt_dual') {
                        const key = { poland: '波蘭戰役', invasion: '盧溝橋事變', south: '太平洋', barb: '巴巴羅薩', west: '法國戰役' }[f.id];
                        const index = key ? events.findIndex(e => e.title.includes(key)) : -1;
                        if (index >= 0 && !this.seen.includes(index))
                            this.seen.push(index);
                        if (i !== this.player && !this.war(i, this.player))
                            this.record('戰報', this.title(i) + ' · ' + f.title, triggers[f.id], '', true);
                        else
                            this.bulletin(this.title(i) + ' · ' + f.title, triggers[f.id] + '。交戰對象 · ' + (this.foes(i).map(j => this.title(j)).join('、') || '無'));
                    }
                    if (before)
                        this.record('國策', this.title(i) + ' · ' + f.title, [f.desc, ...ids.map(j => { const diff = this.changes(j, before[j]); return diff ? this.title(j) + ' ' + diff : ''; })].filter(Boolean).join(' ／ ') || '國策進度 0 → 完成');
                }
            }
        }
        if (this.day % 7 === 0)
            this.weekly();
        this.checkCrisis();
        const d = this.date();
        if (d.endsWith('-01'))
            this.monthly();
        this.reviewOrders();
        this.peaceDays=this.foes(this.player).length?0:this.peaceDays+1;
        this.checkMedals();
        this.pending = events.findIndex((_, k) => this.eligible(k));
        if(this.partitionPlan&&events[this.pending]?.id==='partition')this.resolve(this.partitionPlan==='yes'?0:1);
        this.delegateNews();
        if (this.day % 7 !== 0 && this.war('de', 'su') && [90, 150, 180].includes(this.day - this.since['de:su']))
            this.updateModifiers();
    }
}
