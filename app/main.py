import io
import csv
from contextlib import asynccontextmanager
from typing import Optional
from fastapi import FastAPI, HTTPException, UploadFile, File, Form, Request
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel, Field

from app.database import (
    init_db,
    get_connection,
    delete_transaction_by_id,
    clear_transactions,
    reset_database,
    backup_database_file,
)
from app.services.market_data import (
    get_watched_assets,
    add_asset,
    remove_asset_from_watchlist,
    search_ticker_candidates,
    get_asset_educational_detail,
    fetch_asset_quote,
    fetch_and_cache_history,
    get_portfolio_summary,
    record_transaction,
    simulate_purchase_impact,
)
from app.services.news_service import fetch_and_archive_news, get_archived_news
from app.services.tips_service import get_random_tip, get_next_tip, get_all_tips, add_tip
from app.services.glossary_service import get_random_term, get_next_term, get_all_terms, add_custom_term
from app.services.exporter import export_portfolio_csv, export_market_json, generate_ai_markdown_report
from app.services.ai_service import run_ai_analysis, get_latest_ai_reports

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Inicializar base de datos y semillas al arrancar
    init_db()
    yield

app = FastAPI(
    title="Stock Market Analyzer & Long-Term Portfolio",
    description="Dashboard duradero de ahorro patrimonial, análisis de mercados y registro preparado para IA",
    version="1.0.0",
    lifespan=lifespan
)

# Cabeceras HTTP de seguridad (defense-in-depth)
@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    return response

@app.get("/api/health")
def healthcheck():
    return {"status": "ok", "service": "FinanzAI"}

# Montar carpeta estática para interfaz web
app.mount("/static", StaticFiles(directory="app/static"), name="static")

@app.get("/")
def serve_index():
    return FileResponse("app/static/index.html")

# Modelos Pydantic para peticiones
class TransactionCreate(BaseModel):
    ticker: str
    transaction_type: str = Field(default="BUY", description="'BUY', 'SELL' o 'DIVIDEND'")
    shares: float
    price: float
    date: str
    fees: float = 0.0
    broker: str = "Trade Republic"
    notes: Optional[str] = ""
    is_simulated: Optional[int] = 0

class ClearTransactionsRequest(BaseModel):
    confirm_text: Optional[str] = ""
    only_simulated: Optional[bool] = False
    create_backup: Optional[bool] = True

class ResetDatabaseRequest(BaseModel):
    confirm_text: str
    create_backup: Optional[bool] = True

class SimulateRequest(BaseModel):
    ticker: str
    shares: Optional[float] = None
    amount: Optional[float] = None
    price: Optional[float] = None
    fees: Optional[float] = 0.0

class AssetCreate(BaseModel):
    ticker: str
    name: str
    asset_type: str = "ETF"
    sector: Optional[str] = ""
    currency: Optional[str] = "USD"
    isin: Optional[str] = ""

class AIAnalysisRequest(BaseModel):
    question: Optional[str] = None

# ----------------- RUTAS DE CARTERA -----------------

@app.get("/api/portfolio")
def get_portfolio(mode: str = "real"):
    """
    Devuelve las métricas consolidadas de la cartera y sus posiciones.
    mode: 'real' (solo compras reales), 'simulated' (solo compras de prueba), 'all' (cartera combinada).
    """
    return get_portfolio_summary(mode=mode)

@app.post("/api/portfolio/transactions")
def add_transaction(tx: TransactionCreate):
    """Registra una compra o venta manual o simulada."""
    # Asegurar que el activo exista en la base de datos
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT ticker FROM assets WHERE ticker = ?", (tx.ticker.upper(),))
        if not cursor.fetchone():
            add_asset(tx.ticker, tx.ticker, "Acción/ETF", "General", "EUR")

    tx_id = record_transaction(
        ticker=tx.ticker,
        transaction_type=tx.transaction_type,
        shares=tx.shares,
        price=tx.price,
        date=tx.date,
        fees=tx.fees,
        broker=tx.broker,
        notes=tx.notes or "",
        is_simulated=tx.is_simulated or 0
    )
    return {"status": "success", "transaction_id": tx_id}

