import random
from typing import List, Dict, Any, Optional
from app.database import get_connection

def get_random_tip() -> Dict[str, Any]:
    """Retorna un consejo de inversión aleatorio."""
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM investment_tips ORDER BY RANDOM() LIMIT 1")
        row = cursor.fetchone()
        if row:
            return dict(row)
        return {
            "id": 1,
            "category": "Regla de Oro",
            "quote": "Invierte a largo plazo y mantén tus emociones bajo control.",
            "author": "Anónimo",
            "explanation": "La constancia y el tiempo son los mejores aliados del inversor particular."
        }

def get_next_tip(current_id: int = 0) -> Dict[str, Any]:
    """Devuelve el siguiente consejo de la lista (o el primero si llega al final)."""
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM investment_tips WHERE id > ? ORDER BY id ASC LIMIT 1", (current_id,))
        row = cursor.fetchone()
        if not row:
            # Volver al primero
            cursor.execute("SELECT * FROM investment_tips ORDER BY id ASC LIMIT 1")
            row = cursor.fetchone()
        return dict(row) if row else get_random_tip()

def get_all_tips() -> List[Dict[str, Any]]:
    """Devuelve la colección completa de consejos."""
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM investment_tips ORDER BY id ASC")
        return [dict(r) for r in cursor.fetchall()]

def add_tip(category: str, quote: str, author: str, explanation: str) -> int:
    """Permite añadir nuevos consejos generados por IA o por el usuario."""
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO investment_tips (category, quote, author, explanation)
            VALUES (?, ?, ?, ?)
        """, (category, quote, author, explanation))
        conn.commit()
        return cursor.lastrowid
