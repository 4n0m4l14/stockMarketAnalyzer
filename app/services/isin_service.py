import re
from typing import Optional, Dict, Any, List
import requests
import yfinance as yf
from app.database import get_connection

# Algoritmo de validación checksum ISO 6166 para códigos ISIN
def is_valid_isin(isin: Optional[str]) -> bool:
    """
    Verifica si una cadena es un código ISIN formalmente válido (ISO 6166):
    - 12 caracteres alfanuméricos en mayúsculas
    - 2 primeros caracteres: código de país ISO 3166-1 (o XS para internacionales)
    - 9 caracteres alfanuméricos: identificador nacional
    - 1 dígito de control (Luhn mod 10 con duplicación de dígitos alternos)
    """
    if not isin or not isinstance(isin, str):
        return False
    isin = isin.strip().upper()
    if isin == "-" or len(isin) != 12:
        return False
    if not re.match(r"^[A-Z]{2}[A-Z0-9]{9}[0-9]$", isin):
        return False

    converted = ""
    for char in isin:
        if char.isdigit():
            converted += char
        elif char.isalpha():
            converted += str(ord(char) - ord("A") + 10)
        else:
            return False

    digits = [int(d) for d in converted]
    for i in range(len(digits) - 2, -1, -2):
        d = digits[i] * 2
        digits[i] = d - 9 if d > 9 else d

    return sum(digits) % 10 == 0