@app.get("/api/portfolio/transactions")
def list_transactions(mode: Optional[str] = None):
    """Lista el historial de todas las transacciones registradas, con filtro opcional por modo."""
    with get_connection() as conn:
        cursor = conn.cursor()
        query = """
            SELECT t.*, COALESCE(a.name, t.ticker) as name, COALESCE(a.currency, 'EUR') as currency
            FROM portfolio_transactions t
            LEFT JOIN assets a ON t.ticker = a.ticker
        """
        if mode == "real":
            query += " WHERE t.is_simulated = 0"
        elif mode == "simulated":
            query += " WHERE t.is_simulated = 1"
        query += " ORDER BY t.date DESC, t.id DESC"
        cursor.execute(query)
        return [dict(r) for r in cursor.fetchall()]

@app.delete("/api/portfolio/transactions/{tx_id}")
def delete_transaction(tx_id: int):
    """Elimina una transacción registrada por su ID."""
    success = delete_transaction_by_id(tx_id)
    if not success:
        raise HTTPException(status_code=404, detail="Transacción no encontrada")
    return {"status": "success", "message": f"Transacción #{tx_id} eliminada correctamente"}

@app.post("/api/portfolio/transactions/clear")
def clear_portfolio_txs(req: ClearTransactionsRequest):
    """
    Elimina transacciones con confirmación de seguridad.
    - Si only_simulated es True, borra únicamente las compras simuladas.
    - Si only_simulated es False, requiere confirm_text en ['DELETE', 'BORRAR', 'VACIAR'].
    - Genera una copia de seguridad en disco si create_backup es True.
    """
    if req.only_simulated:
        count = clear_transactions(only_simulated=True)
        return {
            "status": "success",
            "deleted_count": count,
            "message": f"Se han eliminado {count} operaciones simuladas con éxito."
        }
    
    text = (req.confirm_text or "").strip().upper()
    if text not in ["DELETE", "BORRAR", "VACIAR"]:
        raise HTTPException(
            status_code=400,
            detail="Confirmación inválida. Para vaciar la cartera completa debes escribir exactamente 'DELETE'."
        )
    
    backup_file = None
    if req.create_backup:
        try:
            backup_path = backup_database_file("auto_backup_antes_de_vaciar")
            backup_file = backup_path.name
        except Exception as e:
            print(f"Error generando copia de seguridad previa al vaciado: {e}")

    count = clear_transactions(only_simulated=False)
    return {
        "status": "success",
        "deleted_count": count,
        "backup_created": backup_file,
        "message": f"Se han eliminado todas las operaciones ({count}) de la cartera."
    }

@app.delete("/api/portfolio/transactions")
def delete_all_transactions_fallback(confirm: Optional[str] = None, only_simulated: bool = False, create_backup: bool = True):
    """Endpoint DELETE alternativo para vaciar cartera."""
    req = ClearTransactionsRequest(confirm_text=confirm or "", only_simulated=only_simulated, create_backup=create_backup)
    return clear_portfolio_txs(req)

@app.post("/api/portfolio/simulate-impact")
def simulate_impact(req: SimulateRequest):
    """
    Calcula el impacto de una compra simulada en la cartera:
    - Variación del precio medio (break-even DCA)
    - Variación de peso en cartera (%)
    - Rendimientos esperados en escenarios alcistas y bajistas
    - Proyecciones de interés compuesto a varios plazos
    """
    return simulate_purchase_impact(
        ticker=req.ticker,
        shares=req.shares,
        amount=req.amount,
        price=req.price,
        fees=req.fees or 0.0
    )

# ----------------- ADMINISTRACIÓN DE BASE DE DATOS -----------------

