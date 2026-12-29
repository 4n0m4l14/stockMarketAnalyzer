// Estado global de la aplicación
let currentTicker = "VWCE.DE";
let currentTickerName = "Vanguard FTSE All-World UCITS ETF";
let currentAssetType = "ETF Global";
let currentPeriod = "1y";
let currentTipId = 0;
let currentTermId = 0;
let currentLearningMode = "tips";
let tipTimer = null;
let marketChart = null;
let allocationChart = null;
let watchedAssets = [];

// Inicialización al cargar el DOM
document.addEventListener("DOMContentLoaded", () => {
    // Establecer fecha de hoy por defecto en inputs de fecha
    const today = new Date().toISOString().split("T")[0];
    const txDateInput = document.getElementById("tx-date");
    if (txDateInput) txDateInput.value = today;

    // Cargar componentes principales
    fetchRandomTip();
    fetchRandomTerm();
    startTipRotation();
    loadWatchlist();
    loadPortfolio();
    loadChart(currentTicker, currentPeriod);
    loadNews(currentTicker);

    // Cerrar modales con tecla Escape
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            closeGlossaryModal();
            closeAssetDetailModal();
        }
    });
});

// ==========================================
// PESTAÑAS (TABS)
// ==========================================
function switchTab(tabId) {
    document.querySelectorAll(".tab-content").forEach(el => el.classList.remove("active"));
    document.querySelectorAll(".tab-btn").forEach(el => {
        el.classList.remove("bg-sky-500", "text-white", "shadow");
        el.classList.add("text-slate-400");
    });

    const activeTab = document.getElementById(tabId);
    if (activeTab) activeTab.classList.add("active");

    const activeBtn = document.getElementById("btn-" + tabId);
    if (activeBtn) {
        activeBtn.classList.remove("text-slate-400");
        activeBtn.classList.add("bg-sky-500", "text-white", "shadow");
    }

    if (tabId === "tab-portfolio") {
        loadPortfolio();
    }
    if (tabId === "tab-school") {
        initSchool();
    }
}

// ==========================================
// CONSEJOS DINÁMICOS & PSICOLOGÍA FINANCIERA
// ==========================================
async function fetchRandomTip() {
    try {
        const res = await fetch("/api/tips/random");
        const data = await res.json();
        renderTip(data);
    } catch (err) {
        console.error("Error al cargar consejo:", err);
    }
}

async function fetchNextTip() {
    try {
        const res = await fetch(`/api/tips/next?current_id=${currentTipId}`);
        const data = await res.json();
        renderTip(data);
        resetTipRotation();
    } catch (err) {
        console.error("Error al cargar siguiente consejo:", err);
    }
}

function renderTip(tip) {
    currentTipId = tip.id || 0;
    const catEl = document.getElementById("tip-category");
    const authorEl = document.getElementById("tip-author");
    const quoteEl = document.getElementById("tip-quote");
    const expEl = document.getElementById("tip-explanation");

    if (catEl) catEl.textContent = tip.category || "Consejo";
    if (authorEl) authorEl.textContent = tip.author ? `— ${tip.author}` : "";
    if (quoteEl) quoteEl.textContent = `"${tip.quote}"`;
    if (expEl) expEl.textContent = tip.explanation || "";
}

function startTipRotation() {
    if (tipTimer) clearInterval(tipTimer);
    // Cambiar automáticamente cada 75 segundos
    tipTimer = setInterval(() => {
        fetchNextTip();
    }, 75000);
}

function resetTipRotation() {
    startTipRotation();
}

// Alternar entre Consejos y Vocabulario Financiero
function setLearningMode(mode) {
    currentLearningMode = mode;
    const viewTips = document.getElementById("view-tip-content");
    const viewGlossary = document.getElementById("view-glossary-content");
    const btnTips = document.getElementById("btn-mode-tips");
    const btnGlossary = document.getElementById("btn-mode-glossary");

    if (mode === "tips") {
        if (viewTips) viewTips.classList.remove("hidden");
        if (viewGlossary) viewGlossary.classList.add("hidden");

        if (btnTips) {
            btnTips.className = "px-3 py-1 rounded-lg text-xs font-semibold bg-sky-500/20 text-sky-300 border border-sky-500/30 transition-all";
        }
        if (btnGlossary) {
            btnGlossary.className = "px-3 py-1 rounded-lg text-xs font-semibold bg-slate-800/60 text-slate-400 hover:text-slate-200 border border-slate-700/60 transition-all";
        }
    } else {
        if (viewTips) viewTips.classList.add("hidden");
        if (viewGlossary) viewGlossary.classList.remove("hidden");

        if (btnTips) {
            btnTips.className = "px-3 py-1 rounded-lg text-xs font-semibold bg-slate-800/60 text-slate-400 hover:text-slate-200 border border-slate-700/60 transition-all";
        }
        if (btnGlossary) {
            btnGlossary.className = "px-3 py-1 rounded-lg text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 transition-all";
        }
    }
}

// ==========================================
// GLOSARIO & VOCABULARIO FINANCIERO
// ==========================================
async function fetchRandomTerm() {
    try {
        const res = await fetch("/api/glossary/random");
        const data = await res.json();
        renderTerm(data);
    } catch (err) {
        console.error("Error al cargar término del glosario:", err);
    }
}

async function fetchNextTerm() {
    try {
        const res = await fetch(`/api/glossary/next?current_id=${currentTermId}`);
        const data = await res.json();
        renderTerm(data);
    } catch (err) {
        console.error("Error al cargar siguiente término:", err);
    }
}

function renderTerm(term) {
    currentTermId = term.id || 0;
    const catEl = document.getElementById("term-category");
    const nameEl = document.getElementById("term-name");
    const defEl = document.getElementById("term-definition");
    const exEl = document.getElementById("term-example");

    if (catEl) catEl.textContent = term.category || "Concepto";
    if (nameEl) nameEl.textContent = term.term || "";
    if (defEl) defEl.textContent = term.definition || "";
    if (exEl) exEl.textContent = `Ejemplo cotidiano: ${term.example || ""}`;
}

async function openGlossaryModal() {
    const modal = document.getElementById("glossary-modal");
    if (modal) {
        modal.classList.remove("hidden");
        loadGlossaryList();
        const searchInput = document.getElementById("glossary-search-input");
        if (searchInput) {
            searchInput.value = "";
            setTimeout(() => searchInput.focus(), 100);
        }
    }
}

function closeGlossaryModal() {
    const modal = document.getElementById("glossary-modal");
    if (modal) modal.classList.add("hidden");
}

let searchDebounce = null;
function handleGlossarySearch() {
    clearTimeout(searchDebounce);
    searchDebounce = setTimeout(() => {
        const query = document.getElementById("glossary-search-input").value.trim();
        loadGlossaryList(query);
    }, 200);
}

async function loadGlossaryList(search = "") {
    const container = document.getElementById("glossary-modal-list");
    if (!container) return;

    container.innerHTML = `<div class="text-center py-6 text-xs text-slate-500">Buscando términos...</div>`;

    try {
        let url = "/api/glossary/all";
        if (search) url += `?search=${encodeURIComponent(search)}`;
        const res = await fetch(url);
        const terms = await res.json();

        container.innerHTML = "";
        if (terms.length === 0) {
            container.innerHTML = `<div class="text-center py-8 text-xs text-slate-500">No se encontraron conceptos que coincidan con "${search}".</div>`;
            return;
        }

        terms.forEach(t => {
            const card = document.createElement("div");
            card.className = "p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2";
            card.innerHTML = `
                <div class="flex items-center justify-between">
                    <h4 class="font-bold text-sm text-sky-300">${t.term}</h4>
                    <span class="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 font-medium">${t.category}</span>
                </div>
                <p class="text-xs text-slate-300 leading-relaxed">${t.definition}</p>
                <div class="p-2 rounded-lg bg-slate-900/90 border border-slate-800/80 text-[11px] text-slate-400 flex items-start gap-1.5">
                    <span class="text-amber-400 shrink-0">💡</span>
                    <span><strong>Ejemplo:</strong> ${t.example}</span>
                </div>
            `;
            container.appendChild(card);
        });

    } catch (err) {
        console.error("Error al cargar lista del glosario:", err);
    }
}

// ==========================================
// MERCADOS & WATCHLIST
// ==========================================
async function loadWatchlist() {
    try {
        const res = await fetch("/api/markets/watchlist");
        const assets = await res.json();
        watchedAssets = assets || [];

        const container = document.getElementById("watchlist-cards");
        const selectTx = document.getElementById("tx-ticker");

        if (container) container.innerHTML = "";
        if (selectTx) selectTx.innerHTML = "";

        assets.forEach(a => {
            // Opción en el select del formulario de compra
            if (selectTx) {
                const opt = document.createElement("option");
                opt.value = a.ticker;
                opt.textContent = `${a.ticker} - ${a.name}`;
                selectTx.appendChild(opt);
            }

            // Tarjetas rápidas en la barra superior
            if (container) {
                const isPositive = (a.change_pct || 0) >= 0;
                const card = document.createElement("div");
                card.className = `p-3 rounded-xl border transition-all cursor-pointer relative group ${
                    a.ticker === currentTicker 
                        ? "bg-sky-950/40 border-sky-500 shadow-md shadow-sky-500/10" 
                        : "bg-slate-900/90 border-slate-800 hover:border-slate-700"
                }`;
                card.onclick = () => selectTicker(a.ticker, a.name, a.asset_type);

                card.innerHTML = `
                    <div class="flex items-center justify-between text-xs mb-1">
                        <div class="flex items-center gap-1.5">
                            <span class="font-bold text-slate-200">${a.ticker}</span>
                            <span class="text-[9px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400">${a.asset_type}</span>
                        </div>
                        <div class="flex items-center gap-1">
                            <button onclick="openSimulationModal('${a.ticker}', event)" title="Simular compra de prueba" class="text-purple-400 hover:text-purple-300 p-0.5 rounded hover:bg-slate-800 text-[11px]">
                                🧪
                            </button>
                            <button onclick="openAssetDetailModal('${a.ticker}', event)" title="Ver explicación didáctica" class="text-slate-400 hover:text-sky-300 p-0.5 rounded hover:bg-slate-800 text-[11px]">
                                ℹ️
                            </button>
                            <button onclick="removeAssetFromWatchlist('${a.ticker}', event)" title="Quitar del seguimiento" class="text-slate-500 hover:text-red-400 p-0.5 rounded hover:bg-slate-800 text-[11px] opacity-40 group-hover:opacity-100 transition-opacity">
                                ✕
                            </button>
                        </div>
                    </div>
                    <div class="text-sm font-semibold mono-num text-slate-100">${(a.current_price || 0).toFixed(2)} ${a.currency || '€'}</div>
                    <div class="text-[11px] font-medium mono-num flex items-center justify-between mt-1">
                        <span class="${isPositive ? 'text-emerald-400' : 'text-red-400'}">
                            ${isPositive ? '+' : ''}${(a.change_pct || 0).toFixed(2)}%
                        </span>
                        <span class="text-[10px] text-slate-500 truncate max-w-[80px]" title="${a.name}">${a.name}</span>
                    </div>
                `;
                container.appendChild(card);
            }
        });
    } catch (err) {
        console.error("Error al cargar watchlist:", err);
    }
}

async function removeAssetFromWatchlist(ticker, event) {
    if (event) event.stopPropagation();
    if (!confirm(`¿Deseas quitar '${ticker}' de tu lista de seguimiento?`)) return;

    try {
        const res = await fetch(`/api/markets/watchlist/${ticker}`, { method: "DELETE" });
        if (res.ok) {
            loadWatchlist();
            if (currentTicker === ticker) {
                // Seleccionar el primer activo restante
                const listRes = await fetch("/api/markets/watchlist");
                const remaining = await listRes.json();
                if (remaining.length > 0) {
                    selectTicker(remaining[0].ticker, remaining[0].name, remaining[0].asset_type);
                }
            }
        }
    } catch (err) {
        console.error("Error al quitar activo:", err);
    }
}

function selectTicker(ticker, name, assetType) {
    currentTicker = ticker;
    currentTickerName = name || ticker;
    currentAssetType = assetType || "Activo";

    document.getElementById("chart-ticker-name").textContent = currentTicker;
    document.getElementById("chart-ticker-desc").textContent = currentTickerName;
    document.getElementById("chart-asset-type").textContent = currentAssetType;

    // Actualizar botón de Google Search en cabecera de gráfico
    const googleBtn = document.getElementById("btn-google-search");
    if (googleBtn) {
        googleBtn.href = `https://www.google.com/search?q=${encodeURIComponent(currentTickerName + " bolsa noticias")}`;
    }

    loadWatchlist();
    loadChart(currentTicker, currentPeriod);
    loadNews(currentTicker);
}

function changeChartPeriod(period) {
    currentPeriod = period;
    document.querySelectorAll(".period-btn").forEach(btn => {
        if (btn.dataset.p === period) {
            btn.className = "period-btn px-2.5 py-1 text-xs rounded-lg bg-sky-500 text-white font-semibold";
        } else {
            btn.className = "period-btn px-2.5 py-1 text-xs rounded-lg bg-slate-800 text-slate-400 hover:text-white";
        }
    });
    loadChart(currentTicker, currentPeriod);
}

