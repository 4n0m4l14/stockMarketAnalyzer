import httpx
from typing import Dict, Any, Optional
from app.config import AI_PROVIDER, AI_API_BASE, AI_API_KEY, AI_MODEL
from app.database import get_connection
from app.services.exporter import generate_ai_markdown_report

async def run_ai_analysis(custom_question: Optional[str] = None) -> Dict[str, Any]:
    """
    Ejecuta un análisis de IA sobre la cartera.
    Soporta modo local (Ollama/LM Studio), APIs en la nube o modo 'offline' (devuelve el prompt listo).
    """
    report_path = generate_ai_markdown_report()
    with open(report_path, "r", encoding="utf-8") as f:
        markdown_context = f.read()

    system_prompt = (
        "Eres un asesor financiero cuantitativo y educador de inversión patrimonial a largo plazo. "
        "Tu filosofía se basa en los principios de John Bogle, Benjamin Graham y Warren Buffett: "
        "inversión pasiva, diversificación global mediante ETFs, aportaciones periódicas (DCA), "
        "control estricto de comisiones y psicología estoica frente a caídas temporales de mercado. "
        "No fomentas la especulación ni el trading intradiario. "
        "Responde de forma clara, didáctica y estructurada en español."
    )

    user_message = (
        f"Aquí tienes el estado actual de mi cartera y el contexto de mercado:\n\n{markdown_context}\n\n"
        f"Pregunta u objetivo de análisis: {custom_question or 'Realiza un análisis integral de mi cartera: diversificación, riesgos detectados, impacto de las caídas recientes y recomendación para mi próxima aportación periódica.'}"
    )

    # Si no hay proveedor configurado, devolvemos el texto listo para copiar o descargar
    if AI_PROVIDER.lower() in ("none", "", "disabled"):
        return {
            "status": "manual",
            "provider": "none",
            "message": "No hay una IA configurada directamente. Puedes copiar este prompt o descargar el archivo Markdown generado para pegarlo en ChatGPT, Claude o Gemini.",
            "prompt": user_message,
            "markdown_file": report_path.name
        }

    # Intentar llamar al endpoint OpenAI-compatible (Ollama, LM Studio, OpenAI, etc.)
    try:
        url = f"{AI_API_BASE.rstrip('/')}/chat/completions"
        headers = {"Content-Type": "application/json"}
        if AI_API_KEY:
            headers["Authorization"] = f"Bearer {AI_API_KEY}"

        payload = {
            "model": AI_MODEL,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_message}
            ],
            "temperature": 0.4
        }

        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(url, json=payload, headers=headers)
            response.raise_for_status()
            data = response.json()
            analysis_text = data["choices"][0]["message"]["content"]

        # Guardar en SQLite el informe histórico
        with get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO ai_reports (report_type, content)
                VALUES (?, ?)
            """, ("ai_portfolio_audit", analysis_text))
            conn.commit()

        return {
            "status": "success",
            "provider": AI_PROVIDER,
            "model": AI_MODEL,
            "analysis": analysis_text,
            "markdown_file": report_path.name
        }

    except Exception as e:
        return {
            "status": "error",
            "provider": AI_PROVIDER,
            "error_detail": str(e),
            "fallback_prompt": user_message,
            "markdown_file": report_path.name,
            "message": f"No se pudo conectar con el proveedor de IA ({AI_API_BASE}). Puedes usar el archivo Markdown generado manualmente."
        }

def get_latest_ai_reports() -> list:
    """Devuelve los últimos análisis guardados."""
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM ai_reports ORDER BY created_at DESC LIMIT 10")
        return [dict(r) for r in cursor.fetchall()]