# Diccionario maestro curado de activos populares (ETFs de acumulación/distribución globales y acciones líderes)
# Muy enfocado en brókers europeos como Trade Republic, MyInvestor, Scalable Capital y DeGiro
CURATED_TICKER_TO_ISIN: Dict[str, str] = {
    # ETFs Mundiales y Grandes Índices
    "VWCE.DE": "IE00BK5BQT80",  # Vanguard FTSE All-World UCITS ETF (Acc)
    "VWCE": "IE00BK5BQT80",
    "VWRA.L": "IE00BK5BQT80",
    "VWRL.AS": "IE00B3RBWM25",  # Vanguard FTSE All-World UCITS ETF (Dist)
    "VWRL.DE": "IE00B3RBWM25",
    "VWRL": "IE00B3RBWM25",
    "IWDA.AS": "IE00B4L5Y983",  # iShares Core MSCI World UCITS ETF (Acc)
    "EUNL.DE": "IE00B4L5Y983",
    "IWDA": "IE00B4L5Y983",
    "SXR8.DE": "IE00B5BMR087",  # iShares Core S&P 500 UCITS ETF (Acc)
    "CSPX.AS": "IE00B5BMR087",
    "CSPX.L": "IE00B5BMR087",
    "SXR8": "IE00B5BMR087",
    "VUAA.DE": "IE00BFMXXD54",  # Vanguard S&P 500 UCITS ETF (Acc)
    "VUAA.L": "IE00BFMXXD54",
    "VUAA": "IE00BFMXXD54",
    "VUSA.AS": "IE00B3XXRP09",  # Vanguard S&P 500 UCITS ETF (Dist)
    "VUSA.DE": "IE00B3XXRP09",
    "VUSA": "IE00B3XXRP09",
    "QDVE.DE": "IE00B3WJKG14",  # iShares S&P 500 Information Technology
    "QDVE": "IE00B3WJKG14",
    "IS3N.DE": "IE00BKM4GZ66",  # iShares Core MSCI EM IMI (Mercados Emergentes)
    "EMIM.AS": "IE00BKM4GZ66",
    "IS3N": "IE00BKM4GZ66",
    "SXRV.DE": "IE00B53SZB19",  # iShares NASDAQ 100 UCITS ETF
    "SXRV": "IE00B53SZB19",
    "DBX0AN.DE": "LU0290358497", # Xtrackers EUR Overnight Rate Swap (Monetario Trade Republic)
    "XEON.DE": "LU0290358497",
    "XEON": "LU0290358497",
    "CSX5.DE": "IE0008471009",  # iShares Core EURO STOXX 50
    "MEUD.PA": "LU0908500753",  # Amundi Stoxx Europe 600
    "XDWD.DE": "IE00BJ0KDQ92",  # Xtrackers MSCI World
    "SXR2.DE": "IE00B4X9L533",  # iShares MSCI Europe
    "SPY": "US78462F1030",      # SPDR S&P 500 ETF Trust
    "QQQ": "US46090E1038",      # Invesco QQQ Trust (Nasdaq 100)
    "VTI": "US9229087690",      # Vanguard Total Stock Market ETF
    "VT": "US9220427424",       # Vanguard Total World Stock ETF

    # Gigantes Tecnológicos y EE.UU.
    "AAPL": "US0378331005",     # Apple Inc.
    "MSFT": "US5949181045",     # Microsoft Corp.
    "NVDA": "US67066G1040",     # NVIDIA Corp.
    "AMZN": "US0231351067",     # Amazon.com Inc.
    "GOOGL": "US02079K3059",    # Alphabet Inc. Class A
    "GOOG": "US02079K1079",     # Alphabet Inc. Class C
    "META": "US30303M1027",     # Meta Platforms Inc.
    "TSLA": "US88160R1014",     # Tesla Inc.
    "BRK-B": "US0846707026",    # Berkshire Hathaway Class B
    "BRK.B": "US0846707026",
    "JNJ": "US4781601046",      # Johnson & Johnson
    "V": "US92826C8394",        # Visa Inc.
    "JPM": "US46625H1005",      # JPMorgan Chase
    "WMT": "US9311421039",      # Walmart
    "PG": "US7427181091",       # Procter & Gamble
    "KO": "US1912161007",       # Coca-Cola Co.
    "PEP": "US7134481081",      # PepsiCo Inc.
    "MCD": "US5801351017",      # McDonald's Corp.
    "DIS": "US2546871060",      # Walt Disney Co.
    "NFLX": "US64110L1061",     # Netflix Inc.

    # IBEX 35 y Empresas Españolas Principales
    "SAN.MC": "ES0113900J37",   # Banco Santander
    "SAN": "ES0113900J37",
    "ITX.MC": "ES0148396007",   # Inditex
    "ITX": "ES0148396007",
    "BBVA.MC": "ES0113211835",  # BBVA
    "BBVA": "ES0113211835",
    "IBE.MC": "ES0144580Y14",   # Iberdrola
    "IBE": "ES0144580Y14",
    "TEF.MC": "ES0178430E18",   # Telefónica
    "TEF": "ES0178430E18",
    "REP.MC": "ES0173516115",   # Repsol
    "REP": "ES0173516115",
    "CABK.MC": "ES0140609019",  # CaixaBank
    "AMS.MC": "ES0109067019",   # Amadeus IT Group
    "FER.MC": "NL0015001FS8",   # Ferrovial (Domiciliada en Países Bajos)
    "GRF.MC": "ES0171996087",   # Grifols

    # Grandes Europeas
    "ASML.AS": "NL0010273215",  # ASML Holding
    "SAP.DE": "DE0007164600",   # SAP SE
    "AIR.PA": "NL0000235190",   # Airbus SE
    "MC.PA": "FR0000121014",    # LVMH Moët Hennessy
    "OR.PA": "FR0000120321",    # L'Oréal
    "NESN.SW": "CH0038863350",  # Nestlé
    "ROG.SW": "CH0012032048",   # Roche
    "NOVN.SW": "CH0012005267",  # Novartis
    "NOVO-B.CO": "DK0062498333" # Novo Nordisk
}