// ==========================================
// GRÁFICO INTERACTIVO (CHART.JS)
// ==========================================
async function loadChart(ticker, period = "1y") {
    try {
        const res = await fetch(`/api/markets/history/${ticker}?period=${period}`);
        const data = await res.json();
        const history = data.history || [];

        const labels = history.map(item => item.date);
        const prices = history.map(item => item.close);

        const isLongTerm = history.length > 500;
        // En horizontes largos (5A, 10A, Máx) estilizamos para máxima fluidez y destacamos solo caídas mayores
        const pointBackgroundColors = history.map(item => {
            if (isLongTerm) {
                return (item.change_pct <= -3.5) ? "#ef4444" : "#38bdf8";
            }
            return item.is_drop_alert ? "#ef4444" : "#38bdf8";
        });

        const pointRadii = history.map(item => {
            if (isLongTerm) {
                return (item.change_pct <= -3.5) ? 3.5 : 0;
            }
            return item.is_drop_alert ? 5 : 0;
        });

        const pointHoverRadii = history.map(item => item.is_drop_alert ? 7 : 4);

        const ctx = document.getElementById("marketChart").getContext("2d");

        if (marketChart) {
            marketChart.destroy();
        }

        marketChart = new Chart(ctx, {
            type: "line",
            data: {
                labels: labels,
                datasets: [{
                    label: `Precio ${ticker}`,
                    data: prices,
                    borderColor: "#38bdf8",
                    borderWidth: isLongTerm ? 1.8 : 2,
                    tension: 0.1,
                    pointBackgroundColor: pointBackgroundColors,
                    pointBorderColor: "#0f172a",
                    pointBorderWidth: 1.5,
                    pointRadius: pointRadii,
                    pointHoverRadius: pointHoverRadii,
                    fill: {
                        target: "origin",
                        above: "rgba(56, 189, 248, 0.05)"
                    }
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    mode: "index",
                    intersect: false
                },
                onClick: (event, elements) => {
                    if (elements && elements.length > 0) {
                        const index = elements[0].index;
                        const clickedDate = labels[index];
                        const clickedPrice = prices[index];
                        const dropAlert = history[index].is_drop_alert;
                        const changePct = history[index].change_pct;

                        // Rellenar buscador de noticias con la fecha seleccionada
                        const dateInput = document.getElementById("news-date-input");
                        if (dateInput) dateInput.value = clickedDate;

                        // Buscar noticias de esa fecha
                        loadNews(currentTicker, clickedDate);
                    }
                },
                scales: {
                    x: {
                        grid: { color: "rgba(51, 65, 85, 0.3)" },
                        ticks: { color: "#94a3b8", maxTicksLimit: 8 }
                    },
                    y: {
                        grid: { color: "rgba(51, 65, 85, 0.3)" },
                        ticks: {
                            color: "#94a3b8",
                            callback: value => value.toFixed(2) + " €"
                        }
                    }
                },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: "#0f172a",
                        titleColor: "#f8fafc",
                        bodyColor: "#94a3b8",
                        borderColor: "#334155",
                        borderWidth: 1,
                        callbacks: {
                            afterLabel: function(context) {
                                const index = context.dataIndex;
                                const item = history[index];
                                let text = `Variación: ${item.change_pct >= 0 ? '+' : ''}${item.change_pct}%`;
                                if (item.is_drop_alert) {
                                    text += " ⚠️ Caída notable - Clic para ver noticias";
                                }
                                return text;
                            }
                        }
                    }
                }
            }
        });

    } catch (err) {
        console.error("Error al cargar gráfico:", err);
    }
}

// ==========================================
// NOTICIAS HISTÓRICAS Y CORRELACIÓN DE FECHAS
// ==========================================
async function loadNews(ticker, targetDate = null) {
    const container = document.getElementById("news-list-container");
    const subtitle = document.getElementById("news-subtitle");

    if (container) {
        container.innerHTML = `<div class="text-center py-6 text-xs text-slate-500 animate-pulse">Buscando noticias...</div>`;
    }

    try {
        let url = `/api/markets/news?ticker=${ticker}`;
        if (targetDate) {
            url += `&date=${targetDate}`;
            if (subtitle) subtitle.textContent = `Noticias alrededor del ${targetDate}`;
        } else {
            if (subtitle) subtitle.textContent = `Noticias recientes sobre ${ticker}`;
        }

        const res = await fetch(url);
        const data = await res.json();
        const newsItems = data.news || [];

        if (container) {
            container.innerHTML = "";
            if (newsItems.length === 0) {
                container.innerHTML = `
                    <div class="p-4 rounded-xl bg-slate-950/60 border border-slate-800 text-center text-xs text-slate-500">
                        No se encontraron titulares archivados para esta fecha.
                        <button onclick="refreshCurrentNews()" class="mt-2 block mx-auto text-sky-400 hover:underline">
                            🔄 Forzar actualización de noticias
                        </button>
                    </div>
                `;
                return;
            }

            newsItems.forEach(n => {
                const item = document.createElement("div");
                item.className = "p-3 rounded-xl bg-slate-950/60 hover:bg-slate-950 border border-slate-800 transition-all space-y-1";
                item.innerHTML = `
                    <div class="flex items-center justify-between text-[11px] text-slate-500">
                        <span class="font-medium text-slate-400">${n.publisher || 'Noticias'}</span>
                        <span class="mono-num">${n.published_date}</span>
                    </div>
                    <a href="${n.link || '#'}" target="_blank" rel="noopener noreferrer" class="font-medium text-xs text-slate-200 hover:text-sky-400 block line-clamp-2">
                        ${n.title}
                    </a>
                    ${n.summary && n.summary !== n.title ? `<p class="text-[11px] text-slate-400 line-clamp-2">${n.summary}</p>` : ''}
                `;
                container.appendChild(item);
            });
        }
    } catch (err) {
        console.error("Error al cargar noticias:", err);
        if (container) {
            container.innerHTML = `<div class="text-xs text-red-400 p-2">Error al recuperar noticias.</div>`;
        }
    }
}

function searchNewsByDate() {
    const dateInput = document.getElementById("news-date-input");
    if (dateInput && dateInput.value) {
        loadNews(currentTicker, dateInput.value);
    }
}

async function refreshCurrentNews() {
    try {
        await fetch(`/api/markets/news/refresh/${currentTicker}`, { method: "POST" });
        loadNews(currentTicker);
    } catch (err) {
        console.error("Error al refrescar noticias:", err);
    }
}

async function handleAddNewAsset(e) {
    e.preventDefault();
    const ticker = document.getElementById("new-ticker-input").value.trim();
    const name = document.getElementById("new-name-input").value.trim();
    const assetType = document.getElementById("new-type-input").value;

    try {
        const res = await fetch("/api/markets/watchlist", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ticker, name, asset_type: assetType })
        });
        if (res.ok) {
            document.getElementById("new-ticker-input").value = "";
            document.getElementById("new-name-input").value = "";
            loadWatchlist();
            selectTicker(ticker.toUpperCase(), name, assetType);
            const manualForm = document.getElementById("manual-asset-form");
            if (manualForm) manualForm.classList.add("hidden");
        }
    } catch (err) {
        console.error("Error al añadir activo:", err);
    }
}

// ==========================================
// BUSCADOR INTELIGENTE DE EMPRESAS Y TICKERS
// ==========================================
let marketSearchTimeout = null;

function toggleManualAssetForm() {
    const form = document.getElementById("manual-asset-form");
    if (form) form.classList.toggle("hidden");
}

function handleMarketSearch() {
    clearTimeout(marketSearchTimeout);
    const query = document.getElementById("market-search-input").value.trim();
    const dropdown = document.getElementById("market-search-dropdown");
    const spinner = document.getElementById("search-spinner");

    if (query.length < 2) {
        if (dropdown) dropdown.classList.add("hidden");
        if (spinner) spinner.classList.add("hidden");
        return;
    }

    if (spinner) spinner.classList.remove("hidden");

    marketSearchTimeout = setTimeout(async () => {
        try {
            const res = await fetch(`/api/markets/search?q=${encodeURIComponent(query)}`);
            const candidates = await res.json();

            if (spinner) spinner.classList.add("hidden");
            if (!dropdown) return;

            dropdown.innerHTML = "";
            if (candidates.length === 0) {
                dropdown.innerHTML = `<div class="p-3 text-center text-xs text-slate-500">No se encontraron empresas o tickers con "${query}".</div>`;
                dropdown.classList.remove("hidden");
                return;
            }

            candidates.forEach(c => {
                const item = document.createElement("div");
                item.className = "p-3 hover:bg-slate-800/80 transition-colors flex items-center justify-between text-xs cursor-pointer";
                item.onclick = () => addTickerFromSearch(c.ticker, c.name, c.asset_type, c.isin);

                const isinBadge = c.isin ? `<span class="text-[10px] mono-num px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">ISIN: ${c.isin}</span>` : '';
                const isinTag = c.is_isin_match ? `<span class="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 font-medium">✓ Coincidencia exacta ISIN</span>` : '';

                item.innerHTML = `
                    <div class="space-y-0.5">
                        <div class="flex items-center gap-2 flex-wrap">
                            <span class="font-bold text-sky-400 mono-num">${c.ticker}</span>
                            <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">${c.asset_type}</span>
                            ${isinBadge}
                            ${isinTag}
                            <span class="text-[10px] text-slate-500">${c.exchange || ''}</span>
                        </div>
                        <p class="text-slate-300 font-medium">${c.name}</p>
                    </div>
                    <button class="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/30 text-xs font-semibold shrink-0 ml-2">
                        + Seguir
                    </button>
                `;
                dropdown.appendChild(item);
            });

            dropdown.classList.remove("hidden");
        } catch (err) {
            console.error("Error al buscar empresas:", err);
            if (spinner) spinner.classList.add("hidden");
        }
    }, 250);
}

async function addTickerFromSearch(ticker, name, assetType, isin) {
    try {
        const res = await fetch("/api/markets/watchlist", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ticker, name, asset_type: assetType, isin: isin || "" })
        });
        if (res.ok) {
            const searchInput = document.getElementById("market-search-input");
            const dropdown = document.getElementById("market-search-dropdown");
            if (searchInput) searchInput.value = "";
            if (dropdown) dropdown.classList.add("hidden");
            loadWatchlist();
            selectTicker(ticker, name, assetType);
        }
    } catch (err) {
        console.error("Error al añadir desde buscador:", err);
    }
}

// ==========================================
// FICHA DIDÁCTICA DEL ACTIVO (QUÉ ES)
// ==========================================
let currentDetailTicker = "";

async function openAssetDetailModal(ticker, event) {
    if (event) event.stopPropagation();
    currentDetailTicker = ticker || currentTicker;

    const modal = document.getElementById("asset-detail-modal");
    if (!modal) return;

    modal.classList.remove("hidden");

    // Limpiar campos con loaders
    document.getElementById("detail-ticker").textContent = currentDetailTicker;
    document.getElementById("detail-name").textContent = "Cargando perfil de mercado...";
    document.getElementById("detail-sector").textContent = "Cargando...";
    document.getElementById("detail-summary").textContent = "Consultando datos y perfil empresarial...";
    document.getElementById("detail-metrics-grid").innerHTML = `<div class="p-4 text-slate-500 text-xs col-span-2 text-center animate-pulse">Analizando ratios financieros...</div>`;
    document.getElementById("detail-external-links").innerHTML = "";

    try {
        const res = await fetch(`/api/markets/detail/${currentDetailTicker}`);
        const data = await res.json();

        document.getElementById("detail-ticker").textContent = data.ticker;
        document.getElementById("detail-name").textContent = data.name;
        document.getElementById("detail-sector").textContent = `${data.sector} • ${data.country || 'Global'}`;
        document.getElementById("detail-summary").textContent = data.summary;

        // Renderizar Ratios Explicados para Principiantes
        const grid = document.getElementById("detail-metrics-grid");
        grid.innerHTML = "";

        if (!data.educational_notes || data.educational_notes.length === 0) {
            grid.innerHTML = `<div class="p-3 text-slate-500 text-xs col-span-2">No hay suficientes ratios públicos disponibles para este activo.</div>`;
        } else {
            data.educational_notes.forEach(note => {
                const card = document.createElement("div");
                card.className = "p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1";

                const isIsinCard = note.ratio && note.ratio.includes("ISIN");
                const copyBtn = (isIsinCard && note.value && note.value !== '-') ? 
                    `<button onclick="copyToClipboard('${note.value}', this)" class="text-[10px] ml-2 px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors" title="Copiar ISIN para Trade Republic o tu banco">📋 Copiar</button>` : '';

                card.innerHTML = `
                    <div class="flex items-center justify-between">
                        <span class="text-slate-400 font-semibold flex items-center">${note.ratio} ${copyBtn}</span>
                        <span class="text-sky-400 font-bold mono-num text-xs">${note.value}</span>
                    </div>
                    <p class="text-[11px] text-slate-300 leading-snug">${note.explanation}</p>
                `;
                grid.appendChild(card);
            });
        }

        // Rango de 52 semanas si está disponible
        if (data.fifty_two_week_low && data.fifty_two_week_high) {
            const rangeCard = document.createElement("div");
            rangeCard.className = "p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1 col-span-1 sm:col-span-2";
            rangeCard.innerHTML = `
                <div class="flex items-center justify-between text-xs">
                    <span class="text-slate-400 font-semibold">Rango Anual (52 semanas): Mínimo / Máximo</span>
                    <span class="text-slate-200 mono-num">${data.fifty_two_week_low} - ${data.fifty_two_week_high} ${data.currency}</span>
                </div>
                <p class="text-[11px] text-slate-400">Precio actual: <strong>${data.current_price} ${data.currency}</strong>. Es el estándar que usa Wall Street para medir el ciclo de los últimos 12 meses. <em>Para un inversor a largo plazo:</em> Recuerda usar los botones de <strong>5A, 10A o Máximo</strong> en el gráfico para ver la foto completa sin el ruido de un solo año.</p>
            `;
            grid.appendChild(rangeCard);
        }

        // Enlaces Externos
        const linksContainer = document.getElementById("detail-external-links");
        linksContainer.innerHTML = `
            <a href="${data.google_search_url}" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs flex items-center gap-1.5 transition-colors border border-slate-700">
                <span>🔍 Buscar Noticias en Google</span>
            </a>
            <a href="${data.yahoo_finance_url}" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs flex items-center gap-1.5 transition-colors border border-slate-700">
                <span>📊 Ver Perfil en Yahoo Finance</span>
            </a>
            ${data.website ? `
                <a href="${data.website}" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs flex items-center gap-1.5 transition-colors border border-slate-700">
                    <span>🌐 Web Oficial de la Compañía</span>
                </a>
            ` : ''}
        `;

    } catch (err) {
        console.error("Error al cargar ficha del activo:", err);
    }
}

function closeAssetDetailModal() {
    const modal = document.getElementById("asset-detail-modal");
    if (modal) modal.classList.add("hidden");
}

function copyToClipboard(text, btn) {
    if (!text || text === '-') return;
    navigator.clipboard.writeText(text).then(() => {
        if (btn) {
            const originalText = btn.innerHTML;
            btn.innerHTML = "✓ ¡Copiado!";
            btn.classList.add("text-emerald-400", "border-emerald-500/50");
            setTimeout(() => {
                btn.innerHTML = originalText;
                btn.classList.remove("text-emerald-400", "border-emerald-500/50");
            }, 2000);
        }
    }).catch(err => {
        console.error("Error al copiar al portapapeles:", err);
    });
}

function selectForPurchaseFromDetail() {
    closeAssetDetailModal();
    switchTab("tab-portfolio");

    setTimeout(() => {
        const select = document.getElementById("tx-ticker");
        if (select && currentDetailTicker) {
            select.value = currentDetailTicker;
        }
        const sharesInput = document.getElementById("tx-shares");
        if (sharesInput) {
            sharesInput.focus();
            sharesInput.scrollIntoView({ behavior: "smooth", block: "center" });
        }
    }, 150);
}

// ==========================================
// CARTERA, SIMULADOR WHAT-IF Y SEGURIDAD MULTI-CONFIRMACIÓN
// ==========================================
let currentPortfolioMode = "real"; // 'real', 'all', 'simulated'
let currentTxFilter = "all";       // 'all', 'real', 'simulated'
let cachedTransactions = [];
let pendingDeleteTxId = null;
let currentClearMode = "all";      // 'all' o 'simulated'
let currentTxEnv = 0;              // 0 = real, 1 = simulada
let currentModalSimData = null;
let currentSchoolSimData = null;

