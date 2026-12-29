from typing import List, Dict, Any, Optional
from app.database import get_connection

def get_random_term() -> Dict[str, Any]:
    """Devuelve un término financiero aleatorio con su definición y ejemplo cotidiano."""
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM financial_glossary ORDER BY RANDOM() LIMIT 1")
        row = cursor.fetchone()
        if row:
            return dict(row)
        return {
            "id": 1,
            "term": "ETF (Exchange Traded Fund)",
            "category": "Vehículos de Inversión",
            "definition": "Un fondo de inversión cuyas participaciones se compran y venden en bolsa exactamente como si fueran una acción.",
            "example": "En lugar de comprar 500 acciones de EE.UU. una por una, compras 1 sola participación de un ETF del S&P 500 y eres dueño de una pequeña fracción de todas ellas."
        }

def get_next_term(current_id: int = 0) -> Dict[str, Any]:
    """Devuelve el siguiente término del diccionario."""
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM financial_glossary WHERE id > ? ORDER BY id ASC LIMIT 1", (current_id,))
        row = cursor.fetchone()
        if not row:
            cursor.execute("SELECT * FROM financial_glossary ORDER BY id ASC LIMIT 1")
            row = cursor.fetchone()
        return dict(row) if row else get_random_term()

def get_all_terms(search: Optional[str] = None) -> List[Dict[str, Any]]:
    """Devuelve todos los términos del glosario, con soporte de filtrado/búsqueda."""
    with get_connection() as conn:
        cursor = conn.cursor()
        if search:
            query = f"%{search.strip()}%"
            cursor.execute("""
                SELECT * FROM financial_glossary
                WHERE term LIKE ? OR definition LIKE ? OR category LIKE ?
                ORDER BY term ASC
            """, (query, query, query))
        else:
            cursor.execute("SELECT * FROM financial_glossary ORDER BY category, term ASC")
        return [dict(r) for r in cursor.fetchall()]

def add_custom_term(term: str, category: str, definition: str, example: str) -> int:
    """Permite añadir nuevos términos al diccionario (por ejemplo, generados por IA)."""
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT OR REPLACE INTO financial_glossary (term, category, definition, example)
            VALUES (?, ?, ?, ?)
        """, (term.strip(), category.strip(), definition.strip(), example.strip()))
        conn.commit()
        return cursor.lastrowid
