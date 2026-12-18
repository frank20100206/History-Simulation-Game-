export const events = [
    { date: '1936-03-07', title: '萊茵蘭非軍事區危機', body: '德軍進入萊茵蘭。倫敦與巴黎正商議回應，歐洲戰後秩序面臨考驗。', choices: [
            { label: '接受既成事實', desc: '德國軍力 +10，德法關係 −20', grant: ['de', { army: 10 }], rel: ['de', 'fr', -20] },
            { label: '推動撤軍會議', desc: '德國軍力 −6，德法關係 +25', grant: ['de', { army: -6 }], rel: ['de', 'fr', 25] }
        ] },
    { date: '1937-07-07', title: '盧溝橋事變', body: '北平西南的衝突不斷升級。華北駐軍回報，雙方正向前線增援。', choices: [
            { label: '衝突擴大', desc: '日本與中華民國開戰，中方軍力 +15', war: ['jp', 'cn'], grant: ['cn', { army: 15 }] },
            { label: '促成地方停火', desc: '雙方停戰，關係 +45', peace: ['jp', 'cn'], rel: ['jp', 'cn', 45] }
        ] },
    { date: '1938-09-30', title: '慕尼黑協定', body: '四國代表就蘇臺德區達成協議。圖上將割地與後續占領簡化為移交波希米亞區域。', choices: [
            { label: '接受協議', desc: '若仍由捷方控制，波希米亞區域轉交德國', move: ['cz', 'de', 'cz'], rel: ['fr', 'cz', -35] },
            { label: '拒絕割地', desc: '捷克軍力 +20，英德關係 −45', grant: ['cz', { army: 20 }], rel: ['uk', 'de', -45] }
        ] },
    { date: '1939-09-01', title: '波蘭戰役', body: '但澤談判陷入僵局。波蘭向西方政府要求兌現安全承諾。', choices: [
            { label: '歐洲戰事爆發', desc: '德波開戰，英法介入，波蘭軍力 +8', war: ['de', 'pl', 'uk', 'fr'], grant: ['pl', { army: 8 }] },
            { label: '重啟談判', desc: '德波停戰，關係 +50', peace: ['de', 'pl'], rel: ['de', 'pl', 50] }
        ] },
    { date: '1941-03-11', title: '租借法案', body: '美國國會審議物資援助。跨大西洋運輸將影響英國的工業供給。', choices: [
            { label: '通過援助', desc: '英國軍廠 +8，英美關係 +35', grant: ['uk', { mil: 8 }], rel: ['uk', 'us', 35] },
            { label: '保留國內產能', desc: '美國民廠 +5，英美關係 −15', grant: ['us', { civ: 5 }], rel: ['uk', 'us', -15] }
        ] },
    { date: '1941-12-07', title: '太平洋衝突爆發', body: '美日談判接近破裂，太平洋前哨傳來緊急電報。', choices: [
            { label: '太平洋進入戰時', desc: '日美開戰，美國戰爭支持度 +35', war: ['jp', 'us'], grant: ['us', { ws: 35 }] },
            { label: '交換外交照會', desc: '日美停戰，關係 +50', peace: ['jp', 'us'], rel: ['jp', 'us', 50] }
        ] }
];
function crisis(date, title, body, when, i, a, b) {
    return { date, title, body, when, choices: [
            { label: a, desc: '動員資源，穩定度 −4、戰爭支持度 +7', grant: [i, { st: -4, ws: 7 }] },
            { label: b, desc: '安定民心，穩定度 +6、戰爭支持度 −3', grant: [i, { st: 6, ws: -3 }] }
        ] };
}
events[0].when = { owner: ['rh', 'de'] };
events[1].when = { owner: ['nc', 'cn'], flag: 'bridge' };
export const bridgeAccord = { ...events[1], title: '盧溝橋事變 · 履行互不侵犯協議', body: '北平傳出衝突。中日已簽署互不侵犯協議，雙方代表正協商如何平息風波。', choices: [
        { label: '聯合調查', desc: '中日關係 +20', rel: ['cn', 'jp', 20] },
        { label: '撤回當地增援', desc: '中華民國穩定度 +5、戰爭支持度 −3', grant: ['cn', { st: 5, ws: -3 }] }
    ] };
