import { 
    TAROT_CARDS, getTarotCard, calculateEssence, calculateExternal, calculateInternal, 
    calculateFlow, getBenefactor, getSoulOffset, sumDigits 
} from './core.js';

const state = {
    numerologyData: null,
    yearlyThemeData: null
};

// 嘗試載入資料 (優先 LocalStorage)
async function ensureDataLoaded(){
    if(state.numerologyData && state.yearlyThemeData) return;
    
    // 預設資料
    let numData = {}, themeData = {};
    try {
        const [nRes, yRes] = await Promise.all([
            fetch('./data/numerologyData.json').then(r=>r.json()),
            fetch('./data/yearlyThemeData.json').then(r=>r.json())
        ]);
        numData = nRes;
        themeData = yRes;
    } catch(e) { console.error('Load default json failed', e); }

    // 覆蓋自定義資料
    try {
        const savedNum = localStorage.getItem('numerology_custom_data_v1');
        const savedTheme = localStorage.getItem('yearly_custom_data_v1');
        if(savedNum) Object.assign(numData, JSON.parse(savedNum));
        if(savedTheme) Object.assign(themeData, JSON.parse(savedTheme));
    } catch(e) {}

    state.numerologyData = numData;
    state.yearlyThemeData = themeData;
}

function getInputs(){
    const ry = parseInt(document.getElementById('rocYear')?.value);
    const sm = parseInt(document.getElementById('solarMonth')?.value);
    const sd = parseInt(document.getElementById('solarDay')?.value);
    const ly = parseInt(document.getElementById('lunarYear')?.value);
    const lm = Math.abs(parseInt(document.getElementById('lunarMonth')?.value));
    const ld = parseInt(document.getElementById('lunarDay')?.value);
    const solarYear = isNaN(ry) ? NaN : ry + 1911;
    return { ry, solarYear, sm, sd, ly, lm, ld };
}