function setPortfolioMode(mode) {
    currentPortfolioMode = mode;

    const btnReal = document.getElementById("btn-pmode-real");
    const btnAll = document.getElementById("btn-pmode-all");
    const btnSim = document.getElementById("btn-pmode-simulated");
    const banner = document.getElementById("sim-mode-banner");
    const bannerText = document.getElementById("sim-mode-banner-text");
    const allocBadge = document.getElementById("allocation-mode-badge");

    const defaultBtnClass = "px-3 py-1.5 rounded-lg font-medium transition-all text-slate-400 hover:text-white flex items-center gap-1.5";
    const activeSkyClass = "px-3 py-1.5 rounded-lg font-medium transition-all bg-sky-500 text-white shadow flex items-center gap-1.5";
    const activePurpleClass = "px-3 py-1.5 rounded-lg font-medium transition-all bg-purple-600 text-white shadow flex items-center gap-1.5";

    if (btnReal) btnReal.className = mode === "real" ? activeSkyClass : defaultBtnClass;
    if (btnAll) btnAll.className = mode === "all" ? activeSkyClass : defaultBtnClass;
    if (btnSim) btnSim.className = mode === "simulated" ? activePurpleClass : defaultBtnClass;

    if (banner) {
        if (mode === "simulated") {
            banner.classList.remove("hidden");
            if (bannerText) bannerText.textContent = "🔬 Vista activa: Solo compras simuladas de prueba. Puedes experimentar sin riesgo alguno.";
        } else if (mode === "all") {
            banner.classList.remove("hidden");
            if (bannerText) bannerText.textContent = "🧪 Vista activa: Cartera combinada (Real + Simulada). Visualiza el impacto global si ejecutaras las compras simuladas.";
        } else {
            banner.classList.add("hidden");
        }
    }

    if (allocBadge) {
        allocBadge.textContent = mode === "real" ? "Real" : (mode === "all" ? "Combinada" : "Simulaciones");
    }

    loadPortfolio();
}

function toggleTxEnvironment(env) {
    currentTxEnv = parseInt(env, 10);
    const hint = document.getElementById("tx-env-hint");
    const submitBtn = document.getElementById("btn-submit-tx");

    if (currentTxEnv === 1) {
        if (hint) hint.innerHTML = `<strong class="text-purple-400">🧪 Modo Simulación:</strong> Compra ficticia de prueba. Se guardará sin alterar tus aportaciones reales.`;
        if (submitBtn) {
            submitBtn.textContent = "💾 Guardar Compra Simulada";
            submitBtn.className = "px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 font-semibold text-white transition-all shadow shadow-purple-500/20";
        }
    } else {
        if (hint) hint.innerHTML = `<span class="text-slate-500">Operación real: Se sumará a tus ahorros reales registrados.</span>`;
        if (submitBtn) {
            submitBtn.textContent = "Guardar Operación en Cartera";
            submitBtn.className = "px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-semibold text-white transition-all shadow shadow-emerald-500/20";
        }
    }
}

async function loadPortfolio() {
    try {
        const res = await fetch(`/api/portfolio?mode=${currentPortfolioMode}`);
        const data = await res.json();

        // KPIs
        const kpiInvested = document.getElementById("kpi-invested");
        const kpiCurrent = document.getElementById("kpi-current-val");
        const kpiProfit = document.getElementById("kpi-profit");
        const kpiFees = document.getElementById("kpi-fees");

        if (kpiInvested) kpiInvested.textContent = `${data.total_invested.toFixed(2)} €`;
        if (kpiCurrent) kpiCurrent.textContent = `${data.total_current_value.toFixed(2)} €`;

        if (kpiProfit) {
            const isProfit = data.total_profit_loss >= 0;
            kpiProfit.textContent = `${isProfit ? '+' : ''}${data.total_profit_loss.toFixed(2)} € (${data.total_profit_loss_pct.toFixed(2)}%)`;
            kpiProfit.className = `text-2xl font-bold mono-num mt-1 ${isProfit ? 'text-emerald-400' : 'text-red-400'}`;
        }
        if (kpiFees) kpiFees.textContent = `${data.total_fees.toFixed(2)} €`;

        // Conteos en badges
        const badgeReal = document.getElementById("badge-real-count");
        const badgeSim = document.getElementById("badge-sim-count");
        if (badgeReal) badgeReal.textContent = data.real_count || 0;
        if (badgeSim) badgeSim.textContent = data.simulated_count || 0;

        // Mostrar / ocultar botón rápido de limpiar simulaciones
        const quickClearSims = document.getElementById("btn-clear-sims-quick");
        if (quickClearSims) {
            if (data.simulated_count > 0) {
                quickClearSims.classList.remove("hidden");
            } else {
                quickClearSims.classList.add("hidden");
            }
        }

        // Tabla de posiciones
        const tableBody = document.getElementById("holdings-table-body");
        const holdingsBadge = document.getElementById("holdings-count-badge");
        if (holdingsBadge) {
            holdingsBadge.textContent = `${data.holdings ? data.holdings.length : 0} activos`;
        }

        if (tableBody) {
            tableBody.innerHTML = "";
            if (!data.holdings || data.holdings.length === 0) {
                tableBody.innerHTML = `<tr><td colspan="9" class="p-4 text-center text-slate-500">Aún no hay compras registradas en esta vista (${currentPortfolioMode}).</td></tr>`;
            } else {
                data.holdings.forEach(h => {
                    const isProfit = h.profit_loss >= 0;
                    const row = document.createElement("tr");
                    row.className = "hover:bg-slate-800/40 transition-colors";
                    row.innerHTML = `
                        <td class="p-3 font-semibold text-slate-200">
                            ${h.ticker}
                            <span class="text-slate-500 text-[10px] block font-normal">${h.name}</span>
                        </td>
                        <td class="p-3 text-slate-400">${h.asset_type}</td>
                        <td class="p-3 text-right mono-num font-medium">${h.shares}</td>
                        <td class="p-3 text-right mono-num">${h.avg_price.toFixed(2)} €</td>
                        <td class="p-3 text-right mono-num text-slate-100 font-medium">${h.current_price.toFixed(2)} €</td>
                        <td class="p-3 text-right mono-num text-slate-400">${h.total_cost.toFixed(2)} €</td>
                        <td class="p-3 text-right mono-num font-semibold text-sky-400">${h.current_value.toFixed(2)} €</td>
                        <td class="p-3 text-right mono-num font-semibold ${isProfit ? 'text-emerald-400' : 'text-red-400'}">
                            ${isProfit ? '+' : ''}${h.profit_loss.toFixed(2)} € (${h.profit_loss_pct.toFixed(2)}%)
                        </td>
                        <td class="p-3 text-right mono-num font-semibold">${h.allocation_pct}%</td>
                    `;
                    tableBody.appendChild(row);
                });
            }
        }

        // Donut de Distribución
        renderAllocationChart(data.holdings || []);

        // Cargar historial de operaciones detalladas
        await loadTransactions();

    } catch (err) {
        console.error("Error al cargar cartera:", err);
    }
}

async function loadTransactions() {
    try {
        const res = await fetch("/api/portfolio/transactions");
        const txs = await res.json();
        cachedTransactions = txs || [];

        // Conteo total, real y simuladas
        const allCount = cachedTransactions.length;
        const realCount = cachedTransactions.filter(t => !t.is_simulated).length;
        const simCount = cachedTransactions.filter(t => !!t.is_simulated).length;

        const badgeAll = document.getElementById("tx-badge-all");
        const badgeReal = document.getElementById("tx-badge-real");
        const badgeSim = document.getElementById("tx-badge-sim");

        if (badgeAll) badgeAll.textContent = allCount;
        if (badgeReal) badgeReal.textContent = realCount;
        if (badgeSim) badgeSim.textContent = simCount;

        renderFilteredTransactions();

    } catch (err) {
        console.error("Error al cargar transacciones:", err);
    }
}

function filterTransactionHistory(filter) {
    currentTxFilter = filter;

    const btnAll = document.getElementById("btn-txf-all");
    const btnReal = document.getElementById("btn-txf-real");
    const btnSim = document.getElementById("btn-txf-sim");

    const activeClass = "px-2.5 py-1 rounded-md bg-sky-500 text-white font-medium";
    const defaultClass = "px-2.5 py-1 rounded-md text-slate-400 hover:text-white font-medium";

    if (btnAll) btnAll.className = filter === "all" ? activeClass : defaultClass;
    if (btnReal) btnReal.className = filter === "real" ? activeClass : defaultClass;
    if (btnSim) btnSim.className = filter === "simulated" ? "px-2.5 py-1 rounded-md bg-purple-600 text-white font-medium" : defaultClass;

    renderFilteredTransactions();
}

function renderFilteredTransactions() {
    const tbody = document.getElementById("transactions-table-body");
    if (!tbody) return;

    let filtered = cachedTransactions;
    if (currentTxFilter === "real") {
        filtered = cachedTransactions.filter(t => !t.is_simulated);
    } else if (currentTxFilter === "simulated") {
        filtered = cachedTransactions.filter(t => !!t.is_simulated);
    }

    tbody.innerHTML = "";
    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="11" class="p-4 text-center text-slate-500">No hay operaciones que coincidan con este filtro.</td></tr>`;
        return;
    }

    filtered.forEach(t => {
        const total = (t.shares * t.price) + (t.fees || 0);

        let typeBadge = "";
        if (t.transaction_type === "BUY") {
            typeBadge = `<span class="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-semibold text-[10px] border border-emerald-500/20">Compra</span>`;
        } else if (t.transaction_type === "SELL") {
            typeBadge = `<span class="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 font-semibold text-[10px] border border-amber-500/20">Venta</span>`;
        } else {
            typeBadge = `<span class="px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-400 font-semibold text-[10px] border border-sky-500/20">Dividendo</span>`;
        }

        const envBadge = t.is_simulated 
            ? `<span class="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-semibold text-[10px] border border-purple-500/30">🧪 Simulada</span>`
            : `<span class="px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-400 font-semibold text-[10px] border border-sky-500/20">💼 Real</span>`;

        const row = document.createElement("tr");
        row.className = "hover:bg-slate-800/40 transition-colors";
        row.innerHTML = `
            <td class="p-3 text-slate-400 mono-num">${t.date}</td>
            <td class="p-3 font-semibold text-slate-200">
                ${t.ticker}
                <span class="text-slate-500 text-[10px] block font-normal">${t.name || ''}</span>
            </td>
            <td class="p-3">${typeBadge}</td>
            <td class="p-3 text-center">${envBadge}</td>
            <td class="p-3 text-right mono-num font-medium">${t.shares}</td>
            <td class="p-3 text-right mono-num">${t.price.toFixed(2)} €</td>
            <td class="p-3 text-right mono-num font-semibold text-slate-100">${total.toFixed(2)} €</td>
            <td class="p-3 text-right mono-num text-slate-400">${(t.fees || 0).toFixed(2)} €</td>
            <td class="p-3 text-slate-300">
                <span class="px-2 py-0.5 rounded bg-slate-800 text-[11px]">${t.broker || 'Trade Republic'}</span>
            </td>
            <td class="p-3 text-slate-400 max-w-[140px] truncate" title="${t.notes || ''}">
                ${t.notes || '<span class="text-slate-600">-</span>'}
            </td>
            <td class="p-3 text-center">
                <button onclick="openDeleteTxModal(${t.id})" class="p-1.5 rounded-lg hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition-colors" title="Eliminar operación con doble confirmación de seguridad">
                    🗑️
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// -------------------------------------------------------------
// 1. MÚLTIPLE CONFIRMACIÓN: BORRADO DE TRANSACCIÓN INDIVIDUAL
// -------------------------------------------------------------
function openDeleteTxModal(txId) {
    pendingDeleteTxId = txId;
    const tx = cachedTransactions.find(t => t.id === txId);
    if (!tx) return;

    const summaryBox = document.getElementById("delete-tx-summary-box");
    if (summaryBox) {
        const total = (tx.shares * tx.price) + (tx.fees || 0);
        summaryBox.innerHTML = `
            <div class="flex justify-between"><span class="text-slate-400">ID Operación:</span> <span class="text-slate-200">#${tx.id}</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Activo:</span> <span class="font-bold text-sky-400">${tx.ticker} (${tx.name || ''})</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Fecha:</span> <span class="text-slate-200">${tx.date}</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Tipo:</span> <span class="text-slate-200">${tx.transaction_type}</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Participaciones:</span> <span class="text-slate-200">${tx.shares} títulos</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Precio Unitario:</span> <span class="text-slate-200">${tx.price.toFixed(2)} €</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Coste Total:</span> <span class="font-bold text-amber-300">${total.toFixed(2)} €</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Modalidad:</span> <span>${tx.is_simulated ? '🧪 Compra Simulada' : '💼 Compra Real'}</span></div>
        `;
    }

    // Resetear confirmación
    const chk = document.getElementById("chk-confirm-delete-tx");
    if (chk) chk.checked = false;
    validateDeleteTxBtn();

    const modal = document.getElementById("modal-confirm-delete-tx");
    if (modal) modal.classList.remove("hidden");
}

function closeDeleteTxModal() {
    const modal = document.getElementById("modal-confirm-delete-tx");
    if (modal) modal.classList.add("hidden");
    pendingDeleteTxId = null;
}

function validateDeleteTxBtn() {
    const chk = document.getElementById("chk-confirm-delete-tx");
    const btn = document.getElementById("btn-modal-delete-tx-confirm");
    if (btn) {
        btn.disabled = !(chk && chk.checked);
    }
}

async function executeDeleteTransaction() {
    if (!pendingDeleteTxId) return;

    const btn = document.getElementById("btn-modal-delete-tx-confirm");
    if (btn) btn.disabled = true;

    try {
        const res = await fetch(`/api/portfolio/transactions/${pendingDeleteTxId}`, {
            method: "DELETE"
        });
        if (res.ok) {
            closeDeleteTxModal();
            loadPortfolio();
        } else {
            alert("No se pudo eliminar la operación solicitada.");
        }
    } catch (err) {
        console.error("Error al eliminar transacción:", err);
        alert("Error de conexión al eliminar la transacción.");
    }
}

// -------------------------------------------------------------
// -------------------------------------------------------------
// UTILIDAD: DESCARGA DE COPIA DE SEGURIDAD PREVIA (.DB)
// -------------------------------------------------------------
function triggerDatabaseBackupDownload() {
    const link = document.createElement("a");
    link.href = "/api/database/backup";
    const ts = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "_");
    link.download = `copia_seguridad_mercado_${ts}.db`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// -------------------------------------------------------------
// 2. MÚLTIPLE CONFIRMACIÓN: VACIAR OPERACIONES (EN LOTE)
// -------------------------------------------------------------
function openClearModal(mode = "all") {
    currentClearMode = mode;
    const modal = document.getElementById("modal-confirm-clear-txs");
    const title = document.getElementById("clear-tx-modal-title");
    const warningBox = document.getElementById("clear-tx-warning-box");
    const backupContainer = document.getElementById("clear-tx-backup-container");
    const doubleConfirmContainer = document.getElementById("clear-tx-double-confirm-container");
    const inputContainer = document.getElementById("clear-tx-input-container");
    const chkContainer = document.getElementById("clear-tx-chk-container");
    const chkBackup = document.getElementById("chk-backup-clear-tx");
    const chk1 = document.getElementById("chk-clear-tx-1");
    const chk2 = document.getElementById("chk-clear-tx-2");
    const input = document.getElementById("input-clear-confirm");
    const chkSims = document.getElementById("chk-confirm-clear-sims");

    if (mode === "simulated") {
        if (title) title.textContent = "Limpiar Todas las Compras Simuladas";
        if (warningBox) {
            warningBox.innerHTML = `
                <strong class="text-purple-300 block mb-1">🧪 Limpieza de Compras Simuladas</strong>
                <p>Se borrarán todas las compras virtuales registradas en el simulador. <strong>Tus operaciones reales registradas no sufrirán ningún cambio</strong>.</p>
            `;
        }
        if (backupContainer) backupContainer.classList.add("hidden");
        if (doubleConfirmContainer) doubleConfirmContainer.classList.add("hidden");
        if (inputContainer) inputContainer.classList.add("hidden");
        if (chkContainer) chkContainer.classList.remove("hidden");
        if (chkSims) chkSims.checked = false;
    } else {
        if (title) title.textContent = "Vaciar Operaciones de la Cartera";
        if (warningBox) {
            warningBox.innerHTML = `
                <strong class="text-red-300 block mb-1">⚠️ ATENCIÓN: Vaciado de Operaciones</strong>
                <p>Se eliminarán <strong>todas las operaciones</strong> registradas (tanto reales como simuladas). Tus posiciones y saldos volverán a cero. Tus activos en seguimiento e informes se conservarán.</p>
            `;
        }
        if (backupContainer) backupContainer.classList.remove("hidden");
        if (doubleConfirmContainer) doubleConfirmContainer.classList.remove("hidden");
        if (inputContainer) inputContainer.classList.remove("hidden");
        if (chkContainer) chkContainer.classList.add("hidden");

        // Copia de seguridad activa por defecto según solicitud
        if (chkBackup) chkBackup.checked = true;
        if (chk1) chk1.checked = false;
        if (chk2) chk2.checked = false;
        if (input) input.value = "";
    }

    validateClearTxBtn();
    if (modal) modal.classList.remove("hidden");
}

function closeClearModal() {
    const modal = document.getElementById("modal-confirm-clear-txs");
    if (modal) modal.classList.add("hidden");
}

function validateClearTxBtn() {
    const btn = document.getElementById("btn-modal-clear-tx-confirm");
    if (!btn) return;

    if (currentClearMode === "simulated") {
        const chk = document.getElementById("chk-confirm-clear-sims");
        btn.disabled = !(chk && chk.checked);
    } else {
        const chk1 = document.getElementById("chk-clear-tx-1");
        const chk2 = document.getElementById("chk-clear-tx-2");
        const input = document.getElementById("input-clear-confirm");

        const validChecks = (chk1 && chk1.checked) && (chk2 && chk2.checked);
        const val = (input ? input.value : "").trim().toUpperCase();
        const validText = (val === "DELETE" || val === "BORRAR" || val === "VACIAR");

        btn.disabled = !(validChecks && validText);
    }
}

async function executeClearTransactions() {
    const btn = document.getElementById("btn-modal-clear-tx-confirm");
    if (btn) btn.disabled = true;

    const chkBackup = document.getElementById("chk-backup-clear-tx");
    const wantBackup = (currentClearMode === "all") && chkBackup && chkBackup.checked;

    try {
        if (wantBackup) {
            if (btn) btn.innerHTML = `<span>💾 Generando copia de seguridad...</span>`;
            triggerDatabaseBackupDownload();
            await new Promise(resolve => setTimeout(resolve, 600));
        }

        if (btn) btn.innerHTML = `<span>⏳ Vaciando cartera...</span>`;

        const res = await fetch("/api/portfolio/transactions/clear", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                only_simulated: currentClearMode === "simulated",
                confirm_text: "DELETE",
                create_backup: wantBackup
            })
        });

        const data = await res.json();
        if (res.ok) {
            closeClearModal();
            loadPortfolio();
            if (wantBackup) {
                alert(`✅ Copia de seguridad descargada y operaciones eliminadas con éxito. (${data.deleted_count} operaciones borradas)`);
            } else {
                alert(`✅ ${data.message}`);
            }
        } else {
            alert(`Error: ${data.detail || "No se pudo vaciar la cartera"}`);
            if (btn) btn.disabled = false;
        }
    } catch (err) {
        console.error("Error al vaciar operaciones:", err);
        alert("Error de red al intentar vaciar las operaciones.");
        if (btn) btn.disabled = false;
    } finally {
        if (btn) {
            btn.innerHTML = `<span>🗑️ Confirmar y Vaciar</span>`;
            validateClearTxBtn();
        }
    }
}