# Mapa inverso ISIN -> Ticker preferido (con nombre amigable y tipo de activo)
CURATED_ISIN_TO_TICKER: Dict[str, Dict[str, str]] = {
    "IE00BK5BQT80": {
        "ticker": "VWCE.DE",
        "name": "Vanguard FTSE All-World UCITS ETF USD (Acc)",
        "asset_type": "ETF",
        "sector": "Global / Todo el Mundo",
        "currency": "EUR"
    },
    "IE00B3RBWM25": {
        "ticker": "VWRL.AS",
        "name": "Vanguard FTSE All-World UCITS ETF USD (Dist)",
        "asset_type": "ETF",
        "sector": "Global / Todo el Mundo",
        "currency": "EUR"
    },
    "IE00B4L5Y983": {
        "ticker": "IWDA.AS",
        "name": "iShares Core MSCI World UCITS ETF (Acc)",
        "asset_type": "ETF",
        "sector": "Global Países Desarrollados",
        "currency": "EUR"
    },
    "IE00B5BMR087": {
        "ticker": "SXR8.DE",
        "name": "iShares Core S&P 500 UCITS ETF (Acc)",
        "asset_type": "ETF",
        "sector": "EE.UU. 500 Grandes",
        "currency": "EUR"
    },
    "IE00BFMXXD54": {
        "ticker": "VUAA.DE",
        "name": "Vanguard S&P 500 UCITS ETF (Acc)",
        "asset_type": "ETF",
        "sector": "EE.UU. S&P 500",
        "currency": "EUR"
    },
    "IE00B3XXRP09": {
        "ticker": "VUSA.AS",
        "name": "Vanguard S&P 500 UCITS ETF (Dist)",
        "asset_type": "ETF",
        "sector": "EE.UU. S&P 500",
        "currency": "EUR"
    },
    "IE00B3WJKG14": {
        "ticker": "QDVE.DE",
        "name": "iShares S&P 500 Information Technology",
        "asset_type": "ETF",
        "sector": "Tecnología S&P 500",
        "currency": "EUR"
    },
    "IE00BKM4GZ66": {
        "ticker": "IS3N.DE",
        "name": "iShares Core MSCI Emerging Markets IMI",
        "asset_type": "ETF",
        "sector": "Mercados Emergentes Globales",
        "currency": "EUR"
    },
    "IE00B53SZB19": {
        "ticker": "SXRV.DE",
        "name": "iShares NASDAQ 100 UCITS ETF",
        "asset_type": "ETF",
        "sector": "Tecnología / Nasdaq 100",
        "currency": "EUR"
    },
    "LU0290358497": {
        "ticker": "XEON.DE",
        "name": "Xtrackers EUR Overnight Rate Swap UCITS ETF",
        "asset_type": "ETF",
        "sector": "Monetario / Tipos BCE (€STR)",
        "currency": "EUR"
    },
    "IE0008471009": {
        "ticker": "CSX5.DE",
        "name": "iShares Core EURO STOXX 50",
        "asset_type": "ETF",
        "sector": "Europa 50 Grandes",
        "currency": "EUR"
    },
    "LU0908500753": {
        "ticker": "MEUD.PA",
        "name": "Amundi Stoxx Europe 600",
        "asset_type": "ETF",
        "sector": "Europa 600",
        "currency": "EUR"
    },
    "IE00BJ0KDQ92": {
        "ticker": "XDWD.DE",
        "name": "Xtrackers MSCI World UCITS ETF",
        "asset_type": "ETF",
        "sector": "Global Países Desarrollados",
        "currency": "EUR"
    },
    "IE00B4X9L533": {
        "ticker": "SXR2.DE",
        "name": "iShares MSCI Europe UCITS ETF",
        "asset_type": "ETF",
        "sector": "Europa",
        "currency": "EUR"
    },
    "US78462F1030": {
        "ticker": "SPY",
        "name": "SPDR S&P 500 ETF Trust",
        "asset_type": "ETF",
        "sector": "EE.UU. Gran Capitalización",
        "currency": "USD"
    },
    "US46090E1038": {
        "ticker": "QQQ",
        "name": "Invesco QQQ Trust (Nasdaq 100)",
        "asset_type": "ETF",
        "sector": "Tecnología / Crecimiento",
        "currency": "USD"
    },
    "US0378331005": {
        "ticker": "AAPL",
        "name": "Apple Inc.",
        "asset_type": "Acción",
        "sector": "Tecnología",
        "currency": "USD"
    },
    "US5949181045": {
        "ticker": "MSFT",
        "name": "Microsoft Corporation",
        "asset_type": "Acción",
        "sector": "Software / Nube",
        "currency": "USD"
    },
    "US67066G1040": {
        "ticker": "NVDA",
        "name": "NVIDIA Corporation",
        "asset_type": "Acción",
        "sector": "Semiconductores / IA",
        "currency": "USD"
    },
    "US0231351067": {
        "ticker": "AMZN",
        "name": "Amazon.com Inc.",
        "asset_type": "Acción",
        "sector": "Comercio Electrónico / Nube",
        "currency": "USD"
    },
    "US02079K3059": {
        "ticker": "GOOGL",
        "name": "Alphabet Inc. (Google)",
        "asset_type": "Acción",
        "sector": "Internet / Publicidad",
        "currency": "USD"
    },
    "US30303M1027": {
        "ticker": "META",
        "name": "Meta Platforms Inc. (Facebook)",
        "asset_type": "Acción",
        "sector": "Redes Sociales / IA",
        "currency": "USD"
    },
    "US88160R1014": {
        "ticker": "TSLA",
        "name": "Tesla Inc.",
        "asset_type": "Acción",
        "sector": "Vehículos Eléctricos / Energía",
        "currency": "USD"
    },
    "ES0113900J37": {
        "ticker": "SAN.MC",
        "name": "Banco Santander",
        "asset_type": "Acción",
        "sector": "Banca / España",
        "currency": "EUR"
    },
    "ES0148396007": {
        "ticker": "ITX.MC",
        "name": "Inditex",
        "asset_type": "Acción",
        "sector": "Consumo / Moda",
        "currency": "EUR"
    },
    "ES0113211835": {
        "ticker": "BBVA.MC",
        "name": "BBVA",
        "asset_type": "Acción",
        "sector": "Banca / España",
        "currency": "EUR"
    },
    "ES0144580Y14": {
        "ticker": "IBE.MC",
        "name": "Iberdrola",
        "asset_type": "Acción",
        "sector": "Energía / Renovables",
        "currency": "EUR"
    },
    "ES0178430E18": {
        "ticker": "TEF.MC",
        "name": "Telefónica",
        "asset_type": "Acción",
        "sector": "Telecomunicaciones",
        "currency": "EUR"
    },
    "ES0173516115": {
        "ticker": "REP.MC",
        "name": "Repsol",
        "asset_type": "Acción",
        "sector": "Energía / Petróleo",
        "currency": "EUR"
    },
    "ES0140609019": {
        "ticker": "CABK.MC",
        "name": "CaixaBank",
        "asset_type": "Acción",
        "sector": "Banca / España",
        "currency": "EUR"
    },
    "NL0010273215": {
        "ticker": "ASML.AS",
        "name": "ASML Holding",
        "asset_type": "Acción",
        "sector": "Semiconductores",
        "currency": "EUR"
    },
    "DE0007164600": {
        "ticker": "SAP.DE",
        "name": "SAP SE",
        "asset_type": "Acción",
        "sector": "Software Empresarial",
        "currency": "EUR"
    }
}

