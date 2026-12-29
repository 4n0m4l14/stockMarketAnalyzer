import csv
import json
import datetime
from pathlib import Path
from typing import Dict, Any
from app.config import EXPORTS_DIR
from app.database import get_connection
from app.services.market_data import get_portfolio_summary, get_watched_assets, fetch_asset_quote
from app.services.news_service import get_archived_news

def export_portfolio_csv() -> Path:
    """Exporta las transacciones de la cartera a un archivo CSV estándar para Excel/Sheets."""
    timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    file_path = EXPORTS_DIR / f"cartera_transacciones_{timestamp}.csv"

    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT t.id, t.date, t.ticker, a.name, t.transaction_type, t.shares, t.price, t.fees, t.broker, t.notes, t.is_simulated
            FROM portfolio_transactions t
            LEFT JOIN assets a ON t.ticker = a.ticker
            ORDER BY t.date DESC
        """)
        rows = cursor.fetchall()

    with open(file_path, mode="w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(["ID", "Fecha", "Ticker", "Nombre", "Tipo Operación", "Participaciones", "Precio Unitario", "Comisiones", "Bróker", "Simulación", "Notas"])
        for r in rows:
            sim_str = "Sí (Simulada)" if r["is_simulated"] else "No (Real)"
            writer.writerow([r["id"], r["date"], r["ticker"], r["name"] or "", r["transaction_type"], r["shares"], r["price"], r["fees"], r["broker"], sim_str, r["notes"] or ""])

    return file_path

def export_market_json() -> Path:
    """Exporta el estado completo de la cartera y seguimiento a formato JSON para análisis de datos o scripts."""
    timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    file_path = EXPORTS_DIR / f"mercado_snapshot_{timestamp}.json"

    summary = get_portfolio_summary()
    watchlist = get_watched_assets()

    watchlist_data = []
    for asset in watchlist:
        quote = fetch_asset_quote(asset["ticker"])
        news = get_archived_news(asset["ticker"])
        watchlist_data.append({
            "asset_info": asset,
            "quote": quote,
            "recent_news": news[:5]
        })

    data = {
        "metadata": {
            "generated_at": datetime.datetime.now().isoformat(),
            "generator": "StockMarketAnalyzer v1.0",
            "strategy": "Inversión a largo plazo / Ahorro patrimonial / DCA"
        },
        "portfolio": summary,
        "watchlist": watchlist_data
    }

    with open(file_path, mode="w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)

    return file_path

def generate_ai_markdown_report() -> Path:
    """
    Genera un informe estructurado en Markdown listo para arrastrar a ChatGPT, Claude, Gemini
    o alimentar a una IA local (Ollama).
    """
    timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    file_path = EXPORTS_DIR / f"informe_para_ia_{timestamp}.md"

    summary = get_portfolio_summary()
    today_str = datetime.date.today().strftime("%d/%m/%Y")

    content = f"""# 📊 Instantánea de Cartera & Contexto de Mercado para Análisis de IA
**Fecha de generación:** {today_str}  
**Perfil del Inversor:** Ahorro a largo plazo, compras periódicas (DCA), aversión a la especulación y búsqueda de rentabilidad compuesta con mínima rotación de activos.

---

## 1. Resumen Global del Patrimonio
- **Total Invertido (Coste Real aportado):** {summary['total_invested']} €
- **Valor de Mercado Actual:** {summary['total_current_value']} €
- **Rentabilidad Neta Acumulada:** {summary['total_profit_loss']} € ({summary['total_profit_loss_pct']}%)
- **Comisiones Pagadas Totales:** {summary['total_fees']} €
- **Número de Operaciones Registradas:** {summary['transactions_count']}

---

## 2. Posiciones Actuales y Distribución (Asset Allocation)

| Ticker | Nombre | Tipo | Participaciones | Precio Medio | Precio Actual | Valor Actual | Peso (%) | Ganancia/Pérdida |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
"""

    if summary["holdings"]:
        for h in summary["holdings"]:
            content += f"| {h['ticker']} | {h['name']} | {h['asset_type']} | {h['shares']} | {h['avg_price']} | {h['current_price']} | {h['current_value']} € | {h['allocation_pct']}% | {h['profit_loss']} € ({h['profit_loss_pct']}%) |\n"
    else:
        content += "| - | *Aún no hay posiciones registradas en la cartera* | - | - | - | - | - | - | - |\n"

    content += """
---

## 3. Caídas Relevantes y Contexto de Noticias Recientes
A continuación se muestran activos seguidos que han sufrido caídas notables o tienen noticias recientes asociadas:

"""

    watched = get_watched_assets()
    for w in watched[:5]:
        ticker = w["ticker"]
        news_items = get_archived_news(ticker)
        quote = fetch_asset_quote(ticker)
        
        content += f"### 📌 {ticker} - {w['name']} ({w['asset_type']})\n"
        content += f"- **Precio actual:** {quote['current_price']} {quote['currency']} (Variación hoy: {quote['change_pct']}%)\n"
        if news_items:
            content += "- **Titulares recientes recopilados:**\n"
            for n in news_items[:3]:
                content += f"  * [{n['published_date']}] **{n['title']}** (Fuente: {n['publisher']})\n"
        else:
            content += "- *Sin noticias relevantes archivadas recientemente.*\n"
        content += "\n"

    content += """---

## 4. Instrucciones y Preguntas sugeridas para la IA

> Copia o arrastra este archivo a tu modelo de IA favorito (ChatGPT, Claude, Gemini, Ollama) y hazle cualquiera de las siguientes preguntas:

1. **Diagnóstico de Riesgo y Diversificación:**
   *"Basándote en mis posiciones actuales y sus pesos (Asset Allocation), ¿estoy sobreexpuesto a algún país, divisa o sector tecnológico? ¿Qué activos recomendarías añadir para equilibrar mi ahorro a 10 años?"*

2. **Evaluación de Caídas y Noticias:**
   *"Analiza los titulares recientes de los activos que han caído. ¿Las noticias reflejan problemas estructurales graves en el negocio o son ruidos temporales de mercado que no deberían alterar mi plan a largo plazo?"*

3. **Plan de Aportación Periódica (DCA):**
   *"Este mes dispongo de 150 € para realizar mi aportación de ahorro periódica. Viendo el estado de mi cartera, ¿en qué activo me convendría más aportar para mantener mis proporciones deseadas?"*
"""

    with open(file_path, mode="w", encoding="utf-8") as f:
        f.write(content)

    return file_path
