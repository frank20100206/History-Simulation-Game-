import { alternateNodes } from './alternatives.js';
import { longTree } from './development.js';
// 由左至右為工業、政治、國防。下方兩個外交節點互斥。
const programmes = {
    de: [2, 0, '四年計畫', '魯爾工業帶', '合成燃料', '重整內閣', '柏林羅馬軸心', '中歐中立協定', '擴編國防軍', '機動部隊', '全國動員'],
    uk: [1, 0, '振興英鎊區', '北部造船廠', '帝國工業網', '組建聯合政府', '維繫協約', '光榮孤立', '皇家空軍擴編', '本土防衛', '英聯邦動員'],
    fr: [1, 3, '公共工程', '巴黎工業圈', '國營兵工廠', '人民陣線', '英法協作', '法蘇共同體', '強化東部防線', '改革總參謀部', '預備役整編'],
    su: [3, 1, '第二個五年計畫', '烏拉工業區', '工廠東遷', '鞏固中央', '共產國際路線', '西方集體安全', '紅軍現代化', '整編軍區', '保衛祖國'],
    jp: [2, 0, '產業合理化', '北九州重工', '國家總動員', '組建新內閣', '三國同盟', '太平洋和解', '整編常備軍', '海運補給網', '擴充預備役'],
    cn: [1, 3, '國民經濟建設', '西南工業基地', '沿海工廠內遷', '統合地方政府', '爭取盟國援助', '東方集體安全', '整編中央軍', '建設交通線', '全民抗戰'],
    us: [1, 0, '擴大新政', '田納西河谷', '聯邦工業園區', '爐邊談話', '支援同盟國', '延續中立法', '海軍擴建案', '選擇性徵兵', '兩洋防務']
};
function originalTree(n) {
    const [a, b, ...t] = programmes[n] ?? [0, 1, '經濟復甦', '工業擴建', '生產整合', '政治改革', '維持中立', '尋求保障', '軍隊整編', '後勤擴充', '國防動員'];
    return [
        { id: 'i', title: t[0], days: 14, needs: [], bonus: { civ: 3 }, x: 0, y: 0 },
        { id: 'ii', title: t[1], days: 21, needs: ['i'], bonus: { mil: 3 }, x: 0, y: 1 },
        { id: 'iii', title: t[2], days: 28, needs: ['ii'], bonus: { civ: 4, mil: 2 }, x: 0, y: 2 },
        { id: 'p', title: t[3], days: 14, needs: [], bonus: { pp: 55, st: 6 }, x: 1.5, y: 0 },
        { id: 'h', title: t[4], days: 28, needs: ['p'], lock: 'a', bonus: { bloc: a, ws: 10, army: 5 }, x: 1, y: 1 },
        { id: 'a', title: t[5], days: 28, needs: ['p'], lock: 'h', bonus: { bloc: b, st: 12, pp: 45 }, x: 2, y: 1 },
        { id: 'm', title: t[6], days: 21, needs: [], bonus: { army: 12 }, x: 3, y: 0 },
        { id: 'mm', title: t[7], days: 28, needs: ['m'], bonus: { army: 16, men: 10 }, x: 3, y: 1 },
        { id: 'mmm', title: t[8], days: 35, needs: ['mm', 'ii'], bonus: { army: 22, ws: 12 }, x: 3, y: 2 }
    ];
}
function branch(id, title, need, x, y, desc, locks = [], bonus = {}, days = 28) {
    return { id, title, needs: [need], x, y, desc, locks, bonus, days };
}
// 同一路線的節點由左至右相接，跨線永久互斥。沿用舊節點代號以保留存檔。
export const chinaPaths = [
    { name: '親德', bloc: 2, partner: 'de', ids: ['berlin', 'germanAid', 'joinAxis', 'normalize'] },
    { name: '親美', bloc: 1, partner: 'us', ids: ['h', 'tiger', 'joinAllies'] },
    { name: '親蘇', bloc: 3, partner: 'su', ids: ['a', 'soviet', 'joinComintern'] },
    { name: '自主', bloc: 0, partner: '', ids: ['independent', 'selfIndustry', 'eastBloc'] }
];
export const branches = {
    de: [
        branch('pact', '蘇德互不侵犯條約', 'p', 1.5, 2, '改善蘇德關係，開啟東方政策'),
        branch('barb', '巴巴羅薩計畫', 'pact', 0, 3, '對蘇宣戰，選定後勤目標', ['axis'], {}, 30),
        branch('axis', '柏林—莫斯科軸心', 'pact', 1, 3, '劃分歐亞勢力，西方警覺大增', ['barb']),
        branch('japan', '承認滿洲／親日軸心', 'mm', 2, 3, '增進日德關係與軍工', ['china'], { mil: 5 }),
        branch('china', '重啟中德軍事合作', 'mm', 3, 3, '援華顧問與裝備，補給 +15%', ['japan'])
    ],
    jp: [
        branch('north', '北進論（皇道派政變與大陸派）', 'p', 1, 2, '對蘇宣戰，動盪 30 天後寒冬減傷 35%，對蘇推進 +9，西伯利亞再 +7', ['south']),
        branch('south', '南進論（海軍派南洋擴張）', 'p', 2, 2, '取得中南半島與南洋戰爭目標', ['north', 'sea']),
        branch('sea', '重啟日英同盟（海洋妥協派）', 'ii', 0, 3, '歸還華東一區，解除封鎖', ['south', 'h'])
    ],
    su: [
        branch('heavy', '五年計畫重工業化', 'iii', 0, 3, '重工業擴張', [], { mil: 8, civ: 5 }),
        branch('ural', '大衛國戰爭動員（工業東遷烏拉爾）', 'heavy', 0, 4, '保全半數產能，動員後備軍', [], { army: 25 }),
        branch('defend', '一國社會主義防禦', 'p', 1, 2, '增強國土防禦', ['export'], { army: 18 }),
        branch('export', '第三國際輸出革命', 'p', 2, 2, '滲透效率加倍，提前引發政變', ['defend'])
    ],
    cn: [
        branch('berlin', '親德外交', 'p', 0, 0, '中德關係 +35', [], { pp: 20 }),
        branch('germanAid', '中德軍事合作', 'berlin', 0, 0, '裝甲世代提升一級', [], { mil: 4, army: 10 }),
        branch('joinAxis', '加入軸心國', 'germanAid', 0, 0, '正式入盟，已入盟則鞏固合作', [], { ws: 6 }),
        branch('normalize', '中日關係正常化', 'joinAxis', 0, 0, '中日關係 +45，簽署一年互不侵犯協議', [], { st: 6 }),
        branch('joinAllies', '加入同盟國', 'tiger', 0, 0, '正式入盟，已入盟則鞏固合作', [], { army: 10 }),
        branch('joinComintern', '加入共產國際', 'soviet', 0, 0, '正式入盟，已入盟則鞏固合作', [], { mil: 5 }),
        branch('independent', '自主外交', 'p', 0, 0, '維持自主權，開啟自建陣營路線', [], { pp: 50 }),
        branch('selfIndustry', '自主工業化', 'independent', 0, 0, '建立本土工業體系', [], { civ: 6, mil: 4 }),
        branch('eastBloc', '建立東亞自主陣營', 'selfIndustry', 0, 0, '自建陣營並擔任領袖，已自建則沿用原名稱', [], { st: 5 }),
        branch('unify', '整合地方軍系', 'm', 2, 2, '統合各地軍力', [], { army: 15, st: 8 }),
        branch('delay', '抗戰持久戰略', 'unify', 2, 3, '降低日軍推進速度'),
        branch('return', '反攻大陸總動員', 'delay', 2, 4, '轉攻華北、東北與臺灣 +15%'),
        branch('soviet', '聯蘇制日路線', 'p', 1, 2, '獲得蘇聯援助', ['tiger'], { mil: 5, army: 12 }),
        branch('tiger', '美援飛虎隊空優計畫', 'ii', 0, 3, '東亞空域 +30，戰機升級', ['soviet'])
    ],
    uk: [
        branch('appease', '綏靖政策', 'p', 1, 2, '緩和英德關係', ['rearm'], { st: 10 }),
        branch('rearm', '提前重整軍備', 'p', 2, 2, '擴充戰備', ['appease'], { army: 16, mil: 6 }),
        branch('empire', '大英帝國聯邦化', 'ii', 0, 3, '徵召印度與加拿大資源', ['proposal']),
        branch('proposal', '英法合併提案', 'mm', 3, 3, '改善互信，合併時政治點 +50', ['empire'])
    ],
    fr: [
        branch('extend', '馬奇諾防線北延', 'mm', 2, 2, '低地失守仍可維持防線'),
        branch('union', '英法聯邦協商', 'p', 1, 2, '改善互信，合併時穩定度 +8', [], { st: 8 })
    ],
    us: [
        branch('isolation', '孤立主義法案', 'p', 1.5, 2, '確立中立政策', [], { st: 8 }),
        branch('lease', '租借法案', 'isolation', 1, 3, '向英國提供工業援助', ['fortress', 'a']),
        branch('fortress', '美洲堡壘（門羅主義極限化）', 'isolation', 2, 3, '退出歐亞，組建美洲防禦陣營', ['lease', 'h'], { civ: 12 }),
        branch('arsenal', '民主兵工廠', 'lease', 1, 4, '擴張戰時生產', [], { mil: 14 }),
        branch('manhattan', '曼哈頓戰略威懾計畫', 'arsenal', 1, 5, '自 1943 年起開放戰略打擊')
    ]
};
function seedTree(n) {
    const base = originalTree(n);
    if (n === 'jp')
        base[4].locks = ['sea'];
    if (n === 'us') {
        base[4].locks = ['fortress'];
        base[5].locks = ['lease'];
    }
    return [...base, ...branches[n] ?? []];
}
const additions = {
    de: ['拉攏波蘭', '轉向西線速決', '鐵路統籌', '航空改革'],
    uk: ['北海巡防', '王室海外辦公室', '軍需統籌', '帝國航運', '航空改革'],
    fr: ['大陸防線', '主動干涉', '北非工業疏散', '公共配給', '海軍整編', '航空改革', '聯合採購'],
    su: ['大清洗與紅軍重組', '西伯利亞鐵路', '北極港口', '航空改革', '戰時配給'],
    cn: ['外援通道打通', '內地軍需整合', '公路聯運', '航空改革'],
    jp: ['海軍整編', '南洋航運', '國內配給', '航空改革', '大陸鐵路', '船廠擴充'],
    us: ['兩洋艦隊', '航空改革', '戰時配給', '聯邦鐵路']
};
const extraKeys = { '拉攏波蘭': 'woo', '轉向西線速決': 'west', '大清洗與紅軍重組': 'purge', '大陸防線': 'wall', '主動干涉': 'intervene', '兩洋艦隊': 'oceans', '外援通道打通': 'road' };
const extraEffects = { woo: { pp: 30 }, west: { army: 12 }, purge: { st: -10, army: 22 }, wall: { army: 16 }, intervene: { ws: 14 }, oceans: { mil: 4 }, road: { st: 5 } };
const politicalIds = ['woo', 'pact', 'axis', 'japan', 'china', 'sea', 'soviet', 'tiger', 'lease', 'fortress', 'appease', 'union', 'proposal'];
const historical = ['barb', 'west', 'purge', 'north', 'south', 'intervene', 'return', 'export', 'manhattan'];
const cacheTrees = {};
export function tree(n) {
    if (cacheTrees[n])
        return cacheTrees[n];
    const list = seedTree(n);
    if (!additions[n])
        return list;
    const find = (id) => list.find(f => f.id === id);
    if (n === 'cn') {
        for (const path of chinaPaths) {
            const rivals = chinaPaths.filter(p => p !== path).flatMap(p => p.ids);
            path.ids.forEach((id, k) => {
                const f = find(id);
                f.needs = [k ? path.ids[k - 1] : 'p'];
                f.locks = rivals;
                delete f.lock;
                delete f.bonus.bloc;
            });
        }
        find('h').title = '親美外交・爭取美援';
        find('h').desc = '中美關係 +35，不會自動入盟';
        find('a').title = '親蘇外交・東方集體安全';
        find('a').desc = '中蘇關係 +35，不會自動入盟';
    }
    const requires = { woo: 'pact', west: 'pact', purge: 'mm', wall: 'p', intervene: 'p', road: 'unify', oceans: 'mm' };
    additions[n].forEach((title, k) => {
        const id = extraKeys[title] || 'development' + k;
        const need = requires[id] || (title.includes('航空') ? 'mm' : ['ii', 'm', 'iii', 'mm', 'ii', 'iii', 'mmm'][k]);
        list.push(branch(id, title, need, 0, 0, id === 'woo' ? '波蘭入盟，取消波蘭戰役' : id === 'west' ? '對法宣戰' : id === 'intervene' ? '保證波蘭獨立' : id === 'road' ? '解鎖外援補給' : id === 'oceans' ? '海軍 +24' : title.includes('航空') ? '空域力量 +15' : '', [], extraEffects[id] || [{ civ: 4 }, { mil: 4 }, { ws: 7, st: 5 }, { army: 8 }][k % 4]));
    });
    if (n === 'de') {
        list.push(branch('poland', '閃擊波蘭', 'ii', 0, 0, '德波開戰，可能引發英法介入', ['woo', 'peace', 'china']), branch('peace', '和平妥協路線', 'pact', 0, 0, '與英法波蘇締結一年和平協議', ['poland'], { st: 10 }));
        find('pact').needs = ['p', 'iii'];
        find('china').needs = ['pact'];
    }
    if (n === 'jp') {
        list.push(branch('invasion', '全面侵華', 'p', 0, 0, '盧溝橋事變，對華宣戰', ['alt_dual']));
        find('development5').needs = ['development2'];
    }
    if (n === 'fr')
        find('development6').needs = ['development2'];
    if (n === 'uk')
        find('empire').needs = ['development2'];
    if (n === 'us')
        find('lease').needs.push('p');
    if (n === 'su')
        find('export').needs = ['heavy'];
    for (const group of [['woo', 'west', 'barb', 'axis', 'china', 'peace'], ['wall', 'intervene'], ['north', 'south', 'sea'], ['ural', 'export']]) {
        for (const id of group)
            if (find(id))
                find(id).locks = [...new Set([...find(id).locks || [], ...group.filter(x => x !== id)])];
    }
    if (n === 'us') {
        find('isolation').needs = [];
        find('p').needs = ['isolation'];
    }
    if (n === 'uk')
        for (const id of ['proposal', 'empire'])
            find(id).any = ['appease', 'rearm'];
    const counts = [0, 0, 0, 0, 0];
    function level(f) {
        return Math.max(0, ...[...f.needs, ...f.any ?? []].map(id => level(find(id)) + 1));
    }
    if (n === 'su')
        find('ural').needs = ['heavy', 'purge'];
    const result = [...list].sort((a, b) => level(a) - level(b));
    for (const f of result) {
        f.y = Math.max(level(f), 0, ...[...f.needs, ...f.any ?? []].map(id => find(id).y + 1));
        f.x = counts[f.y]++;
        f.days = [35, 42, 49, 56, 70][f.y] || 70;
        f.category = historical.includes(f.id) ? '觸發事件' : politicalIds.includes(f.id) || n === 'cn' && chinaPaths.some(p => p.ids.includes(f.id)) ? '外交動作' : ['ii', 'mm'].includes(f.id) ? '解鎖法案' : '數值修正';
    }
    for (const f of list)
        f.x += (5 - counts[f.y]) / 2;
    if (n === 'cn') {
        find('h').title = '聯合西方・爭取美英援助';
        find('h').desc = '中美關係 +35、中英 +25；與清理共產黨互斥';
        list.push(branch('rectify', '重啟剿共・清理共產黨', 'p', 2, 1, '穩定 −6、政治點 −30、對蘇 −55；蘇援中止。對日交戰時須決定是否暫緩。', ['h', 'tiger', 'joinAllies'], { st: -6, pp: -30 }, 42), branch('unifyStaff', '統一軍令與軍政', 'rectify', 2, 2, '派系阻力由 10% 降至 5%，戰爭支持 +6', [], { ws: 6 }, 42), branch('incorporate', '軍閥收編整訓', 'unifyStaff', 2, 3, '解除派系阻力、核心徵兵 +10 個百分點、防守 +12%', [], { st: 5 }, 56), branch('autarky', '國防工業自主化', 'incorporate', 2, 4, '本土軍備產出 +15%，軍廠 +3', [], { mil: 3 }, 70));
    }
    list.push(branch('congress', '跨區統一會議', 'p', 2, 3, '取得 5 個新核心或控制 8 個非核心省。補給 +12%，政治點 +40。', [], { pp: 40 }, 56), branch('charter', '聯合行政署', 'congress', 2, 4, '歷史宣稱整合縮短為 35 天，穩定 +5。', [], { st: 5 }, 70));
    const all = [...list, ...longTree(n, 1 + Math.max(...list.map(f => f.y))), ...alternateNodes(n, list)];
    if (n === 'jp') {
        const chain = [
            ['kwan', '關東軍自主改革', 'north', '對蘇陸戰推進 +12%'],
            ['manDev', '滿洲工業開發', 'north', '滿洲三區工廠及資源產出 +20%'],
            ['coldCorps', '寒地作戰體系', 'kwan', '北進適應由 35% 提高至 65%'],
            ['railEast', '西伯利亞鐵路接管', 'manDev', '控制遠東沿海後可推行，西伯利亞調度損失減半，佔領該區時補給上限 +12%'],
            ['sibDev', '西伯利亞資源開發', 'railEast', '控制的西伯利亞各區每日基礎油與鋼各 +2'],
            ['eastOrder', '遠東新秩序', 'sibDev', '停戰後整合遠東沿海、雅庫特與貝加爾為核心']
        ];
        for (const [id, title, prev, desc] of chain) {
            const f = branch(id, title, prev, 0, find('north').y + 1, desc, [], {}, id === 'eastOrder' ? 70 : 42);
            if (id === 'eastOrder')
                f.needs.push('coldCorps');
            f.y = 1 + Math.max(...f.needs.map(key => all.find(x => x.id === key).y));
            f.category = '數值修正';
            all.push(f);
        }
    }
    for (const law of all.filter(f => f.scenario && f.id.endsWith('_law'))) {
        const root = law.id.slice(0, -4);
        const compact = branch(root + '_forum', law.title + '・常設會議', law.id, 0, 5, '須先選擇一項施政方案。與和平夥伴改善關係並續簽協約，無夥伴則召開國內會議。', [], {}, 49);
        compact.any = [root + '_0', root + '_1'];
        const charter = branch(root + '_legacy', law.title + '・戰後章程', compact.id, 0, 6, '依先前選擇採用聯合生產或地方自治，影響軍備或占領壓力。', [], {}, 63);
        for (const x of [compact, charter]) {
            x.scenario = law.scenario;
            x.category = '觸發事件';
            all.push(x);
        }
    }
    all.push(branch('storage', '戰略儲備', 'ii', 0, 2, '全國原料、燃料、軍備與裝備批次容量 +25%（批次可累積小數）', [], {}, 42));
    const dates = { pact: '1939 年 8 月簽訂互不侵犯條約。', barb: '1941 年 6 月德軍入侵蘇聯。', poland: '1939 年 9 月德軍進攻波蘭。', invasion: '1937 年 7 月盧溝橋事變後戰事擴大。', south: '1941 年末日本向南洋擴張。', lease: '1941 年 3 月美國通過租借法案。', manhattan: '美國於 1942 年展開曼哈頓計畫。', purge: '1930 年代後期蘇聯大清洗波及紅軍指揮層。', ural: '1941 年起蘇聯大規模疏散西部工業。', tiger: '1941 年美國志願航空隊投入對日作戰。', appease: '1938 年慕尼黑協定是綏靖政策的代表。', wall: '法國戰間期在東部興建馬奇諾防線。' };
    for (const f of all) {
        f.category ??= '數值修正';
        f.historical = !!dates[f.id] || !f.scenario && !f.year && ('i ii iii m mm mmm p japan heavy defend delay unify road oceans arsenal isolation'.split(' ').includes(f.id) || f.id === 'h' && n !== 'cn');
        f.badge = f.historical ? '史實' : f.scenario || ['a', 'axis', 'sea', 'peace', 'china', 'woo', 'north', 'fortress', 'export', 'empire', 'proposal', 'eastOrder', 'joinAxis', 'eastBloc', 'joinComintern', 'west'].includes(f.id) ? '架空' :
            /聯合行政署|整合|統一|統合|收編|聯邦化|重組|一體化/.test(f.title) ? '整合' :
                /研究|航空學校/.test(f.title) ? '研究' :
                    /建設|開發|公路|倉儲|港|船塢|機場|觀測站|住宅|航運|工業|儲備|鐵路|交通|資源|工廠|產能|礦|港口|基建|電力|油田|生產/.test(f.title) || f.year && f.x === 0 ? '建設' :
                        /干涉|聯盟|外交|條約|合作|協定|援助|協約/.test(f.title) || f.category === '外交動作' ? '外交' :
                            /配給/.test(f.title) ? '內政' :
                                /航空改革|採購|軍|戰|艦|防|炮|兵|裝甲|空域|動員/.test(f.title) ? '軍備' : '內政';
        f.historicalNote = dates[f.id] || (f.historical ? '以戰間期至二戰的' + f.title + '為背景，工期與效果為遊戲抽象。' : f.badge !== '架空' ? f.badge + '類國策，依遊戲進程開放。' : '替代決策「' + f.title + '」，推演結果不代表史實。');
        f.prerequisites = f.needs;
        f.mutuallyExclusive = [...new Set([...(f.lock ? [f.lock] : []), ...f.locks || [], ...all.filter(x => x.lock === f.id || x.locks?.includes(f.id)).map(x => x.id)])];
        f.locks = f.mutuallyExclusive;
    }
    return cacheTrees[n] = all;
}
