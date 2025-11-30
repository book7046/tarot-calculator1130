import { calculateFlow, getSoulOffset } from './core.js';

const flowRowColors = ['bg-red-50','bg-green-50','bg-yellow-50'];
const highlightCls  = 'text-red-600 font-extrabold underline';
const solarCls      = 'text-blue-700';
const lunarCls      = 'text-emerald-700';
const fmtVal = (num, cls='') => `<span class="${[7,13,16].includes(num)?highlightCls:cls}">${num}</span>`;

// 保存狀態
let FLOW_STATE = { solarBase: null, lunarBase: null, currentYear: new Date().getFullYear() };

// 監聽主程式計算完成事件
window.addEventListener('numerology:calculated', (e) => {
    const { solarYear, solarMonth, solarDay, lunarYear, lunarMonth, lunarDay } = e.detail;
    
    FLOW_STATE.solarBase = solarYear + solarMonth + solarDay;
    FLOW_STATE.lunarBase = solarYear + lunarMonth + lunarDay; // 農曆算法：國曆年+農月+農日
    
    renderYearGrid();
    document.getElementById('monthFlowCalendar')?.classList.add('hidden');
});

// 監聽靈魂換日線變更 (重繪即可，因為 calculateNumerology 會觸發上面的事件，但如果只切換 tab 可重繪)
window.addEventListener('soul:offset', () => {
    if(FLOW_STATE.solarBase) renderYearGrid();
});

function renderYearGrid(){
    const grid = document.getElementById('yearFlowGrid');
    if(!grid || !FLOW_STATE.solarBase) return;
    
    const year = FLOW_STATE.currentYear; // 顯示當前年份的流月 (或可改為跟隨流年計算的年份)
    const off = getSoulOffset();
    
    grid.innerHTML = '';
    for(let m=1; m<=12; m++){
        const s = calculateFlow(FLOW_STATE.solarBase + year + m + off);
        const l = calculateFlow(FLOW_STATE.lunarBase + year + m + off);
        
        grid.insertAdjacentHTML('beforeend', `
            <div data-month="${m}" class="rounded-lg p-3 cursor-pointer hover:ring-2 hover:ring-indigo-400 ${flowRowColors[Math.floor((m-1)/4)]}">
              <div class="font-semibold mb-1">${m} 月</div>
              <div>${fmtVal(s, solarCls)} <span class="text-gray-500 ml-1">國</span></div>
              <div>${fmtVal(l, lunarCls)} <span class="text-gray-500 ml-1">農</span></div>
            </div>`);
    }
}

function renderDayCalendar(month){
    const wrap = document.getElementById('monthFlowCalendar');
    if(!wrap || !FLOW_STATE.solarBase) return;
    
    const year = FLOW_STATE.currentYear;
    const off = getSoulOffset();
    const daysInMonth = new Date(year, month, 0).getDate();
    const firstWeekday = new Date(year, month-1, 1).getDay();
    
    let html = `
    <div class="mb-2 font-bold text-center text-indigo-800">${month} 月流日</div>
    <table class="w-full text-base table-fixed border border-gray-300 select-none bg-white">
    <thead>
        <tr class="text-gray-700 bg-gray-50 border-b border-gray-300">
            <th class="py-1 border border-gray-300">日</th><th class="py-1 border border-gray-300">一</th><th class="py-1 border border-gray-300">二</th>
            <th class="py-1 border border-gray-300">三</th><th class="py-1 border border-gray-300">四</th><th class="py-1 border border-gray-300">五</th><th class="py-1 border border-gray-300">六</th>
        </tr>
    </thead>
    <tbody>`;

    let d = 1;
    for(let r=0; r<6 && d<=daysInMonth; r++){
        html += '<tr>';
        for(let c=0; c<7; c++){
            if((r===0 && c<firstWeekday) || d>daysInMonth){
                html += `<td class="border border-gray-300 p-2 bg-gray-50"></td>`;
            } else {
                const s = calculateFlow(FLOW_STATE.solarBase + year + month + d + off);
                const l = calculateFlow(FLOW_STATE.lunarBase + year + month + d + off);
                html += `<td class="border border-gray-300 p-2 text-center align-top hover:bg-indigo-50 transition">
                    <div class="text-sm font-semibold text-gray-800 mb-1">${d}</div>
                    <div class="text-lg">${fmtVal(s, solarCls)}</div>
                    <div class="text-lg mt-1">${fmtVal(l, lunarCls)}</div>
                </td>`;
                d++;
            }
        }
        html += '</tr>';
    }
    html += '</tbody></table>';
    wrap.innerHTML = html;
    wrap.classList.remove('hidden');
    wrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// 點擊事件委派
document.getElementById('yearFlowGrid')?.addEventListener('click', e => {
    // @ts-ignore
    const box = e.target.closest('[data-month]');
    if(box) renderDayCalendar(parseInt(box.dataset.month));
});