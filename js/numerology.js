import numerologyDataRaw from '../data/numerologyData.json' with { type: 'json' };
import yearlyThemeDataRaw from '../data/yearlyThemeData.json' with { type: 'json' };
import { 
    TAROT_CARDS, getTarotCard, getSoulOffset, 
    calculateEssence, calculateExternal, calculateInternal, calculateFlow, getBenefactor 
} from './core.js';

// 初始化資料 (優先從 LocalStorage 讀取)
let numerologyData = structuredClone(numerologyDataRaw);
let yearlyThemeData = structuredClone(yearlyThemeDataRaw);

const STORAGE_KEY_NUMEROLOGY = 'numerology_custom_data_v1';
const STORAGE_KEY_THEMES = 'yearly_custom_data_v1';

function loadPersistedData() {
    try {
        const savedNumerology = localStorage.getItem(STORAGE_KEY_NUMEROLOGY);
        const savedThemes = localStorage.getItem(STORAGE_KEY_THEMES);
        if (savedNumerology) {
            const parsed = JSON.parse(savedNumerology);
            // 合併資料以確保新舊欄位兼容
            Object.assign(numerologyData, parsed);
        }
        if (savedThemes) {
            const parsed = JSON.parse(savedThemes);
            Object.assign(yearlyThemeData, parsed);
        }
    } catch (e) {
        console.warn('Error loading persisted data:', e);
    }
}

// 初始化頁面
document.addEventListener('DOMContentLoaded', function() {
    loadPersistedData();
    initializeEditorOptions();
    setupEventListeners();
    checkUrlParams(); // 檢查網址參數
});

function setupEventListeners() {
    // 匯出匯入
    document.getElementById('exportContentBtn').addEventListener('click', exportContent);
    document.getElementById('importContentBtn').addEventListener('click', () => document.getElementById('importFileInput').click());
    document.getElementById('importFileInput').addEventListener('change', importContent);

    // 禁止右鍵
    document.addEventListener('contextmenu', e => e.preventDefault());

    // 轉換按鈕
    document.getElementById('convertBtn').addEventListener('click', convertSolarToLunar);

    // 頁籤切換
    const tabs = document.querySelectorAll('.tab');
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            tab.classList.add('active');
            document.getElementById(tab.dataset.tab).classList.add('active');
        });
    });

    // 計算按鈕
    document.getElementById('calculateBtn').addEventListener('click', calculateNumerology);

    // 編輯器相關
    document.getElementById('editType').addEventListener('change', function() {
        const type = this.value;
        const numEditor = document.getElementById('numerologyEditor');
        const themeEditor = document.getElementById('yearlyThemeEditor');
        if (type === 'numerology') {
            numEditor.classList.remove('hidden');
            themeEditor.classList.add('hidden');
        } else {
            numEditor.classList.add('hidden');
            themeEditor.classList.remove('hidden');
        }
        updateEditorNumbers();
    });
    document.getElementById('editNumber').addEventListener('change', loadContentForEditing);
    document.getElementById('saveContentBtn').addEventListener('click', saveContent);

    // 輸入框連動
    document.getElementById('rocYear').addEventListener('input', updateWesternYear);
    ['rocYear', 'solarMonth', 'solarDay'].forEach(id => {
        document.getElementById(id).addEventListener('input', updateSolarDateInfo);
    });
    ['lunarYear', 'lunarMonth', 'lunarDay'].forEach(id => {
        document.getElementById(id).addEventListener('input', updateLunarDateInfo);
    });

    // 彈窗關閉
    document.querySelector('.close').addEventListener('click', () => {
        document.getElementById('numerologyModal').style.display = 'none';
    });
    window.addEventListener('click', (e) => {
        if (e.target === document.getElementById('numerologyModal')) {
            document.getElementById('numerologyModal').style.display = 'none';
        }
    });

    // 靈數點擊事件
    document.addEventListener('click', function(event) {
        if (event.target.classList.contains('numerology-value')) {
            const number = parseInt(event.target.textContent);
            if (!isNaN(number)) {
                const type = event.target.dataset.type;
                showNumerologyModal(number, type);
            }
        }
    });
}

