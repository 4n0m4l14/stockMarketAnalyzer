import datetime
from typing import List, Dict, Any, Optional
import yfinance as yf
import requests
from app.database import get_connection
from app.services.isin_service import (
    resolve_isin_from_ticker,
    resolve_ticker_from_isin,
    is_valid_isin
)

def get_watched_assets() -> List[Dict[str, Any]]:
    """Devuelve la lista de activos en seguimiento."""
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM assets WHERE is_watchlist = 1 ORDER BY asset_type, ticker")
        return [dict(row) for row in cursor.fetchall()]

def add_asset(ticker: str, name: str, asset_type: str, sector: str = "", currency: str = "USD", isin: str = "") -> Dict[str, Any]:
    """Añade un nuevo activo al seguimiento persistiendo su ticker e ISIN."""
    ticker = ticker.strip().upper()
    if not isin or not is_valid_isin(isin):
        isin = resolve_isin_from_ticker(ticker) or ""
    else:
        isin = isin.strip().upper()

    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO assets (ticker, isin, name, asset_type, sector, currency, is_watchlist)
            VALUES (?, ?, ?, ?, ?, ?, 1)
            ON CONFLICT(ticker) DO UPDATE SET
                isin = CASE WHEN excluded.isin != '' THEN excluded.isin ELSE assets.isin END,
                name = CASE WHEN excluded.name != excluded.ticker THEN excluded.name ELSE assets.name END,
                asset_type = excluded.asset_type,
                sector = CASE WHEN excluded.sector != '' THEN excluded.sector ELSE assets.sector END,
                currency = excluded.currency,
                is_watchlist = 1
        """, (ticker, isin, name, asset_type, sector, currency))
        conn.commit()
    return {"ticker": ticker, "isin": isin, "name": name, "asset_type": asset_type, "sector": sector, "currency": currency}

def remove_asset_from_watchlist(ticker: str) -> Dict[str, Any]:
    """
    Quita un activo de la lista de seguimiento.
    Si el activo tiene compras registradas en la cartera, solo se oculta de la barra de seguimiento
    para preservar el historial financiero. Si no tiene compras, se borra.
    """
    ticker = ticker.strip().upper()
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) FROM portfolio_transactions WHERE ticker = ?", (ticker,))
        has_tx = cursor.fetchone()[0] > 0

        if has_tx:
            cursor.execute("UPDATE assets SET is_watchlist = 0 WHERE ticker = ?", (ticker,))
            msg = f"{ticker} ocultado de la lista de seguimiento (tus compras siguen seguras en la cartera)."
        else:
            cursor.execute("DELETE FROM assets WHERE ticker = ?", (ticker,))
            msg = f"{ticker} eliminado por completo del seguimiento."
        conn.commit()

    return {"status": "success", "ticker": ticker, "message": msg}

def search_ticker_candidates(query: str) -> List[Dict[str, Any]]:
    """
    Permite escribir el nombre de cualquier empresa o activo, ticker o código ISIN.
    Si se introduce un ISIN (ej. IE00BK5BQT80), resuelve inmediatamente el activo y su ticker bursátil oficial.
    """
    query = query.strip()
    if not query:
        return []

    candidates = []
    seen_tickers = set()

    # 1. Si la búsqueda coincide con un código ISIN
    if is_valid_isin(query):
        isin_match = resolve_ticker_from_isin(query)
        if isin_match:
            candidates.append({
                "ticker": isin_match["ticker"],
                "name": isin_match["name"],
                "asset_type": isin_match.get("asset_type", "ETF"),
                "exchange": "Bolsa Europea / Global",
                "isin": isin_match.get("isin", query),
                "is_isin_match": True
            })
            seen_tickers.add(isin_match["ticker"])

    try:
        url = "https://query2.finance.yahoo.com/v1/finance/search"
        headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}
        params = {"q": query, "quotesCount": 8, "newsCount": 0}
        resp = requests.get(url, params=params, headers=headers, timeout=5)
        
        if resp.status_code == 200:
            data = resp.json()
            quotes = data.get("quotes", [])

            type_translations = {
                "EQUITY": "Acción",
                "ETF": "ETF",
                "INDEX": "Índice",
                "MUTUALFUND": "Fondo",
                "CURRENCY": "Divisa",
                "CRYPTOCURRENCY": "Cripto"
            }

            for q in quotes:
                ticker = q.get("symbol")
                if not ticker or ticker in seen_tickers:
                    continue

                name = q.get("shortname") or q.get("longname") or ticker
                raw_type = q.get("quoteType", "EQUITY")
                asset_type = type_translations.get(raw_type, raw_type)
                exchange = q.get("exchange", "")
                isin = resolve_isin_from_ticker(ticker)

                candidates.append({
                    "ticker": ticker,
                    "name": name,
                    "asset_type": asset_type,
                    "exchange": exchange,
                    "isin": isin or ""
                })
                seen_tickers.add(ticker)

    except Exception as e:
        print(f"Error en buscador de tickers para '{query}': {e}")

    # Fallback local en tabla assets si no hay resultados remotos
    if not candidates:
        try:
            with get_connection() as conn:
                cursor = conn.cursor()
                cursor.execute("""
                    SELECT ticker, isin, name, asset_type FROM assets 
                    WHERE ticker LIKE ? OR name LIKE ? OR isin = ?
                    LIMIT 5
                """, (f"%{query}%", f"%{query}%", query.upper()))
                for r in cursor.fetchall():
                    if r["ticker"] not in seen_tickers:
                        candidates.append({
                            "ticker": r["ticker"],
                            "name": r["name"],
                            "asset_type": r["asset_type"],
                            "exchange": "Caché Local",
                            "isin": r["isin"] or ""
                        })
                        seen_tickers.add(r["ticker"])
        except Exception:
            pass

    return candidates

def get_asset_educational_detail(ticker: str) -> Dict[str, Any]:
    """
    Ficha didáctica exhaustiva pensada para novatos:
    Explica en lenguaje llano qué es la empresa/fondo y desglosa cada ratio financiero.
    """
    ticker = ticker.strip().upper()
    try:
        stock = yf.Ticker(ticker)
        info = stock.info or {}

        # Datos básicos
        name = info.get("longName") or info.get("shortName") or ticker
        summary = info.get("longBusinessSummary") or (
            f"Fondo o activo bursátil identificado con el ticker {ticker}. "
            "Es una opción utilizada habitualmente en estrategias de inversión pasiva o diversificación patrimonial."
        )
        sector = info.get("sector") or "Fondos Indexados / Multiactivo"
        industry = info.get("industry") or "Inversión Global Diversificada"
        country = info.get("country") or "Global"
        website = info.get("website") or ""

        # Métricas y Ratios Clave
        market_cap = info.get("marketCap")
        pe_ratio = info.get("trailingPE")
        dividend_yield = info.get("dividendYield")
        beta = info.get("beta")
        high_52 = info.get("fiftyTwoWeekHigh")
        low_52 = info.get("fiftyTwoWeekLow")
        cur_price = info.get("currentPrice") or info.get("regularMarketPrice") or 0.0
        currency = info.get("currency") or "EUR"

        # Explicaciones pedagógicas para principiantes
        educational_notes = []

        # 1. Explicación de Capitalización Bursátil
        if market_cap:
            cap_billions = market_cap / 1_000_000_000
            if cap_billions >= 200:
                cap_desc = f"Mega-Cap ({cap_billions:.1f} mil millones de {currency}): Es un coloso empresarial global, con máxima estabilidad financiera."
            elif cap_billions >= 10:
                cap_desc = f"Gran Capitalización ({cap_billions:.1f} mil millones de {currency}): Empresa grande y consolidada en su sector."
            else:
                cap_desc = f"Media / Pequeña Capitalización ({cap_billions:.1f} mil millones de {currency}): Puede crecer más rápido, pero tiene mayor volatilidad."
            educational_notes.append({"ratio": "Tamaño (Market Cap)", "value": f"{cap_billions:.1f} B {currency}", "explanation": cap_desc})

        # 2. Explicación del PER (Price to Earnings)
        if pe_ratio:
            if pe_ratio > 35:
                pe_desc = f"PER Alto ({pe_ratio:.1f}): Los inversores pagan mucho porque esperan que la empresa crezca con enorme fuerza en el futuro (típico en tecnología)."
            elif pe_ratio < 15:
                pe_desc = f"PER Bajo ({pe_ratio:.1f}): Podría estar barata ('value') o atravesar un momento de poco crecimiento económico."
            else:
                pe_desc = f"PER Moderado ({pe_ratio:.1f}): Valoración razonable alineada con la media histórica del mercado."
            educational_notes.append({"ratio": "PER (Valoración)", "value": f"{pe_ratio:.1f}x", "explanation": pe_desc})

        # 3. Explicación del Dividendo
        if dividend_yield is not None:
            div_pct = dividend_yield * 100 if dividend_yield < 1 else dividend_yield
            if div_pct > 0:
                div_desc = f"Paga dividendos del {div_pct:.2f}% anual: Te genera ingresos pasivos periódicos en tu cuenta además de la posible revalorización."
            else:
                div_desc = "No reparte dividendos en efectivo: Todo el beneficio se reinvierte en el negocio para seguir expandiéndose."
            educational_notes.append({"ratio": "Dividendo Anual", "value": f"{div_pct:.2f}%", "explanation": div_desc})

        # 4. Explicación de la Beta (Volatilidad)
        if beta is not None:
            if beta > 1.2:
                beta_desc = f"Beta de {beta:.2f} (Alta): Sube con más fuerza que el mercado cuando hay optimismo, pero cae más rápido cuando hay miedo."
            elif beta < 0.8:
                beta_desc = f"Beta de {beta:.2f} (Defensiva): Se mueve menos que el mercado general; amortigua mejor las caídas."
            else:
                beta_desc = f"Beta de {beta:.2f} (Neutro): Se mueve al unísono con el mercado."
            educational_notes.append({"ratio": "Beta (Volatilidad)", "value": f"{beta:.2f}", "explanation": beta_desc})

        # Resolución robusta de ISIN
        isin = resolve_isin_from_ticker(ticker) or ""

        if isin and is_valid_isin(isin):
            educational_notes.insert(0, {
                "ratio": "Código ISIN Universal",
                "value": isin,
                "explanation": f"Identificador internacional único de este activo ({isin}). Es el código oficial que verás en Trade Republic, MyInvestor o tu banco."
            })

        return {
            "ticker": ticker,
            "isin": isin,
            "name": name,
            "summary": summary,
            "sector": sector,
            "industry": industry,
            "country": country,
            "website": website,
            "current_price": round(cur_price, 2),
            "currency": currency,
            "fifty_two_week_high": round(high_52, 2) if high_52 else None,
            "fifty_two_week_low": round(low_52, 2) if low_52 else None,
            "educational_notes": educational_notes,
            "google_search_url": f"https://www.google.com/search?q={name.replace(' ', '+')}+bolsa+noticias",
            "yahoo_finance_url": f"https://finance.yahoo.com/quote/{ticker}"
        }

    except Exception as e:
        print(f"Error obteniendo ficha de {ticker}: {e}")
        fallback_isin = resolve_isin_from_ticker(ticker) or ""
        ed_notes = []
        if fallback_isin and is_valid_isin(fallback_isin):
            ed_notes.append({
                "ratio": "Código ISIN Universal",
                "value": fallback_isin,
                "explanation": f"Identificador internacional único de este activo ({fallback_isin}). Es el código oficial que verás en Trade Republic, MyInvestor o tu banco."
            })
        return {
            "ticker": ticker,
            "isin": fallback_isin,
            "name": ticker,
            "summary": "Información detallada en proceso de carga.",
            "sector": "General",
            "industry": "General",
            "country": "Internacional",
            "educational_notes": ed_notes,
            "google_search_url": f"https://www.google.com/search?q={ticker}+bolsa+inversion",
            "yahoo_finance_url": f"https://finance.yahoo.com/quote/{ticker}"
        }

def fetch_asset_quote(ticker: str) -> Dict[str, Any]:
    """Obtiene el precio actual y variación diaria de un activo."""
    try:
        stock = yf.Ticker(ticker)
        fast_info = stock.fast_info
        
        current_price = getattr(fast_info, 'last_price', None)
        prev_close = getattr(fast_info, 'previous_close', None)
        
        # Fallback si fast_info está vacío (auto_adjust=False para evitar sesgos de divisa en dividendos)
        if current_price is None:
            hist = stock.history(period="5d", auto_adjust=False)
            if not hist.empty:
                current_price = float(hist['Close'].iloc[-1])
                prev_close = float(hist['Close'].iloc[-2]) if len(hist) > 1 else current_price
            else:
                current_price = 0.0
                prev_close = 0.0
                
        change_abs = (current_price - prev_close) if prev_close else 0.0
        change_pct = ((change_abs / prev_close) * 100) if prev_close and prev_close > 0 else 0.0

        return {
            "ticker": ticker,
            "current_price": round(current_price, 2),
            "previous_close": round(prev_close, 2) if prev_close else 0.0,
            "change_abs": round(change_abs, 2),
            "change_pct": round(change_pct, 2),
            "currency": getattr(fast_info, 'currency', 'USD')
        }
    except Exception as e:
        print(f"Error al obtener cotización de {ticker}: {e}")
        return {
            "ticker": ticker,
            "current_price": 0.0,
            "previous_close": 0.0,
            "change_abs": 0.0,
            "change_pct": 0.0,
            "currency": "USD"
        }

def fetch_and_cache_history(ticker: str, period: str = "1y") -> List[Dict[str, Any]]:
    """
    Descarga el histórico de precios, lo guarda en SQLite y detecta caídas relevantes.
    Se utiliza auto_adjust=False para evitar el bug de divisas en empresas extranjeras
    que pagan dividendos en moneda distinta a la del mercado de cotización.
    """
    try:
        stock = yf.Ticker(ticker)
        df = stock.history(period=period, auto_adjust=False)
        if df.empty:
            return get_cached_history(ticker)

        records = []
        with get_connection() as conn:
            cursor = conn.cursor()
            prev_close = None
            
            for index, row in df.iterrows():
                date_str = index.strftime("%Y-%m-%d")
                close_price = float(row['Close'])
                open_price = float(row['Open'])
                high_price = float(row['High'])
                low_price = float(row['Low'])
                volume = int(row['Volume'])
                
                change_pct = 0.0
                if prev_close and prev_close > 0:
                    change_pct = round(((close_price - prev_close) / prev_close) * 100, 2)
                prev_close = close_price

                cursor.execute("""
                    INSERT OR REPLACE INTO price_history 
                    (ticker, date, open, high, low, close, volume, change_pct)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """, (ticker, date_str, open_price, high_price, low_price, close_price, volume, change_pct))
                
                records.append({
                    "date": date_str,
                    "open": round(open_price, 2),
                    "high": round(high_price, 2),
                    "low": round(low_price, 2),
                    "close": round(close_price, 2),
                    "volume": volume,
                    "change_pct": change_pct,
                    "is_drop_alert": change_pct <= -2.5  # Marcador para caídas notables
                })
            conn.commit()
        return records
    except Exception as e:
        print(f"Error descargando histórico para {ticker}: {e}")
        return get_cached_history(ticker)

def get_cached_history(ticker: str) -> List[Dict[str, Any]]:
    """Lee el histórico almacenado en SQLite."""
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT date, open, high, low, close, volume, change_pct
            FROM price_history
            WHERE ticker = ?
            ORDER BY date ASC
        """, (ticker,))
        rows = cursor.fetchall()
        return [
            {
                "date": row["date"],
                "open": round(row["open"], 2),
                "high": round(row["high"], 2),
                "low": round(row["low"], 2),
                "close": round(row["close"], 2),
                "volume": row["volume"],
                "change_pct": round(row["change_pct"], 2) if row["change_pct"] is not None else 0.0,
                "is_drop_alert": (row["change_pct"] or 0.0) <= -2.5
            }
            for row in rows
        ]

