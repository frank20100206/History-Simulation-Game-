import { names } from './countries.js';
// 每條支線有一項籌備、一項制度轉折、兩項互斥的施政選擇。
export const mandates = {
    market: '共同市場 · 每個合作國提供 2 座民廠等值產能',
    pact: '共同議會 · 每個合作國每日提供 0.15 政治點',
    autonomy: '地方自治 · 每月穩定度 +0.6，最高 90%',
    relief: '社會福利 · 每月恢復 3 點戰爭疲勞',
    works: '公共工程 · 建設速度 +18%',
    trade: '自由港 · 每個合作國提供 2 單位油料',
    league: '共同運輸 · 每個合作國增加 7% 補給上限',
    industry: '工業整合 · 工廠產出 +10%',
    cabinet: '責任內閣 · 每日政治點 +0.35',
    mediation: '常設調解庭 · 每月與未交戰的候選夥伴關係 +4'
};
function path(key, title, opening, story, partners, minimum, locks, left, right, identity) {
    return { key, title, opening, story, partners: partners.split(' ').filter(Boolean), minimum, locks: locks.split(' ').filter(Boolean), ends: [left, right], identity };
}
export const alternatives = {
    de: [
        path('kaiser', '德意志帝國復辟', '召開波茨坦王室會議', '迎回皇室，讓各邦決定帝國憲法。', 'at hu', 0, 'h axis', ['恢復邦國上院', 'autonomy'], ['組建議會內閣', 'cabinet'], ['德意志帝國', '威廉二世', '君主立憲', '皇帝', '17191c f4efdf a42f30']),
        path('europe', '歐洲聯邦', '萊茵河關稅會議', '以民選議會取代邊境關卡，歐洲佔領區採自治時可用產能提高至 70%。', 'fr be low cz at pl', 3, 'west barb axis', ['歐洲關稅同盟', 'market'], ['斯特拉斯堡議會', 'pact'], ['歐洲聯邦', '聯邦執政委員會', '聯邦民主', '輪值主席', '193457 244d76 c99a44']),
        path('nanjing', '柏林—南京軸心', '恢復南京顧問團', '中華民國獲得 4 座軍廠與 3 座民廠，德日關係 −35。', 'cn', 1, 'japan', ['中德工業標準', 'industry'], ['洲際運輸協定', 'league']),
        path('nord', '日耳曼北方聯盟', '哥本哈根北海峰會', '邀集北歐合作，北海調配效率 +15%。', 'dk no se fi', 2, 'west', ['北海自由港', 'trade'], ['北方鐵路網', 'works'])
    ],
    cn: [
        path('monroe', '東亞版門羅主義', '廣州亞洲自治大會', '以亞洲自治為共同訴求，英法關係各 −25。', 'th mg nep afg', 2, 'berlin h a', ['獨立運動基金', 'mediation'], ['亞洲通商公約', 'market']),
        path('federal', '大中華聯邦', '召集各省制憲代表', '地方議會分掌財政，降低中央集權帶來的壓力。', '', 0, '', ['省自治章程', 'autonomy'], ['跨省交通局', 'works'], ['大中華聯邦', '聯省議會', '聯省自治', '聯邦主席團', '1a4679 f1ebd8 ac3c32']),
        path('qing', '清室復辟', '召開皇室地位公投', '成立立憲攝政政府，須先控制河北。', '', 0, 'berlin h a', ['君主立憲大綱', 'cabinet'], ['地方諮議局', 'autonomy'], ['大清立憲國', '皇室攝政會', '君主立憲', '攝政代表', 'e2b73b e2b73b 214c73']),
        path('nonaligned', '第三世界領袖', '重慶不結盟會議', '向亞非與拉美國家發出倡議，維持自主外交。', 'th iran eth br mx nep', 3, 'berlin h a', ['南方發展銀行', 'market'], ['不結盟秘書處', 'pact'])
    ],
    jp: [
        path('taisho', '大正民主復興', '重開政黨內閣會議', '恢復議會問責，與中國締結一年互不侵犯協議。', 'cn', 0, 'north south h', ['文官內閣', 'cabinet'], ['普選與勞工保障', 'relief'], ['日本立憲國', '議會聯合內閣', '議會民主', '內閣總理', 'faf4df faf4df bc3237']),
        path('pacificUnion', '日美太平洋共同體', '召開檀香山峰會', '解除封鎖，停止珍珠港歷史事件。', 'us', 1, 'south h', ['橫濱自由港', 'trade'], ['太平洋諮商會', 'mediation']),
        path('shogun', '幕府復興', '京都諸藩大評議', '復置幕府，將地方治理交由新藩議會。', '', 0, 'a sea', ['諸藩自治契約', 'autonomy'], ['江戶工業局', 'industry'], ['日本幕府', '德川宗家評議會', '幕藩合議制', '將軍代理', '292e39 e9dfbf 292e39']),
        path('dual', '中日雙核心聯邦', '上海停戰與和談', '歸還日方控制的河北、山東及京滬，解除封鎖並共享市場。', 'cn', 1, 'north south h', ['上海共同市場', 'market'], ['東京南京雙議院', 'pact'], ['東亞雙核心聯邦', '中日聯席委員會', '雙核心聯邦', '輪值主席', 'b33c36 f6ebcc 234e76'])
    ],
    uk: [
        path('imperial', '帝國大聯邦', '倫敦自治領制憲會議', '以印度仍受控制為前提，讓自治領共同參與決策。', 'ca au nz za', 2, 'proposal a', ['自治領財政會議', 'market'], ['聯邦參議院', 'pact'], ['大英帝國聯邦', '聯邦首相會議', '議會聯邦', '首相會議', '213961 b83a38 f2e3c1']),
        path('atlantic', '大西洋聯邦', '西敏寺與華盛頓會談', '設立英美共同執政機關，雙方各增 3 座民廠。', 'us', 1, 'empire proposal a', ['跨洋郵運', 'league'], ['大西洋議會', 'pact'], ['大西洋聯邦', '大西洋聯席內閣', '聯邦民主', '聯席主席', '1a3455 e3dbc4 943642']),
        path('free', '提前去殖民化', '公布殖民地自治時程', '印度、緬甸、馬來亞、埃及及奈及利亞改採自治，中央僅取 40% 產能，換取外交支持。', 'th iran cn za', 0, 'empire', ['自治邦協商會', 'mediation'], ['海外教育基金', 'relief'])
    ],
    fr: [
        path('napoleon', '拿破崙第四帝國', '波拿巴王朝公投', '巴黎舉行加冕，重組中央行政。', 'it es', 0, 'a union', ['帝國法典', 'cabinet'], ['全國幹道工程', 'works'], ['法蘭西第四帝國', '波拿巴攝政院', '公民投票帝制', '攝政代表', '183c67 e9ddbf b42e32']),
        path('bourbon', '波旁王朝復辟', '里昂王室協商', '與西班牙簽訂王朝協定，恢復君主立憲。', 'es', 1, 'a union', ['比利牛斯共同市場', 'market'], ['王室諮議會', 'cabinet'], ['法蘭西王國', '波旁王室議會', '君主立憲', '王室代表', 'f1e8cc 2f4876 f1e8cc']),
        path('commune', '巴黎公社再臨', '巴黎工會總會議', '地方公社共同執政，與莫斯科保持距離，對蘇關係 −25。', 'es be', 0, 'a h union', ['工人合作社', 'industry'], ['公社聯席會議', 'autonomy'], ['法蘭西公社', '公社中央委員會', '公社自治', '議會代表', '942527 bf3a30 942527']),
        path('rhine', '法德共同體', '洛林煤鋼談判', '建立法德共同管理的煤鋼市場，雙方各增 4 座民廠。', 'de', 1, 'intervene extend', ['煤鋼共同管理局', 'industry'], ['萊茵河常設仲裁庭', 'mediation'])
    ],
    su: [
        path('tsar', '沙皇復辟', '召集全俄縉紳會議', '在莫斯科恢復皇室，放棄輸出革命。', 'ro gr', 0, 'export h purge', ['地方自治會', 'autonomy'], ['西伯利亞建設局', 'works'], ['俄羅斯帝國', '羅曼諾夫攝政會', '立憲帝制', '攝政代表', '1c1b1b e0ab3d f2e7d3']),
        path('republics', '蘇維埃聯邦民主化', '加盟共和國制憲大會', '建立多黨議會，加盟共和國取得財政自主。', '', 0, 'purge export', ['共和國平等議席', 'cabinet'], ['地方預算自治', 'autonomy'], ['蘇維埃民主聯邦', '聯邦最高議會', '聯邦民主', '議會主席團', '893038 e7ce8a 385777']),
        path('redEurope', '紅色歐洲', '歐洲工黨代表會議', '以跨國工會推動合作，參與國與蘇聯關係再提高 15。', 'pl fr cz hu ro es', 3, 'defend a', ['工會共同市場', 'market'], ['歐洲勞工理事會', 'pact'])
    ],
    us: [
        path('americas', '美洲合眾國', '泛美制憲會議', '邀請南北美洲國家加入共同議會，保留各國內政權。', 'ca mx br arg col ven caa', 4, 'lease h', ['泛美公路', 'league'], ['美洲共同市場', 'market'], ['美洲合眾國', '泛美聯邦議會', '聯邦共和', '聯邦主席團', '233c64 f2e8ca 217461']),
        path('world', '世界聯邦', '發起全球制憲會議', '須在 1942 年起與至少五國合作，成立跨洲共同政府。', 'uk fr de su jp cn br ca au mx', 5, 'fortress a', ['世界公民大會', 'pact'], ['國際調停法院', 'mediation'], ['世界聯邦', '世界議會', '跨國聯邦', '議會主席團', '234365 377398 234365'])
    ]
};
export function alternateNodes(i, base) {
    const paths = alternatives[i] || [];
    return paths.flatMap(p => {
        const root = 'alt_' + p.key, law = root + '_law';
        const locks = paths.filter(q => q !== p).map(q => 'alt_' + q.key);
        for (const f of base)
            if (p.locks.includes(f.id))
                f.locks = [...f.locks || [], root];
        const make = (id, title, need, y, desc, bonus, locks) => ({ id, title, needs: [need], x: 0, y, desc, bonus, locks, days: [0, 0, 35, 56, 70][y], category: '架空轉折', scenario: p.key });
        const who = p.partners.map(names).join('、');
        const requirement = p.minimum ? '須有 ' + p.minimum + ' 國關係達 40 且未交戰。' : '';
        return [
            make(root, p.opening, 'p', 2, '完成時消耗 30 政治點並鎖定路線。' + (who ? '與未交戰的' + who + '關係 +20。' : ''), { st: -3 }, [...locks, ...p.locks]),
            make(law, p.title, root, 3, p.story + requirement + (who ? ' 與達標夥伴簽訂一年互不侵犯協議。' : ''), { st: p.identity ? -6 : 4, pp: 35 }, []),
            ...p.ends.map(([title, rule], j) => make(root + '_' + j, title, law, 4, mandates[rule], j ? { st: 5 } : { civ: 3 }, [root + '_' + (1 - j)]))
        ];
    });
}