// 檢查網址參數並自動執行
function checkUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const setVal = (id, key) => {
        if (params.has(key)) document.getElementById(id).value = params.get(key);
    };

    setVal('rocYear', 'ry');
    setVal('solarMonth', 'sm');
    setVal('solarDay', 'sd');
    setVal('lunarYear', 'ly');
    setVal('lunarMonth', 'lm');
    setVal('lunarDay', 'ld');
    
    // 如果國曆資料完整，自動觸發計算
    if (params.has('ry') && params.has('sm') && params.has('sd')) {
        updateWesternYear();
        updateSolarDateInfo();
        if(params.has('ly')) updateLunarDateInfo();
        calculateNumerology();
    }
}

// 介面更新函式
function updateSolarDateInfo() {
    const rocYear = parseInt(document.getElementById('rocYear').value);
    const month = parseInt(document.getElementById('solarMonth').value);
    const day = parseInt(document.getElementById('solarDay').value);
    
    if (!isNaN(rocYear) && !isNaN(month) && !isNaN(day)) {
        const westernYear = rocYear + 1911;
        document.getElementById('solarDateDisplay').textContent = `民國 ${rocYear} 年 ${month} 月 ${day} 日 (西元 ${westernYear} 年)`;
        document.getElementById('solarDateInfo').style.display = 'block';
    }
}

function updateLunarDateInfo() {
    const year = parseInt(document.getElementById('lunarYear').value);
    const month = Math.abs(parseInt(document.getElementById('lunarMonth').value));
    if(!isNaN(month)) document.getElementById('lunarMonth').value = month;
    const day = parseInt(document.getElementById('lunarDay').value);
    
    if (!isNaN(year) && !isNaN(month) && !isNaN(day)) {
        document.getElementById('lunarDateDisplay').textContent = `西元 ${year} 年 ${Math.abs(month)} 月 ${day} 日`;
        document.getElementById('lunarDateInfo').style.display = 'block';
    }
}

function updateWesternYear() {
    const rocYear = parseInt(document.getElementById('rocYear').value);
    const display = document.getElementById('westernYearDisplay');
    if (!isNaN(rocYear)) {
        display.textContent = `西元年: ${rocYear + 1911}`;
    } else {
        display.textContent = '西元年: -';
    }
}

window.convertSolarToLunar = function() {
    const rocYear = parseInt(document.getElementById('rocYear').value);
    const month = parseInt(document.getElementById('solarMonth').value);
    const day = parseInt(document.getElementById('solarDay').value);

    if (!isNaN(rocYear) && !isNaN(month) && !isNaN(day)) {
        const solarYear = rocYear + 1911;
        try {
            // @ts-ignore
            const solar = Solar.fromYmd(solarYear, month, day);
            const lunar = solar.getLunar();

            document.getElementById('lunarYear').value = lunar.getYear();
            document.getElementById('lunarMonth').value = Math.abs(lunar.getMonth());
            document.getElementById('lunarDay').value = lunar.getDay();
            updateLunarDateInfo();
            calculateNumerology();
        } catch (e) {
            console.error("轉換失敗:", e);
            alert("日期格式有誤或無法轉換");
        }
    }
}

// 顯示彈窗
function showNumerologyModal(number, type) {
    const modalTitle = document.getElementById('modalTitle');
    const modalContent = document.getElementById('modalContent');
    modalContent.innerHTML = '';
    
    if (type === 'numerology') {
        const data = numerologyData[number] || { positiveTraits: "", negativeTraits: "", others: "", keyPoints: "" };
        modalTitle.textContent = `${number} - ${getTarotCard(number)} 靈數解釋`;
        modalContent.innerHTML = `
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div><h4 class="font-medium text-gray-700">正面特質</h4><p class="text-gray-600">${data.positiveTraits || '無'}</p></div>
                <div><h4 class="font-medium text-gray-700">負面特質</h4><p class="text-gray-600">${data.negativeTraits || '無'}</p></div>
            </div>
            <div class="mt-3"><h4 class="font-medium text-gray-700">其他</h4><p class="text-gray-600">${data.others || '無'}</p></div>
            <div class="mt-3"><h4 class="font-medium text-gray-700">性格重點</h4><p class="text-gray-600">${data.keyPoints || '無'}</p></div>
        `;
    } else if (type === 'yearly') {
        const theme = yearlyThemeData[number] || "尚未設定";
        modalTitle.textContent = `${number} - ${getTarotCard(number)} 流年課題`;
        modalContent.innerHTML = `<p class="text-gray-600">${theme}</p>`;
    }
    document.getElementById('numerologyModal').style.display = 'block';
}