def get_portfolio_summary(mode: str = "real") -> Dict[str, Any]:
    """Calcula el estado actual de la cartera del usuario a partir de sus transacciones.
    mode puede ser:
    - 'real': Solo transacciones reales (is_simulated = 0)
    - 'simulated': Solo compras simuladas (is_simulated = 1)
    - 'all': Cartera combinada completa (reales + simuladas)
    """
    with get_connection() as conn:
        cursor = conn.cursor()

        # Conteos globales de transacciones
        cursor.execute("SELECT COUNT(*) FROM portfolio_transactions WHERE is_simulated = 0")
        real_count = cursor.fetchone()[0]
        cursor.execute("SELECT COUNT(*) FROM portfolio_transactions WHERE is_simulated = 1")
        simulated_count = cursor.fetchone()[0]

        query = """
            SELECT t.*, COALESCE(a.name, t.ticker) as name, COALESCE(a.asset_type, 'Activo') as asset_type, COALESCE(a.currency, 'EUR') as currency
            FROM portfolio_transactions t
            LEFT JOIN assets a ON t.ticker = a.ticker
        """
        if mode == "real":
            query += " WHERE t.is_simulated = 0"
        elif mode == "simulated":
            query += " WHERE t.is_simulated = 1"
        # mode == 'all' incluye todas

        query += " ORDER BY t.date DESC, t.id DESC"
        cursor.execute(query)
        transactions = [dict(row) for row in cursor.fetchall()]

    # Agrupar por ticker
    holdings_dict = {}
    total_invested = 0.0
    total_fees = 0.0

    for tx in transactions:
        ticker = tx["ticker"]
        if ticker not in holdings_dict:
            holdings_dict[ticker] = {
                "ticker": ticker,
                "name": tx["name"],
                "asset_type": tx["asset_type"],
                "shares": 0.0,
                "total_cost": 0.0,
                "currency": tx["currency"]
            }

        shares = tx["shares"]
        price = tx["price"]
        fees = tx["fees"]
        total_fees += fees

        if tx["transaction_type"] == "BUY":
            holdings_dict[ticker]["shares"] += shares
            cost = (shares * price) + fees
            holdings_dict[ticker]["total_cost"] += cost
            total_invested += cost
        elif tx["transaction_type"] == "SELL":
            holdings_dict[ticker]["shares"] -= shares
            # Ajustar coste promedio
            if holdings_dict[ticker]["shares"] <= 0:
                holdings_dict[ticker]["shares"] = 0.0
                holdings_dict[ticker]["total_cost"] = 0.0

    holdings = []
    total_current_value = 0.0

    # Obtener precios actuales
    for ticker, h in holdings_dict.items():
        if h["shares"] > 0:
            quote = fetch_asset_quote(ticker)
            cur_price = quote["current_price"]
            market_val = h["shares"] * cur_price
            total_current_value += market_val
            
            avg_price = (h["total_cost"] / h["shares"]) if h["shares"] > 0 else 0.0
            profit_loss = market_val - h["total_cost"]
            profit_loss_pct = ((profit_loss / h["total_cost"]) * 100) if h["total_cost"] > 0 else 0.0

            holdings.append({
                "ticker": ticker,
                "name": h["name"],
                "asset_type": h["asset_type"],
                "shares": round(h["shares"], 4),
                "avg_price": round(avg_price, 2),
                "current_price": cur_price,
                "total_cost": round(h["total_cost"], 2),
                "current_value": round(market_val, 2),
                "profit_loss": round(profit_loss, 2),
                "profit_loss_pct": round(profit_loss_pct, 2),
                "change_today_pct": quote["change_pct"]
            })

    # Calcular pesos / asset allocation
    for h in holdings:
        h["allocation_pct"] = round((h["current_value"] / total_current_value) * 100, 2) if total_current_value > 0 else 0.0

    total_profit_loss = total_current_value - total_invested
    total_profit_loss_pct = ((total_profit_loss / total_invested) * 100) if total_invested > 0 else 0.0

    return {
        "mode": mode,
        "total_invested": round(total_invested, 2),
        "total_current_value": round(total_current_value, 2),
        "total_profit_loss": round(total_profit_loss, 2),
        "total_profit_loss_pct": round(total_profit_loss_pct, 2),
        "total_fees": round(total_fees, 2),
        "holdings": holdings,
        "transactions_count": len(transactions),
        "real_count": real_count,
        "simulated_count": simulated_count
    }