// 共用原事件索引，讀檔與後續會戰仍沿用同一筆歷史紀錄。
export function bridgeCrisis(bloc, mediator, leaving, name) {
    const other = leaving === 'cn' ? 'jp' : 'cn';
    return { ...events[1], title: '盧溝橋事變 · 盟內危機',
        body: '北平附近傳出交火。中華民國與日本同屬' + bloc + '，雙方代表正商議如何收拾局面。只有選擇決裂才會開戰。',
        choices: [
            { label: '促成地方和解', desc: '保留同盟，中日關係 +30，中華民國穩定度 +5。', rel: ['cn', 'jp', 30], grant: ['cn', { st: 5 }] },
            { label: '請求' + mediator + '仲裁', desc: '保留同盟，中日關係 +10，簽訂 180 天互不侵犯協議，即使退盟仍有效。', rel: ['cn', 'jp', 10], truce: ['cn', 'jp', 180] },
            { label: '決裂並開戰', desc: name + '退出' + bloc + '，穩定度 −10，隨即向對方宣戰。', leave: leaving, grant: [leaving, { st: -10 }], war: [leaving, other] }
        ] };
}
events[2].when = { owner: ['cz', 'cz'] };
events[3].when = { owner: ['pl', 'pl'], flag: 'poland' };
events[4].choices[0].desc = '英蘇中產出 +20%、補給 +15%，受航線影響，英美關係 +35';
events[4].when = { flag: 'aid' };
events[5].when = { flag: 'pacific' };
events[5].title = '珍珠港與太平洋衝突';
events.push(crisis('1937-08-13', '淞滬會戰', '京滬工業與民生正面臨雙重壓力。', { war: ['jp', 'cn'], owner: ['ec', 'cn'] }, 'cn', '動員沿海城市', '優先疏散市民'), crisis('1937-12-13', '西南遷都會議', '國民政府考慮西南縱深的行政安排。', { war: ['jp', 'cn'], owner: ['scch', 'cn'], after: '淞滬會戰' }, 'cn', '擴大動員', '整合地方行政'), crisis('1938-03-12', '中歐邊境危機', '維也納傳來要求重新協商的電報。', { owner: ['at', 'at'] }, 'de', '施加政治壓力', '召開區域會議'), crisis('1938-10-01', '歐洲安全會議', '捷克問題促使各國重新評估協防承諾。', { after: '慕尼黑協定' }, 'uk', '加快備戰', '延長談判'), crisis('1936-01-01', '蘇德互不侵犯條約', '柏林與莫斯科交換外交文件。', { focus: ['de', 'pact'], flag: 'pact' }, 'su', '調整邊境防務', '維持民間交流'), crisis('1939-09-02', '北海航運緊急令', '北海航道的商船保險費大幅上漲。', { war: ['de', 'uk'] }, 'uk', '徵用商船', '保障民間航運'), crisis('1936-01-01', '法國戰役', '法國戰役展開，國防委員會要求統一戰時方針。', { war: ['de', 'fr'] }, 'fr', '召集預備人員', '維持城市運作'), crisis('1936-01-01', '維琪政權', '新政府面臨復員與經濟重建的選擇。', { flag: 'vichy' }, 'fr', '保留戰備', '優先民生'), crisis('1936-01-01', '巴巴羅薩計畫', '德蘇邊境重啟戰事，戰時計畫進入執行階段。', { war: ['de', 'su'] }, 'de', '全面動員', '保留後備人口'), crisis('1936-01-01', '莫斯科近郊告急', '縱深防線承受壓力，首都正在商議撤離。', { war: ['de', 'su'], after: '巴巴羅薩計畫', flag: 'moscow' }, 'su', '保衛首都', '保障撤離'), crisis('1936-01-01', '烏克蘭戰局', '南部工業與糧食供給面臨危機。', { war: ['de', 'su'], after: '巴巴羅薩計畫', flag: 'ukraine' }, 'su', '召集地方守軍', '安置流離人口'), crisis('1936-01-01', '烏拉爾工廠復工', '後方工廠接納了首批疏散人員。', { focus: ['su', 'ural'], owner: ['ural', 'su'] }, 'su', '加開輪班', '先建安置區'), crisis('1940-06-01', '英倫空域警報', '海外戰事影響本土防務。', { war: ['de', 'uk'], owner: ['brit', 'uk'] }, 'uk', '啟動戰時宣傳', '維護日常秩序'), crisis('1941-01-01', '滇緬公路會議', '外援通道開始運作，運輸名額有限。', { focus: ['cn', 'road'] }, 'cn', '優先調撥軍需', '優先民間物資'), crisis('1941-12-08', '太平洋戰時經濟', '兩洋艦隊要求重新分配經費。', { war: ['us', 'jp'] }, 'us', '加速動員', '維持國內供給'), crisis('1942-01-01', '南洋資源再分配', '南洋的資源將經由海上通道北運。', { owner: ['is', 'jp'] }, 'jp', '優先戰時生產', '保留當地配額'), crisis('1936-01-01', '北進論與軍部動盪', '北進派要求各方接受新路線。', { focus: ['jp', 'north'] }, 'jp', '推行動員', '協調派系'), crisis('1936-01-01', '歐亞同盟成立', '原有歐洲外交體系遭到挑戰。', { focus: ['de', 'axis'] }, 'uk', '擴大備戰', '保持外交管道'));


// 新事件一律附加在末尾，維持舊存檔的事件序號。
events.push(
    {
        id: 'partition', date: '1936-01-01', parties: 'de su',
        title: '瓜分波蘭 · 秘密議定書',
        body: '德軍已進入波蘭，莫斯科要求按約劃分勢力範圍。維爾紐斯與利沃夫所在的兩區將交由蘇聯控制，西部仍須按戰況決定。',
        choices: [
            { label: '執行東西分界', desc: '蘇聯接管東部邊區與東加利西亞，德蘇關係 +15，緊張度 +10。' },
            { label: '拒絕劃界', desc: '保持前線現狀，德蘇關係 −25，波蘭支持度 +10。' }
        ]
    },
    {
        id: 'winterWar', date: '1939-11-30', parties: 'su',
        title: '蘇芬戰爭 · 列寧格勒邊境談判',
        body: '芬蘭拒絕邊界調整。蘇聯可以冒著冬季補給困難發動攻勢，或以互不侵犯協議緩和局勢。',
        choices: [
            { label: '發動冬季攻勢', desc: '對芬蘭宣戰，芬蘭獲得 20 軍備，英蘇關係 −15。' },
            { label: '接受暫時妥協', desc: '蘇芬互不侵犯 365 天，蘇聯穩定度 +3、戰爭支持度 −5。' }
        ]
    },
    {
        id: 'winterPeace', date: '1936-01-01', parties: 'su',
        title: '莫斯科和談 · 冬季戰事',
        body: '芬蘭政府提出停火。地圖以單區表示芬蘭，協議不移交整個芬蘭。',
        choices: [
            { label: '簽署和平協議', desc: '雙方停戰 180 天，蘇聯穩定度 +4，緊張度 −4。' },
            { label: '繼續作戰', desc: '戰爭持續，蘇聯支持度 +5、穩定度 −5，芬蘭獲得 15 軍備。' }
        ]
    }
);