# Tabla de mapeo de sufijos de Bloomberg OpenFIGI a sufijos Yahoo Finance
OPENFIGI_EXCHANGE_MAP = {
    "GR": ".DE",   # Frankfurt / Xetra
    "GY": ".DE",   # Xetra
    "GF": ".DE",   # Frankfurt
    "NA": ".AS",   # Euronext Amsterdam
    "SM": ".MC",   # Madrid
    "SQ": ".MC",   # Madrid
    "LN": ".L",    # London
    "PA": ".PA",   # Euronext Paris
    "FP": ".PA",   # Euronext Paris
    "IM": ".MI",   # Borsa Italiana (Milán)
    "MI": ".MI",   # Borsa Italiana
    "SW": ".SW",   # SIX Swiss Exchange
    "US": "",      # US exchanges (NYSE, NASDAQ)
    "UN": "",      # NYSE
    "UQ": "",      # NASDAQ
    "UW": "",      # NASDAQ
}

def resolve_isin_from_ticker(ticker: str) -> Optional[str]:
    """
    Resuelve el código ISIN oficial para un ticker dado utilizando múltiples capas:
    1. Si el argumento ya es un ISIN válido, lo devuelve directamente.
    2. Consulta en la base de datos local SQLite (tabla assets).
    3. Diccionario maestro curado de tickers conocidos (con y sin sufijo bursátil).
    4. Consulta dinámica a Yahoo Finance v7 quote endpoint con useLogoDevLogo=true
       (Yahoo almacena el ISIN exacto en los metadatos de logo de cada activo).
    5. Fallback a stock.isin de yfinance si es un código válido (no '-').
    6. Guarda en caché SQLite si se obtiene un resultado válido.
    """
    if not ticker:
        return None

    ticker = ticker.strip().upper()

    # 1. ¿Es ya un ISIN?
    if is_valid_isin(ticker):
        return ticker

    # 2. Consultar SQLite local
    try:
        with get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT isin FROM assets WHERE ticker = ? AND isin IS NOT NULL AND isin != ''", (ticker,))
            row = cursor.fetchone()
            if row and row["isin"] and is_valid_isin(row["isin"]):
                return row["isin"]
    except Exception as e:
        print(f"Error consultando ISIN en BD para {ticker}: {e}")

    # 3. Diccionario maestro curado
    if ticker in CURATED_TICKER_TO_ISIN:
        isin = CURATED_TICKER_TO_ISIN[ticker]
        _cache_isin_to_db(ticker, isin)
        return isin

    # Comprobar versión base sin sufijo (ej: 'VWCE' para 'VWCE.DE' o viceversa)
    ticker_base = ticker.split(".")[0]
    if ticker_base in CURATED_TICKER_TO_ISIN:
        isin = CURATED_TICKER_TO_ISIN[ticker_base]
        _cache_isin_to_db(ticker, isin)
        return isin

    # 4. Consulta a Yahoo Finance v7 quote endpoint con useLogoDevLogo=true
    try:
        t = yf.Ticker(ticker)
        res = t._data.get(
            "https://query2.finance.yahoo.com/v7/finance/quote",
            params={"symbols": ticker, "fields": "logoUrl,companyLogoUrl", "useLogoDevLogo": "true"}
        )
        if res.status_code == 200:
            data = res.json()
            quotes = data.get("quoteResponse", {}).get("result", [])
            for q in quotes:
                logo = q.get("logoUrl") or q.get("companyLogoUrl") or ""
                m = re.search(r"logos/([A-Z]{2}[A-Z0-9]{9}[0-9])/", logo)
                if m:
                    extracted_isin = m.group(1)
                    if is_valid_isin(extracted_isin):
                        _cache_isin_to_db(ticker, extracted_isin)
                        return extracted_isin
    except Exception as e:
        print(f"Aviso: Consulta a Yahoo v7 quote para ISIN de {ticker} no disponible: {e}")

    # 5. Fallback a stock.isin de yfinance (validando que sea un ISIN real y no '-')
    try:
        t = yf.Ticker(ticker)
        candidate = getattr(t, "isin", None)
        if candidate and candidate != "-" and is_valid_isin(candidate):
            _cache_isin_to_db(ticker, candidate)
            return candidate
    except Exception:
        pass

    return None