// 編輯器邏輯
function initializeEditorOptions() {
    updateEditorNumbers();
}

function updateEditorNumbers() {
    const editNumber = document.getElementById('editNumber');
    editNumber.innerHTML = '';
    for (let i = 0; i < 22; i++) {
        const option = document.createElement('option');
        option.value = String(i);
        option.textContent = `${i} - ${getTarotCard(i)}`;
        editNumber.appendChild(option);
    }
    loadContentForEditing();
}

function loadContentForEditing() {
    const editType = document.getElementById('editType').value;
    const editNumber = parseInt(document.getElementById('editNumber').value);
    
    if (editType === 'numerology') {
        const data = numerologyData[editNumber] || { positiveTraits: "", negativeTraits: "", others: "", keyPoints: "" };
        document.getElementById('positiveTraits').value = data.positiveTraits || "";
        document.getElementById('negativeTraits').value = data.negativeTraits || "";
        document.getElementById('others').value = data.others || "";
        document.getElementById('keyPoints').value = data.keyPoints || "";
    } else {
        document.getElementById('yearlyTheme').value = yearlyThemeData[editNumber] || "";
    }
}

function saveContent() {
    const editType = document.getElementById('editType').value;
    const editNumber = parseInt(document.getElementById('editNumber').value);
    
    if (editType === 'numerology') {
        numerologyData[editNumber] = {
            positiveTraits: document.getElementById('positiveTraits').value,
            negativeTraits: document.getElementById('negativeTraits').value,
            others: document.getElementById('others').value,
            keyPoints: document.getElementById('keyPoints').value
        };
        // 儲存到 LocalStorage
        localStorage.setItem(STORAGE_KEY_NUMEROLOGY, JSON.stringify(numerologyData));
    } else {
        yearlyThemeData[editNumber] = document.getElementById('yearlyTheme').value;
        // 儲存到 LocalStorage
        localStorage.setItem(STORAGE_KEY_THEMES, JSON.stringify(yearlyThemeData));
    }
    alert('內容已儲存！(已保存至瀏覽器)');
}

