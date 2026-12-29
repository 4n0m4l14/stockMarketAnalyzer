# 📈 FinanzAI - Dashboard de Inversión y Ahorro a Largo Plazo

[![Docker](https://img.shields.io/badge/Docker-Compatible-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)
[![Python](https://img.shields.io/badge/Python-3.11%20%7C%203.12-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![SQLite](https://img.shields.io/badge/SQLite-Local%20%26%20Private-003B57?logo=sqlite&logoColor=white)](https://www.sqlite.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

**FinanzAI** es una plataforma web autocontenida, 100% privada y local diseñada para **ahorradores e inversores particulares a largo plazo (DCA / Fondos Indexados / ETFs / Filosofía Bogleheads)**.

Funciona como tu **centro de mando contable personal**: te permite registrar compras en brókers (como **Trade Republic**, MyInvestor o bancos tradicionales), examinar gráficos con **horizontes multianuales** (hasta histórico completo), correlacionar caídas de mercado con su **hemeroteca de noticias históricas**, experimentar con **simuladores de compras y DCA What-If**, aprender finanzas con **tarjetas 3D y simuladores de crisis**, y auditar tu estrategia mediante **Inteligencia Artificial** (local con Ollama o en la nube con OpenAI/Gemini, o en modo gratuito exportando un prompt en Markdown).

---

## 📑 Tabla de Contenidos

1. [🎯 Filosofía: Ahorro Patrimonial vs. Trading](#-filosofía-ahorro-patrimonial-vs-trading)
2. [⚙️ Instalación y Asistente Asistido (`./iniciar.sh`)](#️-instalación-y-asistente-asistido-iniciarsh)
   * [Asistente Interactivo con Detección de Distribuciones](#asistente-interactivo-con-detección-de-distribuciones)
   * [Opciones del Menú Asistido](#opciones-del-menú-asistido)
   * [Banderas y Atajos Directos por Terminal](#banderas-y-atajos-directos-por-terminal)
   * [Opción Manual con Docker Compose](#opción-manual-con-docker-compose)
3. [🔧 Configuración del Entorno y de la IA (`.env`)](#-configuración-del-entorno-y-de-la-ia-env)
   * [Modo A: Sin IA / Gratuito (Prompt Markdown descargable)](#modo-a-sin-ia--gratuito-prompt-markdown-descargable)
   * [Modo B: IA Local Privada (Ollama / LM Studio)](#modo-b-ia-local-privada-ollama--lm-studio)
   * [Modo C: IA en la Nube (OpenAI / Gemini / Groq)](#modo-c-ia-en-la-nube-openai--gemini--groq)
4. [📖 Guía de Uso Completa y Ejemplos Prácticos](#-guía-de-uso-completa-y-ejemplos-prácticos)
   * [1. Mercados & Noticias (Búsqueda por Ticker, Nombre o ISIN)](#1-mercados--noticias-búsqueda-por-ticker-nombre-o-isin)
   * [2. Mi Cartera (Compras Reales, Simuladas y What-If)](#2-mi-cartera-compras-reales-simuladas-y-what-if)
   * [3. Importación de Transacciones vía CSV](#3-importación-de-transacciones-vía-csv)
   * [4. Zona de Peligro, Mantenimiento y Borrado Seguro](#4-zona-de-peligro-mantenimiento-y-borrado-seguro)
   * [5. Escuela Financiera & Simuladores Interactivos](#5-escuela-financiera--simuladores-interactivos)
   * [6. Asistente de IA & Exportación de Datos](#6-asistente-de-ia--exportación-de-datos)
5. [💾 Copias de Seguridad, Respaldo y Restauración](#-copias-de-seguridad-respaldo-y-restauración)
6. [📁 Estructura del Proyecto](#-estructura-del-proyecto)
7. [❓ Preguntas Frecuentes (FAQ)](#-preguntas-frecuentes-faq)
8. [📜 Licencia](#-licencia)

---

## 🎯 Filosofía: Ahorro Patrimonial vs. Trading

| Concepto | Lo que **NO** hace FinanzAI | Lo que **SÍ** hace FinanzAI |
| :--- | :--- | :--- |
| **Estrategia** | Especulación rápida, trading apalancado o alertas al segundo. | **Ahorro patrimonial constante (DCA)**, diversificación global y rentabilidad compuesta a 10–30 años. |
| **Tus Fondos** | No custodia dinero real ni pide claves bancarias. | Tu **cuaderno de bitácora contable**: anotas las compras realizadas en Trade Republic, MyInvestor u otros brókers. |
| **Privacidad** | No envía tus inversiones a servidores externos ni requiere suscripciones. | **100% Local**: Base de datos SQLite (`data/mercado.db`) que corre enteramente en tu ordenador. |
| **Inteligencia Artificial** | No es una bola mágica que predice el precio de mañana. | **Auditor cuantitativo**: Examina diversificación, detecta sobreexposiciones y evalúa noticias de caídas. |

---

## ⚙️ Instalación y Asistente Asistido (`./iniciar.sh`)

FinanzAI incluye un **centro de control y asistente guiado para Linux y macOS** que resuelve de raíz las dificultades habituales de instalación (conflictos de versiones de Python, falta del paquete del sistema `python3-venv` en Debian/Ubuntu/Mint, o ausencia de Docker).

### Asistente Interactivo con Detección de Distribuciones

Para iniciar el asistente interactivo:

```bash
# 1. Clonar el repositorio
git clone https://github.com/4n0m4l14/stockMarketAnalyzer.git
cd stockMarketAnalyzer

# 2. Dar permisos de ejecución (solo la primera vez)
chmod +x iniciar.sh

# 3. Abrir el asistente de inicio
./iniciar.sh
```

El script detectará de inmediato tu distribución de Linux (`Ubuntu`, `Debian`, `Linux Mint`, `Fedora`, `Arch Linux`, `Manjaro`, `openSUSE`, `Alpine`, etc.) y te presentará una interfaz con explicaciones claras para cada opción:

```text
╔══════════════════════════════════════════════════════════════════╗
║          📈  FinanzAI - Centro de Instalación y Arranque          ║
║      Dashboard de Inversión y Ahorro a Largo Plazo (Local)       ║
╚══════════════════════════════════════════════════════════════════╝
  🐧 Sistema: Ubuntu 24.04 LTS (x86_64)  📦 Gestor: apt-get

¿Cómo deseas ejecutar o configurar FinanzAI?

  [1] 🐳 Iniciar con Docker (Recomendado)
      → Aislamiento total en contenedor. No toca Python en tu sistema.
      → Si Docker no está instalado, te ayudará a instalarlo paso a paso.

  [2] 🐍 Iniciar con Python Local (Entorno Virtual)
      → Ejecuta la app directamente con Uvicorn y entorno './venv'.
      → Detecta y corrige problemas con 'python3-venv' automáticamente.

  [3] 🛠️  Instalar dependencias del sistema (Docker / Python / venv)
      → Asistente para instalar paquetes del sistema operativo según tu distro.

  [4] 🔍 Diagnóstico y comprobación de requisitos
      → Inspecciona Docker, Compose, Python, venv, puertos y permisos.

  [5] 🔄 Reparar / Recrear entorno virtual de Python
      → Elimina y reconstruye ./venv desde cero si hay librerías dañadas.

  [0] 🚪 Salir
```

---

### Opciones del Menú Asistido

#### [1] 🐳 Iniciar con Docker (Opción Recomendada)
* **¿Por qué es la recomendada?** Ejecuta FinanzAI en un contenedor Docker cerrado y aislado, idéntico al entorno de desarrollo. No requiere instalar librerías de Python en tu sistema ni preocuparse por versiones o compatibilidades.
* **¿Qué ocurre si Docker no está instalado?** FinanzAI **nunca cambiará silenciosamente a Python sin avisarte**. Detectará la falta de Docker y te preguntará si deseas instalar Docker y Docker Compose automáticamente para tu distribución (usando tu gestor `apt-get`, `pacman`, `dnf`, `zypper`, etc.), configurará los permisos de tu usuario y arrancará el contenedor.
* **Persistencia:** Todos tus datos, compras y bases de datos se guardan en la carpeta local `./data` mapeada como volumen persistente.

#### [2] 🐍 Iniciar con Python Local (Entorno Virtual)
* **¿Para quién es?** Para quienes prefieren ejecutar la aplicación directamente en su sistema anfitrión con Uvicorn.
* **Detección de problemas con `python3-venv`:** En distribuciones como Ubuntu, Debian, Linux Mint o Pop!_OS, Python viene modularizado y `python3 -m venv` falla de fábrica con el error *`ensurepip is not available`*. FinanzAI detecta este caso antes de fallar y te ofrece instalar automáticamente `python3-venv` y `python3-pip` con tu gestor de paquetes.
* **Entornos rotos:** Si un intento previo de instalación dejó una carpeta `./venv` a medias o corrupta, el asistente la detecta, la limpia y la recrea limpiamente.

#### [3] 🛠️ Instalar dependencias del sistema
* Submenú guiado que te permite instalar Docker, Docker Compose, Python 3, `python3-venv` o las herramientas de compilación necesarias según el gestor de paquetes de tu distro (`apt-get`, `pacman`, `dnf`, `zypper`, `apk`).

#### [4] 🔍 Diagnóstico y comprobación de requisitos
* Realiza una auditoría visual completa de tu entorno:
  * Versiones y estado del motor de Docker y Docker Compose.
  * Disponibilidad del daemon de Docker y permisos del socket.
  * Versión de Python (requiere $\ge 3.10$) y disponibilidad del módulo `venv`.
  * Estado de la carpeta `./venv`, archivo `.env` y disponibilidad del puerto 8000.

#### [5] 🔄 Reparar / Recrear entorno virtual de Python
* Si en algún momento una actualización de librerías o un fallo en `pip` corrompe el entorno virtual, esta opción purga `./venv` de forma segura (sin tocar tu base de datos `./data/mercado.db`) y reinstala limpiamente las dependencias de `requirements.txt`.

---

### Banderas y Atajos Directos por Terminal

Si deseas automatizar el arranque o prefieres no pasar por el menú interactivo, puedes invocar `./iniciar.sh` con flags directas:

```bash
# Iniciar directamente con Docker (si no está instalado, muestra error claro y no cambia a Python):
./iniciar.sh --docker

# Iniciar directamente con Python local (venv):
./iniciar.sh --python

# Ejecutar diagnóstico de requisitos y dependencias:
./iniciar.sh --diagnostico

# Instalar Docker y Docker Compose según tu distro Linux:
./iniciar.sh --install-docker

# Instalar dependencias del sistema para Python (python3-venv, pip):
./iniciar.sh --install-deps

# Reconstruir ./venv desde cero:
./iniciar.sh --repair-venv

# Arrancar Uvicorn en producción sin modo auto-reload:
./iniciar.sh --no-reload

# Ver la ayuda completa de comandos:
./iniciar.sh --help
```

---

### Opción Manual con Docker Compose

Si prefieres usar los comandos clásicos de Docker Compose directamente en tu terminal:

```bash
# Levantar el contenedor
docker compose up --build

# Detener el contenedor
docker compose down
```

---

## 🔧 Configuración del Entorno y de la IA (`.env`)

Crea tu archivo `.env` copiando la plantilla:
```bash
cp .env.example .env
```

Variables disponibles:

| Variable | Valor por Defecto | Descripción |
| :--- | :--- | :--- |
| `PORT` | `8000` | Puerto en el que escucha el servidor web. |
| `HOST` | `0.0.0.0` | Dirección IP de enlace (accesible localmente o en red interna). |
| `DATABASE_PATH` | `data/mercado.db` | Ruta del archivo de base de datos SQLite. |
| `EXPORTS_PATH` | `data/exports` | Carpeta donde se guardan copias de seguridad y reportes. |
| `AI_PROVIDER` | `none` | Proveedor de IA: `none`, `local` u `openai` / `gemini`. |
| `AI_API_BASE` | `http://localhost:11434/v1` | URL base del endpoint compatible con OpenAI. |
| `AI_API_KEY` | *(vacío)* | Clave API secreta (solo requerida para proveedores en la nube). |
| `AI_MODEL` | `llama3.2` | Nombre del modelo de IA a utilizar. |

---

### Modo A: Sin IA / Gratuito (Prompt Markdown descargable)
Si no deseas configurar ninguna API ni gastar dinero:
```env
AI_PROVIDER=none
```
El sistema generará con un clic un archivo `.md` estructurado con todas tus métricas de cartera, precios y noticias para que lo arrastres directamente a ChatGPT, Claude o Gemini en la web.

---

### Modo B: IA Local Privada (Ollama / LM Studio)
Análisis 100% privados sin enviar datos a internet:

1. Instala [Ollama](https://ollama.ai) y descarga un modelo:
   ```bash
   ollama run llama3.2
   ```
2. Configura tu `.env`:
   ```env
   AI_PROVIDER=local
   AI_API_BASE=http://localhost:11434/v1
   AI_MODEL=llama3.2
   AI_API_KEY=""
   ```

---

### Modo C: IA en la Nube (OpenAI / Gemini / Groq)

**Para OpenAI:**
```env
AI_PROVIDER=openai
AI_API_BASE=https://api.openai.com/v1
AI_API_KEY=sk-proj-tuClaveAqui...
AI_MODEL=gpt-4o-mini
```

**Para Google Gemini (vía endpoint compatible OpenAI):**
```env
AI_PROVIDER=openai
AI_API_BASE=https://generativelanguage.googleapis.com/v1beta/openai/
AI_API_KEY=AIzaSyTuClaveDeGemini...
AI_MODEL=gemini-1.5-flash
```

---

## 📖 Guía de Uso Completa y Ejemplos Prácticos

### 1. Mercados & Noticias (Búsqueda por Ticker, Nombre o ISIN)

En la primera pestaña tienes acceso al radar de mercado y lista de seguimiento:

1. **Búsqueda Universal**:
   * **Por nombre**: Escribe `Vanguard Global`, `Apple`, `Santander`, `S&P 500` o `Microsoft`.
   * **Por Ticker**: Escribe `VWCE.DE`, `AAPL`, `SAN.MC`, `CSSPX.MI`, etc.
   * **Por código ISIN de Trade Republic**: Pega directamente el código de 12 caracteres (ejemplo: `IE00BK5BQT80` para Vanguard FTSE All-World o `IE00B4L5Y983` para iShares Core MSCI World). El sistema resuelve el activo oficial con validación ISO 6166.
2. **Añadir a la Lista de Seguimiento**:
   * Pulsa el botón `+ Añadir` y el activo se monitorizará con cotizaciones en vivo y porcentaje de variación.
3. **Exploración de Gráficos con Horizontes Multianuales**:
   * Usa los botones **`6M`**, **`1A`**, **`5A`**, **`10A`** y **`Máx`**.
   * Alejar el gráfico permite entender que las caídas de corto plazo son pequeñas fluctuaciones dentro de una tendencia alcista secular.
4. **Hemeroteca de Noticias Históricas**:
   * Las jornadas con caídas pronunciadas (≥ 2.5%) se señalan con marcadores rojos.
   * Haz clic sobre cualquier punto del gráfico o selecciona una fecha para ver los titulares archivados de lo que ocurrió en el mundo ese día exacto.
5. **Ficha Didáctica**:
   * Te muestra en lenguaje accesible qué hace la empresa o ETF, su PER, Capitalización, Rango de 52 semanas y volatilidad Beta.

---

### 2. Mi Cartera (Compras Reales, Simuladas y What-If)

FinanzAI cuenta con una bitácora contable completa con soporte para compras reales y de prueba.

#### Ejemplo 1: Registrar una compra real
Imagina que hiciste una aportación mensual en Trade Republic:
1. En el formulario **"Registrar Operación Contable"**:
   * Selecciona el activo: `VWCE.DE - Vanguard FTSE All-World UCITS ETF`.
   * Tipo: `BUY (Compra)`.
   * Participaciones: `4.5`.
   * Precio unitario: `118.20 €`.
   * Comisiones: `1.00 €`.
   * Bróker: `Trade Republic`.
   * Entorno: Marca **`💼 Real`**.
2. Pulsa **`Registrar Operación`**. Las métricas de patrimonio aportado, valor de mercado actual, rentabilidad neta y gráficos de distribución se recalculan inmediatamente.

#### Ejemplo 2: Registrar una compra simulada
¿Quieres probar cómo afectaría comprar 10 acciones de un valor tecnológico antes de hacerlo con dinero de verdad?
* Rellena el formulario igual que antes, pero selecciona el entorno **`🧪 Simulación`**.
* No afectará tus números reales ni contaminará tus cuentas.

#### Ejemplo 3: Selector de Vistas de Cartera
En la parte superior de la cartera dispones de un conmutador con tres modos:
* 💼 **Cartera Real**: Solo muestra tu dinero auténtico y tus inversiones efectivas.
* 🧪 **Combinada (Real + Simulada)**: Te permite visualizar el impacto agregado si decidieras ejecutar las compras de prueba.
* 🔬 **Solo Simulaciones**: Observa exclusivamente tu laboratorio experimental y cómo evolucionan tus hipótesis con cotizaciones reales.

#### Ejemplo 4: Calculadora What-If en 1 Clic
En cualquier tarjeta de activo o en el botón **`🧪 Simular Compra`**:
1. Elige un activo y escribe un importe en euros (ej. `500 €`) o un número de títulos.
2. Obtendrás al instante:
   * **Nuevo Precio Medio (DCA)**: Si compraste en el pasado a 125 € y hoy cotiza a 110 €, verás con precisión cuánto desciende tu punto de equilibrio.
   * **Nuevo peso porcentual en cartera**: Evita sobreponderar involuntariamente una posición.
   * **Matriz de Sensibilidad**: Tabla calculada de ganancias y pérdidas ante caídas (-30%, -10%) y subidas (+10%, +50%, +100%).
   * **Proyección Compuesta**: Estimación de crecimiento a 3, 5, 10 y 20 años al 7% histórico.
   * Pulsa **`Guardar como Compra Simulada`** para registrarla con un clic.

---

### 3. Importación de Transacciones vía CSV

Puedes importar históricos masivos generados por tu bróker o tu propia hoja de cálculo:
1. Pulsa en **`📥 Importar CSV`**.
2. Sube un archivo CSV con las columnas estándar. El sistema acepta cabeceras en español o inglés:

```csv
Fecha,Ticker,Participaciones,Precio,Comisiones,Bróker,Nombre
2024-01-15,VWCE.DE,5.0,110.50,1.00,Trade Republic,Vanguard FTSE All-World
2024-02-15,IE00BK5BQT80,4.5,114.20,1.00,Trade Republic,Vanguard FTSE All-World
2024-03-15,AAPL,2.0,175.30,1.00,Trade Republic,Apple Inc.
```
*Soporta tanto Tickers (`VWCE.DE`) como códigos ISIN (`IE00BK5BQT80`).*

---

### 4. Zona de Peligro, Mantenimiento y Borrado Seguro

Al pie de la pestaña **Mi Cartera** se encuentra la **Zona de Peligro & Mantenimiento de Datos**, especialmente aislada y blindada contra accidentes.

```
┌────────────────────────────────────────────────────────────────────────┐
│ ⚠️ Zona de Peligro & Mantenimiento de Datos [Acciones Críticas]        │
├────────────────────────────────────┬───────────────────────────────────┤
│ 🗑️ Vaciar Cartera                   │ 🚨 Restablecer Base de Datos       │
│ • Elimina solo compras/ventas.     │ • Borrado total de fábrica.       │
│ • Conserva activos y reportes IA.  │ • Elimina todo de raíz.           │
│ [💾 Copia previa] [Vaciar Cartera] │ [💾 Copia previa] [Reset DB]      │
└────────────────────────────────────┴───────────────────────────────────┘
```

#### Protocolo de Seguridad en 3 Pasos:
Cuando abres cualquiera de las dos opciones destructivas:
1. **💾 Copia de Seguridad Previa Automática (Activa por defecto)**:  
   El sistema marca por defecto la casilla para descargar automáticamente un archivo `.db` con tus datos antes de proceder al borrado. Si no la quieres, debes desmarcarla expresamente.
2. **Doble Confirmación Obligatoria**:  
   Debes marcar conscientemente las dos casillas de verificación reconociendo el impacto de la acción.
3. **Palabra Clave `DELETE`**:  
   Debes teclear obligatoriamente la palabra **`DELETE`** (o `BORRAR`) en el campo de texto.  
   El botón de borrado permanece inactivo y bloqueado hasta completar todos los requisitos.

---

### 5. Escuela Financiera & Simuladores Interactivos

La pestaña **Escuela & Simuladores** contiene 6 módulos interactivos para formar el criterio del inversor a largo plazo:

1. **🃏 Tarjetas de Conceptos 3D (Flashcards)**:
   * 18 tarjetas interactivas giratorias con efecto 3D que explican conceptos como *DCA, Drawdown, TER, PER, FOGAIN, Volatilidad, Inflación y Coste de Oportunidad*.
   * Filtrables por categorías: *Básicos, Ratios, Psicología y Estrategia*.
2. **⏳ Máquina del Tiempo de Interés Compuesto**:
   * Deslizadores interactivos de aportación inicial, mensual, rentabilidad esperada y años.
   * Presets con un clic: *Reto del Café (100 €/mes)*, *Empezar Joven (200 €/mes a 35 años)*, *Ahorrador Fuerte (500 €/mes)* y *Jubilación Dorada (1000 €/mes)*.
3. **📉 Test del Crash Bursátil (6 Crisis Históricas Reales)**:
   * Pon a prueba tus emociones ante caídas históricas reales:
     * *COVID-19 (2020: -34% en 3 semanas)*
     * *Crisis Subprime / Lehman Brothers (2008: -50%)*
     * *Burbuja Punto-Com (2000: -78% en tecnológicas)*
     * *Subida de Tipos e Inflación (2022: -22%)*
     * *La Trampa del 'Chicharro' (-92% permanente)*
     * *El Lunes Negro de 1987 (-22.6% en un solo día)*
4. **💸 El Ladrón de Comisiones (TER Interactivo)**:
   * Demuestra visualmente cómo una comisión bancaria tradicional del 2.0% te arrebata entre 50.000 € y 120.000 € frente a un ETF indexado con 0.20% de TER.
5. **🎯 Desafío / Trivia del Inversor**:
   * Cuestionario aleatorio extraído de un banco de 15 preguntas con corrección pedagógica inmediata y medallas finales según tu puntuación.
6. **🧪 Simulador DCA What-If (Módulo 6)**:
   * Laboratorio integrado para proyectar el impacto de compras sin salir de la escuela.

---

### 6. Asistente de IA & Exportación de Datos

En la pestaña **IA & Exportación** tienes soberanía absoluta sobre tu información:

* **💾 Copia de Seguridad Completa (.db)**: Descarga directa del archivo SQLite con toda la base de datos para respaldo local.
* **📊 Descargar CSV de Operaciones**: Historial contable listo para abrir en Microsoft Excel, Google Sheets o LibreOffice.
* **🗄️ Descargar Snapshot JSON**: Estructura de datos completa para programadores o scripts de análisis.
* **🤖 Descargar Informe para IA (.MD)**: Documento preparado con todas tus métricas listo para arrastrar a cualquier IA externa.
* **✨ Auditoría con IA en Pantalla**: Si configuraste Ollama o una clave API en `.env`, puedes escribir una pregunta opcional (ej. *"¿Tengo demasiada exposición tecnológica en mi cartera?"*) y recibir un dictamen con principios Bogleheads.

---

## 💾 Copias de Seguridad, Respaldo y Restauración

### ¿Dónde están mis datos?
Toda tu información reside en un único archivo SQLite:
```
stockMarketAnalyzer/data/mercado.db
```
Este archivo está incluido en `.gitignore` para que nunca se suba accidentalmente a GitHub ni a repositorios públicos.

### ¿Cómo hacer un backup manual?
1. **Desde la aplicación web**: Ve a la pestaña **IA & Exportación** y haz clic en **`💾 Copia de Seguridad Completa`**.
2. **O desde la terminal**:
   ```bash
   cp data/mercado.db /ruta/a/tu/disco_externo_o_nube/mercado_backup_$(date +%Y%m%d).db
   ```

### ¿Cómo restaurar una copia de seguridad?
Si formateas tu equipo o cambias de ordenador:
1. Instala el proyecto de nuevo.
2. Detén la aplicación si está en ejecución (`docker compose down` o `Ctrl+C`).
3. Copia tu archivo de respaldo sobre `data/mercado.db`:
   ```bash
   cp /ruta/a/tu/copia_seguridad.db data/mercado.db
   ```
4. Arranca de nuevo FinanzAI. Todas tus transacciones, activos y notas estarán intactos.

---

## 📁 Estructura del Proyecto

```
stockMarketAnalyzer/
├── Dockerfile                  # Contenedor reproducible de producción
├── docker-compose.yml          # Mapeo persistente de datos en ./data
├── .env.example                # Plantilla documentada de configuración
├── .gitignore                  # Protege tu base de datos y secretos
├── requirements.txt            # Dependencias Python fijadas
├── iniciar.sh                  # Script de arranque rápido (Nativo o Docker)
├── README.md                   # Esta documentación completa
├── data/                       # Almacenamiento local persistente
│   ├── mercado.db              # Base de datos SQLite autocontenida
│   └── exports/                # Backups automáticos y descargas CSV/JSON/MD
├── app/
│   ├── main.py                 # Rutas de la API FastAPI y endpoints de backup
│   ├── config.py               # Gestión de variables de entorno y rutas
│   ├── database.py             # Esquema SQLite, migraciones y Connection.backup()
│   ├── services/
│   │   ├── market_data.py      # Cotizaciones Yahoo, históricos multianuales y What-If
│   │   ├── isin_service.py     # Resolución y validación ISO 6166 de códigos ISIN
│   │   ├── news_service.py     # Hemeroteca histórica y correlación de caídas
│   │   ├── tips_service.py     # Consejos de inversión Bogle/Buffett/Munger
│   │   ├── glossary_service.py # Diccionario de términos financieros
│   │   ├── exporter.py         # Generadores de CSV, JSON y prompt Markdown
│   │   └── ai_service.py       # Cliente agnóstico para IA (Local / Nube)
│   └── static/                 # Frontend SPA (Vanilla JS + Tailwind + Chart.js)
│       ├── index.html          # Interfaz de usuario completa
│       ├── css/style.css       # Estilos personalizados y animaciones 3D
│       └── js/app.js           # Lógica cliente, gráficos, modales y validaciones
```

---

## ❓ Preguntas Frecuentes (FAQ)

### ¿Necesito conectar mi cuenta bancaria o poner contraseñas?
**No.** Por diseño de seguridad, FinanzAI nunca se conecta a tus cuentas bancarias ni te pedirá credenciales. Eres tú quien anota las operaciones (manualmente o subiendo un CSV), manteniendo tus credenciales 100% aisladas.

### ¿Qué pasa si un día deja de existir Yahoo Finance o cambia su API?
FinanzAI almacena en caché local (`price_history`) cada dato consultado y utiliza SQLite local para todo el cálculo de rentabilidades. Tus datos y tus cálculos contables son independientes de servicios externos.

### ¿Funciona sin conexión a internet?
**Sí.** Toda la cartera contable, la escuela financiera, los simuladores What-If, el interés compuesto y las copias de seguridad funcionan offline. Solo se requiere conexión si deseas refrescar cotizaciones de mercado en tiempo real o consultar titulares de noticias.

### ¿Por qué fallaba la creación de entornos virtuales (`venv`) en Debian/Ubuntu/Mint?
En distribuciones como Ubuntu, Debian o Linux Mint, el paquete `python3-venv` (y su componente interno `ensurepip`) no viene incluido en la instalación estándar de Python. Cuando se ejecutaba `python3 -m venv venv`, el sistema arrojaba un error y dejaba una carpeta `./venv` dañada a medio crear.

El nuevo `./iniciar.sh` detecta tu distribución y la presencia de `python3-venv` **antes** de intentar crear el entorno. Si falta, te ofrece instalarlo automáticamente mediante `sudo apt-get install python3-venv python3-pip` o limpiarlo con la opción `[5] Reparar / Recrear entorno virtual`.

### ¿Por qué se recomienda Docker frente a Python local?
Docker aísla por completo el servidor FastAPI, la versión exacta de Python (3.12) y todas las librerías dentro de un contenedor autocontenido. Esto elimina discrepancias entre distribuciones de Linux, librerías del sistema faltantes o conflictos de versiones. Además, si no tienes Docker instalado, `./iniciar.sh` te asiste para instalarlo paso a paso en lugar de cambiar a Python de forma imprevista.

### ¿Cómo actualizar a una nueva versión del proyecto?
```bash
git pull origin main
# Si usas Docker:
docker compose up --build
# Si usas Python nativo:
./iniciar.sh
```
*Tus datos en `./data/mercado.db` permanecerán intactos tras la actualización.*

---

## 📜 Licencia

Proyecto de código abierto bajo la licencia [MIT](LICENSE). Siéntete libre de adaptarlo, auditarlo o mejorarlo para tu propio ahorro patrimonial.
