// js/core.js

export const TAROT_CARDS = [
    "愚人", "魔法師", "女祭司", "女皇", "國王", "教宗", 
    "戀人", "戰車", "力量", "隱士", "命運之輪", "正義", 
    "吊人", "死神", "節制", "惡魔", "高塔", "星星", 
    "月亮", "太陽", "審判", "世界"
];

// 取得靈魂換日線偏移量
export function getSoulOffset() {
    return (typeof window !== 'undefined' && typeof window.SOUL_OFFSET !== 'undefined') ? Number(window.SOUL_OFFSET) : 0;
}

// 取得塔羅牌名稱
export function getTarotCard(number) {
    return TAROT_CARDS[number] || "";
}

// 計算位數和 (例如: 1981 -> 1+9+8+1 = 19)
export function sumDigits(n) {
    n = Math.abs(n | 0);
    let s = 0;
    while (n > 0) {
        s += n % 10;
        n = Math.floor(n / 10);
    }
    return s;
}

// 計算本性 (Essence)
export function calculateEssence(year) {
    const lastTwo = Math.abs(year) % 100;
    if (lastTwo <= 21) return lastTwo;
    return Math.floor(lastTwo / 10) + (lastTwo % 10);
}

// 計算外在靈數 (External): S <= 21 用 S； > 21 用 S - 22
export function calculateExternal(rawSum) {
    const base = sumDigits(rawSum);
    return (base > 21) ? (base - 22) : base;
}

// 計算內在靈數 (Internal): S <= 21 用 S； > 21 用 S 的位數和
export function calculateInternal(rawSum) {
    const base = sumDigits(rawSum);
    return (base > 21) ? sumDigits(base) : base;
}

// 計算流年/流月/流日 (Flow): 遞迴相加直到 <= 21
export function calculateFlow(number) {
    let sum = Math.abs(number | 0);
    // 先做一次位數和 (模擬原始邏輯)
    let s = 0;
    while (number > 0) {
        s += number % 10;
        number = Math.floor(number / 10);
    }
    // 如果還大於 21，繼續相加
    while (s > 21) {
        let t = 0;
        while (s > 0) {
            t += s % 10;
            s = Math.floor(s / 10);
        }
        s = t;
    }
    return s;
}

// 計算貴人 (Benefactor)
export function getBenefactor(num) {
    let res = num + 5;
    if (res > 21) res -= 22;
    return res;
}