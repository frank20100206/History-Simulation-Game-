export const campaigns = {
    west: ['de', 'fr', '西線戰役'], east: ['jp', 'cn', '東亞戰線'], eastfront: ['de', 'su', '蘇德戰線']
};
export const doctrines = {
    arden: { front: 'west', side: 'de', title: '阿登森林閃擊（曼施坦因方案）', tag: '阿登閃擊', days: 42, detail: '略過防線，法北每週 +12%。失去制空或遭破譯則改為 −6%。' },
    lowlands: { front: 'west', side: 'de', title: '繞道低地國平推', tag: '低地攻勢', days: 56, detail: '介入低地戰事，當地 +8%，同盟國及美國支持度 +8。' },
    frontal: { front: 'west', side: 'de', title: '正面強攻馬奇諾防線', tag: '正面攻勢', days: 56, detail: '不向低地宣戰。法北 −25%，兩項裝備達中期且掌握制空後為 −8%。' },
    hold: { front: 'west', side: 'fr', title: '固守馬奇諾防線', tag: '固守防線', days: 56, detail: '法北減傷 25%。低地失守且未完成北延時失效。' },
    reserve: { front: 'west', side: 'fr', title: '防線北延與機動預備隊', tag: '機動預備', days: 56, cost: 40, detail: '消耗 40 政治點及 300 民廠工作日，阿登加成折半。' },
    blitz: { front: 'east', side: 'jp', title: '速戰決戰', tag: '集中強攻', days: 90, detail: '華東與華中每週推進 +12%。' },
    space: { front: 'east', side: 'cn', title: '以空間換時間', tag: '持久消耗', days: 180, detail: '日軍推進減半，每月戰爭支持度 −3。' },
    center: { front: 'eastfront', side: 'de', title: '中央集團軍直取莫斯科', tag: '中央攻勢', days: 120, detail: '中央方向 +10%，第 180 天起須控制莫斯科或高加索以免補給衰減。' },
    wing: { front: 'eastfront', side: 'de', title: '南翼優先奪取烏克蘭與高加索油田', tag: '南翼攻勢', days: 120, detail: '南翼 +10%，第 180 天起須控制高加索或莫斯科以免補給衰減。' }
};
export const operations = {
    lion: ['海獅計畫', '登陸英國 · 每週 +16，北海或歐洲空域不足六成時折損半數艦隊並改為 −10', '空襲與潛艇封鎖 · 英國每日燃料 −3', 56, 45, 25],
    typhoon: ['颱風行動', '冬前決戰 · 莫斯科 +18，週損加倍', '越冬整補 · 停攻、敵軍推進折半，每日軍備 +1', 70, 30, 0],
    storm: ['遠東風暴行動（八月風暴）', '向日本宣戰，滿洲推進 +18', '暫守遠東 · 穩定度 +5', 56, 25, 0],
    olympic: ['沒落／奧林匹克計畫', '登陸日本 · +20，週損加倍、每週支持 −2', '全面海空封鎖 · 日本軍備產出 −35%、每日燃料 −4', 84, 45, 10],
    final: ['決號作戰', '本土總動員 · 敵軍推進 −45%、穩定 −5', '秘密探詢停戰 · 讓出海外占領區換取 180 天停戰', 84, 0, 0],
    torch: ['火炬行動', '登陸北非 · 北非及蘇伊士推進 +16', '護航優先 · 海軍 +3', 56, 25, 5]
};
export const triggers = { poland: '閃擊波蘭，英法可能參戰', invasion: '盧溝橋事變，對華開戰', south: '對英及南洋控制國開戰；另由戰略決策選擇是否奇襲珍珠港', north: '北進遠東，對蘇開戰', barb: '對蘇宣戰，開啟蘇德戰線', west: '對法宣戰，開啟西線戰役', alt_dual: '向中方提出合邦', axis: '成立歐亞同盟', peace: '簽訂歐洲和平協議', lease: '租借援助生效' };