def resolve_ticker_from_isin(isin: str) -> Optional[Dict[str, Any]]:
    """
    Resuelve el Ticker y datos básicos a partir de un código ISIN:
    1. Si está en BD local SQLite, lo devuelve.
    2. Si está en el mapa maestro curado, lo devuelve.
    3. Consulta OpenFIGI mapping API (ID_ISIN -> Ticker + Bolsa).
    4. Consulta el buscador de Yahoo Finance (q=ISIN).
    """
    if not isin or not is_valid_isin(isin):
        return None

    isin = isin.strip().upper()

    # 1. BD Local SQLite
    try:
        with get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM assets WHERE isin = ?", (isin,))
            row = cursor.fetchone()
            if row:
                return {
                    "ticker": row["ticker"],
                    "name": row["name"],
                    "asset_type": row["asset_type"],
                    "sector": row["sector"] or "",
                    "currency": row["currency"] or "EUR",
                    "isin": isin
                }
    except Exception as e:
        print(f"Error consultando BD por ISIN {isin}: {e}")

    # 2. Mapa maestro curado
    if isin in CURATED_ISIN_TO_TICKER:
        info = CURATED_ISIN_TO_TICKER[isin]
        return {
            "ticker": info["ticker"],
            "name": info["name"],
            "asset_type": info["asset_type"],
            "sector": info.get("sector", "General"),
            "currency": info.get("currency", "EUR"),
            "isin": isin
        }

    # 3. Consulta a OpenFIGI API
    try:
        url = "https://api.openfigi.com/v3/mapping"
        payload = [{"idType": "ID_ISIN", "idValue": isin}]
        resp = requests.post(url, json=payload, headers={"Content-Type": "application/json"}, timeout=5)
        if resp.status_code == 200:
            data = resp.json()
            if data and "data" in data[0] and len(data[0]["data"]) > 0:
                entries = data[0]["data"]
                # Preferir bolsa alemana o europea si existe
                chosen_entry = None
                for e in entries:
                    exch = e.get("exchCode", "")
                    if exch in ["GR", "GY", "NA", "SM", "SQ"]:
                        chosen_entry = e
                        break
                if not chosen_entry:
                    chosen_entry = entries[0]

                raw_ticker = chosen_entry.get("ticker", "")
                exch = chosen_entry.get("exchCode", "")
                suffix = OPENFIGI_EXCHANGE_MAP.get(exch, "")
                mapped_ticker = f"{raw_ticker}{suffix}" if raw_ticker else ""
                name = chosen_entry.get("name", mapped_ticker)
                sec_type = chosen_entry.get("securityType", "Acción")
                asset_type = "ETF" if "ETP" in sec_type.upper() or "FUND" in sec_type.upper() else "Acción"

                if mapped_ticker:
                    return {
                        "ticker": mapped_ticker,
                        "name": name,
                        "asset_type": asset_type,
                        "sector": "Inversión Internacional",
                        "currency": "EUR" if suffix in [".DE", ".AS", ".MC", ".PA", ".MI"] else "USD",
                        "isin": isin
                    }
    except Exception as e:
        print(f"Aviso: OpenFIGI no resolvió ISIN {isin}: {e}")

    # 4. Buscador de Yahoo Finance
    try:
        url = "https://query2.finance.yahoo.com/v1/finance/search"
        headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}
        params = {"q": isin, "quotesCount": 5, "newsCount": 0}
        resp = requests.get(url, params=params, headers=headers, timeout=5)
        if resp.status_code == 200:
            qdata = resp.json().get("quotes", [])
            if qdata:
                first = qdata[0]
                ticker = first.get("symbol")
                name = first.get("shortname") or first.get("longname") or ticker
                raw_type = first.get("quoteType", "EQUITY")
                asset_type = "ETF" if raw_type == "ETF" else "Acción"
                return {
                    "ticker": ticker,
                    "name": name,
                    "asset_type": asset_type,
                    "sector": "Mercado General",
                    "currency": "EUR" if ".DE" in ticker or ".MC" in ticker or ".AS" in ticker else "USD",
                    "isin": isin
                }
    except Exception as e:
        print(f"Aviso: Yahoo search no resolvió ISIN {isin}: {e}")

    return None

def _cache_isin_to_db(ticker: str, isin: str):
    """Guarda silenciosamente la relación ticker-isin en la tabla assets."""
    if not isin or not is_valid_isin(isin):
        return
    try:
        with get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("UPDATE assets SET isin = ? WHERE ticker = ?", (isin, ticker))
            conn.commit()
    except Exception:
        pass