def record_transaction(
    ticker: str,
    transaction_type: str,
    shares: float,
    price: float,
    date: str,
    fees: float = 0.0,
    broker: str = "Trade Republic",
    notes: str = "",
    is_simulated: int = 0
) -> int:
    """Registra una compra/venta/dividendo en la base de datos."""
    ticker = ticker.strip().upper()
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO portfolio_transactions (ticker, transaction_type, shares, price, fees, date, broker, notes, is_simulated)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (ticker, transaction_type.upper(), shares, price, fees, date, broker, notes, 1 if is_simulated else 0))
        conn.commit()
        return cursor.lastrowid

def simulate_purchase_impact(
    ticker: str,
    shares: Optional[float] = None,
    amount: Optional[float] = None,
    price: Optional[float] = None,
    fees: float = 0.0
) -> Dict[str, Any]:
    """
    Calcula el impacto cuantitativo y pedagógico de una compra simulada en la cartera actual:
    - Nuevo precio medio ponderado (DCA)
    - Nuevo peso en la cartera (% diversificación)
    - Matriz de escenarios futuros (-30%, -10%, +10%, +25%, +50%)
    - Proyecciones de interés compuesto a 3, 5, 10 y 20 años
    """
    ticker = ticker.strip().upper()
    quote = fetch_asset_quote(ticker)
    market_price = quote.get("current_price") or 100.0

    exec_price = float(price) if price and price > 0 else market_price

    if shares is not None and float(shares) > 0:
        sim_shares = float(shares)
        sim_cost = (sim_shares * exec_price) + fees
    elif amount is not None and float(amount) > 0:
        sim_cost = float(amount)
        net_amount = max(sim_cost - fees, 0)
        sim_shares = round(net_amount / exec_price, 4) if exec_price > 0 else 0.0
    else:
        sim_shares = 1.0
        sim_cost = exec_price + fees

    # Obtener estado actual de la cartera real
    current_portfolio = get_portfolio_summary(mode="real")
    current_holding = next((h for h in current_portfolio["holdings"] if h["ticker"] == ticker), None)

    current_shares = current_holding["shares"] if current_holding else 0.0
    current_avg_price = current_holding["avg_price"] if current_holding else 0.0
    current_invested = current_holding["total_cost"] if current_holding else 0.0

    new_shares = round(current_shares + sim_shares, 4)
    new_invested = round(current_invested + sim_cost, 2)
    new_avg_price = round(new_invested / new_shares, 2) if new_shares > 0 else 0.0

    avg_price_diff = round(new_avg_price - current_avg_price, 2) if current_shares > 0 else 0.0
    avg_price_diff_pct = round(((new_avg_price - current_avg_price) / current_avg_price) * 100, 2) if current_avg_price > 0 else 0.0

    new_total_portfolio_val = round(current_portfolio["total_current_value"] + (sim_shares * market_price), 2)
    new_holding_val = round(new_shares * market_price, 2)
    new_allocation_pct = round((new_holding_val / new_total_portfolio_val) * 100, 2) if new_total_portfolio_val > 0 else 100.0
    current_allocation_pct = current_holding["allocation_pct"] if current_holding else 0.0

    # Escenarios de sensibilidad de precios
    scenarios = []
    for pct in [-30, -20, -10, 0, 10, 25, 50, 100]:
        future_unit_price = round(market_price * (1 + pct / 100), 2)
        future_position_val = round(new_shares * future_unit_price, 2)
        future_pl = round(future_position_val - new_invested, 2)
        future_pl_pct = round((future_pl / new_invested) * 100, 2) if new_invested > 0 else 0.0
        scenarios.append({
            "variation_pct": pct,
            "target_price": future_unit_price,
            "position_value": future_position_val,
            "profit_loss": future_pl,
            "profit_loss_pct": future_pl_pct
        })

    # Proyecciones a largo plazo (interés compuesto histórico al 7% anual)
    annual_rate = 0.07
    compounds = []
    for years in [3, 5, 10, 15, 20]:
        projected_val = round(sim_cost * ((1 + annual_rate) ** years), 2)
        estimated_profit = round(projected_val - sim_cost, 2)
        compounds.append({
            "years": years,
            "projected_value": projected_val,
            "estimated_profit": estimated_profit,
            "multiple": round(projected_val / sim_cost, 2) if sim_cost > 0 else 1.0
        })

    return {
        "ticker": ticker,
        "name": quote.get("name", ticker),
        "market_price": market_price,
        "exec_price": exec_price,
        "sim_shares": sim_shares,
        "sim_cost": round(sim_cost, 2),
        "fees": fees,
        "already_owned": current_holding is not None,
        "current_shares": current_shares,
        "current_avg_price": current_avg_price,
        "current_invested": current_invested,
        "new_shares": new_shares,
        "new_invested": new_invested,
        "new_avg_price": new_avg_price,
        "avg_price_diff": avg_price_diff,
        "avg_price_diff_pct": avg_price_diff_pct,
        "current_allocation_pct": current_allocation_pct,
        "new_allocation_pct": new_allocation_pct,
        "scenarios": scenarios,
        "compounds": compounds
    }
