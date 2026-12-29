import datetime
from typing import List, Dict, Any, Optional
import yfinance as yf
from app.database import get_connection

def fetch_and_archive_news(ticker: str) -> List[Dict[str, Any]]:
    """Descarga noticias recientes de un ticker y las almacena en la base de datos local."""
    ticker = ticker.strip().upper()
    try:
        stock = yf.Ticker(ticker)
        raw_news = stock.news or []
        archived_items = []

        with get_connection() as conn:
            cursor = conn.cursor()
            for item in raw_news:
                # yfinance devuelve las noticias con estructuras que a veces varían ('content' vs directo)
                content = item.get("content", item)
                title = content.get("title") or item.get("title", "")
                if not title:
                    continue

                publisher = (
                    content.get("provider", {}).get("displayName")
                    or item.get("publisher")
                    or "Finanzas"
                )
                
                # Enlace
                click_url = content.get("canonicalUrl", {}).get("url") or item.get("link") or ""
                
                # Fecha
                pub_time = content.get("pubDate") or item.get("providerPublishTime")
                if isinstance(pub_time, (int, float)):
                    dt = datetime.datetime.fromtimestamp(pub_time, datetime.timezone.utc)
                    pub_date = dt.strftime("%Y-%m-%d")
                elif isinstance(pub_time, str):
                    pub_date = pub_time[:10]
                else:
                    pub_date = datetime.date.today().strftime("%Y-%m-%d")

                summary = content.get("summary") or item.get("summary") or title

                # Guardar en SQLite ignorando duplicados
                cursor.execute("""
                    INSERT OR IGNORE INTO news_archive (ticker, title, publisher, link, published_date, summary)
                    VALUES (?, ?, ?, ?, ?, ?)
                """, (ticker, title, publisher, click_url, pub_date, summary))

                archived_items.append({
                    "ticker": ticker,
                    "title": title,
                    "publisher": publisher,
                    "link": click_url,
                    "published_date": pub_date,
                    "summary": summary
                })
            conn.commit()

        # Si yfinance trajo noticias, devolverlas; si no, consultar la base de datos
        return get_archived_news(ticker)

    except Exception as e:
        print(f"Error consultando noticias para {ticker}: {e}")
        return get_archived_news(ticker)

def get_archived_news(ticker: str, target_date: Optional[str] = None, days_window: int = 3) -> List[Dict[str, Any]]:
    """
    Busca noticias archivadas para un ticker.
    Si se proporciona target_date (YYYY-MM-DD), busca noticias en una ventana de +/- days_window días.
    """
    ticker = ticker.strip().upper()
    with get_connection() as conn:
        cursor = conn.cursor()

        if target_date:
            try:
                base_dt = datetime.datetime.strptime(target_date, "%Y-%m-%d").date()
                start_dt = (base_dt - datetime.timedelta(days=days_window)).strftime("%Y-%m-%d")
                end_dt = (base_dt + datetime.timedelta(days=days_window)).strftime("%Y-%m-%d")
                
                cursor.execute("""
                    SELECT * FROM news_archive
                    WHERE ticker = ? AND published_date BETWEEN ? AND ?
                    ORDER BY published_date DESC, id DESC
                """, (ticker, start_dt, end_dt))
            except ValueError:
                cursor.execute("""
                    SELECT * FROM news_archive
                    WHERE ticker = ?
                    ORDER BY published_date DESC, id DESC
                    LIMIT 20
                """, (ticker,))
        else:
            cursor.execute("""
                SELECT * FROM news_archive
                WHERE ticker = ?
                ORDER BY published_date DESC, id DESC
                LIMIT 20
            """, (ticker,))

        rows = cursor.fetchall()
        return [dict(r) for r in rows]