@app.post("/api/database/reset")
def reset_entire_database(req: ResetDatabaseRequest):
    """
    Borrado completo de la base de datos con verificación estricta.
    Requiere que req.confirm_text sea 'DELETE', 'BORRAR' o 'REINICIAR'.
    Genera una copia de seguridad previa si create_backup es True.
    """
    text = (req.confirm_text or "").strip().upper()
    if text not in ["DELETE", "BORRAR", "REINICIAR", "BORRAR TODO"]:
        raise HTTPException(
            status_code=400,
            detail="Confirmación de seguridad rechazada. Debes escribir 'DELETE' para proceder al borrado completo."
        )
    
    backup_file = None
    if req.create_backup:
        try:
            backup_path = backup_database_file("auto_backup_antes_de_reset")
            backup_file = backup_path.name
        except Exception as e:
            print(f"Error generando copia de seguridad previa al reset: {e}")

    res = reset_database()
    if backup_file:
        res["backup_created"] = backup_file
    return res

@app.get("/api/database/backup")
def download_database_backup():
    """Genera y descarga una copia de seguridad íntegra del archivo SQLite de la base de datos."""
    path = backup_database_file("copia_seguridad_mercado")
    return FileResponse(
        path,
        media_type="application/octet-stream",
        filename=path.name,
        headers={"Content-Disposition": f"attachment; filename={path.name}"}
    )

@app.post("/api/portfolio/upload-csv")
async def upload_csv_transactions(file: UploadFile = File(...)):
    """Permite importar un archivo CSV de transacciones de brókers (soporta Tickers e ISINs)."""
    content = await file.read()
    decoded = content.decode("utf-8-sig")
    reader = csv.DictReader(io.StringIO(decoded))
    
    from app.services.isin_service import is_valid_isin, resolve_ticker_from_isin

    count = 0
    for row in reader:
        # Detectar columnas habituales
        raw_identifier = (row.get("Ticker") or row.get("ticker") or row.get("ISIN") or row.get("isin") or "").strip().upper()
        isin_val = ""
        name = row.get("Nombre") or row.get("name") or row.get("Name") or ""
        asset_type = "Activo Importado"

        if is_valid_isin(raw_identifier):
            isin_val = raw_identifier
            match_info = resolve_ticker_from_isin(raw_identifier)
            if match_info:
                ticker = match_info["ticker"]
                name = name or match_info.get("name", ticker)
                asset_type = match_info.get("asset_type", "ETF")
            else:
                ticker = raw_identifier
        else:
            ticker = raw_identifier
            isin_val = (row.get("ISIN") or row.get("isin") or "").strip().upper()

        date = row.get("Fecha") or row.get("date") or row.get("Date") or ""
        shares = float(row.get("Participaciones") or row.get("shares") or row.get("Cantidad") or 0)
        price = float(row.get("Precio") or row.get("price") or row.get("Precio Unitario") or 0)
        fees = float(row.get("Comisiones") or row.get("fees") or 0)
        broker = row.get("Bróker") or row.get("broker") or "Importación CSV"
        tx_type = row.get("Tipo") or row.get("transaction_type") or "BUY"
        
        if ticker and shares > 0 and price > 0 and date:
            # Asegurar activo con ticker e ISIN
            add_asset(ticker, name or ticker, asset_type, "General", isin=isin_val)
            record_transaction(ticker, tx_type, shares, price, date, fees, broker, "Importado vía CSV")
            count += 1
            
    return {"status": "success", "imported_records": count}

# ----------------- RUTAS DE MERCADO & NOTICIAS -----------------

@app.get("/api/markets/watchlist")
def get_watchlist():
    """Obtiene la lista de seguimiento con precios en vivo y variación."""
    assets = get_watched_assets()
    results = []
    for a in assets:
        quote = fetch_asset_quote(a["ticker"])
        results.append({**a, **quote})
    return results

@app.post("/api/markets/watchlist")
def add_to_watchlist(asset: AssetCreate):
    """Añade un nuevo activo a la lista de seguimiento."""
    return add_asset(asset.ticker, asset.name, asset.asset_type, asset.sector or "", asset.currency or "USD", isin=asset.isin or "")

@app.delete("/api/markets/watchlist/{ticker}")
def delete_from_watchlist(ticker: str):
    """Quita o elimina un activo de la lista de seguimiento."""
    return remove_asset_from_watchlist(ticker)

@app.get("/api/markets/search")
def search_markets(q: str):
    """Buscador externo de empresas, tickers e ISINs."""
    return search_ticker_candidates(q)

