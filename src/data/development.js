const districts = {
    de: '魯爾 萊茵 漢堡 柏林 巴伐利亞', uk: '伯明罕 泰晤士河 利物浦 倫敦 蘇格蘭', fr: '里昂 塞納河 馬賽 巴黎 波爾多',
    su: '烏拉爾 伏爾加河 海參崴 莫斯科 西伯利亞', jp: '阪神 東海道 橫濱 東京 北海道', cn: '重慶 滇緬 廣州 武漢 西南', us: '底特律 五大湖 紐約 華盛頓 加州'
};
export const fields = ['工業生產', '運輸補給', '海運發展', '空域建設', '社會韌性'];
const programmesLate = [
    '工業普查 產線標準化 工業區聯營 精密製造研究 工廠自動化 戰後產能轉型',
    '鐵路擴建 轉運站整合 跨區公路網 燃料配給改革 倉儲現代化 交通復興計畫',
    '商船登記 港口工務局 船塢擴建 遠洋運輸協定 海事研究院 自由港計畫',
    '氣象觀測站 航空學校 區域機場網 航務協調中心 航空研究院 民航復興',
    '公共住宅 勞資協議 地方議會改革 醫療保障 退役安置 全民教育'
].map(x => x.split(' '));
export function longTree(n, offset) {
    const rows = districts[n]?.split(' ');
    if (!rows)
        return [];
    return programmesLate.flatMap((line, x) => line.map((title, y) => {
        const bonus = [{ civ: 2, mil: 2 }, { mil: 1 }, { civ: 1 }, { ws: 3 }, { st: 4, pp: 20 }][x];
        return { id: 'long' + x + y, title: rows[x] + title, days: 70 + y * 14, x, y: offset + y, year: [1937, 1939, 1940, 1942, 1944, 1946][y], needs: [y ? 'long' + x + (y - 1) : ['ii', 'm', 'p', 'mm', 'i'][x]], category: fields[x], bonus,
            desc: ['民軍廠各 +2 · 產量 +3%', '軍廠 +1 · 補給 +5%', '民廠 +1 · 海軍 +5', '支持 +3 · 空軍 +7', '穩定 +4 · 厭戰 −12'][x] };
    }));
}
export const science = [['工廠管理', '工廠產出 +4%'], ['民用工程', '建造速度 +5%'], ['能源調度', '燃料供應 +2'], ['運輸規劃', '補給上限 +5%'], ['航運協作', '制海評分 +5%'], ['氣象研究', '制空評分 +5%']];
export const staff = [['內閣', '財經內閣', '民生內閣', '戰時內閣'], ['顧問', '工業顧問', '研究顧問', '貿易顧問'], ['將領', '陸軍統籌', '海軍統籌', '空軍統籌']];
export const staffEffects = [['政治點 +15%', '每月厭戰 −2', '軍備 +15%，民建 −10%'], ['民建 +12%', '研究速度 +20%', '進口協議費用減半'], ['陸上戰力 +8%', '制海評分 +20%', '制空評分 +20%']];
export const publicWorks = ['區域工業園', '能源儲備中心', '民生休養計畫'];
export const workEffects = ['民廠 +2', '石油供應 +2', '厭戰 −20、穩定度 +4'];
export function newOffice() {
    return { refill: true, release: 0, fatigue: 0, staff: [-1, -1, -1], tech: [0, 0, 0, 0, 0, 0], research: -1, progress: 0, allocation: 50,
        trade: '', expires: 0, works: -1, due: 0, energy: 0, seaFocus: -1, airFocus: -1, accord: 0 };
}
