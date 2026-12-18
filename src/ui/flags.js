// 劇本年份的國旗，統一以 60 × 40 的檔案卡尺寸呈現。
export function flag(i) {
    const disc = (x, y, r, color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
    const star = (x, y, r, n = 5, inner = .382) => `<polygon points="${Array.from({ length: n * 2 }, (_, j) => {
        const a = j * Math.PI / n, d = r * (j % 2 ? inner : 1);
        return [x + Math.sin(a) * d, y - Math.cos(a) * d].join(',');
    }).join(' ')}"/>`;
    const cloth = {
        fr: '<path fill="#002654" d="M0 0H20V40H0Z"/><path fill="#ce1126" d="M40 0H60V40H40Z"/>',
        jp: disc(29, 20, 12, '#bc002d'),
        uk: '<path fill="#012169" d="M0 0H60V40H0Z"/><path stroke="white" stroke-width="8" d="M0 0L60 40M0 40L60 0"/><path stroke="#c8102e" stroke-width="2.8" d="M-1 1L29 21M31 19L61 -1M-1 39L29 19M31 21L61 41"/><path stroke="white" stroke-width="13" d="M30 0V40M0 20H60"/><path stroke="#c8102e" stroke-width="8" d="M30 0V40M0 20H60"/>',
        cn: '<path fill="#fe0000" d="M0 0H60V40H0Z"/><path fill="#000095" d="M0 0H30V20H0Z"/><g fill="white">' + star(15, 10, 7.5, 12, .51) + '</g>' + disc(15, 10, 4.25, '#000095') + disc(15, 10, 3.75, 'white'),
        us: Array.from({ length: 7 }, (_, k) => `<rect y="${k * 80 / 13}" width="60" height="${40 / 13}" fill="#b31942"/>`).join('') + '<rect width="26" height="21.54" fill="#0a3161"/><g fill="white">' + Array.from({ length: 48 }, (_, k) => star(1.7 + k % 8 * 3.22, 1.85 + Math.floor(k / 8) * 3.55, 1.32)).join('') + '</g>',
        su: '<rect width="60" height="40" fill="#cc0909"/><g fill="#ffdb39"><g fill="none" stroke="#ffdb39" stroke-width=".6">' + star(13, 5, 3.2) + '</g><path d="M7 13L11 9L15 9L9 15ZM10 13L12 11L21 20L19 22ZM14 8Q24 19 12 19L9 17L5 21L7 23L10 20Q27 25 20 13Q17 9 14 8"/></g>',
        de: '<rect width="60" height="40" fill="#cf101a"/>' + disc(27, 20, 15, 'white') + '<g transform="translate(27 20) rotate(45)" stroke="#111" stroke-width="3.6" fill="none">' + [0, 90, 180, 270].map(a => `<path transform="rotate(${a})" d="M0 0V-9H10.8"/>`).join('') + '</g>'
    };
    return `<i class="flag"><svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 60 40" preserveAspectRatio="none"><rect width="60" height="40" fill="white"/>${cloth[i]}</svg></i>`;
}