async function generateReport(){
    await ensureDataLoaded();
    const name = (document.getElementById('caseName')?.value || '').trim() || '未命名個案';
    const inputs = getInputs();
    
    if([inputs.solarYear, inputs.sm, inputs.sd, inputs.ly, inputs.lm, inputs.ld].some(v=>isNaN(v))){
        alert('請先在「靈數計算」頁面輸入完整的國曆與農曆生日。');
        return;
    }

    // 更新標頭
    document.getElementById('caseNameDisplay').textContent = name;
    document.getElementById('caseSolarDob').textContent = `西元 ${inputs.solarYear} 年 ${inputs.sm} 月 ${inputs.sd} 日`;
    document.getElementById('caseLunarDob').textContent = `西元 ${inputs.ly} 年 ${inputs.lm} 月 ${inputs.ld} 日`;
    document.getElementById('reportGeneratedAt').textContent = new Date().toLocaleString('zh-TW');

    // 計算核心
    const solarRaw = inputs.solarYear + inputs.sm + inputs.sd;
    const lunarRaw = inputs.ly + inputs.lm + inputs.ld; // 這裡保持原 report.js 邏輯，若需統一請改為 solarYear + lm + ld

    const core = {
        solar: {
            essence: calculateEssence(inputs.solarYear),
            external: calculateExternal(solarRaw),
            internal: calculateInternal(solarRaw)
        },
        lunar: {
            essence: calculateEssence(inputs.ly),
            external: calculateExternal(lunarRaw),
            internal: calculateInternal(lunarRaw)
        }
    };

    // 渲染表格
    const renderRow = (type, data) => {
        const prefix = type === 'solar' ? 'repSolar' : 'repLunar';
        ['essence','external','internal'].forEach(k => {
            const num = data[k];
            const ben = getBenefactor(num);
            document.getElementById(`${prefix}${k.charAt(0).toUpperCase()+k.slice(1)}`).textContent = `${num} - ${getTarotCard(num)}`;
            document.getElementById(`${prefix}${k.charAt(0).toUpperCase()+k.slice(1)}Ben`).textContent = `貴人：${ben} - ${getTarotCard(ben)}`;
        });
    };
    renderRow('solar', core.solar);
    renderRow('lunar', core.lunar);

    // 渲染解釋 (去重)
    const uniqueNums = new Set([
        core.solar.essence, core.solar.external, core.solar.internal,
        core.lunar.essence, core.lunar.external, core.lunar.internal
    ]);
    const expContainer = document.getElementById('repNumerologyExplanations');
    expContainer.innerHTML = '';
    uniqueNums.forEach(num => {
        const d = state.numerologyData[num];
        if(!d) return;
        expContainer.insertAdjacentHTML('beforeend', `
            <div class="p-4 rounded-lg border bg-gray-50 break-inside-avoid">
                <div class="text-lg font-bold text-indigo-900 mb-2 border-b pb-1">${num} - ${getTarotCard(num)}</div>
                <div class="space-y-1 text-sm text-gray-700">
                    <div><span class="font-semibold text-indigo-700">正面：</span>${d.positiveTraits}</div>
                    <div><span class="font-semibold text-red-700">負面：</span>${d.negativeTraits}</div>
                    <div><span class="font-semibold">其他：</span>${d.others}</div>
                    <div><span class="font-semibold">重點：</span>${d.keyPoints}</div>
                </div>
            </div>
        `);
    });

    // 計算流年
    const off = getSoulOffset();
    const now = new Date();
    const curYear = now.getFullYear();
    const bdayPassed = (now.getMonth()+1 > inputs.sm) || (now.getMonth()+1===inputs.sm && now.getDate()>=inputs.sd);
    const yearToUse = bdayPassed ? curYear : curYear - 1;

    // 這裡注意：Report 顯示的「今年流年」通常指「當下時間點的流年運勢」
    const sY = calculateFlow((yearToUse + inputs.sm + inputs.sd) + off);
    const lY = calculateFlow((yearToUse + inputs.lm + inputs.ld) + off); // 農曆流年通常跟隨國曆年+農曆生日

    document.getElementById('repCurrentSolarYear').textContent = sY;
    document.getElementById('repCurrentSolarYearCard').textContent = getTarotCard(sY);
    document.getElementById('repCurrentLunarYear').textContent = lY;
    document.getElementById('repCurrentLunarYearCard').textContent = getTarotCard(lY);

    // 流年解釋
    const yearExpContainer = document.getElementById('repYearlyExplanations');
    yearExpContainer.innerHTML = '';
    new Set([sY, lY]).forEach(n => {
        const txt = state.yearlyThemeData[n];
        if(txt) {
            yearExpContainer.insertAdjacentHTML('beforeend', `
                <div class="p-3 rounded border bg-indigo-50">
                    <div class="font-bold text-indigo-800">${n} - ${getTarotCard(n)}</div>
                    <div class="text-sm mt-1 text-gray-700">${txt}</div>
                </div>
            `);
        }
    });

    // 前後五年表
    const tBody = document.querySelector('#repTenYearTable tbody');
    tBody.innerHTML = '';
    const startYear = curYear - 5;
    for(let i=0; i<11; i++){
        const y = startYear + i;
        const syVal = calculateFlow((y + inputs.sm + inputs.sd) + off);
        const lyVal = calculateFlow((y + inputs.lm + inputs.ld) + off);
        const isCur = (y === curYear);
        tBody.insertAdjacentHTML('beforeend', `
            <tr class="${isCur?'bg-yellow-100 font-bold':''}">
                <td class="py-2 px-4 border-b">${y}</td>
                <td class="py-2 px-4 border-b">${syVal} - ${getTarotCard(syVal)}</td>
                <td class="py-2 px-4 border-b">${lyVal} - ${getTarotCard(lyVal)}</td>
            </tr>
        `);
    }
}

// 匯出 PDF
function exportPdf(){
    // @ts-ignore
    if(!window.html2pdf) { alert('PDF Library not loaded'); return; }
    const el = document.getElementById('caseReportPrintable');
    const name = (document.getElementById('caseName')?.value || '個案').trim();
    const opt = {
        margin: 10,
        filename: `${name}_塔羅靈數報告.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };
    // @ts-ignore
    window.html2pdf().set(opt).from(el).save();
}

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('generateReportBtn')?.addEventListener('click', generateReport);
    document.getElementById('exportPdfBtn')?.addEventListener('click', exportPdf);
});