// 主要計算函式
window.calculateNumerology = function() {
    const rocYear = parseInt(document.getElementById('rocYear').value);
    const solarMonth = parseInt(document.getElementById('solarMonth').value);
    const solarDay = parseInt(document.getElementById('solarDay').value);
    const lunarYear = parseInt(document.getElementById('lunarYear').value);
    const lunarMonth = Math.abs(parseInt(document.getElementById('lunarMonth').value));
    const lunarDay = parseInt(document.getElementById('lunarDay').value);
    
    if ([rocYear, solarMonth, solarDay, lunarYear, lunarMonth, lunarDay].some(isNaN)) {
        alert('請輸入完整的國曆與農曆出生日期');
        return;
    }
    
    const solarYear = rocYear + 1911;

    // 計算國曆
    const solarEssence = calculateEssence(solarYear);
    const solarExternalRaw = solarYear + solarMonth + solarDay;
    const solarExternal = calculateExternal(solarExternalRaw);
    const solarInternal = calculateInternal(solarExternalRaw);

    // 計算農曆
    const lunarEssence = calculateEssence(lunarYear);
    const lunarExternalRaw = lunarYear + lunarMonth + lunarDay;
    const lunarExternal = calculateExternal(lunarExternalRaw);
    const lunarInternal = calculateInternal(lunarExternalRaw);

    // 顯示核心靈數
    const setNum = (id, val, type) => {
        const el = document.getElementById(id);
        el.textContent = val;
        el.setAttribute('data-type', type || 'numerology'); // 確保點擊事件正常
    };
    const setCard = (id, val) => document.getElementById(id).textContent = getTarotCard(val);

    setNum('solarEssence', solarEssence); setCard('solarEssenceCard', solarEssence);
    setNum('solarExternal', solarExternal); setCard('solarExternalCard', solarExternal);
    setNum('solarInternal', solarInternal); setCard('solarInternalCard', solarInternal);

    setNum('lunarEssence', lunarEssence); setCard('lunarEssenceCard', lunarEssence);
    setNum('lunarExternal', lunarExternal); setCard('lunarExternalCard', lunarExternal);
    setNum('lunarInternal', lunarInternal); setCard('lunarInternalCard', lunarInternal);

    // 顯示貴人
    const setBen = (idNum, idCard, val) => {
        const ben = getBenefactor(val);
        document.getElementById(idNum).textContent = ben;
        document.getElementById(idCard).textContent = getTarotCard(ben);
    };
    setBen('solarEssenceBenefactor', 'solarEssenceBenefactorCard', solarEssence);
    setBen('solarExternalBenefactor', 'solarExternalBenefactorCard', solarExternal);
    setBen('solarInternalBenefactor', 'solarInternalBenefactorCard', solarInternal);
    setBen('lunarEssenceBenefactor', 'lunarEssenceBenefactorCard', lunarEssence);
    setBen('lunarExternalBenefactor', 'lunarExternalBenefactorCard', lunarExternal);
    setBen('lunarInternalBenefactor', 'lunarInternalBenefactorCard', lunarInternal);

    // 計算流年
    const off = getSoulOffset();
    const now = new Date();
    const currentYear = now.getFullYear();
    const birthdayPassed = (now.getMonth() + 1 > solarMonth) || (now.getMonth() + 1 === solarMonth && now.getDate() >= solarDay);
    const yearToUse = birthdayPassed ? currentYear : currentYear - 1;

    const solarYearly = calculateFlow((yearToUse + solarMonth + solarDay) + off);
    const lunarYearly = calculateFlow((yearToUse + lunarMonth + lunarDay) + off);

    setNum('currentSolarYear', solarYearly, 'yearly'); setCard('currentSolarYearCard', solarYearly);
    setNum('currentLunarYear', lunarYearly, 'yearly'); setCard('currentLunarYearCard', lunarYearly);

    // 計算流月/流日
    const currentMonth = now.getMonth() + 1;
    const currentDay = now.getDate();
    const baseSolarRaw = solarYear + solarMonth + solarDay;
    const baseLunarRaw = solarYear + lunarMonth + lunarDay; // 農曆計算基礎：國曆年+農月+農日

    const solarMonthly = calculateFlow((baseSolarRaw + currentYear + currentMonth) + off);
    const lunarMonthly = calculateFlow((baseLunarRaw + currentYear + currentMonth) + off);
    const solarDaily = calculateFlow((baseSolarRaw + currentYear + currentMonth + currentDay) + off);
    const lunarDaily = calculateFlow((baseLunarRaw + currentYear + currentMonth + currentDay) + off);

    document.getElementById('currentSolarMonth').textContent = solarMonthly;
    document.getElementById('currentSolarMonthCard').textContent = getTarotCard(solarMonthly);
    document.getElementById('currentLunarMonth').textContent = lunarMonthly;
    document.getElementById('currentLunarMonthCard').textContent = getTarotCard(lunarMonthly);

    document.getElementById('currentSolarDay').textContent = solarDaily;
    document.getElementById('currentSolarDayCard').textContent = getTarotCard(solarDaily);
    document.getElementById('currentLunarDay').textContent = lunarDaily;
    document.getElementById('currentLunarDayCard').textContent = getTarotCard(lunarDaily);

    // 生成表格
    generateTenYearForecast(currentYear, solarMonth, solarDay, lunarMonth, lunarDay);
    generateLifepathTable(solarYear, solarMonth, solarDay, lunarMonth, lunarDay);

    // **關鍵：發送事件通知其他模組 (YearFlow, Report)**
    window.dispatchEvent(new CustomEvent('numerology:calculated', {
        detail: { 
            solarYear, solarMonth, solarDay, 
            lunarYear, lunarMonth, lunarDay,
            currentYear
        }
    }));
}

// 輔助函式：前後五年
function generateTenYearForecast(currentYear, sm, sd, lm, ld) {
    const table = document.getElementById('tenYearForecast');
    table.innerHTML = '';
    const startYear = currentYear - 5;
    const off = getSoulOffset();
    
    for (let i = 0; i < 11; i++) {
        const year = startYear + i;
        const sY = calculateFlow((year + sm + sd) + off);
        const lY = calculateFlow((year + lm + ld) + off);
        
        const row = document.createElement('tr');
        if (year === currentYear) row.className = 'bg-indigo-50';
        row.innerHTML = `
            <td class="py-2 px-4 border-b">${year}</td>
            <td class="py-2 px-4 border-b"><span class="font-bold numerology-value" data-type="yearly">${sY}</span> - ${getTarotCard(sY)}</td>
            <td class="py-2 px-4 border-b"><span class="font-bold numerology-value" data-type="yearly">${lY}</span> - ${getTarotCard(lY)}</td>
        `;
        table.appendChild(row);
    }
}