// -------------------------------------------------------------
// 3. MÚLTIPLE CONFIRMACIÓN: REINICIO COMPLETO DE BASE DE DATOS
// -------------------------------------------------------------
function openResetDatabaseModal() {
    const modal = document.getElementById("modal-confirm-reset-db");
    const chkBackup = document.getElementById("chk-backup-reset-db");
    const chk1 = document.getElementById("chk-reset-db-1");
    const chk2 = document.getElementById("chk-reset-db-2");
    const input = document.getElementById("input-reset-db-confirm");

    // Copia de seguridad activa por defecto según solicitud
    if (chkBackup) chkBackup.checked = true;
    if (chk1) chk1.checked = false;
    if (chk2) chk2.checked = false;
    if (input) input.value = "";

    validateResetDbBtn();
    if (modal) modal.classList.remove("hidden");
}

function closeResetDatabaseModal() {
    const modal = document.getElementById("modal-confirm-reset-db");
    if (modal) modal.classList.add("hidden");
}

function validateResetDbBtn() {
    const chk1 = document.getElementById("chk-reset-db-1");
    const chk2 = document.getElementById("chk-reset-db-2");
    const input = document.getElementById("input-reset-db-confirm");
    const btn = document.getElementById("btn-modal-reset-db-confirm");

    const validCheckboxes = (chk1 && chk1.checked) && (chk2 && chk2.checked);
    const val = (input ? input.value : "").trim().toUpperCase();
    const validText = (val === "DELETE" || val === "BORRAR" || val === "REINICIAR");

    if (btn) {
        btn.disabled = !(validCheckboxes && validText);
    }
}

async function executeResetDatabase() {
    const btn = document.getElementById("btn-modal-reset-db-confirm");
    if (btn) btn.disabled = true;

    const chkBackup = document.getElementById("chk-backup-reset-db");
    const wantBackup = chkBackup && chkBackup.checked;

    try {
        if (wantBackup) {
            if (btn) btn.innerHTML = `<span>💾 Generando copia de seguridad previa...</span>`;
            triggerDatabaseBackupDownload();
            await new Promise(resolve => setTimeout(resolve, 600));
        }

        if (btn) btn.innerHTML = `<span>⏳ Reiniciando base de datos...</span>`;

        const res = await fetch("/api/database/reset", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                confirm_text: "DELETE",
                create_backup: wantBackup
            })
        });

        const data = await res.json();
        if (res.ok) {
            closeResetDatabaseModal();
            currentPortfolioMode = "real";
            currentTxFilter = "all";
            loadPortfolio();
            loadWatchlist();
            fetchNextTip();
            fetchNextTerm();
            if (wantBackup) {
                alert("💥 Base de datos reiniciada por completo a valores de fábrica. Se ha descargado previamente tu copia de seguridad íntegra.");
            } else {
                alert("💥 Base de datos reiniciada por completo a los valores iniciales de fábrica.");
            }
        } else {
            alert(`Error: ${data.detail || "No se pudo reiniciar la base de datos"}`);
        }
    } catch (err) {
        console.error("Error al resetear la base de datos:", err);
        alert("Error de red al intentar reiniciar la base de datos.");
    } finally {
        if (btn) {
            btn.innerHTML = `<span>💣 SÍ, REINICIAR BASE DE DATOS DEFINITIVAMENTE</span>`;
            validateResetDbBtn();
        }
    }
}

// -------------------------------------------------------------
// 4. SIMULADOR DE COMPRA & WHAT-IF (MODAL Y ESCUELA)
// -------------------------------------------------------------
function openSimulationModal(preselectedTicker = null, event = null) {
    if (event) event.stopPropagation();

    const select = document.getElementById("modal-sim-ticker");
    if (select && watchedAssets && watchedAssets.length > 0) {
        select.innerHTML = "";
        watchedAssets.forEach(a => {
            const opt = document.createElement("option");
            opt.value = a.ticker;
            opt.textContent = `${a.ticker} - ${a.name}`;
            if (preselectedTicker && a.ticker === preselectedTicker) {
                opt.selected = true;
            }
            select.appendChild(opt);
        });
    }

    const modal = document.getElementById("modal-simulator");
    if (modal) modal.classList.remove("hidden");

    runModalSimulation();
}

function closeSimulationModal() {
    const modal = document.getElementById("modal-simulator");
    if (modal) modal.classList.add("hidden");
}

function openSimulationModalFromDetail() {
    closeAssetDetailModal();
    openSimulationModal(currentDetailTicker);
}

function toggleModalSimInputMode() {
    const mode = document.getElementById("modal-sim-mode").value;
    const amountCont = document.getElementById("modal-sim-amount-container");
    const sharesCont = document.getElementById("modal-sim-shares-container");

    if (mode === "amount") {
        amountCont.classList.remove("hidden");
        sharesCont.classList.add("hidden");
    } else {
        amountCont.classList.add("hidden");
        sharesCont.classList.remove("hidden");
    }
    runModalSimulation();
}

async function runModalSimulation() {
    const ticker = document.getElementById("modal-sim-ticker").value;
    if (!ticker) return;

    const mode = document.getElementById("modal-sim-mode").value;
    const amountVal = parseFloat(document.getElementById("modal-sim-amount").value || 0);
    const sharesVal = parseFloat(document.getElementById("modal-sim-shares").value || 0);
    const priceVal = parseFloat(document.getElementById("modal-sim-price").value || 0);

    const payload = {
        ticker,
        price: priceVal > 0 ? priceVal : null,
        fees: 1.0 // Comisión típica de 1€ de Trade Republic
    };

    if (mode === "amount") {
        payload.amount = amountVal;
    } else {
        payload.shares = sharesVal;
    }

    try {
        const res = await fetch("/api/portfolio/simulate-impact", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        const data = await res.json();
        currentModalSimData = data;

        // Actualizar precio de mercado en input si estaba vacío
        const priceInput = document.getElementById("modal-sim-price");
        if (priceInput && (!priceVal || priceVal <= 0)) {
            priceInput.value = data.market_price.toFixed(2);
        }

        renderSimulationCards("modal", data);

    } catch (err) {
        console.error("Error al calcular simulación:", err);
    }
}

function renderSimulationCards(prefix, data) {
    // 1. Títulos y coste
    const sharesCostEl = document.getElementById(`${prefix}-res-shares-cost`);
    const unitPriceEl = document.getElementById(`${prefix}-res-unit-price`);
    if (sharesCostEl) {
        sharesCostEl.textContent = `${data.sim_shares} títulos (${data.sim_cost.toFixed(2)} €)`;
    }
    if (unitPriceEl) {
        unitPriceEl.textContent = `A ${data.exec_price.toFixed(2)} €/título + ${data.fees.toFixed(2)} € com.`;
    }

    // 2. Precio medio (DCA)
    const avgPriceEl = document.getElementById(`${prefix}-res-avg-price`);
    const avgShiftEl = document.getElementById(`${prefix}-res-avg-shift`);
    if (avgPriceEl && avgShiftEl) {
        avgPriceEl.textContent = `${data.new_avg_price.toFixed(2)} €`;
        if (data.already_owned) {
            const isLower = data.avg_price_diff < 0;
            avgShiftEl.className = `text-[10px] ${isLower ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'}`;
            avgShiftEl.textContent = `${isLower ? '📉 Baja' : '📈 Sube'} ${Math.abs(data.avg_price_diff).toFixed(2)} € (${data.avg_price_diff_pct.toFixed(2)}%) vs actual (${data.current_avg_price.toFixed(2)} €)`;
            avgPriceEl.className = `text-base font-bold mono-num ${isLower ? 'text-emerald-400' : 'text-slate-100'}`;
        } else {
            avgShiftEl.className = "text-[10px] text-sky-400 font-medium";
            avgShiftEl.textContent = "Nueva posición en tu cartera";
            avgPriceEl.className = "text-base font-bold mono-num text-slate-100";
        }
    }

    // 3. Diversificación / Peso
    const allocEl = document.getElementById(`${prefix}-res-allocation`);
    const allocShiftEl = document.getElementById(`${prefix}-res-allocation-shift`);
    if (allocEl && allocShiftEl) {
        allocEl.textContent = `${data.new_allocation_pct}%`;
        allocShiftEl.textContent = `Antes: ${data.current_allocation_pct}% de tu cartera`;
    }

    // 4. Matriz de Escenarios What-If
    const scenariosBody = document.getElementById(`${prefix}-sim-scenarios-body`);
    if (scenariosBody) {
        scenariosBody.innerHTML = "";
        data.scenarios.forEach(s => {
            const isProfit = s.profit_loss >= 0;
            const sign = s.variation_pct > 0 ? "+" : "";
            const row = document.createElement("tr");
            row.className = "hover:bg-slate-900/60";
            row.innerHTML = `
                <td class="p-2 font-semibold ${isProfit ? 'text-emerald-400' : 'text-red-400'}">${sign}${s.variation_pct}%</td>
                <td class="p-2 mono-num text-slate-300">${s.target_price.toFixed(2)} €</td>
                <td class="p-2 mono-num text-slate-100">${s.position_value.toFixed(2)} €</td>
                <td class="p-2 mono-num font-semibold ${isProfit ? 'text-emerald-400' : 'text-red-400'}">
                    ${isProfit ? '+' : ''}${s.profit_loss.toFixed(2)} € (${s.profit_loss_pct.toFixed(1)}%)
                </td>
            `;
            scenariosBody.appendChild(row);
        });
    }

    // 5. Interés Compuesto
    const compoundsGrid = document.getElementById(`${prefix}-sim-compounds-grid`);
    if (compoundsGrid) {
        compoundsGrid.innerHTML = "";
        data.compounds.forEach(c => {
            const card = document.createElement("div");
            card.className = "p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-center";
            card.innerHTML = `
                <span class="text-[10px] text-slate-400 font-medium block">A ${c.years} años (x${c.multiple})</span>
                <span class="text-sm font-bold mono-num text-emerald-400 block mt-0.5">${c.projected_value.toFixed(0)} €</span>
                <span class="text-[9px] text-slate-500">+${c.estimated_profit.toFixed(0)} € ganancia</span>
            `;
            compoundsGrid.appendChild(card);
        });
    }
}

async function saveModalSimAsTx() {
    if (!currentModalSimData) return;

    try {
        const today = new Date().toISOString().split("T")[0];
        const res = await fetch("/api/portfolio/transactions", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                ticker: currentModalSimData.ticker,
                transaction_type: "BUY",
                shares: currentModalSimData.sim_shares,
                price: currentModalSimData.exec_price,
                fees: currentModalSimData.fees,
                date: today,
                broker: "Simulador What-If",
                notes: `Compra simulada de prueba (${currentModalSimData.sim_cost.toFixed(2)} €)`,
                is_simulated: 1
            })
        });

        if (res.ok) {
            closeSimulationModal();
            // Cambiar vista a simulada o combinada para ver el resultado
            if (currentPortfolioMode === "real") {
                setPortfolioMode("all");
            } else {
                loadPortfolio();
            }
            alert(`🧪 ¡Compra simulada de ${currentModalSimData.ticker} guardada con éxito en tu cartera!`);
        }
    } catch (err) {
        console.error("Error al guardar compra simulada:", err);
        alert("Error de red al guardar la compra simulada.");
    }
}

