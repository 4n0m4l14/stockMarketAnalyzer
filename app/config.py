import os
from pathlib import Path

# Directorio base del proyecto
BASE_DIR = Path(__file__).resolve().parent.parent

# Rutas de datos
DATA_DIR = Path(os.getenv("DATA_DIR", BASE_DIR / "data"))
EXPORTS_DIR = Path(os.getenv("EXPORTS_PATH", DATA_DIR / "exports"))
DATABASE_PATH = Path(os.getenv("DATABASE_PATH", DATA_DIR / "mercado.db"))

# Crear directorios si no existen
DATA_DIR.mkdir(parents=True, exist_ok=True)
EXPORTS_DIR.mkdir(parents=True, exist_ok=True)

# Configuración del servidor
PORT = int(os.getenv("PORT", 8000))
HOST = os.getenv("HOST", "0.0.0.0")

# Configuración IA (Agnóstica)
AI_PROVIDER = os.getenv("AI_PROVIDER", "none")  # 'none', 'local', 'openai', 'gemini'
AI_API_BASE = os.getenv("AI_API_BASE", "http://localhost:11434/v1")
AI_API_KEY = os.getenv("AI_API_KEY", "")
AI_MODEL = os.getenv("AI_MODEL", "llama3.2")