// 輔助函式：生命軌跡
function generateLifepathTable(birthYear, sm, sd, lm, ld) {
    const table = document.getElementById('lifepathTable');
    table.innerHTML = '';
    const thead = document.createElement('thead');
    thead.innerHTML = `<tr class="bg-gray-50"><th class="py-2 px-4 border-b text-left">年齡範圍</th>${Array.from({length:10},(_,i)=>`<th class="py-2 px-4 border-b text-center">${i}</th>`).join('')}</tr>`;
    table.appendChild(thead);
    
    const tbody = document.createElement('tbody');
    const off = getSoulOffset();
    const highlightNumbers = [11, 13, 7, 16, 8];
    const decadeColors = ['bg-red-50','bg-orange-50','bg-yellow-50','bg-green-50','bg-teal-50','bg-blue-50','bg-indigo-50','bg-purple-50','bg-pink-50','bg-gray-50'];

    for (let d = 0; d < 10; d++) {
        const colorClass = decadeColors[d] || '';
        // 國曆行
        let solarHtml = `<td class="py-2 px-4 border-b font-medium" rowspan="2">${d*10}-${d*10+9}歲</td>`;
        for (let i = 0; i < 10; i++) {
            const year = birthYear + (d * 10 + i);
            const val = calculateFlow((year + sm + sd) + off);
            const hl = highlightNumbers.includes(val) ? 'text-red-600 font-extrabold underline' : 'font-bold';
            solarHtml += `<td class="py-2 px-4 border-b text-center"><div class="${hl} numerology-value" data-type="yearly">${val}</div><div class="text-sm text-gray-600">${getTarotCard(val)}</div><div class="text-xs text-gray-500">國曆</div></td>`;
        }
        const trS = document.createElement('tr');
        trS.className = colorClass;
        trS.innerHTML = solarHtml;
        tbody.appendChild(trS);

        // 農曆行
        let lunarHtml = '';
        for (let i = 0; i < 10; i++) {
            const year = birthYear + (d * 10 + i);
            const val = calculateFlow((year + lm + ld) + off);
            const hl = highlightNumbers.includes(val) ? 'text-red-600 font-extrabold underline' : 'font-bold';
            lunarHtml += `<td class="py-2 px-4 border-b text-center"><div class="${hl} numerology-value" data-type="yearly">${val}</div><div class="text-sm text-gray-600">${getTarotCard(val)}</div><div class="text-xs text-gray-500">農曆</div></td>`;
        }
        const trL = document.createElement('tr');
        trL.className = colorClass;
        trL.innerHTML = lunarHtml;
        tbody.appendChild(trL);
    }
    table.appendChild(tbody);
}

// 匯出功能
function exportContent() {
    const data = { numerologyData, yearlyThemeData };
    const blob = new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tarot_content_backup.json';
    a.click();
    URL.revokeObjectURL(url);
}

// 匯入功能
function importContent(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const imported = JSON.parse(e.target.result);
            if (imported.numerologyData) numerologyData = imported.numerologyData;
            if (imported.yearlyThemeData) yearlyThemeData = imported.yearlyThemeData;
            alert('內容已匯入並儲存！');
            // 更新 UI 與 LocalStorage
            saveContent(); 
            loadContentForEditing();
        } catch (err) {
            alert('匯入失敗：檔案格式錯誤');
        }
    };
    reader.readAsText(file);
    event.target.value = '';
}

// 靈魂換日線全域監聽 (透過 window.SOUL_OFFSET 機制)
document.addEventListener('soul:offset', () => {
    if(document.getElementById('rocYear').value) window.calculateNumerology();
});
document.getElementById('soulOffset')?.addEventListener('change', function() {
    // @ts-ignore
    window.SOUL_OFFSET = Number(this.value);
    if(document.getElementById('rocYear').value) window.calculateNumerology();
});

// 暴露給全局 (供相容性使用)
window.exportContent = exportContent;
window.importContent = importContent;