// -------------------------------------------------------------
// 5. SIMULADOR DENTRO DEL MÓDULO 6 DE LA ESCUELA
// -------------------------------------------------------------
function initSchoolSimulator() {
    const select = document.getElementById("school-sim-ticker");
    if (select && watchedAssets && watchedAssets.length > 0) {
        select.innerHTML = "";
        watchedAssets.forEach(a => {
            const opt = document.createElement("option");
            opt.value = a.ticker;
            opt.textContent = `${a.ticker} - ${a.name}`;
            select.appendChild(opt);
        });
    }
    runSchoolSimulation();
}

function toggleSchoolSimInputMode() {
    const mode = document.getElementById("school-sim-mode").value;
    const amountCont = document.getElementById("school-sim-amount-container");
    const sharesCont = document.getElementById("school-sim-shares-container");

    if (mode === "amount") {
        amountCont.classList.remove("hidden");
        sharesCont.classList.add("hidden");
    } else {
        amountCont.classList.add("hidden");
        sharesCont.classList.remove("hidden");
    }
    runSchoolSimulation();
}

async function runSchoolSimulation() {
    const select = document.getElementById("school-sim-ticker");
    if (!select || !select.value) return;

    const ticker = select.value;
    const mode = document.getElementById("school-sim-mode").value;
    const amountVal = parseFloat(document.getElementById("school-sim-amount").value || 0);
    const sharesVal = parseFloat(document.getElementById("school-sim-shares").value || 0);
    const priceVal = parseFloat(document.getElementById("school-sim-price").value || 0);

    const payload = {
        ticker,
        price: priceVal > 0 ? priceVal : null,
        fees: 1.0
    };

    if (mode === "amount") {
        payload.amount = amountVal;
    } else {
        payload.shares = sharesVal;
    }

    try {
        const res = await fetch("/api/portfolio/simulate-impact", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        const data = await res.json();
        currentSchoolSimData = data;

        const priceInput = document.getElementById("school-sim-price");
        if (priceInput && (!priceVal || priceVal <= 0)) {
            priceInput.value = data.market_price.toFixed(2);
        }

        renderSimulationCards("school", data);

    } catch (err) {
        console.error("Error al calcular simulación escolar:", err);
    }
}

async function saveSchoolSimAsTx() {
    if (!currentSchoolSimData) return;

    try {
        const today = new Date().toISOString().split("T")[0];
        const res = await fetch("/api/portfolio/transactions", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                ticker: currentSchoolSimData.ticker,
                transaction_type: "BUY",
                shares: currentSchoolSimData.sim_shares,
                price: currentSchoolSimData.exec_price,
                fees: currentSchoolSimData.fees,
                date: today,
                broker: "Escuela What-If",
                notes: `Prueba de la Escuela Financiera (${currentSchoolSimData.sim_cost.toFixed(2)} €)`,
                is_simulated: 1
            })
        });

        if (res.ok) {
            alert(`🧪 ¡Compra simulada de ${currentSchoolSimData.ticker} guardada con éxito en tu cartera! Puedes verla en la pestaña 'Mi Cartera'.`);
        }
    } catch (err) {
        console.error("Error al guardar compra simulada:", err);
        alert("Error de red al guardar la compra simulada.");
    }
}

// -------------------------------------------------------------
// 6. REGISTRO DE TRANSACCIÓN DESDE FORMULARIO
// -------------------------------------------------------------
function renderAllocationChart(holdings) {
    const ctx = document.getElementById("allocationChart");
    if (!ctx) return;

    if (allocationChart) {
        allocationChart.destroy();
    }

    if (holdings.length === 0) {
        allocationChart = new Chart(ctx, {
            type: "doughnut",
            data: {
                labels: ["Sin activos"],
                datasets: [{
                    data: [1],
                    backgroundColor: ["#334155"]
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } }
            }
        });
        return;
    }

    const labels = holdings.map(h => `${h.ticker} (${h.allocation_pct}%)`);
    const values = holdings.map(h => h.current_value);
    const colors = [
        "#38bdf8", "#34d399", "#f472b6", "#fbbf24", "#a78bfa",
        "#60a5fa", "#4ade80", "#f87171", "#c084fc", "#94a3b8"
    ];

    allocationChart = new Chart(ctx, {
        type: "doughnut",
        data: {
            labels: labels,
            datasets: [{
                data: values,
                backgroundColor: colors.slice(0, holdings.length),
                borderWidth: 2,
                borderColor: "#0f172a"
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: "bottom",
                    labels: { color: "#94a3b8", font: { size: 10 } }
                }
            }
        }
    });
}

async function handleNewTransaction(e) {
    e.preventDefault();
    const ticker = document.getElementById("tx-ticker").value;
    const type = document.getElementById("tx-type").value;
    const shares = parseFloat(document.getElementById("tx-shares").value);
    const price = parseFloat(document.getElementById("tx-price").value);
    const fees = parseFloat(document.getElementById("tx-fees").value || 0);
    const date = document.getElementById("tx-date").value;
    const broker = document.getElementById("tx-broker").value || "Trade Republic";
    const notes = document.getElementById("tx-notes").value;

    try {
        const res = await fetch("/api/portfolio/transactions", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                ticker,
                transaction_type: type,
                shares,
                price,
                fees,
                date,
                broker,
                notes,
                is_simulated: currentTxEnv
            })
        });

        if (res.ok) {
            document.getElementById("tx-shares").value = "";
            document.getElementById("tx-price").value = "";
            document.getElementById("tx-notes").value = "";

            if (currentTxEnv === 1 && currentPortfolioMode === "real") {
                setPortfolioMode("all");
            } else {
                loadPortfolio();
            }

            if (currentTxEnv === 1) {
                alert("🧪 Compra simulada registrada con éxito en tu laboratorio de pruebas.");
            } else {
                alert("✅ Operación registrada con éxito en tu cartera.");
            }
        } else {
            const errData = await res.json();
            alert(`Error al registrar operación: ${errData.detail || "Datos inválidos"}`);
        }
    } catch (err) {
        console.error("Error al registrar transacción:", err);
        alert("Error de red al registrar la transacción.");
    }
}

async function handleCSVUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    try {
        const res = await fetch("/api/portfolio/upload-csv", {
            method: "POST",
            body: formData
        });
        const data = await res.json();
        if (data.status === "success") {
            alert(`✅ Se importaron correctamente ${data.imported_records} operaciones.`);
            loadPortfolio();
        } else {
            alert("Error en la estructura del CSV.");
        }
    } catch (err) {
        console.error("Error al subir CSV:", err);
        alert("Error de red al importar el CSV.");
    }
}

// ==========================================
// ASISTENTE IA & EXPORTACIONES
// ==========================================
async function triggerAIAnalysis() {
    const btn = document.getElementById("btn-run-ai");
    const resultBox = document.getElementById("ai-result-box");
    const contentBox = document.getElementById("ai-markdown-content");
    const question = document.getElementById("ai-custom-prompt").value.trim();

    if (btn) btn.disabled = true;
    if (btn) btn.innerHTML = `<span>⏳ Analizando cartera...</span>`;
    if (resultBox) resultBox.classList.remove("hidden");
    if (contentBox) contentBox.innerHTML = `<p class="text-slate-400 italic">Generando diagnóstico cuantitativo y cotejando con principios de inversión a largo plazo...</p>`;

    try {
        const res = await fetch("/api/ai/analyze", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ question: question || null })
        });
        const data = await res.json();

        let rawMarkdown = "";
        if (data.status === "success") {
            rawMarkdown = data.analysis;
        } else if (data.status === "manual") {
            rawMarkdown = `### 📋 Modo Offline / Sin Clave API\n\n${data.message}\n\n**Archivo generado:** \`${data.markdown_file}\`\n\n---\n\n#### Prompt Listo para Copiar:\n\n\`\`\`markdown\n${data.prompt}\n\`\`\``;
        } else {
            rawMarkdown = `### ⚠️ Aviso\n\n${data.message}\n\nDetalle: ${data.error_detail || ''}\n\n---\n\n#### Puedes usar este informe directamente:\n\n\`\`\`markdown\n${data.fallback_prompt}\n\`\`\``;
        }

        if (contentBox) {
            contentBox.innerHTML = marked.parse(rawMarkdown);
        }
    } catch (err) {
        console.error("Error al ejecutar IA:", err);
        if (contentBox) contentBox.innerHTML = `<p class="text-red-400">Error al contactar con el servicio de análisis.</p>`;
    } finally {
        if (btn) btn.disabled = false;
        if (btn) btn.innerHTML = `<span>✨ Ejecutar Análisis de IA</span>`;
    }
}

function copyAIText() {
    const content = document.getElementById("ai-markdown-content").innerText;
    navigator.clipboard.writeText(content).then(() => {
        alert("Copiado al portapapeles");
    });
}

// ==========================================
// ESCUELA DE FINANZAS INTERACTIVA & SIMULADORES
// ==========================================
let schoolInitialized = false;
let compoundChart = null;

function initSchool() {
    if (!schoolInitialized) {
        initFlashcards();
        updateCompoundSimulation();
        updateFeesSimulation();
        initQuiz();
        schoolInitialized = true;
    }
}

function switchSchoolModule(modId) {
    document.querySelectorAll(".school-module").forEach(el => el.classList.add("hidden"));
    document.querySelectorAll(".school-mod-btn").forEach(btn => {
        btn.className = "school-mod-btn px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-slate-400 hover:text-white shrink-0";
    });

    const targetModule = document.getElementById("module-" + modId);
    if (targetModule) targetModule.classList.remove("hidden");

    const activeBtn = document.getElementById("btn-mod-" + modId.replace("sim-", ""));
    if (activeBtn) {
        activeBtn.className = "school-mod-btn px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-500 text-white shadow shrink-0";
    }

    if (modId === "sim-compound" && compoundChart) {
        setTimeout(() => compoundChart.resize(), 100);
    }
    if (modId === "sim-sandbox") {
        initSchoolSimulator();
    }
}

