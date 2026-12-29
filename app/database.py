import sqlite3
from typing import List, Dict, Any, Optional
from app.config import DATABASE_PATH

def get_connection() -> sqlite3.Connection:
    """Retorna una conexión a SQLite con soporte de diccionario para filas."""
    conn = sqlite3.connect(DATABASE_PATH)
    conn.row_factory = sqlite3.Row
    # Habilitar claves foráneas y modo WAL para mejor concurrencia
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA journal_mode = WAL;")
    return conn

def init_db():
    """Crea las tablas necesarias si no existen y precarga datos iniciales."""
    with get_connection() as conn:
        cursor = conn.cursor()

        # Tabla de Activos y Seguimiento (Watchlist)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS assets (
                ticker TEXT PRIMARY KEY,
                isin TEXT,
                name TEXT NOT NULL,
                asset_type TEXT NOT NULL, -- 'ETF', 'Acción', 'Índice'
                sector TEXT,
                currency TEXT DEFAULT 'USD',
                is_watchlist INTEGER DEFAULT 1,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        """)

        # Migración: asegurar columna isin e índice si la tabla ya existía
        cursor.execute("PRAGMA table_info(assets)")
        columns = [row["name"] for row in cursor.fetchall()]
        if "isin" not in columns:
            cursor.execute("ALTER TABLE assets ADD COLUMN isin TEXT;")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_assets_isin ON assets (isin);")

        # Tabla de Operaciones de la Cartera (Trade Republic, MyInvestor, etc.)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS portfolio_transactions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                ticker TEXT NOT NULL,
                transaction_type TEXT NOT NULL, -- 'BUY', 'SELL', 'DIVIDEND'
                shares REAL NOT NULL,
                price REAL NOT NULL,
                fees REAL DEFAULT 0.0,
                date TEXT NOT NULL, -- YYYY-MM-DD
                broker TEXT DEFAULT 'Trade Republic',
                notes TEXT,
                is_simulated INTEGER DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (ticker) REFERENCES assets (ticker) ON DELETE CASCADE
            );
        """)

        # Migración: asegurar columna is_simulated si la tabla ya existía
        cursor.execute("PRAGMA table_info(portfolio_transactions)")
        tx_columns = [row["name"] for row in cursor.fetchall()]
        if "is_simulated" not in tx_columns:
            cursor.execute("ALTER TABLE portfolio_transactions ADD COLUMN is_simulated INTEGER DEFAULT 0;")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_tx_simulated ON portfolio_transactions (is_simulated);")

        # Histórico de Precios en Caché
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS price_history (
                ticker TEXT NOT NULL,
                date TEXT NOT NULL,
                open REAL,
                high REAL,
                low REAL,
                close REAL,
                volume INTEGER,
                change_pct REAL,
                PRIMARY KEY (ticker, date)
            );
        """)

        # Archivo Histórico de Noticias por Activo y Fecha
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS news_archive (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                ticker TEXT NOT NULL,
                title TEXT NOT NULL,
                publisher TEXT,
                link TEXT,
                published_date TEXT NOT NULL, -- YYYY-MM-DD
                summary TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(ticker, title, published_date)
            );
        """)

        # Consejos de Inversión y Psicología Financiera
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS investment_tips (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                category TEXT NOT NULL,
                quote TEXT NOT NULL,
                author TEXT NOT NULL,
                explanation TEXT NOT NULL
            );
        """)

        # Historial de Informes de IA generados
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS ai_reports (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                report_type TEXT DEFAULT 'daily_summary',
                content TEXT NOT NULL
            );
        """)

        # Glosario y Diccionario Financiero para Principiantes
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS financial_glossary (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                term TEXT NOT NULL UNIQUE,
                category TEXT NOT NULL,
                definition TEXT NOT NULL,
                example TEXT NOT NULL
            );
        """)

        conn.commit()

    # Sembrar datos iniciales (activos populares, consejos y glosario)
    seed_default_assets()
    seed_default_tips()
    seed_default_glossary()

def seed_default_assets():
    """Activos estándar para inversores a largo plazo (ETFs mundiales y grandes compañías)."""
    default_assets = [
        ("VWCE.DE", "IE00BK5BQT80", "Vanguard FTSE All-World UCITS ETF", "ETF", "Global / Todo el Mundo", "EUR"),
        ("IWDA.AS", "IE00B4L5Y983", "iShares Core MSCI World UCITS ETF", "ETF", "Global Países Desarrollados", "EUR"),
        ("SXR8.DE", "IE00B5BMR087", "iShares Core S&P 500 UCITS ETF", "ETF", "EE.UU. 500 Grandes", "EUR"),
        ("SPY", "US78462F1030", "SPDR S&P 500 ETF Trust", "ETF", "EE.UU. Gran Capitalización", "USD"),
        ("QQQ", "US46090E1038", "Invesco QQQ (Nasdaq 100)", "ETF", "Tecnología / Crecimiento", "USD"),
        ("AAPL", "US0378331005", "Apple Inc.", "Acción", "Tecnología", "USD"),
        ("MSFT", "US5949181045", "Microsoft Corporation", "Acción", "Software / Nube", "USD"),
        ("NVDA", "US67066G1040", "NVIDIA Corporation", "Acción", "Semiconductores / IA", "USD"),
        ("SAN.MC", "ES0113900J37", "Banco Santander", "Acción", "Banca / España", "EUR"),
        ("ITX.MC", "ES0148396007", "Inditex", "Acción", "Consumo / Moda", "EUR"),
    ]

    with get_connection() as conn:
        cursor = conn.cursor()
        for ticker, isin, name, asset_type, sector, currency in default_assets:
            cursor.execute("""
                INSERT INTO assets (ticker, isin, name, asset_type, sector, currency)
                VALUES (?, ?, ?, ?, ?, ?)
                ON CONFLICT(ticker) DO UPDATE SET
                    isin = COALESCE(excluded.isin, assets.isin),
                    name = CASE WHEN assets.name = assets.ticker THEN excluded.name ELSE assets.name END
            """, (ticker, isin, name, asset_type, sector, currency))
        conn.commit()

def seed_default_tips():
    """Colección de consejos fundamentales de los mejores inversores de la historia."""
    tips = [
        (
            "Psicología y Control de Emociones",
            "El mercado es un mecanismo para transferir dinero de los impacientes a los pacientes.",
            "Warren Buffett",
            "Cuando el mercado cae, tu mayor enemigo no son los gráficos, sino el pánico. Invertir a largo plazo consiste en resistir las bajadas sin vender en pérdidas."
        ),
        (
            "Diversificación & ETFs",
            "No busques la aguja en el pajar; compra simplemente el pajar entero.",
            "John C. Bogle (Fundador de Vanguard)",
            "En lugar de adivinar qué empresa triunfará dentro de 20 años, un ETF global te hace dueño de miles de empresas líderes mundiales a un coste insignificante."
        ),
        (
            "Interés Compuesto & Tiempo",
            "El interés compuesto es la octava maravilla del mundo. Quien lo entiende, lo gana; quien no, lo paga.",
            "Albert Einstein",
            "Lo que hace millonario a un inversor no es un golpe de suerte en un mes, sino la constancia de reinvertir beneficios y aportar mes tras mes durante años."
        ),
        (
            "Disciplina DCA (Dollar Cost Averaging)",
            "Aportar una cantidad fija cada mes elimina la necesidad de adivinar cuándo el mercado está 'caro' o 'barato'.",
            "Benjamin Graham",
            "Al hacer DCA (ej. 100€ cada mes), cuando la bolsa cae compras más participaciones a precio de rebajas, y cuando sube tu patrimonio aumenta automáticamente."
        ),
        (
            "Gestión del Riesgo & Ahorro",
            "La primera regla de la inversión es nunca perder dinero; la segunda regla es nunca olvidar la primera regla.",
            "Warren Buffett",
            "Nunca inviertas dinero que vayas a necesitar en los próximos 3 a 5 años. Ten siempre un fondo de emergencia en cuenta remunerada antes de comprar bolsa."
        ),
        (
            "Comisiones y Costes",
            "En la inversión, obtienes lo que no pagas. Las comisiones altas devoran la mitad de tus ganancias a largo plazo.",
            "John C. Bogle",
            "Elige brókers y ETFs con comisiones muy bajas (TER < 0.25%). Una diferencia del 1% anual acumulada a 20 años representa decenas de miles de euros."
        ),
        (
            "Sobre las Caídas de Mercado",
            "Las caídas del mercado son tan naturales como el invierno. Si estás preparado, no te harán daño; son grandes oportunidades.",
            "Peter Lynch",
            "Históricamente, los mercados globales siempre se han recuperado de todas las crisis y guerras mundiales, marcando nuevos máximos históricos con el tiempo."
        ),
        (
            "Simplicidad",
            "Invertir con éxito no requiere un coeficiente intelectual estratosférico, solo tener un plan simple y apegarse a él.",
            "Charlie Munger",
            "Los sistemas complejos suelen fallar. Un plan sencillo de 1 o 2 ETFs globales mantenido durante 10 años supera al 90% de los gestores profesionales."
        ),
    ]

    with get_connection() as conn:
        cursor = conn.cursor()
        # Solo insertar si la tabla está vacía
        cursor.execute("SELECT COUNT(*) FROM investment_tips")
        count = cursor.fetchone()[0]
        if count == 0:
            cursor.executemany("""
                INSERT INTO investment_tips (category, quote, author, explanation)
                VALUES (?, ?, ?, ?)
            """, tips)
            conn.commit()

def seed_default_glossary():
    """Términos esenciales y vocabulario financiero explicados para principiantes."""
    terms = [
        (
            "ETF (Exchange Traded Fund / Fondo Cotizado)",
            "Vehículos de Inversión",
            "Cesta de cientos o miles de acciones o bonos que cotiza en bolsa como si fuera una sola acción. Al comprar una participación, eres dueño de una pequeña porción de todas esas empresas.",
            "En lugar de comprar 500 acciones de EE.UU. una por una, compras 1 participación de un ETF del S&P 500 (ej. VOO o SXR8) y automáticamente estás diversificado en todas."
        ),
        (
            "DCA (Dollar Cost Averaging / Aportación Periódica)",
            "Estrategia de Inversión",
            "Estrategia que consiste en invertir una cantidad fija de dinero a intervalos regulares (ej. 100€ el primer día de cada mes), sin importar si la bolsa está cara, barata, subiendo o cayendo.",
            "Si el mercado baja, con tus 100€ compras más participaciones a precio de rebajas; si sube, tu patrimonio total crece. Elimina la necesidad de adivinar el futuro."
        ),
        (
            "TER (Total Expense Ratio / Gastos Totales Anuales)",
            "Comisiones y Costes",
            "Porcentaje anual que descuenta automáticamente un fondo o ETF para cubrir sus costes de gestión. No te llega una factura a casa, se deduce del valor del fondo día a día.",
            "Un ETF con un TER del 0.20% te cuesta 2€ al año por cada 1.000€ invertidos. Los fondos tradicionales de bancos cobran a menudo 1.5% o 2%, llevándose gran parte de tus beneficios a largo plazo."
        ),
        (
            "Asset Allocation (Distribución de Activos)",
            "Gestión del Riesgo",
            "La forma en que divides tu dinero entre diferentes tipos de activos: acciones (renta variable), bonos (renta fija), efectivo (cuenta remunerada) y bienes tangibles.",
            "Un perfil joven suele tener 80% en Renta Variable (ETFs globales) y 20% en Renta Fija/Efectivo para maximizar crecimiento tolerando altibajos temporales."
        ),
        (
            "Interés Compuesto",
            "Matemáticas Financieras",
            "El proceso por el cual los intereses o beneficios que genera tu inversión se reinvierten para empezar a generar nuevos beneficios por sí mismos. Crecimiento exponencial.",
            "Si inviertes 1.000€ al 8% anual, el año 1 ganas 80€. El año 2 tienes 1.080€ y ganas el 8% sobre 1.080€ (86.40€). Con las décadas, las ganancias superan con creces al dinero que tú pusiste."
        ),
        (
            "Renta Variable vs. Renta Fija",
            "Conceptos Básicos",
            "Renta Variable (acciones) significa ser dueño de parte de un negocio: no hay rentabilidad garantizada, fluctúa pero rinde más a largo plazo. Renta Fija (bonos) es prestar dinero a un Estado o empresa a cambio de un interés pactado de antemano.",
            "Las acciones son como tener una porción de Apple o Inditex. La renta fija es como comprar deuda del Estado español (Letras del Tesoro) que te paga un 3% pactado."
        ),
        (
            "PER (Price to Earnings Ratio / Ratio Precio-Beneficio)",
            "Métricas & Valoración",
            "Número que indica cuántas veces estás pagando el beneficio anual de una empresa. Se calcula dividiendo el precio de la acción entre su beneficio por acción.",
            "Si una empresa gana 5€ por acción al año y su acción cuesta 100€, su PER es 20. Significa que tardarías 20 años en recuperar la inversión con sus beneficios actuales si estos no cambian."
        ),
        (
            "Dividendo y Rentabilidad por Dividendo (Dividend Yield)",
            "Retribución al Accionista",
            "Parte del beneficio neto de la empresa que se reparte en efectivo a los accionistas de forma periódica (trimestral o anual). El 'yield' es el porcentaje de ese dividendo respecto al precio de la acción.",
            "Si una acción vale 50€ y paga 2.50€ de dividendo al año en tu cuenta, su Dividend Yield es del 5% anual."
        ),
        (
            "Drawdown (Caída desde Máximos)",
            "Gestión del Riesgo",
            "El porcentaje de caída que sufre una cartera o mercado desde su punto más alto (máximo histórico) hasta su punto más bajo antes de recuperarse.",
            "En la crisis del COVID de marzo de 2020, el mercado mundial sufrió un drawdown del -34% en pocas semanas, antes de recuperarse y marcar nuevos récords en los meses siguientes."
        ),
        (
            "Volatilidad",
            "Conceptos Básicos",
            "La frecuencia y magnitud de las fluctuaciones de precio de un activo en un periodo determinado. No es sinónimo de pérdida definitiva, sino de movimiento oscilante.",
            "Un activo muy volátil puede subir un +5% un lunes y caer un -4% el martes. A largo plazo, un inversor paciente utiliza la volatilidad a su favor mediante compras periódicas."
        ),
        (
            "Fondo de Emergencia",
            "Salud Financiera",
            "Colchón de dinero en efectivo o cuenta remunerada líquida (de 3 a 6 meses de tus gastos fijos) reservado exclusivamente para imprevistos (avería del coche, pérdida de empleo).",
            "Si se te estropea la lavadora, pagas con tu fondo de emergencia y evitas la pesadilla de tener que vender tus inversiones en bolsa en un mal momento con pérdidas."
        ),
        (
            "Rebalanceo de Cartera",
            "Estrategia de Inversión",
            "Ajuste periódico de tus posiciones para devolverlas al porcentaje objetivo que tú habías decidido inicialmente, controlando el riesgo.",
            "Si tu plan era 70% acciones y 30% bonos, y tras un gran año las acciones suben hasta representar el 85%, vendes un poco de acciones o compras bonos para volver a 70/30."
        ),
        (
            "Inflación & Pérdida de Poder Adquisitivo",
            "Economía General",
            "Aumento continuado y generalizado de los precios con el tiempo. El dinero parado bajo el colchón o en cuentas al 0% pierde capacidad de compra cada año.",
            "Con una inflación media del 3% anual, 10.000€ guardados en una caja fuerte tendrán dentro de 20 años el poder de compra equivalente a solo unos 5.500€ de hoy."
        ),
        (
            "FOGAIN / Fondo de Garantía de Depósitos (FGD)",
            "Seguridad y Regulación",
            "Mecanismos de protección legales en Europa que cubren hasta 100.000€ por titular en cuentas bancarias en caso de quiebra de la entidad, y entre 20.000€ y 100.000€ en valores bursátiles.",
            "Si tu banco o bróker regulado en Europa quiebra, tu dinero en efectivo no invertido está garantizado por el Estado hasta 100.000€."
        ),
        (
            "FOMO (Fear Of Missing Out / Miedo a Quedarse Fuera)",
            "Psicología del Inversor",
            "Sensación de ansiedad y urgencia que siente un novato cuando ve que un activo (ej. una criptomoneda o acción de moda) no para de subir y compra en el punto más alto por emoción.",
            "Comprar una acción porque sale en TikTok o en las noticias tras haber subido un 300% suele terminar en pérdidas cuando el entusiasmo se enfría. Un inversor prudente no persigue precios."
        ),
        (
            "Horizonte Temporal",
            "Estrategia de Inversión",
            "El número de años que planeas dejar tu dinero invertido antes de necesitar retirarlo para tu objetivo vital.",
            "Para objetivos a más de 7-10 años (jubilación, ahorro vitalicio), la renta variable global es el activo históricamente más rentable porque neutraliza los baches temporales."
        )
    ]

    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) FROM financial_glossary")
        count = cursor.fetchone()[0]
        if count == 0:
            cursor.executemany("""
                INSERT INTO financial_glossary (term, category, definition, example)
                VALUES (?, ?, ?, ?)
            """, terms)
            conn.commit()

def delete_transaction_by_id(tx_id: int) -> bool:
    """Elimina una transacción individual por su ID."""
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM portfolio_transactions WHERE id = ?", (tx_id,))
        conn.commit()
        return cursor.rowcount > 0

def clear_transactions(only_simulated: bool = False) -> int:
    """
    Elimina transacciones de la cartera.
    Si only_simulated es True, solo elimina compras simuladas (is_simulated = 1).
    Si only_simulated es False, elimina todas las transacciones de la cartera.
    """
    with get_connection() as conn:
        cursor = conn.cursor()
        if only_simulated:
            cursor.execute("DELETE FROM portfolio_transactions WHERE is_simulated = 1")
        else:
            cursor.execute("DELETE FROM portfolio_transactions")
        count = cursor.rowcount
        conn.commit()
        return count

def reset_database() -> Dict[str, Any]:
    """
    Borra completamente todos los registros y datos de la base de datos,
    y la reinicializa al estado original con los activos, consejos y glosario iniciales.
    """
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM portfolio_transactions;")
        cursor.execute("DELETE FROM price_history;")
        cursor.execute("DELETE FROM news_archive;")
        cursor.execute("DELETE FROM ai_reports;")
        cursor.execute("DELETE FROM assets;")
        cursor.execute("DELETE FROM investment_tips;")
        cursor.execute("DELETE FROM financial_glossary;")
        try:
            cursor.execute("DELETE FROM sqlite_sequence;")
        except sqlite3.OperationalError:
            pass
        conn.commit()

    # Re-sembrar los activos, consejos y glosario oficiales
    seed_default_assets()
    seed_default_tips()
    seed_default_glossary()

    with get_connection() as conn:
        conn.execute("VACUUM;")

    return {
        "status": "success",
        "message": "Base de datos reiniciada por completo con éxito a su estado de fábrica."
    }

def backup_database_file(custom_name_prefix: str = "backup_mercado") -> Path:
    """
    Genera una copia de seguridad consistente de SQLite usando el método oficial Connection.backup().
    Guarda el archivo en el directorio de exportaciones con marca de tiempo.
    """
    import datetime
    from pathlib import Path
    from app.config import EXPORTS_DIR
    
    EXPORTS_DIR.mkdir(parents=True, exist_ok=True)
    timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    backup_path = EXPORTS_DIR / f"{custom_name_prefix}_{timestamp}.db"

    with get_connection() as src_conn:
        dest_conn = sqlite3.connect(str(backup_path))
        src_conn.backup(dest_conn)
        dest_conn.close()

    return backup_path



