export const economies = ['民用經濟', '戰時經濟'];
export const drafts = ['志願兵役', '廣泛徵兵'];
export const policies = ['懷柔自治', '標準軍管', '高壓徵發'];
export const agencies = ['偵察情報', '密碼破譯', '滲透煽動'];
export const missions = [25, 40, 35], duration = [45, 60, 60];
export const theatre = ['歐洲', '東亞', '北美'];
export const sectors = ['北大西洋', '北海', '地中海', '西太平洋', '印度洋', ...theatre];
export const ports = ['ny green brit nov que east wal ne', 'no brit scot low nf dk se han len', 'crime gr suez nap naf sf malta gib alex beng tobruk libya tunis moroc', 'tw jp is pac ak ph aus nz canal ec sd fe kyu kr cal hk', 'india suez mal is ind'].map(s => s.split(' '));
export const profiles = {
    de: ['總理', '機動軍團', '鋼鐵縱隊', '蒼鷹航空隊', '北海艦隊'],
    uk: ['首相', '遠征軍團', '皇家機動旅', '本土航空隊', '皇家艦隊'],
    fr: ['總理', '大陸守備軍', '機械化軍團', '國土航空隊', '地中海艦隊'],
    su: ['總書記', '近衛軍團', '草原機動軍', '紅星航空隊', '波羅的海艦隊'],
    jp: ['首相', '常備軍團', '大陸機動旅', '海洋航空隊', '聯合艦隊'],
    cn: ['軍事委員會委員長', '中央軍團', '機械化先導隊', '志願航空隊', '江防艦隊'],
    us: ['總統', '遠征軍團', '聯邦機動軍', '自由航空隊', '兩洋艦隊']
};
export const phases = ['戰間期', '前期', '中期', '後期'];
export const units = ['步兵與火砲', '裝甲戰車', '主力戰機', '主力艦艇'];
export const roles = ['地區守備與軍力評估', '機動與戰線推進', '戰區空域控制', '跨海運輸與制海'];
export const civic = [
    ['改善勞動與民生條件', 50, 60, 120, '工廠產出 −5%，完成後穩定度 +10'],
    ['協調國內派系', 35, 0, 90, '立即提升穩定度 5'],
    ['全國戰時宣傳', 45, 45, 90, '完成後戰爭支持度 +8'],
    ['公開譴責敵對勢力', 30, 0, 90, '對關係低於 −20 的主要國家，關係 −15、支持度 +5']
];
export const history = [
    ['萊茵蘭', 'rh', 'de', '1936-03-07', 'de'], ['慕尼黑協定', 'cz', 'cz', '1938-09-30', 'de'], ['波蘭', 'pl', 'pl', '1939-09-28', 'de'], ['法國北部', 'nf', 'fr', '1940-06-14', 'de'], ['法國南部', 'sf', 'fr', '1940-06-22', 'fr'], ['烏克蘭', 'ua', 'su', '1941-09-19', 'de'], ['莫斯科', 'mo', 'su', '1941-12-05', 'su'], ['京滬', 'ec', 'cn', '1937-12-13', 'jp'], ['華北', 'nc', 'cn', '1937-07-29', 'jp'], ['南洋群島', 'is', 'low', '1942-03-09', 'jp']
];
export const liberation = { nf: '1944-08-25', ua: '1943-11-06', pl: '1945-01-17', ec: '1945-09-02', nc: '1945-09-02', is: '1945-09-02', cz: '1945-05-09' };
export const special = {
    tobruk:'托布魯克要塞易手', alamein:'阿拉曼防線告破', malta:'馬爾他島攻防戰落幕', gib:'直布羅陀海峽易手', alex:'亞歷山卓軍港失守', tunis:'突尼西亞戰役落幕',
    mo: '莫斯科門前攻防戰', suez: '蘇伊士運河易手', ec: '京滬會戰落幕', ua: '烏克蘭平原易幟', nf: '巴黎政局震盪', brit: '英倫三島告急', jp: '東京灣風雲', is: '南洋群島爭奪戰', canal: '兩洋門戶易手', cau: '高加索油田易手', ural: '工業後方告急', green: '北大西洋航道之爭'
};
export const commentary = { mo: '首都外圍失守，烏拉爾成為政府最後的工業腹地。', suez: '兩洋之間的運輸線將隨之改道。', ec: '長江下游的工業與交通重心易主。', canal: '兩洋之間的航程與補給平衡出現變化。', nf: '巴黎的消息傳至北非，聯邦問題再度浮現。', cau: '油田的歸屬改變了東線補給局勢。' };
function rule(multiplier, triggerText, recoverText, warningHint, statusLabel) { return { multiplier, triggerText, recoverText, warningHint, statusLabel }; }
const atlantic = rule(.5, '德國海戰大捷、控制北線兩站或連續兩週失去北大西洋或北海', '等待破交 120 天期滿、打通挪威或格陵蘭並恢復制海', '北大西洋／北極補給線面臨封鎖風險', '大西洋破交受損');
export const modifierDefs = [
    { id: 'lease', label: '租借法案', targets: 'brit no green len fe', base: { output: .2, supply: .15 }, rules: [atlantic, rule(0, '軸心控制英倫本島', '光復英倫並恢復航線', atlantic.warningHint, '對英援助中止'), rule(.25, '列寧格勒與遠東均失守或被封鎖', '打通任一蘇聯港口', atlantic.warningHint, '蘇聯港口受阻')] },
    { id: 'road', label: '外援通道', targets: 'india ind', base: { output: .2, supply: .25 }, rules: [rule(.3, '印度與中南半島均不友善', '控制一站、結盟或將中立方關係提升至 20', '外援通道僅存單線，失守將大幅折減', '陸上外援受阻')] },
    { id: 'rush', label: '閃擊奇襲', targets: 'mo cau', base: { push: .2, supply: .15 }, rules: [rule(-1, '對蘇戰爭滿 180 日且兩目標皆未取得', '取得莫斯科或高加索，或結束對蘇戰爭', '須奪取莫斯科周邊或高加索油田', '後勤戰線拉長'), rule(0, '初期 90 天結束', '結束對蘇戰爭', '初期加成即將結束', '奇襲期結束')] },
    { id: 'south', label: '南洋北運', targets: 'is tw ind canal ak pac', base: { output: .2, supply: .25, oil: 6 }, rules: [rule(.5, '同盟國封鎖兩洋、失去任一中繼站或西太平洋連失兩週', '收復臺灣與中南半島、解除兩洋封鎖並恢復制海', '南洋北運中繼站告急', '海運受阻')] },
    { id: 'exile', label: '流亡韌性', targets: 'nf brit mo naf ce ural', base: { pp: .45, restore: .04, threshold: 10 }, rules: [rule(1, '首都失守但保有後方縱深', '光復首都後恢復正常體制', '首都危急，保有海外／後方縱深區可轉入流亡重組', '流亡重組')] }
];
export function seaIndex(a, b) {
    const t = [a, b], has = (s) => s.split(' ').some(r => t.includes(r));
    if (has('mad moz za'))
        return 4;
    if (has('br waf'))
        return 0;
    if (has('suez') && has('mal india') || has('india mal'))
        return 4;
    if (has('suez gr naf nap malta gib alex beng tobruk libya tunis moroc'))
        return 2;
    if (has('green ny nov que east fl carib'))
        return 0;
    if (has('brit scot low dk se no ul'))
        return 1;
    return 3;
}