// ------------------------------------------
// MÓDULO 1: TARJETAS DIDÁCTICAS (FLASHCARDS 3D)
// ------------------------------------------
const flashcardsData = [
    {
        category: "básicos",
        categoryLabel: "Vehículos de Inversión",
        term: "ETF (Exchange Traded Fund)",
        question: "¿Sabes qué es y por qué es el favorito de los inversores?",
        definition: "Una cesta de cientos o miles de empresas que cotiza en bolsa como si fuera una sola acción. Al comprar una participación, eres dueño de una pequeña porción de todas ellas.",
        example: "En lugar de comprar 500 acciones de EE.UU. una por una, compras 1 título del S&P 500 (ej. VOO o SXR8) y estás diversificado al instante."
    },
    {
        category: "básicos",
        categoryLabel: "Conceptos Básicos",
        term: "Interés Compuesto",
        question: "¿Por qué Einstein lo llamó la octava maravilla del mundo?",
        definition: "El fenómeno matemático donde las ganancias que genera tu dinero se reinvierten para generar nuevas ganancias por sí mismas. Hace que tu patrimonio crezca de forma exponencial con el paso de los años.",
        example: "Si ganas 80 € de interés el primer año y los reinviertes, el segundo año ganas intereses sobre los 1.000 € iniciales MÁS sobre los 80 € ganados."
    },
    {
        category: "ratios",
        categoryLabel: "Métricas & Ratios",
        term: "TER (Total Expense Ratio)",
        question: "¿Por qué debes mirarlo SIEMPRE antes de comprar un fondo?",
        definition: "El porcentaje anual que descuenta automáticamente un fondo o ETF de tu rentabilidad para cubrir sus costes. No te llega una factura a casa: se deduce día a día.",
        example: "Un ETF con un TER de 0.20% te cuesta solo 2 € al año por cada 1.000 € invertidos. Los fondos tradicionales de bancos cobran hasta un 2.0% (¡20 €!), comiéndose la mitad de tus beneficios futuros."
    },
    {
        category: "estrategia",
        categoryLabel: "Estrategia de Inversión",
        term: "DCA (Dollar Cost Averaging)",
        question: "¿Cómo elimina la necesidad de adivinar el futuro?",
        definition: "Invertir una cantidad fija de dinero con regularidad (ej. 150 € cada primer día de mes), sin importar si la bolsa está en máximos, en mínimos o en pánico.",
        example: "Si la bolsa cae, con tus 150 € compras más participaciones con descuento. Si sube, tu patrimonio total crece. Te quita el estrés de esperar 'el momento perfecto'."
    },
    {
        category: "ratios",
        categoryLabel: "Métricas & Ratios",
        term: "PER (Price to Earnings)",
        question: "¿Qué te dice sobre si una empresa está cara o barata?",
        definition: "El ratio que compara el precio de una acción con su beneficio anual por acción. Indica cuántos años de beneficios estás pagando por comprar la empresa hoy.",
        example: "Si una empresa gana 5 € por acción y cotiza a 100 €, su PER es 20x. Un PER muy alto (ej. 45x) indica que los inversores esperan un crecimiento descomunal en el futuro."
    },
    {
        category: "psicología",
        categoryLabel: "Psicología & Errores",
        term: "FOMO (Miedo a Quedarse Fuera)",
        question: "¿La trampa psicológica que arruina a más principiantes?",
        definition: "La urgencia irracional de comprar un activo (una acción de moda, cripto o meme) solo porque 'todo el mundo habla de ello' y no para de subir verticalmente.",
        example: "Comprar una acción tras haber subido un 300% porque la viste en TikTok. El novato suele comprar en el pico de euforia justo antes del colapso."
    },
    {
        category: "básicos",
        categoryLabel: "Salud Financiera",
        term: "Fondo de Emergencia",
        question: "¿Por qué debes tenerlo ANTES de comprar tu primera acción?",
        definition: "Colchón de dinero en cuenta remunerada o efectivo (de 3 a 6 meses de tus gastos fijos) reservado exclusivamente para emergencias reales (coche averiado, desempleo).",
        example: "Si se rompe la caldera de casa, pagas con tu fondo de emergencia y evitas la pesadilla de verte forzado a vender tus inversiones con pérdidas en un mal momento de mercado."
    },
    {
        category: "ratios",
        categoryLabel: "Métricas & Ratios",
        term: "Drawdown",
        question: "¿La prueba de fuego del estómago del inversor?",
        definition: "El porcentaje de caída que sufre una cartera desde su punto máximo histórico hasta su punto más bajo antes de comenzar a recuperarse.",
        example: "En la crisis del COVID de 2020, el mercado mundial tuvo un drawdown del -34% en 3 semanas. Los que aguantaron sin vender recuperaron todo en pocos meses."
    },
    {
        category: "estrategia",
        categoryLabel: "Estrategia & Fondos",
        term: "ETF de Acumulación (Acc)",
        question: "¿Por qué te ahorra miles de euros en impuestos?",
        definition: "Un fondo o ETF que no te ingresa los dividendos en efectivo en tu cuenta, sino que los reinvierte automáticamente dentro del propio fondo para comprar más títulos.",
        example: "En España y la UE, al no cobrar el dividendo en mano, no tienes que tributar un 19%-26% a Hacienda cada año, maximizando el interés compuesto."
    },
    {
        category: "ratios",
        categoryLabel: "Métricas & Ratios",
        term: "Beta (Volatilidad)",
        question: "¿Cómo saber si una acción es una montaña rusa?",
        definition: "Medida de la sensibilidad de un activo respecto a los movimientos del mercado general. Una Beta de 1.0 se mueve al unísono con el índice.",
        example: "Una acción con Beta de 1.5 es un 50% más volátil: si el mercado sube un 10%, puede subir un 15%, pero si el mercado cae un 10%, puede caer un 15%."
    },
    {
        category: "psicología",
        categoryLabel: "Psicología & Errores",
        term: "Market Timing",
        question: "¿Por qué intentar adivinar el suelo de mercado es un suicidio?",
        definition: "Intentar predecir el momento exacto para entrar o salir de la bolsa esperando caídas. La evidencia histórica demuestra que el 95% de los que lo intentan obtienen peores resultados.",
        example: "'Time in the market beats timing the market'. Perderse los 10 mejores días de subida bursátil de una década reduce tu rentabilidad acumulada a la mitad."
    },
    {
        category: "estrategia",
        categoryLabel: "Gestión del Riesgo",
        term: "Asset Allocation (Distribución de Activos)",
        question: "¿El factor que determina el 90% de la rentabilidad de tu vida?",
        definition: "La proporción en la que repartes tu patrimonio entre diferentes clases de activos: Renta Variable (acciones), Renta Fija (bonos), Inmuebles y Efectivo.",
        example: "Un perfil joven suele tener 80% en acciones globales para crecer y 20% en efectivo/bonos para dormir tranquilo."
    },
    {
        category: "ratios",
        categoryLabel: "Retribución",
        term: "Dividend Yield",
        question: "¿Cuánto dinero te paga una empresa solo por ser dueño?",
        definition: "El porcentaje anual que reparte una empresa en dividendos en relación con el precio actual de su acción.",
        example: "Si una acción cuesta 100 € y paga 4 € de dividendo al año en tu cuenta, su Dividend Yield es del 4.0% anual."
    },
    {
        category: "básicos",
        categoryLabel: "Conceptos Básicos",
        term: "Renta Variable vs. Renta Fija",
        question: "¿Ser dueño de un negocio vs. ser prestamista?",
        definition: "Renta Variable (acciones/ETFs) significa ser copropietario de una empresa sin rentabilidad garantizada. Renta Fija (bonos) significa prestar dinero a un Estado o empresa a cambio de un interés prefijado.",
        example: "Comprar acciones de Apple es renta variable; comprar Letras del Tesoro español al 3% garantizado es renta fija."
    },
    {
        category: "estrategia",
        categoryLabel: "Estrategia de Inversión",
        term: "Rebalanceo de Cartera",
        question: "¿Cómo vender caro y comprar barato de forma automática?",
        definition: "Ajustar periódicamente los pesos de tu cartera para devolverla a tus proporciones objetivo deseadas.",
        example: "Si tu objetivo era 70% acciones y 30% bonos, y tras un gran año las acciones suben al 85%, vendes un 15% de acciones (en máximos) para comprar bonos baratos."
    },
    {
        category: "básicos",
        categoryLabel: "Seguridad Bancaria",
        term: "FOGAIN y Fondo de Garantía (FGD)",
        question: "¿Qué pasa si quiebra mi banco o bróker?",
        definition: "Fondos de protección estatales en Europa que cubren hasta 100.000 € por titular en dinero en efectivo en caso de quiebra del banco, y entre 20.000 € y 100.000 € en valores bursátiles.",
        example: "Tus acciones en Trade Republic o MyInvestor están depositadas a tu nombre en bancos custodios regulados, totalmente segregadas del balance del bróker."
    },
    {
        category: "psicología",
        categoryLabel: "Psicología & Errores",
        term: "Venta por Pánico (Panic Selling)",
        question: "¿El botón rojo que convierte caídas temporales en ruina real?",
        definition: "El error de vender tus fondos o acciones en medio de una crisis o gran caída por el terror de ver números rojos en la pantalla.",
        example: "Mientras no vendas tus títulos de un ETF mundial, tus pérdidas son solo 'latentes' (sobre el papel). En cuanto vendes, la pérdida se convierte en dinero real esfumado."
    },
    {
        category: "básicos",
        categoryLabel: "Economía General",
        term: "Inflación (El Monstruo Silencioso)",
        question: "¿Por qué dejar el dinero en la cuenta al 0% es una pérdida segura?",
        definition: "La subida continua de los precios con el tiempo. El dinero no invertido pierde capacidad real de compra cada año que pasa.",
        example: "Con una inflación media del 3%, 10.000 € en el banco tendrán dentro de 20 años el poder adquisitivo equivalente a solo unos 5.500 € de hoy."
    }
];

let currentCardIndex = 0;
let filteredCards = [...flashcardsData];

function initFlashcards() {
    filteredCards = [...flashcardsData];
    currentCardIndex = 0;
    renderFlashcard();
}

function renderFlashcard() {
    if (filteredCards.length === 0) return;
    const card = filteredCards[currentCardIndex];
    const cardEl = document.getElementById("active-flashcard");
    if (cardEl) cardEl.classList.remove("is-flipped");

    const counterEl = document.getElementById("flashcard-counter");
    if (counterEl) counterEl.textContent = `Tarjeta ${currentCardIndex + 1} de ${filteredCards.length}`;

    // Cara frontal
    const frontCat = document.getElementById("fc-front-cat");
    const frontTerm = document.getElementById("fc-front-term");
    if (frontCat) frontCat.textContent = card.categoryLabel;
    if (frontTerm) frontTerm.textContent = card.term;

    // Cara trasera
    const backTerm = document.getElementById("fc-back-term");
    const backDef = document.getElementById("fc-back-def");
    const backEx = document.getElementById("fc-back-example");
    if (backTerm) backTerm.textContent = card.term;
    if (backDef) backDef.textContent = card.definition;
    if (backEx) backEx.textContent = card.example;
}

function flipActiveFlashcard() {
    const cardEl = document.getElementById("active-flashcard");
    if (cardEl) cardEl.classList.toggle("is-flipped");
}

function nextFlashcard() {
    currentCardIndex = (currentCardIndex + 1) % filteredCards.length;
    renderFlashcard();
}

function prevFlashcard() {
    currentCardIndex = (currentCardIndex - 1 + filteredCards.length) % filteredCards.length;
    renderFlashcard();
}

function randomFlashcard() {
    currentCardIndex = Math.floor(Math.random() * filteredCards.length);
    renderFlashcard();
}

function filterFlashcards(cat) {
    document.querySelectorAll(".fc-filter-btn").forEach(btn => {
        if (btn.dataset.cat === cat) {
            btn.className = "fc-filter-btn px-2.5 py-1 rounded-lg bg-sky-500 text-white font-medium shrink-0";
        } else {
            btn.className = "fc-filter-btn px-2.5 py-1 rounded-lg bg-slate-800 text-slate-400 hover:text-white shrink-0";
        }
    });

    if (cat === "all") {
        filteredCards = [...flashcardsData];
    } else {
        filteredCards = flashcardsData.filter(c => c.category.toLowerCase().includes(cat));
    }
    currentCardIndex = 0;
    renderFlashcard();
}

// ------------------------------------------
// MÓDULO 2: SIMULADOR DE INTERÉS COMPUESTO & PRESETS
// ------------------------------------------
function updateCompoundSimulation() {
    const initial = parseFloat(document.getElementById("sim-initial")?.value || 1000);
    const monthly = parseFloat(document.getElementById("sim-monthly")?.value || 150);
    const years = parseInt(document.getElementById("sim-years")?.value || 20);
    const annualRate = parseFloat(document.getElementById("sim-return")?.value || 8) / 100;

    const lblInit = document.getElementById("label-sim-initial");
    const lblMonth = document.getElementById("label-sim-monthly");
    const lblYears = document.getElementById("label-sim-years");
    const lblRate = document.getElementById("label-sim-return");

    if (lblInit) lblInit.textContent = `${initial.toLocaleString('es-ES')} €`;
    if (lblMonth) lblMonth.textContent = `${monthly.toLocaleString('es-ES')} € / mes`;
    if (lblYears) lblYears.textContent = `${years} años`;
    if (lblRate) lblRate.textContent = `${(annualRate * 100).toFixed(1)}%`;

    const labels = [];
    const investedData = [];
    const totalData = [];

    let currentBalance = initial;
    let totalInvested = initial;
    const monthlyRate = annualRate / 12;

    labels.push("Inicio");
    investedData.push(Math.round(totalInvested));
    totalData.push(Math.round(currentBalance));

    for (let y = 1; y <= years; y++) {
        for (let m = 1; m <= 12; m++) {
            currentBalance = currentBalance * (1 + monthlyRate) + monthly;
            totalInvested += monthly;
        }
        labels.push(`Año ${y}`);
        investedData.push(Math.round(totalInvested));
        totalData.push(Math.round(currentBalance));
    }

    const interestGained = currentBalance - totalInvested;

    const resInvested = document.getElementById("res-sim-invested");
    const resInterest = document.getElementById("res-sim-interest");
    const resTotal = document.getElementById("res-sim-total");

    if (resInvested) resInvested.textContent = `${Math.round(totalInvested).toLocaleString('es-ES')} €`;
    if (resInterest) resInterest.textContent = `+${Math.round(interestGained).toLocaleString('es-ES')} €`;
    if (resTotal) resTotal.textContent = `${Math.round(currentBalance).toLocaleString('es-ES')} €`;

    renderCompoundChart(labels, investedData, totalData);
}

function applyCompoundPreset(init, monthly, years, rate) {
    const slInit = document.getElementById("sim-initial");
    const slMonth = document.getElementById("sim-monthly");
    const slYears = document.getElementById("sim-years");
    const slRate = document.getElementById("sim-return");

    if (slInit) slInit.value = init;
    if (slMonth) slMonth.value = monthly;
    if (slYears) slYears.value = years;
    if (slRate) slRate.value = rate;

    updateCompoundSimulation();
}

