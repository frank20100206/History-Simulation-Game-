import { factoryNames } from '../data/command.js';
import {lab,labAction} from './lab.js';
import { Game, ids } from '../core/game.js';
import { strategies, commodities } from '../data/strategies.js';
import { profile, routes } from '../data/mapData.js';
import { ports, sectors, policies } from '../data/dispatches.js';
import { tree } from '../data/focuses.js';
import {
    ui, app, tip, say, reg, countryName,
    offered, historyData, report, essay, fieldValue, fixed,
    unity, locate, linkage, dossier, guard, top,
    focusPage, openLanes, render, select, homeView, cameras,
    map, clampMap, panel, repaint, refreshAll, magnify,
    jump, pointers
} from './render.js';
import { dispatch } from '../core/actions.js';
import { serialize, save } from '../core/state.js';

export function bindListeners({loadLocal,loadFile}){
    const send=(type,...args)=>dispatch(ui.g,{type,args});
    app.addEventListener('toggle', event => {
        const lane = event.target;
        if (!(lane instanceof HTMLDetailsElement) || !lane.dataset.lane || !lane.isConnected)
            return;
        if (lane.open)
            openLanes.add(lane.dataset.lane);
        else
            openLanes.delete(lane.dataset.lane);
    }, true);
    function resumeCampaign(next) {
        const old = ui.g, wasPlaying = ui.playing;
        try {
            ui.g = next;
            ui.playing = true;
            ui.speed = 0;
            ui.popup = '';
            ui.zoom = -1;
            ui.mode = ui.page = ui.previousPage = -1;
            ui.preview = ui.expandedNode = ui.logFilter = ui.target = ui.lineKey = ui.tradePartner = ui.deepText = ui.rightPane = ui.lastMap = ui.lastFront = ui.lastWar = '';
            ui.agencyTarget = ids.find(i => i !== ui.g.player && ui.g.active(i)) || 'fr';
            ui.unread = 0;
            ui.shelf = 'base';
            openLanes.clear();
            select(ui.g.player);
            document.getElementById('telegrams')?.replaceChildren();
            render();
        }
        catch (error) {
            ui.g = old;
            ui.playing = wasPlaying;
            select(old.player);
            ui.lastMap = '';
            render();
            throw error;
        }
    }
    function importCampaign() {
        const picker = document.createElement('input');
        picker.type = 'file';
        picker.accept = '.json,application/json';
        picker.onchange = async () => {
            const file = picker.files?.[0];
            if (!file)
                return;
            try {
                const next = loadFile(await file.text());
                if (ui.playing && !confirm('載入「' + next.title(next.player) + '」 ' + next.date() + '？目前尚未儲存的進度會被取代，本機快速存檔會保留。'))
                    return;
                resumeCampaign(next);
                say('已匯入 ' + ui.g.date() + '，按「存檔」可更新本機快速存檔');
            }
            catch {
                say('無法匯入，請選擇《風暴前夕》匯出的完整 JSON 存檔');
            }
        };
        picker.click();
    }
    function run(cmd) {
        const [op, arg, recipient] = cmd.split(':');
        if(ui.popup==='notices'&&!['autoSlow','pauseFocus','pauseIntel','pauseFall','toggle','notices'].includes(op))ui.popup='';
        if(op==='lab'){labAction(arg,ui,render);if(!lab.busy||arg==='start')render();return;}
        if(ui.popup==='simulation'&&lab.busy)return;
        if(op==='objective')send('concentrate',arg,recipient);
        if(op==='mission')send('assignMission',+arg,+recipient);
        if(op==='ultimatum')ui.popup='ultimatum';
        if(op==='demand'){send('answerDemand',arg);ui.popup='';ui.speed=0;}
        if(op==='pauseFocus')ui.pauseFocus=!ui.pauseFocus;
        if(op==='autoSlow')ui.autoSlow=!ui.autoSlow;
        if(op==='slow')ui.slow=!ui.slow;
        if(op==='slowOrders')ui.fastOrders=!ui.fastOrders;
        if(op==='warRoom'||op==='medals')ui.popup=op;
        if(op==='draft')send('draft',arg,recipient);
        if(op==='ratify'&&send('ratify')){ui.popup='';ui.speed=0;}
        if(op==='commissionAlt')send('commissionAlt');
        if(op==='campaign')send('chooseOrder',arg,recipient);
        if(op==='partition'){send('partition',arg);say('已更新波蘭預案');}
        if (op === 'importSave') {
            importCampaign();
            return;
        }
        if (op === 'exportSave') {
            const url = URL.createObjectURL(new Blob([serialize(ui.g)], { type: 'application/json' }));
            const link = document.createElement('a');
            link.href = url;
            link.download = 'storm1936-save-' + ui.g.date() + '.json';
            link.click();
            window.setTimeout(() => URL.revokeObjectURL(url), 30000);
            return;
        }
        if (op === 'commission' && !send('appoint', +arg))
            say('需 30 政治點或已任命');
        if (op === 'historical')
            ui.highlightHistory = !ui.highlightHistory;
        if (['fuelHelp', 'menHelp', 'tension'].includes(op))
            ui.popup = op;
        if (op === 'civil')
            send('resolveCivil', arg === 'yes');
        if (op === 'weatherTech' || op === 'weatherPrep')
            send('equip', Number(arg), op === 'weatherPrep');
        if (op === 'eastTreaty' && confirm('依現狀停戰一年並由日本取得遠東三區？'))
            send('negotiateEast');
        if (op === 'unite' && confirm('向' + countryName(arg) + '提案？通過將合併領土與軍隊，花費 100 政治點。遭拒仍扣 25 點。')) {
            if (send('federate', arg)) {
                ui.target = '';
                ui.sel = ui.g.player;
                ui.region = '';
            }
        }
        if (op === 'sponsor' && confirm('花費 30 政治點支援' + countryName(arg) + '運動？與' + countryName(ui.agencyTarget) + '關係 −15，達 100 立即脫離。'))
            send('sponsor', ui.agencyTarget, arg);
        if (op === 'freeLand') {
            const sites = ui.g.groups(ui.g.player)[arg];
            if (sites && confirm('確定將' + sites.map(x => reg(x).name).join('、') + '移交給' + countryName(arg) + '？將失去當地工業、資源和人力。'))
                send('releaseLand',ui.g.player,arg);
        }
        if (op === 'withdraw' && confirm('立即撤離' + reg(arg).name + '，由' + countryName(recipient) + '接管？可能造成投降。'))
            send('withdraw', arg, recipient);
        if (['fullTree', 'market', 'balance'].includes(op))
            ui.popup = op;
        if (op === 'fullTree' && ui.shelf !== 'now') {
            app.querySelectorAll('.focusLane').forEach(el => openLanes.add(el.dataset.lane));
        }
        if (op === 'unassigned')
            ui.popup = 'unassigned';
        if (op === 'surplus')
            send('surplus');
        if (op === 'direct') {
            ui.lineKey = arg;
            ui.popup = 'direct';
        }
        if (op === 'strategy') {
            if (send('startStrategy', ui.g.player, ui.lineKey, arg)) {
                ui.popup = '';
                say('已下達 ' + strategies[arg].name);
            }
        }
        if (op === 'standDown')
            send('stopStrategy', ui.lineKey, true);
        if (op === 'ration')
            send('ration',arg);
        if (op === 'unity')
            say(send('integrate', arg) ? '統一國策已開始' : '尚未達成整合條件');
        if (op === 'sanction')
            send('sanction', arg);
        if (op === 'sell') {
            ui.selling = arg === '1';
            ui.tradePartner = '';
        }
        if (op === 'cancelExport') send('cancelExport',arg,ui.target);
        if (op === 'product') {
            ui.commodity = +arg;
            ui.tradeQty = 3;
        }
        if(op==='deal')ui.deal=arg;
        if(op==='tradeWith'){
            ui.tradePartner=arg;
            ui.selling=false;
            ui.popup='market';
            ui.commodity=Math.max(0,commodities.findIndex((_,k)=>ui.g.exportLimit(arg,k)>0));
        }
        if(op==='collective'&&confirm('對該國實施 180 天集體禁運？將消耗 50 政治點並降低關係。'))send('collective',arg);
        if (op === 'contract' && !(ui.selling ? send('sign', ui.tradePartner, ui.g.player, ui.commodity, ui.tradeQty, ui.deal) : send('sign', ui.g.player, ui.tradePartner, ui.commodity, ui.tradeQty, ui.deal)))
            say('無法簽約，請確認供應量與民廠');
        if (op === 'cancelDeal') send('cancelDeal',arg,ui.target);
        if (op === 'synth' || op === 'construct') {
            const [site, k] = op === 'synth' ? [ui.g.site(ui.g.player), '8'] : arg.split('-');
            if (!site || !send('mobilize', +k, ui.g.player, site)) {
                say('需有可用建築槽、40 政治點及空閒佇列');
                return;
            }
            say(reg(site).name + ' · ' + factoryNames[+k >= 8 ? +k - 6 : +k] + '已排入建設');
        }
        if (op === 'mineral')
            ui.resourceLayer = +arg;
        if(op==='assess'){ui.assessed=arg;ui.popup='assess';}
        if(op==='scout'){ui.agencyTarget=arg;ui.page=6;ui.sub[6]=0;ui.popup='';ui.rightPane='';}
        if(op==='layers')ui.popup='layers';
        if(op==='political'){ui.popup='';ui.mode=-1;}
        if (op === 'theater') {
            ui.popup='';
            ui.page = -1;
            ui.mode = +arg;
            if (ui.mode === 1)
                ui.sector = ui.g.nations[ui.g.player].office.seaFocus < 0 ? 1 : ui.g.nations[ui.g.player].office.seaFocus;
            if (ui.mode === 2)
                ui.sector = ui.g.nations[ui.g.player].office.airFocus < 0 ? 5 : ui.g.nations[ui.g.player].office.airFocus;
        }
        if (op === 'zone')
            ui.sector = +arg;
        if(op==='sub'){ui.sub[ui.page]=+arg;ui.previousPage=-1;}
        if(op==='tab'&&+arg===8&&ui.page===2)ui.sub[8]=0;
        if(op==='tab'&&+arg===6&&ui.page===3)ui.sub[6]=0;
        if(op==='tab'&&+arg===1)ui.popup='';
        if (op === 'tab') {
            if (+arg === 1 && !openLanes.size)
                for (let k = 0; k < 9; k++)
                    openLanes.add(ui.g.player + '-' + k);
            ui.page = ui.page === +arg ? -1 : +arg;
            if (ui.page === 1) {
                ui.popup = 'fullTree';
                ui.page = -1;
            }
            if (+arg === 1 && !ui.preview) {
                ui.preview = ui.g.nations[ui.g.player].focus || tree(ui.g.player).find(f => ui.g.can(ui.g.player, f))?.id || 'i';
                ui.shelf = 'jump';
            }
        }
        if (op === 'leaveBloc' && confirm('退出陣營會結束盟軍支援，現有戰爭仍持續。確定退出？'))
            send('exitBloc');
        if (op === 'reply') send('reply',arg,ui.target);
        if (op === 'pass') send('pass',arg,ui.target);
        if (op === 'strict')
            send('strict');
        if (op === 'dual') {
            send('answerDual', arg === '1');
            ui.speed = 0;
        }
        if (op === 'country') {
            ui.sub[3]=0;
            select(arg);
            ui.previousPage = -1;
        }
        if (op === 'ackIntel' || op === 'holdIntel') {
            send('ackIntel');
            if (op === 'holdIntel')
                ui.speed = 0;
        }
        if (op === 'ackNews') {
            send('ackNews');
            if (offered().length)
                ui.popup = 'plans';
        }
        if (op === 'launch')
            send('launch', ui.g.opQueue[0], +arg);
        if (op === 'land')
            ui.landFilter = +arg;
        if (op === 'repair' && !send('repair', arg))
            say('需要三座民廠且無未付工日');
        if (op === 'govern') {
            const [id, k] = arg.split('-');
            if (!send('policyChange', id, +k))
                say('政策尚在冷卻或政治點不足');
        }
        if (op === 'rename' || op === 'restoreName') {
            if (!send('rename', arg, op === 'rename' ? fieldValue('newName') : '', op === 'rename' ? fieldValue('shortName') : '', op === 'rename' && !!app.querySelector('#shared')?.checked))
                say('名稱限中文、英文、數字及空格');
            ui.lastMap = '';
            ui.deepText = '';
            document.getElementById('telegrams')?.replaceChildren();
        }
        if (op === 'generate') {
            void essay();
            return;
        }
        if (op === 'forget') {
            for (const k of Object.keys(localStorage))
                if (k.startsWith('stormAI:'))
                    localStorage.removeItem(k);
            app.querySelector('#secret').value = '';
            say('已清除本機金鑰');
            return;
        }
        if (op === 'copy') {
            if (!navigator.clipboard) {
                say('此瀏覽器不支援剪貼簿，請手動複製');
                return;
            }
            const h = historyData();
            navigator.clipboard.writeText(h.dossier + '\n' + (ui.deepText || h.sections.map(x => x.join('\n')).join('\n'))).then(() => say('已複製戰史')).catch(() => say('無法存取剪貼簿，請手動複製'));
            return;
        }
        if (['home', 'begin', 'load', 'restart'].includes(op)) {
            ui.page = op === 'home' ? 0 : -1;
            ui.rightPane = '';
            ui.lastWar = '';
            ui.unread = 0;
            ui.preview = '';
            ui.expandedNode = '';
            ui.previousPage = -1;
            ui.target = '';
            ui.landFilter = 0;
        }
        if (op === 'lanesOpen') {
            app.querySelectorAll('.focusLane').forEach(el => {
                el.open = arg === 'all';
                if (el.open)
                    openLanes.add(el.dataset.lane);
                else
                    openLanes.delete(el.dataset.lane);
            });
            return;
        }
        const sc = app.querySelector('.treeScroll'), tx = sc?.scrollLeft || 0, ty = sc?.scrollTop || 0;
        const oldPanel = app.querySelector('.modal'), oldScroll = oldPanel?.scrollTop || 0;
        const keep = ['study', 'appoint', 'release', 'refill', 'trade', 'allocate', 'works', 'priority', 'accord'].includes(op);
        if (keep && !send('officeAction', op, arg))
            say('資源不足或條件未滿足');
        if (op === 'order') {
            const [id, k] = arg.split('-');
            send('issue', id, k);
        }
        if (op === 'watch') {
            if (ui.mode > 0)
                ui.mode = +arg < 5 ? 1 : 2;
            ui.sector = +arg;
            ui.popup = 'watch';
            ui.speed = 0;
        }
        if (op === 'office')
            ui.officeTab = +arg;
        if (op === 'resetview' || op === 'plus' || op === 'minus') {
            const svg = app.querySelector('svg[data-t="' + arg + '"]');
            if (op === 'resetview') {
                Object.assign(cameras[+arg], homeView(+arg));
                repaint(svg);
            }
            else
                magnify(svg, op === 'plus' ? 1.5 : 1 / 1.5);
            return;
        }
        if (['fit', 'restart', 'load'].includes(op)) {
            cameras.forEach((c, t) => Object.assign(c, homeView(t)));
            ui.zoom = -1;
            ui.searchText = '';
            ui.city = '';
        }
        if (op === 'towns') {
            ui.showPlaces = !ui.showPlaces;
            ui.lastMap = '';
        }
        if (op === 'borders') {
            ui.showBorders = !ui.showBorders;
            ui.lastMap = '';
        }
        if (op === 'lanes') {
            ui.showLanes = !ui.showLanes;
            ui.lastMap = '';
        }
        if (op === 'pick') {
            select(arg);
            if (innerWidth <= 900)
                setTimeout(() => app.querySelector('aside')?.scrollIntoView({ behavior: 'smooth' }), 10);
        }
        if (op === 'home')
            select(ui.g.player);
        if (op === 'zoom') {
            const [x, y, k] = [[1930, 242, 5.4], [2960, 465, 3.1], [810, 350, 3.2], [1680, 1000, 1]][+arg];
            ui.zoom = +arg;
            Object.assign(cameras[0], { x, y, k });
        }
        if (op === 'layer') {
            if (ui.mode < 0)
                ui.political = !ui.political;
            ui.mode = -1;
        }
        if (op === 'begin') {
            send('begin',ui.sel);
            ui.playing = true;
            send('note', countryName(ui.sel) + '政府就任 · 請選擇國策');
            ui.region = '';
            ui.city = '';
        }
        if (op === 'speed')
            ui.speed = +arg;
        if (op === 'settings' || op === 'notices')
            ui.popup = op;
        if (op === 'tabUnity')
            ui.popup = 'unify';
        if (op === 'scale')
            ui.treeZoom = arg === 'reset' ? 1 : Math.max(.6, Math.min(1.6, ui.treeZoom + (arg === 'in' ? .1 : -.1)));
        if (op === 'metric')
            ui.popup = 'metric' + arg;
        if (op === 'fold') {
            ui.folded = !ui.folded;
            ui.page = -1;
        }
        if (op === 'dismiss')
            ui.page = -1;
        if (op === 'pauseIntel')
            send('pauseIntel');
        if (op === 'pauseFall')
            send('pauseFall');
        if (op === 'lightMap')
            ui.lightMap = !ui.lightMap;
        if (op === 'metricGo' || op === 'go') {
            ui.page = +arg;
            ui.sub[ui.page]=recipient?+recipient:0;
            ui.popup = '';
            ui.previousPage = -1;
        }
        if (op === 'readIntel') {
            ui.unread = 0;
            ui.rightPane = 'log';
            ui.logFilter = '情報';
            ui.page = -1;
        }
        if (op === 'inspectGov') {
            select(arg);
            ui.page = 0;ui.sub[0]=0;
            ui.rightPane = '';
        }
        if (op === 'pane') {
            ui.rightPane = ui.rightPane === arg ? '' : arg;
            if (innerWidth < 950)
                ui.page = -1;
        }
        if (op === 'peaceDesk') {
            select(arg);
            ui.page = 3;ui.sub[3]=0;
            ui.rightPane = '';
            ui.previousPage = -1;
        }
        if (op === 'milDesk') {
            ui.page = 5;ui.sub[5]=0;
            ui.rightPane = '';
            ui.previousPage = -1;
        }
        if (['go', 'tab', 'metricGo'].includes(op) && innerWidth < 950)
            ui.rightPane = '';
        if (['guide', 'reset', 'routes'].includes(op))
            ui.popup = op;
        if (op === 'shelf') {
            ui.expandedNode = '';
            ui.shelf = arg;
            const list = tree(ui.g.player);
            ui.preview = list.find(f => arg === 'now' ? ui.g.can(ui.g.player, f) : focusPage(f) === arg && ui.g.can(ui.g.player, f))?.id || list.find(f => focusPage(f) === arg)?.id || ui.preview;
        }
        if (op === 'preview' || op === 'related') {
            ui.popup = 'fullTree';
            ui.expandedNode = op === 'preview' && ui.expandedNode === arg ? '' : arg;
            ui.preview = arg;
            if (op === 'related')
                ui.shelf = 'jump';
        }
        if (op === 'close' || op === 'load' && ui.playing)
            ui.popup = '';
        if (op === 'plans')
            ui.popup = 'plans';
        if (op === 'plan' && send('choose', arg)) {
            ui.popup = '';
            say('戰役方針已登記');
        }
        if (op === 'decision' && send('decide', +arg)) {
            ui.popup = '';
            say('決議已生效');
        }
        if (op === 'consent') {
            send('consent', arg === '1');
            send('delegateNews');
            select(ui.g.player);
            ui.speed = 0;
        }
        if (op === 'revolt') {
            send('agitation', arg === '1');
            ui.popup = '';
            ui.speed = 0;
        }
        if (['finish', 'report'].includes(op)) {
            ui.popup = op;
            ui.speed = 0;
            ui.deepText = '';
        }
        if (op === 'filter') {
            if (arg === '情報')
                ui.unread = 0;
            ui.logFilter = arg;
            const el = app.querySelector('.journal');
            if (el)
                el.scrollTop = 0;
        }
        if (op === 'toggle')
            send('toggle');
        if (op === 'locate')
            locate(arg);
        if (op === 'ack' || op === 'inspect') {
            send('ackExtra');
            if (op === 'inspect')
                locate(arg);
            ui.speed = 0;
        }
        if (op === 'policy' && !send('policyChange', ui.region, +arg))
            say('無法切換政策');
        if (op === 'build' && !send('mobilize', +arg))
            say('資源或解鎖條件不足');
        if (op === 'reform' && !send('reform', +arg, ui.denounce))
            say('決議條件不足');
        if (op === 'agent') {
            const [slot, k] = arg.split('-').map(Number);
            if (!send('assign', slot, ui.agencyTarget, k))
                say('情報任務無法啟動');
        }
        if (op === 'cancel')
            send('assign', +arg, ui.agencyTarget, -1);
        if (['invite', 'kick', 'found', 'white', 'force', 'cede', 'call', 'joint', 'expedition'].includes(op)) {
            const name = app.querySelector('#blocName')?.value || '';
            const ok = send('diplomacy', op, ui.target, op === 'found' ? name : arg);
            say(ok ? '外交決議已執行' : op === 'invite' ? ui.g.invitation(ui.g.player, ui.target).refusal : '條件未滿足');
            if (ok)
                send('record', '外交', countryName(ui.g.player) + ' · ' + { invite: '邀請入盟', kick: '移出陣營', found: '成立陣營', white: '現狀停戰', force: '退出戰爭', cede: '割讓領土', call: '呼喚參戰', joint: '聯合進攻', expedition: '遠征軍支援' }[op] + ' ／ ' + (op === 'found' ? name : countryName(ui.target)));
        }
        if (op === 'restart' || op === 'load') {
            document.getElementById('telegrams')?.replaceChildren();
            ui.logFilter = '';
        }
        if (op === 'act' && send('act', ui.target, +arg)) {
            send('record', '外交', countryName(ui.g.player) + ' · ' + ui.g.actions(ui.target)[+arg][0] + ' ／ ' + countryName(ui.target));
            say('已執行外交行動');
            if (offered().length)
                ui.popup = 'plans';
        }
        if (op === 'focus') {
            const loss = ui.g.exclusions(ui.g.player, arg);
            const title = tree(ui.g.player).find(f => f.id === arg)?.title;
            if (loss.length && !window.confirm('確定推行「' + title + '」？\n完成後將永久封鎖下列國策：\n' + loss.map(f => f.title).join('、')))
                return;
            if (send('start', ui.g.player, arg)) {
                ui.popup = 'fullTree';
                say(ui.speed ? '國策已啟動' : '已選定國策，請按 1× 推進');
            }
        }
        if (op === 'event') {
            send('resolve', +arg);
            if (offered().length)
                ui.popup = 'plans';
            ui.speed = 0;
            say('決議已生效，請選擇速度繼續');
        }
        if (op === 'restart') {
            ui.mode = -1;
            openLanes.clear();
            ui.g = new Game();
            select('de');
            ui.playing = false;
            ui.speed = 0;
            ui.popup = '';
            ui.zoom = -1;
            ui.political = false;
        }
        if (op === 'save')
            ui.popup = '';
        if (op === 'save' || op === 'load')
            try {
                if (op === 'save') {
                    save(localStorage,ui.g);
                    say('已在本機儲存 ' + ui.g.date());
                }
                else {
                    const data = loadLocal();
                    if (!data) {
                        say('沒有快速存檔。下載的檔案請用「匯入 JSON」開啟');
                        return;
                    }
                    resumeCampaign(data);
                    say('已載入 ' + ui.g.date());
                    return;
                }
            }
            catch {
                say('無法存取存檔，請確認瀏覽器允許本機儲存');
            }
        slowForWar();
        render();
        const area = app.querySelector('.treeScroll');
        if (area) {
            if (op === 'related' || op === 'tab')
                area.querySelector('.pickedFocus')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
            else if (op !== 'shelf') {
                area.scrollTop = ty;
                area.scrollLeft = tx;
            }
        }
        if (keep || op === 'order') {
            const panel = app.querySelector('.modal');
            if (panel)
                panel.scrollTop = oldScroll;
        }
    }
    app.addEventListener('click', e => {
        const el = e.target.closest('[data-a],[data-r]');
        if (!el)
            return;
        const { r, a } = el.dataset;
        if (r) {
            if (ui.mode === 2)
                ui.sector = 5 + reg(r).t;
            if (ui.mode === 1) {
                const idx = ports.findIndex(row => row.includes(r));
                if (idx >= 0)
                    ui.sector = idx;
            }
            select(ui.g.owners[r], r);
            render();
            if (innerWidth <= 900)
                app.querySelector("aside")?.scrollIntoView({ behavior: "smooth" });
        }
        else if (a)
            run(a);
    });
    app.addEventListener('change', e => { const field = e.target; if (field.id === 'supplier' || field.id === 'quantity') {
        if (field.id === 'supplier')
            ui.tradePartner = field.value;
        else
            ui.tradeQty = +field.value;
        render();
        return;
    } if (field.id === 'allocation') {
        run('allocate:' + field.value);
        return;
    } if (field.id === 'intelTarget') {
        ui.agencyTarget = field.value;
        render();
    } ; if (field.id === 'enemy')
        ui.denounce = field.value; if (e.target.id !== 'nation')
        return; select(e.target.value); render(); });
    app.addEventListener('pointermove', e => {
        const el = e.target.closest('[data-r]'), id = el?.dataset.r;
        tip.hidden = !id;
        if (!id)
            return;
        const r = reg(id);
        tip.textContent = (el?.dataset.city ? el.dataset.city + ' · ' : '') + r.name + ' ｜ ' + countryName(ui.g.owners[id]) + '\n' + profile(id) + (ui.mode === 3 ? '\n' + commodities[ui.resourceLayer] + ' 基礎日產 ' + fixed(ui.g.yields(id)[ui.resourceLayer]) + '（未計徵用與損毀）' : '') + ' ｜ ' + ui.g.season(id).text + (ui.mode === 2 ? ' · ' + sectors[r.t + 5] + '空域 ' + ui.g.nations[ui.g.player].control[r.t + 5] + '%' : '') + (ui.g.scorched[id] > ui.g.day ? ' · 焦土剩 ' + (ui.g.scorched[id] - ui.g.day) + ' 天' : '') + '\n全國平均兵力（非實際駐軍） ' + guard(id) + (ui.g.occupied(id) ? ' ／ ' + policies[ui.g.policy(id)] : '') + linkage(id);
        tip.style.left = Math.max(4, Math.min(innerWidth - tip.offsetWidth - 8, e.clientX + 14)) + 'px';
        tip.style.top = Math.max(4, Math.min(innerHeight - tip.offsetHeight - 8, e.clientY + 18)) + 'px';
    });
    app.addEventListener('pointerleave', () => tip.hidden = true);
    document.addEventListener('keydown', e => {
        if(lab.busy){
            if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();run('lab:pause');}
            return;
        }
        if (e.target.tagName === 'INPUT')
            return;
        if (e.key === 'Escape') {
            if (ui.popup)
                run('close');
            else {
                ui.page = -1;
                ui.rightPane = '';
                render();
            }
        }
        if (e.key === 'Enter' && e.target.dataset.r) {
            const r = e.target.dataset.r;
            select(ui.g.owners[r], r);
            render();
        }
        if (e.code === 'Space' && ui.playing && !ui.g.intelInbox.length && !ui.popup && ui.g.pending < 0) {
            e.preventDefault();
            run('speed:' + (ui.speed ? 0 : 1));
        }
    });
    let elapsed=0;
    function slowForWar(){
        if(!ui.playing)return false;
        const current=ui.g.foes(ui.g.player);
        const danger=current.length&&ui.g.land(ui.g.player).some(r=>r.owner===ui.g.player&&r.capital&&ui.g.threat(r.id)>=60);
        const urgent=ui.lastSession===ui.g&&(current.some(i=>!ui.lastEnemies.includes(i))||danger&&!ui.wasDanger);
        ui.lastSession=ui.g;ui.lastEnemies=current;ui.wasDanger=danger;
        if(urgent&&ui.autoSlow&&ui.speed>1){
            ui.speed=1;say('新戰事或首都危急，已降至 1×');return true;
        }
        return false;
    }
    setInterval(() => {
        const deciding=!ui.fastOrders&&Object.keys(ui.g.windowsOpen).length>0;

        if(ui.g.councils.length||ui.g.crisis&&!ui.g.crisis.seen)return;
        if (document.activeElement?.matches("aside input,aside select") || pointers.size || !ui.playing || !ui.speed || ui.popup || ui.g.intelInbox.length || ui.g.pending >= 0 || !ui.g.active(ui.g.player) || app.matches(':active'))
            return;
        elapsed+=50;
        const interval=Math.max(deciding?1000:0,[0,2000,1000,500,250,100][ui.speed]*(ui.slow?2:1));
        if(elapsed<interval)return;
        elapsed=0;
        const count = offered().length;
        const player=ui.g.nations[ui.g.player],done=player.done.length;
        send('tick');
        slowForWar();
        if(ui.pauseFocus&&player.done.length>done){ui.speed=0;say('國策完成，已暫停');}
        if(ui.g.councils.length||ui.g.crisis&&!ui.g.crisis.seen)ui.speed=0;
        else if(offered().length>count){ui.popup='plans';ui.speed=0;}
        else if(ui.g.civilChoice==='pending'||ui.g.bulletins.length||ui.g.opQueue.length||ui.g.dualPending||ui.g.extras.length||ui.g.vote||ui.g.revolt||ui.g.pending>=0||!ui.g.active(ui.g.player))ui.speed=0;
        render(true);
    }, 50);
    app.addEventListener('submit', e => { if (e.target.id !== 'locate')
        return; e.preventDefault(); jump(document.querySelector('#query').value); });
    app.addEventListener('input', e => { if (e.target.id === 'query')
        ui.searchText = e.target.value; });
    app.addEventListener('submit', e => {
        const form = e.target;
        if (form.id !== 'findFocus')
            return;
        e.preventDefault();
        const term = form.querySelector('input').value.trim();
        const f = term && tree(ui.g.player).find(f => f.title.includes(term));
        if (f)
            run('related:' + f.id);
        else
            say('找不到這項國策');
    }, true);
    app.addEventListener('pointerdown', e => {
        const el = e.target.closest('.treeScroll');
        if (!el || e.pointerType !== 'mouse' || e.target.closest('button,summary'))
            return;
        el.setPointerCapture(e.pointerId);
        ui.scrollGrab = { el, x: e.clientX, y: e.clientY, sx: el.scrollLeft, sy: el.scrollTop };
    });
    app.addEventListener('pointermove', e => {
        if (ui.scrollGrab) {
            const { el, x, y, sx, sy } = ui.scrollGrab;
            el.scrollLeft = sx + x - e.clientX;
            el.scrollTop = sy + y - e.clientY;
        }
    });
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
        app.addEventListener(name, () => { ui.scrollGrab = undefined; });
    app.addEventListener('wheel', e => {
        const el = e.target.closest('.treeScroll');
        if (!el || !e.ctrlKey)
            return;
        e.preventDefault();
        run(e.deltaY > 0 ? 'scale:out' : 'scale:in');
    }, { passive: false });
    app.addEventListener('wheel', e => {
        const svg = e.target.closest('.geo');
        if (!svg || ui.popup)
            return;
        e.preventDefault();
        magnify(svg, Math.exp(-clampMap(e.deltaY * (e.deltaMode ? 16 : 1), -350, 350) * .0022), e.clientX, e.clientY);
    }, { passive: false });
    app.addEventListener('dblclick', e => {
        const svg = e.target.closest('.geo');
        if (svg)
            magnify(svg, 1.9, e.clientX, e.clientY);
    });
    app.addEventListener('pointerdown', e => {
        const svg = e.target.closest('.geo');
        if (e.target.closest('[data-a]') || !svg || e.button !== 0 || pointers.size && ui.canvas !== svg)
            return;
        if (!pointers.size) {
            ui.canvas = svg;
            ui.dragged = false;
            ui.downItem = e.target.closest('[data-r],[data-line]');
        }
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY });
        if (pointers.size > 1)
            ui.dragged = true;
        svg.setPointerCapture(e.pointerId);
    });
    app.addEventListener('pointermove', e => {
        const p = pointers.get(e.pointerId);
        if (!p || !ui.canvas)
            return;
        if (!ui.dragged && Math.hypot(e.clientX - p.ox, e.clientY - p.oy) < 4)
            return;
        ui.dragged = true;
        tip.hidden = true;
        const other = [...pointers.values()].find(x => x !== p);
        const { s, c } = panel(ui.canvas), k = other ? 2 : 1;
        c.x -= (e.clientX - p.x) / s / k;
        c.y -= (e.clientY - p.y) / s / k;
        if (other) {
            const ratio = Math.hypot(e.clientX - other.x, e.clientY - other.y) / Math.max(1, Math.hypot(p.x - other.x, p.y - other.y));
            magnify(ui.canvas, ratio, (other.x + e.clientX) / 2, (other.y + e.clientY) / 2);
        }
        else
            repaint(ui.canvas);
        p.x = e.clientX;
        p.y = e.clientY;
    });
    function release(e) {
        if (!pointers.delete(e.pointerId))
            return;
        if (!pointers.size) {
            if (!ui.dragged && e.type === 'pointerup' && ui.downItem?.dataset.line)
                run('direct:' + ui.downItem.dataset.line);
            if (!ui.dragged && e.type === 'pointerup' && ui.downItem?.dataset.r) {
                const id = ui.downItem.dataset.r;
                select(ui.g.owners[id], id);
                ui.city = ui.downItem.dataset.city || '';
                render();
                if (ui.mode === 2 || ui.mode === 1) {
                    ui.sector = ui.mode === 2 ? 5 + reg(id).t : Math.max(0, ports.findIndex(row => row.includes(id)));
                    render();
                }
            }
            ui.canvas = null;
            ui.downItem = null;
        }
    }
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
        app.addEventListener(type, release);
    app.addEventListener('click', e => { if (e.target.closest('.geo') && e.detail > 0)
        e.stopImmediatePropagation(); }, true);
    window.addEventListener('resize', refreshAll);
}