@app.get("/api/markets/resolve-isin/{isin}")
def get_ticker_by_isin(isin: str):
    """Resuelve el ticker y metadatos oficiales a partir de un código ISIN."""
    from app.services.isin_service import resolve_ticker_from_isin
    data = resolve_ticker_from_isin(isin)
    if not data:
        raise HTTPException(status_code=404, detail=f"No se pudo resolver ningún ticker para el ISIN {isin}")
    return data

@app.get("/api/markets/isin/{ticker}")
def get_isin_by_ticker(ticker: str):
    """Resuelve el código ISIN oficial de un activo a partir de su ticker."""
    from app.services.isin_service import resolve_isin_from_ticker
    isin = resolve_isin_from_ticker(ticker)
    if not isin:
        raise HTTPException(status_code=404, detail=f"No se encontró código ISIN para {ticker}")
    return {"ticker": ticker.upper(), "isin": isin}

@app.get("/api/markets/detail/{ticker}")
def get_market_detail(ticker: str):
    """Ficha didáctica y pedagógica del activo para principiantes."""
    return get_asset_educational_detail(ticker)

@app.get("/api/markets/history/{ticker}")
def get_history(ticker: str, period: str = "1y"):
    """Devuelve las velas y puntos históricos con detección de caídas."""
    data = fetch_and_cache_history(ticker, period)
    return {"ticker": ticker.upper(), "history": data}

@app.get("/api/markets/news")
def get_news(ticker: str, date: Optional[str] = None):
    """
    Busca noticias históricas asociadas al ticker y fecha específicos.
    Si no hay en caché, consulta y guarda.
    """
    # Primero intentar archivar las más recientes si está vacío
    news = get_archived_news(ticker, date)
    if not news and not date:
        news = fetch_and_archive_news(ticker)
    elif not news and date:
        # Fallback a las noticias del activo si la fecha no tiene coincidencias exactas
        news = get_archived_news(ticker)
    return {"ticker": ticker.upper(), "target_date": date, "news": news}

@app.post("/api/markets/news/refresh/{ticker}")
def refresh_news(ticker: str):
    """Fuerza la descarga de noticias frescas y su archivado en SQLite."""
    items = fetch_and_archive_news(ticker)
    return {"status": "success", "archived_count": len(items), "news": items}

# ----------------- RUTAS DE CONSEJOS -----------------

@app.get("/api/tips/random")
def tip_random():
    return get_random_tip()

@app.get("/api/tips/next")
def tip_next(current_id: int = 0):
    return get_next_tip(current_id)

@app.get("/api/tips/all")
def tips_all():
    return get_all_tips()

# ----------------- RUTAS DE GLOSARIO & VOCABULARIO -----------------

@app.get("/api/glossary/random")
def glossary_random():
    return get_random_term()

@app.get("/api/glossary/next")
def glossary_next(current_id: int = 0):
    return get_next_term(current_id)

@app.get("/api/glossary/all")
def glossary_all(search: Optional[str] = None):
    return get_all_terms(search)

# ----------------- EXPORTACIÓN DE ARCHIVOS -----------------

@app.get("/api/export/csv")
def download_csv():
    """Descarga el CSV con todas las operaciones."""
    path = export_portfolio_csv()
    return FileResponse(path, media_type="text/csv", filename=path.name)

@app.get("/api/export/json")
def download_json():
    """Descarga el snapshot completo en JSON."""
    path = export_market_json()
    return FileResponse(path, media_type="application/json", filename=path.name)

@app.get("/api/export/markdown")
def download_markdown():
    """Descarga el informe en Markdown listo para arrastrar a cualquier IA."""
    path = generate_ai_markdown_report()
    return FileResponse(path, media_type="text/markdown", filename=path.name)

# ----------------- RUTAS DE INTELIGENCIA ARTIFICIAL -----------------

@app.post("/api/ai/analyze")
async def analyze_portfolio(req: AIAnalysisRequest):
    """Ejecuta o prepara el análisis de IA."""
    result = await run_ai_analysis(req.question)
    return result

@app.get("/api/ai/reports")
def get_ai_history():
    return get_latest_ai_reports()