function renderCompoundChart(labels, investedData, totalData) {
    const ctx = document.getElementById("compoundChart");
    if (!ctx) return;

    if (compoundChart) {
        compoundChart.destroy();
    }

    compoundChart = new Chart(ctx, {
        type: "line",
        data: {
            labels: labels,
            datasets: [
                {
                    label: "Patrimonio Total Acumulado",
                    data: totalData,
                    borderColor: "#38bdf8",
                    backgroundColor: "rgba(56, 189, 248, 0.15)",
                    borderWidth: 2.5,
                    fill: true,
                    tension: 0.25,
                    pointRadius: 0,
                    pointHoverRadius: 5
                },
                {
                    label: "Dinero Aportado de tu Bolsillo",
                    data: investedData,
                    borderColor: "#94a3b8",
                    backgroundColor: "rgba(148, 163, 184, 0.1)",
                    borderWidth: 2,
                    borderDash: [4, 4],
                    fill: true,
                    tension: 0.1,
                    pointRadius: 0,
                    pointHoverRadius: 4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: "index", intersect: false },
            scales: {
                x: {
                    grid: { color: "rgba(51, 65, 85, 0.3)" },
                    ticks: { color: "#94a3b8", maxTicksLimit: 10 }
                },
                y: {
                    grid: { color: "rgba(51, 65, 85, 0.3)" },
                    ticks: {
                        color: "#94a3b8",
                        callback: val => val >= 1000 ? `${(val / 1000).toFixed(0)}k €` : `${val} €`
                    }
                }
            },
            plugins: {
                legend: {
                    position: "top",
                    labels: { color: "#e2e8f0", font: { size: 11 } }
                },
                tooltip: {
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                    borderWidth: 1,
                    callbacks: {
                        label: function(ctx) {
                            return `${ctx.dataset.label}: ${ctx.raw.toLocaleString('es-ES')} €`;
                        }
                    }
                }
            }
        }
    });
}

// ------------------------------------------
// MÓDULO 3: TEST DEL CRASH (6 CRISIS HISTÓRICAS)
// ------------------------------------------
let currentCrash = "covid";

const crashScenarios = {
    covid: {
        title: "Crisis COVID-19 (Marzo 2020)",
        dropPct: -34.0,
        dropValue: "6.600 € (-34.0%)",
        narrative: "Los países confinan a sus poblaciones de la noche a la mañana. Los aeropuertos están vacíos y las cadenas de suministros paradas. Los índices bursátiles sufren la caída más rápida de la historia en 21 días.",
        outcomes: {
            panic: {
                badge: "🔴 Decisión Emocional: Venta en el Peor Momento",
                style: "bg-red-950/30 border-red-500/40 text-red-200",
                text: "Rescataste 6.600 € consolidando una pérdida definitiva de 3.400 €. Para cuando la economía se reabrió a finales de 2020, el mercado ya había recuperado todo lo perdido y marcado nuevos récords. Comprar de vuelta más tarde te costó mucho más caro."
            },
            dca: {
                badge: "🟡 Decisión Sabia: Disciplina Estoica (DCA)",
                style: "bg-sky-950/30 border-sky-500/40 text-sky-200",
                text: "No tocaste tu cartera y mantuviste tus aportaciones mensuales de 150 €. En 2021 tu patrimonio superaba los 14.800 €. Al comprar durante la caída, adquiriste participaciones a precio de saldo que multiplicaron tus ganancias en el rebote."
            },
            buy_more: {
                badge: "🟢 Decisión Magistral: Comprar en las Rebajas",
                style: "bg-emerald-950/30 border-emerald-500/40 text-emerald-200",
                text: "Aplicaste la famosa regla de Warren Buffett: 'Sé codicioso cuando los demás tienen miedo'. Aportar 1.000 € extra en el punto bajo te generó una revalorización de más del +75% en los siguientes 18 meses."
            }
        }
    },
    2008: {
        title: "Crisis Financiera Global (2008)",
        dropPct: -50.0,
        dropValue: "5.000 € (-50.0%)",
        narrative: "Quiebra Lehman Brothers. Bancos centenarios se hunden y el crédito se congela en todo el mundo. La bolsa cae un 50% de forma escalonada a lo largo de 18 meses. Todo el mundo augura el fin del sistema financiero moderno.",
        outcomes: {
            panic: {
                badge: "🔴 Decisión Emocional: Venta en Pérdidas Máximas",
                style: "bg-red-950/30 border-red-500/40 text-red-200",
                text: "Vendiste a mitad de precio perdiendo 5.000 € reales. Tuviste que esperar años fuera del mercado con miedo mientras la bolsa comenzaba en 2009 el mercado alcista más largo y rentable de la historia moderna."
            },
            dca: {
                badge: "🟡 Decisión Sabia: El Poder del DCA",
                style: "bg-sky-950/30 border-sky-500/40 text-sky-200",
                text: "Seguir aportando cada mes en 2008 y 2009 significó comprar participaciones a la mitad de su valor real. Hacia 2013 tu cartera no solo se había recuperado, sino que duplicó tu capital aportado."
            },
            buy_more: {
                badge: "🟢 Decisión Extraordinaria: Oportunidad Generacional",
                style: "bg-emerald-950/30 border-emerald-500/40 text-emerald-200",
                text: "Los inversores que inyectaron liquidez en 2008/2009 forjaron fortunas en la siguiente década. Compraste cuando la bolsa estaba a precios no vistos en 15 años."
            }
        }
    },
    dotcom: {
        title: "Burbuja Punto-Com (2000 - 2002)",
        dropPct: -78.0,
        dropValue: "2.200 € (-78.0% en tecnológicas)",
        narrative: "Cualquier empresa que añadía '.com' a su nombre subía un 1.000% sin tener ingresos ni beneficios reales. Cuando la burbuja estalló, el índice tecnológico Nasdaq tardó 15 años en recuperar sus máximos.",
        outcomes: {
            panic: {
                badge: "🔴 Pérdida Masiva en Especulación",
                style: "bg-red-950/30 border-red-500/40 text-red-200",
                text: "Quien tenía acciones individuales de moda quebradas lo perdió todo. Sin embargo, quienes invirtieron en un índice diversificado global con empresas de todos los sectores sufrieron una caída mucho menor (-40%) y se recuperaron mucho antes."
            },
            dca: {
                badge: "🟡 Lección Suprema: Diversificar Salva Vidas",
                style: "bg-sky-950/30 border-sky-500/40 text-sky-200",
                text: "Los inversores que hacían DCA en índices mundiales (no solo tecnológicas) continuaron comprando a precios rebajados y lograron una rentabilidad sólida durante toda la década del 2000."
            },
            buy_more: {
                badge: "🟢 Saber Qué Comprar",
                style: "bg-emerald-950/30 border-emerald-500/40 text-emerald-200",
                text: "Comprar empresas sólidas y rentables (ej. Microsoft, Cisco) tras el estallido generó retornos legendarios, pero comprar empresas vacías sin beneficios destruyó fortunas."
            }
        }
    },
    2022: {
        title: "Subida de Tipos e Inflación (2022)",
        dropPct: -22.0,
        dropValue: "7.800 € (-22.0%)",
        narrative: "La inflación se dispara al 10% y los bancos centrales suben los tipos de interés al ritmo más agresivo en 40 años. Las empresas tecnológicas caen con fuerza y los bonos sufren su peor año histórico.",
        outcomes: {
            panic: {
                badge: "🔴 Decisión Emocional: Salirse en el Suelo de 2022",
                style: "bg-red-950/30 border-red-500/40 text-red-200",
                text: "Vendiste en octubre de 2022 con un -22% de pérdida. En 2023 y 2024 el mercado mundial y la tecnología rebotaron con subidas de más del +40%, dejándote fuera con el dinero comido por la inflación."
            },
            dca: {
                badge: "🟡 Decisión Sabia: Aportación Regular Silenciosa",
                style: "bg-sky-950/30 border-sky-500/40 text-sky-200",
                text: "Tus compras mensuales de 2022 rebajaron tu precio medio de adquisición. Cuando el mercado despegó en 2023 con la revolución de la IA y el enfriamiento de la inflación, tu cartera batió máximos históricos."
            },
            buy_more: {
                badge: "🟢 Decisión de Alto Rendimiento",
                style: "bg-emerald-950/30 border-emerald-500/40 text-emerald-200",
                text: "Aportaste liquidez en el momento en que todos los titulares hablaban de recesión inminente. Capturaste la totalidad del gran rally bursátil de 2023 y 2024."
            }
        }
    },
    meme: {
        title: "La Trampa del 'Chicharro' o Criptomoneda Meme",
        dropPct: -92.0,
        dropValue: "800 € (-92.0% PERMANENTE)",
        narrative: "Invertiste en una empresa sin beneficios o una cripto de moda porque subió un 500% en redes sociales. De repente, los fundadores venden y el precio se desploma un 92%.",
        outcomes: {
            panic: {
                badge: "⚠️ Lección: No Todo se Recupera",
                style: "bg-red-950/30 border-red-500/40 text-red-200",
                text: "Aquí 'aguantar' NO sirve. El mercado global de miles de empresas siempre se recupera porque la economía humana sigue produciendo, pero una empresa individual o moneda especulativa puede quebrar y valer 0 € para siempre."
            },
            dca: {
                badge: "🔴 No Promediar a la Baja en Negocios Rotos",
                style: "bg-red-950/30 border-red-500/40 text-red-200",
                text: "Hacer DCA en una empresa que se dirige a la quiebra es tirar dinero bueno al malo. El DCA solo se aplica a fondos diversificados globales (ETFs) o gigantes indestructibles."
            },
            buy_more: {
                badge: "❌ El Mayor Error del Especulador",
                style: "bg-red-950/30 border-red-500/40 text-red-200",
                text: "Comprar más participaciones de un activo quebrado no es 'comprar en rebajas', es una trampa de valor. Esta lección te salva miles de euros antes de empezar."
            }
        }
    },
    blackmonday: {
        title: "El Lunes Negro de 1987 (19 de Octubre de 1987)",
        dropPct: -22.6,
        dropValue: "7.740 € (-22.6% EN UN SOLO DÍA)",
        narrative: "Los primeros ordenadores de trading programado entran en bucle de órdenes de venta. En una sola jornada, el índice Dow Jones se hunde un -22.6%. Nadie entiende qué pasa.",
        outcomes: {
            panic: {
                badge: "🔴 Víctima de un Glitch de Mercado",
                style: "bg-red-950/30 border-red-500/40 text-red-200",
                text: "Quienes vendieron asustados aquel lunes liquidaron sus activos en el mínimo histórico. Al año siguiente, el mercado ya había recuperado todo y siguió subiendo durante los años 90."
            },
            dca: {
                badge: "🟡 La Virtud de Apagar la Pantalla",
                style: "bg-sky-950/30 border-sky-500/40 text-sky-200",
                text: "Un inversor que ni se enteró o que no miró la cuenta ese día continuó su plan sin inmutarse y cosechó una década dorada de rentabilidades en los años 90."
            },
            buy_more: {
                badge: "🟢 El Día de Compras Más Raro de la Historia",
                style: "bg-emerald-950/30 border-emerald-500/40 text-emerald-200",
                text: "Comprar participaciones en un mercado que cayó un 22% en pocas horas sin ningún cambio en la economía real fue una de las mejores operaciones jamás registradas."
            }
        }
    }
};

function selectCrashScenario(scen) {
    currentCrash = scen;
    document.querySelectorAll(".crash-scen-btn").forEach(btn => {
        btn.className = "crash-scen-btn px-3 py-1 rounded-lg bg-slate-800 text-slate-400 hover:text-white";
    });

    const activeBtn = document.getElementById("btn-crash-" + scen);
    if (activeBtn) activeBtn.className = "crash-scen-btn px-3 py-1 rounded-lg bg-sky-500 text-white font-semibold";

    const s = crashScenarios[scen];
    document.getElementById("crash-scen-drop-value").textContent = s.dropValue;
    document.getElementById("crash-scen-narrative").textContent = s.narrative;
    document.getElementById("crash-decision-result").classList.add("hidden");
}

function evaluateCrashDecision(decision) {
    const resBox = document.getElementById("crash-decision-result");
    const s = crashScenarios[currentCrash];
    const outcome = s.outcomes[decision];

    if (!resBox || !outcome) return;

    resBox.className = `p-4 rounded-xl border ${outcome.style} space-y-1.5 animate-fadeIn`;
    resBox.innerHTML = `
        <h5 class="font-bold text-sm">${outcome.badge}</h5>
        <p class="leading-relaxed text-xs">${outcome.text}</p>
        <p class="text-[11px] opacity-80 pt-1 border-t border-current/20">
            📊 <strong>Regla de oro:</strong> Nunca tomes decisiones de inversión con el estómago. En los momentos de máxima angustia colectiva es cuando se forjan las mejores rentabilidades a 10 años.
        </p>
    `;
    resBox.classList.remove("hidden");
}

// ------------------------------------------
// MÓDULO 4: EL LADRÓN DE COMISIONES (TER DINÁMICO)
// ------------------------------------------
function updateFeesSimulation() {
    const monthly = parseFloat(document.getElementById("fee-monthly")?.value || 150);
    const years = parseInt(document.getElementById("fee-years")?.value || 25);
    const bankTER = parseFloat(document.getElementById("fee-bank-rate")?.value || 1.85) / 100;
    const etfTER = 0.0022; // 0.22%
    const grossReturn = 0.075; // 7.5% bruto anual

    const lblMonthly = document.getElementById("label-fee-monthly");
    const lblYears = document.getElementById("label-fee-years");
    const lblBankRate = document.getElementById("label-fee-bank-rate");
    const badgeBank = document.getElementById("badge-fee-bank-ter");

    if (lblMonthly) lblMonthly.textContent = `${monthly} €/m`;
    if (lblYears) lblYears.textContent = `${years} años`;
    if (lblBankRate) lblBankRate.textContent = `${(bankTER * 100).toFixed(2)}%`;
    if (badgeBank) badgeBank.textContent = `TER: ${(bankTER * 100).toFixed(2)}%`;

    const netRateETF = (grossReturn - etfTER) / 12;
    const netRateBank = (grossReturn - bankTER) / 12;
    const grossRateMonth = grossReturn / 12;
    const totalMonths = years * 12;

    let balETF = 0;
    let balBank = 0;
    let balGross = 0;

    for (let m = 1; m <= totalMonths; m++) {
        balETF = balETF * (1 + netRateETF) + monthly;
        balBank = balBank * (1 + netRateBank) + monthly;
        balGross = balGross * (1 + grossRateMonth) + monthly;
    }

    const costETF = balGross - balETF;
    const costBank = balGross - balBank;
    const differenceLost = balETF - balBank;

    const resETF = document.getElementById("res-fee-etf-total");
    const resETFCost = document.getElementById("res-fee-etf-cost");
    const resBank = document.getElementById("res-fee-bank-total");
    const resBankCost = document.getElementById("res-fee-bank-cost");
    const resSummary = document.getElementById("res-fee-lost-summary");

    if (resETF) resETF.textContent = `${Math.round(balETF).toLocaleString('es-ES')} €`;
    if (resETFCost) resETFCost.textContent = `~${Math.round(costETF).toLocaleString('es-ES')} €`;
    if (resBank) resBank.textContent = `${Math.round(balBank).toLocaleString('es-ES')} €`;
    if (resBankCost) resBankCost.textContent = `~${Math.round(costBank).toLocaleString('es-ES')} €`;
    if (resSummary) {
        resSummary.textContent = `¡El banco tradicional se habría quedado con ${Math.round(differenceLost).toLocaleString('es-ES')} € de tu dinero!`;
    }
}

// ------------------------------------------
// MÓDULO 5: QUIZ CON BANCO DINÁMICO DE PREGUNTAS
// ------------------------------------------
const masterQuizBank = [
    {
        topic: "Matemáticas Bursátiles",
        question: "Si una acción o fondo cae un 50% de precio, ¿qué porcentaje exacto debe subir después para recuperar su valor inicial?",
        options: ["Debe subir un 50%", "Debe subir un 100% (el doble)", "Debe subir un 75%", "Debe subir un 25%"],
        correctIndex: 1,
        explanation: "Si tenías 100 € y cae un 50%, te quedan 50 €. Para que 50 € vuelvan a ser 100 €, necesitan ganar otros 50 €, es decir, ¡duplicarse (+100%)! Por eso es vital evitar pérdidas por pánico innecesario."
    },
    {
        topic: "Fiscalidad en España y Europa",
        question: "¿Por qué los inversores a largo plazo suelen preferir ETFs de 'Acumulación' (Acc) frente a los de 'Distribución' (Dist)?",
        options: [
            "Porque tienen un coste de compra más bajo en el bróker",
            "Porque reinvierten los dividendos dentro del fondo sin pasar por tu cuenta, retrasando el pago de impuestos a Hacienda",
            "Porque garantizan por ley que el precio nunca bajará",
            "Porque regalan participaciones gratis cada mes"
        ],
        correctIndex: 1,
        explanation: "En los ETFs de acumulación (como VWCE), los dividendos se reinvierten automáticamente sin salir del fondo. No pagas el 19%-26% de IRPF cada año, permitiendo que el 100% del dinero siga multiplicándose con interés compuesto."
    },
    {
        topic: "Estrategia & Psicología",
        question: "¿Qué es el 'Market Timing' y qué dice la evidencia empírica sobre los inversores que lo intentan?",
        options: [
            "Aportar una cantidad fija el primer día de cada mes (muy recomendado)",
            "Intentar adivinar cuándo el mercado está en el suelo para comprar y en el techo para vender (casi todos pierden dinero intentándolo)",
            "Invertir exclusivamente en acciones del sector tecnológico",
            "Comprar un ETF global y no tocarlo en 30 años"
        ],
        correctIndex: 1,
        explanation: "Intentar predecir el futuro hace que casi siempre compres caro por euforia y vendas barato por miedo. El aforismo de Wall Street dice: 'Time in the market beats timing the market' (El tiempo en el mercado supera a intentar adivinar los momentos)."
    },
    {
        topic: "Salud Financiera & Riesgo",
        question: "Tienes 10.000 € que vas a necesitar dentro de 1 año para pagar la entrada de un piso. ¿Dónde deberías tenerlos?",
        options: [
            "En un ETF de tecnología o acciones de crecimiento",
            "En una cuenta remunerada o deuda pública a corto plazo sin riesgo de volatilidad",
            "En criptomonedas para intentar duplicarlo rápido antes de firmar",
            "En un fondo de inversión de materias primas o petróleo"
        ],
        correctIndex: 1,
        explanation: "Para dinero que necesitas a corto plazo (< 3 a 5 años), la bolsa es un peligro porque un bache temporal puede hacerte perder un 20% justo cuando lo necesitas. El corto plazo va a cuentas remuneradas seguras."
    },
    {
        topic: "Diversificación",
        question: "¿Qué significa realmente comprar una sola participación de un ETF mundial como el Vanguard FTSE All-World (VWCE)?",
        options: [
            "Que eres copropietario de más de 3.600 empresas líderes de todo el planeta en una sola orden",
            "Que tu dinero se invierte únicamente en el país donde vives",
            "Que estás protegido al 100% contra cualquier bajada del mercado",
            "Que te conviertes en socio mayoritario de una multinacional"
        ],
        correctIndex: 0,
        explanation: "Al comprar 1 sola participación estás invirtiendo en Apple, Microsoft, Nestlé, Toyota, ASML y miles más repartidas por decenas de países. Si una sola empresa quiebra, tu patrimonio ni se entera."
    },
    {
        topic: "Comisiones y Costes",
        question: "Si inviertes a 30 años, ¿qué impacto real tiene una comisión bancaria del 2.0% anual frente a un ETF del 0.20%?",
        options: [
            "Es insignificante, apenas un par de euros de diferencia al final",
            "El banco tradicional se queda con entre el 40% y el 50% de las ganancias totales que generó tu dinero",
            "El banco te garantiza una rentabilidad mucho más alta que compensa la comisión",
            "Solo afecta si retiras el dinero antes de tiempo"
        ],
        correctIndex: 1,
        explanation: "Las comisiones se descuentan todos los años sin importar si el mercado sube o baja. A 30 años, una diferencia del 1.8% anual le entrega a la entidad financiera casi la mitad de todo el patrimonio acumulado."
    },
    {
        topic: "Inflación & Moneda",
        question: "¿Qué le ocurre a 20.000 € guardados en efectivo debajo del colchón durante 20 años con una inflación media del 3%?",
        options: [
            "Siguen valiendo exactamente lo mismo porque los billetes están intactos",
            "Pierden cerca del 45% de su poder de compra real (comprarás la mitad de cosas)",
            "Ganan valor automáticamente por la escasez de dinero físico",
            "Hacienda se los queda automáticamente cada 5 años"
        ],
        correctIndex: 1,
        explanation: "La inflación es el ladrón invisible del dinero quieto. Aunque sigas teniendo los mismos billetes, los precios de la comida, la vivienda y la energía habrán subido, por lo que tus 20.000 € compran la mitad que antes."
    },
    {
        topic: "Psicología & Caídas",
        question: "El mercado cae un 25% y en las noticias dicen que se avecina una recesión histórica. ¿Qué debería hacer un inversor a largo plazo con DCA?",
        options: [
            "Vender todo inmediatamente y esperar a que las noticias digan que la economía va bien",
            "Celebrar que las empresas líderes mundiales están con descuento y seguir comprando su cuota mensual",
            "Dejar de aportar y no volver a invertir en bolsa nunca más",
            "Cambiar su cartera a derivados complejos o apalancamiento"
        ],
        correctIndex: 1,
        explanation: "Para un inversor que está en fase de acumulación (ahorro mensual), las caídas de bolsa son bendiciones: compra más participaciones por el mismo dinero mensual. Cuando la economía se recupera, las ganancias se disparan."
    },
    {
        topic: "Métricas de Valoración",
        question: "¿Qué indica un PER (Price to Earnings) de 15x en una compañía consolidada?",
        options: [
            "Que la acción va a subir un 15% seguro el próximo año",
            "Que estás pagando 15 veces el beneficio anual de la empresa por ser dueño de una acción",
            "Que la empresa tiene una deuda del 15% sobre su capital",
            "Que reparte un 15% de dividendo a sus accionistas"
        ],
        correctIndex: 1,
        explanation: "El PER indica cuántos años de beneficios actuales estás pagando al precio de hoy. Un PER de 15 es una valoración moderada y razonable según los estándares históricos."
    },
    {
        topic: "Seguridad y Brókers",
        question: "¿Qué es el código ISIN de un producto financiero?",
        options: [
            "El nombre que le pone tu banco local a la acción",
            "El identificador internacional único de 12 caracteres que identifica con exactitud el activo en todo el mundo",
            "El número secreto que usas para autorizar compras en el cajero",
            "El tipo de interés que paga el Banco Central Europeo"
        ],
        correctIndex: 1,
        explanation: "El ISIN es el DNI del producto (ej. IE00BK5BQT80 para el Vanguard All-World). Usar el ISIN garantiza que estás comprando el producto exacto en cualquier bróker como Trade Republic o MyInvestor."
    },
    {
        topic: "Estrategia Boglehead",
        question: "¿Cuál es el principio fundamental de John Bogle, fundador de Vanguard?",
        options: [
            "Buscar la próxima acción que se multiplique por 100 en un mes",
            "No busques la aguja en el pajar; compra el pajar entero a comisiones mínimas y mantenlo durante décadas",
            "Contratar al asesor financiero más caro que encuentres",
            "Hacer trading diario usando análisis técnico de velas"
        ],
        correctIndex: 1,
        explanation: "Comprar el pajar entero (el mercado mundial completo mediante un ETF de bajo coste) supera a largo plazo a más del 90% de los gestores profesionales de Wall Street."
    },
    {
        topic: "Riesgo & Concentración",
        question: "¿Qué peligro tiene poner todos tus ahorros en 2 o 3 empresas muy conocidas (ej. Tesla, Apple y Amazon)?",
        options: [
            "Ninguno, las empresas grandes jamás pueden quebrar ni bajar de precio",
            "Riesgo de concentración: si un escándalo, cambio regulatorio o tecnológica rival las golpea, puedes perder gran parte de tu patrimonio",
            "Que Hacienda te cobra una multa por tener pocas acciones",
            "Que las acciones se bloquean si no compras al menos 10 compañías"
        ],
        correctIndex: 1,
        explanation: "Gigantes históricos como Enron, Kodak, Nokia o Blockbuster parecían invencibles y colapsaron o perdieron el 90% de su valor. Un ETF mundial te protege porque si una empresa cae, otra la reemplaza en el índice."
    },
    {
        topic: "Gestión de Emociones",
        question: "¿Qué es el 'sesgo de confirmación' en el mundo de la inversión?",
        options: [
            "Buscar únicamente noticias y opiniones que respalden la decisión que ya habías tomado e ignorar las señales de peligro",
            "Recibir un correo del banco confirmando tu compra",
            "Comprobar el precio de tu cartera una vez al mes",
            "Pedir permiso a un notario para comprar participaciones"
        ],
        correctIndex: 0,
        explanation: "Cuando un novato se enamora de una acción, solo lee foros y noticias positivas sobre ella, convenciéndose de que no tiene riesgo. Un buen inversor busca activamente los motivos por los que su tesis podría estar equivocada."
    },
    {
        topic: "Brókers & Custodia",
        question: "¿Por qué es crucial elegir brókers regulados por entidades como BaFin (Alemania) o CNMV (España)?",
        options: [
            "Porque garantizan que nunca perderás dinero en la bolsa",
            "Porque tus valores están legalmente separados del balance del bróker y respaldados por fondos de garantía estatales en caso de fraude o quiebra",
            "Porque te dan dinero gratis todos los meses",
            "Porque no te cobran impuestos nunca"
        ],
        correctIndex: 1,
        explanation: "Un bróker regulado en la Unión Europea no puede tocar tus títulos para pagar sus propias deudas. Si el bróker desaparece, tus acciones siguen siendo legalmente tuyas y se transfieren a otro banco."
    },
    {
        topic: "Disciplina del Inversor",
        question: "¿Cuál es la mejor definición de éxito en la inversión pasiva a largo plazo?",
        options: [
            "Hacerse millonario en 6 meses con operaciones arriesgadas",
            "Un proceso aburrido, constante y metódico de ahorro mensual que te permite construir libertad financiera sin alterar tu paz mental",
            "Estar pegado a las pantallas de trading 8 horas al día",
            "Adivinar qué criptomoneda va a subir mañana"
        ],
        correctIndex: 1,
        explanation: "Como decía el economista Paul Samuelson: 'Invertir debe ser aburrido, como ver crecer la hierba o ver secarse la pintura. Si quieres emoción, coge 800 dólares y vete a Las Vegas'."
    }
];

let activeQuizSession = [];
let currentQuizIndex = 0;
let quizScore = 0;
let quizAnswered = false;

function initQuiz() {
    // Barajar y tomar 5 preguntas al azar para que NUNCA sea repetitivo
    const shuffled = [...masterQuizBank].sort(() => 0.5 - Math.random());
    activeQuizSession = shuffled.slice(0, 5);
    currentQuizIndex = 0;
    quizScore = 0;
    quizAnswered = false;
    updateQuizScoreBadge();
    renderQuizQuestion();
}

function updateQuizScoreBadge() {
    const badge = document.getElementById("quiz-score-badge");
    if (badge) badge.textContent = `${quizScore} / ${activeQuizSession.length || 5}`;
}

function renderQuizQuestion() {
    quizAnswered = false;
    const q = activeQuizSession[currentQuizIndex];
    if (!q) {
        renderQuizCompletion();
        return;
    }

    document.getElementById("quiz-question-number").textContent = `Pregunta ${currentQuizIndex + 1} de ${activeQuizSession.length}`;
    document.getElementById("quiz-topic-badge").textContent = q.topic;
    document.getElementById("quiz-question-text").textContent = q.question;

    const optContainer = document.getElementById("quiz-options-container");
    optContainer.innerHTML = "";

    q.options.forEach((optText, idx) => {
        const btn = document.createElement("button");
        btn.className = "w-full p-3 rounded-xl bg-slate-900 hover:bg-slate-800/80 border border-slate-800 text-left text-xs text-slate-200 transition-all flex items-center justify-between";
        btn.id = `quiz-opt-${idx}`;
        btn.onclick = () => handleQuizAnswer(idx);
        btn.innerHTML = `
            <span>${optText}</span>
            <span class="w-5 h-5 rounded-full border border-slate-700 flex items-center justify-center text-[10px] text-slate-400">
                ${String.fromCharCode(65 + idx)}
            </span>
        `;
        optContainer.appendChild(btn);
    });

    document.getElementById("quiz-feedback-box").classList.add("hidden");
    document.getElementById("btn-quiz-next").classList.add("hidden");
}

function handleQuizAnswer(selectedIndex) {
    if (quizAnswered) return;
    quizAnswered = true;

    const q = activeQuizSession[currentQuizIndex];
    const isCorrect = selectedIndex === q.correctIndex;

    if (isCorrect) quizScore++;
    updateQuizScoreBadge();

    q.options.forEach((_, idx) => {
        const btn = document.getElementById(`quiz-opt-${idx}`);
        if (!btn) return;
        btn.disabled = true;

        if (idx === q.correctIndex) {
            btn.className = "w-full p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/60 text-left text-xs text-emerald-200 font-semibold flex items-center justify-between";
        } else if (idx === selectedIndex && !isCorrect) {
            btn.className = "w-full p-3 rounded-xl bg-red-950/40 border border-red-500/60 text-left text-xs text-red-200 flex items-center justify-between";
        }
    });

    const fbBox = document.getElementById("quiz-feedback-box");
    fbBox.className = `p-3.5 rounded-xl border text-xs leading-relaxed space-y-1 ${
        isCorrect ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-200' : 'bg-red-950/20 border-red-500/30 text-red-200'
    }`;
    fbBox.innerHTML = `
        <div class="font-bold flex items-center gap-1.5">
            <span>${isCorrect ? '✅ ¡Correcto!' : '❌ Incorrecto'}</span>
        </div>
        <p class="text-slate-300 text-[11px]">${q.explanation}</p>
    `;
    fbBox.classList.remove("hidden");

    const nextBtn = document.getElementById("btn-quiz-next");
    if (nextBtn) {
        nextBtn.textContent = currentQuizIndex === activeQuizSession.length - 1 ? "Ver Resultado Final 🏆" : "Siguiente Reto ➔";
        nextBtn.classList.remove("hidden");
    }
}

function nextQuizQuestion() {
    currentQuizIndex++;
    renderQuizQuestion();
}

function renderQuizCompletion() {
    const container = document.getElementById("quiz-card-container");
    if (!container) return;

    let badgeTitle = "";
    let badgeEmoji = "";
    if (quizScore === 5) {
        badgeTitle = "Maestro Inversor Boglehead";
        badgeEmoji = "🏆";
    } else if (quizScore >= 3) {
        badgeTitle = "Inversor Prudente en Crecimiento";
        badgeEmoji = "🥈";
    } else {
        badgeTitle = "Aprendiz Financiero";
        badgeEmoji = "🌱";
    }

    container.innerHTML = `
        <div class="py-8 text-center space-y-4 animate-fadeIn">
            <div class="text-5xl">${badgeEmoji}</div>
            <div class="space-y-1">
                <h4 class="text-lg font-bold text-slate-100">¡Desafío Completado!</h4>
                <p class="text-sm font-semibold text-purple-400">${badgeTitle}</p>
                <p class="text-xs text-slate-400">Has acertado ${quizScore} de ${activeQuizSession.length} retos clave.</p>
            </div>
            <p class="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                El conocimiento y la psicología son el 95% del éxito en bolsa. Cada partida extrae preguntas aleatorias de nuestro banco para que sigas aprendiendo sin aburrirte.
            </p>
            <div class="pt-2">
                <button onclick="initQuiz()" class="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 font-semibold text-xs text-white shadow-lg shadow-purple-500/20">
                    🎲 Repetir con 5 Nuevas Preguntas Aleatorias
                </button>
            </div>
        </div>
    `;
}
