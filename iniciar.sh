#!/usr/bin/env bash
# ==============================================================================
# 📈 FinanzAI - Centro de Instalación y Control de Inicio Asistido
# ==============================================================================
# Script interactivo y asistido para usuarios de Linux.
# Detecta distribuciones, verifica dependencias del sistema, ayuda a instalar
# Docker o resolver problemas con entornos virtuales de Python (python3-venv).
# ==============================================================================

set -o pipefail

# ------------------------------------------------------------------------------
# Configuración visual y colores
# ------------------------------------------------------------------------------
if [ -t 1 ] && [ -z "${NO_COLOR:-}" ]; then
    BOLD='\033[1m'
    DIM='\033[2m'
    RED='\033[0;31m'
    GREEN='\033[0;32m'
    YELLOW='\033[1;33m'
    BLUE='\033[0;34m'
    CYAN='\033[0;36m'
    MAGENTA='\033[0;35m'
    NC='\033[0m'
else
    BOLD=''
    DIM=''
    RED=''
    GREEN=''
    YELLOW=''
    BLUE=''
    CYAN=''
    MAGENTA=''
    NC=''
fi

# Variables globales de control
RELOAD_FLAG="--reload"
DISTRO_NAME="Linux"
DISTRO_FAMILY="generic"
PKG_MANAGER=""
ARCH="$(uname -m 2>/dev/null || echo "x86_64")"
SUDO_CMD=""

# ------------------------------------------------------------------------------
# Detección de Distribución Linux y Gestor de Paquetes
# ------------------------------------------------------------------------------
detect_system() {
    if [ -f /etc/os-release ]; then
        # shellcheck disable=SC1091
        . /etc/os-release
        DISTRO_NAME="${PRETTY_NAME:-$NAME}"

        case "${ID:-}" in
            ubuntu|debian|linuxmint|pop|elementary|zorin|kali|raspbian)
                DISTRO_FAMILY="debian"
                PKG_MANAGER="apt-get"
                ;;
            fedora|rhel|centos|rocky|alma)
                DISTRO_FAMILY="rhel"
                PKG_MANAGER="dnf"
                command -v dnf &>/dev/null || PKG_MANAGER="yum"
                ;;
            arch|manjaro|endeavouros|garuda|artix|arcolinux)
                DISTRO_FAMILY="arch"
                PKG_MANAGER="pacman"
                ;;
            opensuse*|sles)
                DISTRO_FAMILY="suse"
                PKG_MANAGER="zypper"
                ;;
            alpine)
                DISTRO_FAMILY="alpine"
                PKG_MANAGER="apk"
                ;;
            *)
                # Analizar posibles ancestros en ID_LIKE
                for id_like in ${ID_LIKE:-}; do
                    case "$id_like" in
                        debian|ubuntu)
                            DISTRO_FAMILY="debian"
                            PKG_MANAGER="apt-get"
                            break
                            ;;
                        fedora|rhel|centos)
                            DISTRO_FAMILY="rhel"
                            PKG_MANAGER="dnf"
                            break
                            ;;
                        arch)
                            DISTRO_FAMILY="arch"
                            PKG_MANAGER="pacman"
                            break
                            ;;
                        suse|opensuse)
                            DISTRO_FAMILY="suse"
                            PKG_MANAGER="zypper"
                            break
                            ;;
                    esac
                done
                ;;
        esac
    fi

    # Búsqueda de respaldo si no se detectó por /etc/os-release
    if [ -z "$PKG_MANAGER" ]; then
        if command -v apt-get &>/dev/null; then
            PKG_MANAGER="apt-get"
            DISTRO_FAMILY="debian"
        elif command -v pacman &>/dev/null; then
            PKG_MANAGER="pacman"
            DISTRO_FAMILY="arch"
        elif command -v dnf &>/dev/null; then
            PKG_MANAGER="dnf"
            DISTRO_FAMILY="rhel"
        elif command -v zypper &>/dev/null; then
            PKG_MANAGER="zypper"
            DISTRO_FAMILY="suse"
        elif command -v apk &>/dev/null; then
            PKG_MANAGER="apk"
            DISTRO_FAMILY="alpine"
        fi
    fi

    # Determinar si se requiere sudo
    if [ "$(id -u)" -eq 0 ]; then
        SUDO_CMD=""
    elif command -v sudo &>/dev/null; then
        SUDO_CMD="sudo"
    else
        SUDO_CMD=""
    fi
}

# ------------------------------------------------------------------------------
# Comprobaciones de Estado del Sistema
# ------------------------------------------------------------------------------
get_docker_compose_cmd() {
    if docker compose version &>/dev/null; then
        echo "docker compose"
    elif command -v docker-compose &>/dev/null; then
        echo "docker-compose"
    else
        echo ""
    fi
}

is_port_8000_busy() {
    if command -v ss &>/dev/null; then
        ss -tuln 2>/dev/null | grep -E ':(8000)\s' &>/dev/null && return 0
    elif command -v lsof &>/dev/null; then
        lsof -i :8000 &>/dev/null && return 0
    elif command -v netstat &>/dev/null; then
        netstat -tuln 2>/dev/null | grep -E ':(8000)\s' &>/dev/null && return 0
    fi
    return 1
}

is_python_venv_broken() {
    if [ -d "venv" ]; then
        if [ ! -f "venv/bin/activate" ] || [ ! -x "venv/bin/python" ]; then
            return 0
        fi
        if ! venv/bin/python -c "import sys" &>/dev/null; then
            return 0
        fi
    fi
    return 1
}

# ------------------------------------------------------------------------------
# Pantalla de Banner Principal
# ------------------------------------------------------------------------------
print_banner() {
    echo -e "${CYAN}╔══════════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${CYAN}║${BOLD}          📈  FinanzAI - Centro de Instalación y Arranque          ${NC}${CYAN}║${NC}"
    echo -e "${CYAN}║${DIM}      Dashboard de Inversión y Ahorro a Largo Plazo (Local)       ${NC}${CYAN}║${NC}"
    echo -e "${CYAN}╚══════════════════════════════════════════════════════════════════╝${NC}"
    echo -e "  ${MAGENTA}🐧 Sistema:${NC} ${DISTRO_NAME} (${ARCH})  ${MAGENTA}📦 Gestor:${NC} ${PKG_MANAGER:-desconocido}"
    echo ""
}

# ------------------------------------------------------------------------------
# 4. Diagnóstico Completo del Sistema
# ------------------------------------------------------------------------------
run_diagnostic() {
    clear 2>/dev/null || true
    print_banner
    echo -e "${BOLD}🔍 DIAGNÓSTICO COMPLETO DEL ENTORNO${NC}"
    echo -e "──────────────────────────────────────────────────────────────────"

    # 1. Distro
    echo -e "• ${BOLD}Sistema Operativo:${NC} ${DISTRO_NAME} (${ARCH})"
    echo -e "• ${BOLD}Gestor de paquetes:${NC} ${PKG_MANAGER:-No detectado}"
    if [ "$(id -u)" -eq 0 ]; then
        echo -e "• ${BOLD}Privilegios:${NC} Usuario root"
    elif [ -n "$SUDO_CMD" ]; then
        echo -e "• ${BOLD}Privilegios:${NC} Usuario normal con 'sudo' disponible"
    else
        echo -e "• ${BOLD}Privilegios:${NC} ${YELLOW}Usuario normal sin 'sudo' detectado${NC}"
    fi
    echo ""

    # 2. Docker
    echo -e "${BOLD}🐳 ESTADO DE DOCKER (Opción Aislada Recomendada):${NC}"
    if command -v docker &>/dev/null; then
        local docker_ver
        docker_ver="$(docker --version 2>/dev/null | head -n 1)"
        echo -e "  - Motor Docker:      ${GREEN}[✓] Instalado${NC} (${docker_ver})"
        
        local compose_cmd
        compose_cmd="$(get_docker_compose_cmd)"
        if [ -n "$compose_cmd" ]; then
            local compose_ver
            compose_ver="$($compose_cmd version 2>/dev/null | head -n 1)"
            echo -e "  - Docker Compose:    ${GREEN}[✓] Instalado${NC} (${compose_cmd} - ${compose_ver})"
        else
            echo -e "  - Docker Compose:    ${RED}[✗] NO instalado${NC} (Falta plugin compose o docker-compose)"
        fi

        if docker info &>/dev/null; then
            echo -e "  - Daemon de Docker:  ${GREEN}[✓] Activo y accesible${NC} (Usuario tiene permisos)"
        else
            if [ -S /var/run/docker.sock ] && [ ! -w /var/run/docker.sock ]; then
                echo -e "  - Daemon de Docker:  ${YELLOW}[⚠️] Requiere permisos${NC} (Tu usuario no está en el grupo 'docker')"
            else
                echo -e "  - Daemon de Docker:  ${RED}[✗] Inactivo o detenido${NC} (Ejecuta 'sudo systemctl start docker')"
            fi
        fi
    else
        echo -e "  - Motor Docker:      ${RED}[✗] NO instalado${NC} (Puedes instalarlo desde este script)"
    fi
    echo ""

    # 3. Python
    echo -e "${BOLD}🐍 ESTADO DE PYTHON LOCAL:${NC}"
    if command -v python3 &>/dev/null; then
        local py_ver
        py_ver="$(python3 --version 2>/dev/null)"
        echo -e "  - Python 3:          ${GREEN}[✓] Instalado${NC} (${py_ver})"
        
        if python3 -c "import sys; exit(0 if sys.version_info >= (3, 10) else 1)" &>/dev/null; then
            echo -e "  - Compatibilidad:    ${GREEN}[✓] Compatible (>= 3.10)${NC}"
        else
            echo -e "  - Compatibilidad:    ${YELLOW}[⚠️] Versión antigua (< 3.10)${NC} (Podría fallar con dependencias actuales)"
        fi

        if python3 -c "import venv, ensurepip" &>/dev/null; then
            echo -e "  - Módulo 'venv':     ${GREEN}[✓] Disponible y operativo${NC}"
        else
            echo -e "  - Módulo 'venv':     ${RED}[✗] FALTA en el sistema${NC} (Debian/Ubuntu requieren 'python3-venv')"
        fi

        if command -v pip3 &>/dev/null || python3 -m pip --version &>/dev/null; then
            echo -e "  - Gestor 'pip':      ${GREEN}[✓] Instalado${NC}"
        else
            echo -e "  - Gestor 'pip':      ${YELLOW}[⚠️] No encontrado directamente${NC}"
        fi
    else
        echo -e "  - Python 3:          ${RED}[✗] NO instalado en el sistema${NC}"
    fi
    echo ""

    # 4. Entorno local del proyecto
    echo -e "${BOLD}📁 ESTADO DEL PROYECTO LOCAL:${NC}"
    if [ -d "venv" ]; then
        if is_python_venv_broken; then
            echo -e "  - Carpeta ./venv:    ${RED}[✗] Incompleta o corrupta${NC} (Usa la opción 5 para repararla)"
        else
            echo -e "  - Carpeta ./venv:    ${GREEN}[✓] Creada y funcional${NC}"
        fi
    else
        echo -e "  - Carpeta ./venv:    ${DIM}[⚪] No creada aún (Se creará al iniciar con Python)${NC}"
    fi

    if [ -f ".env" ]; then
        echo -e "  - Archivo .env:      ${GREEN}[✓] Configurado${NC}"
    elif [ -f ".env.example" ]; then
        echo -e "  - Archivo .env:      ${YELLOW}[⚪] Pendiente${NC} (Se creará copia automática de .env.example)"
    else
        echo -e "  - Archivo .env:      ${RED}[✗] Falta plantilla .env.example${NC}"
    fi

    if is_port_8000_busy; then
        echo -e "  - Puerto 8000:       ${YELLOW}[⚠️] OCUPADO por otro proceso${NC} (Podría entrar en conflicto)"
    else
        echo -e "  - Puerto 8000:       ${GREEN}[✓] Libre para FinanzAI${NC}"
    fi

    echo -e "──────────────────────────────────────────────────────────────────"
    echo -e "${CYAN}💡 Recomendación:${NC}"
    if command -v docker &>/dev/null && [ -n "$(get_docker_compose_cmd)" ] && docker info &>/dev/null; then
        echo -e "  Tu sistema está totalmente listo para ${BOLD}Docker (Opción 1)${NC}. Es la forma más rápida y aislada."
    elif command -v python3 &>/dev/null && python3 -c "import venv, ensurepip" &>/dev/null; then
        echo -e "  Tu sistema tiene Python con venv listo para ${BOLD}Python Local (Opción 2)${NC}."
    else
        echo -e "  Te sugerimos usar la ${BOLD}Opción 1${NC} (instalar Docker) o la ${BOLD}Opción 3${NC} (instalar dependencias faltantes)."
    fi
    echo ""
}

# ------------------------------------------------------------------------------
# Asistente: Instalar Docker y Docker Compose
# ------------------------------------------------------------------------------
install_docker_distro() {
    clear 2>/dev/null || true
    print_banner
    echo -e "${BOLD}🐳 ASISTENTE DE INSTALACIÓN AUTOMÁTICA DE DOCKER${NC}"
    echo -e "──────────────────────────────────────────────────────────────────"
    echo -e "Docker ejecutará FinanzAI dentro de un contenedor autocontenido."
    echo -e "Esto evita tener que lidiar con versiones de Python, venv o librerías."
    echo ""
    echo -e "• ${BOLD}Distribución detectada:${NC} ${DISTRO_NAME}"
    echo -e "• ${BOLD}Gestor de paquetes:${NC}    ${PKG_MANAGER:-desconocido}"
    echo ""

    if [ -z "$PKG_MANAGER" ]; then
        echo -e "${RED}❌ No se pudo identificar el gestor de paquetes de tu distribución Linux.${NC}"
        echo -e "Por favor instala Docker manualmente siguiendo la documentación oficial:"
        echo -e "👉 https://docs.docker.com/engine/install/"
        return 1
    fi

    if [ -z "$SUDO_CMD" ] && [ "$(id -u)" -ne 0 ]; then
        echo -e "${RED}❌ Se requieren permisos de superusuario (root o sudo) para instalar paquetes.${NC}"
        return 1
    fi

    echo -e "FinanzAI ejecutará los comandos necesarios para instalar Docker y Docker Compose."
    read -r -p "¿Deseas proceder con la instalación ahora? [S/n]: " resp
    resp="${resp:-S}"
    if [[ ! "$resp" =~ ^[sSyY]$ ]]; then
        echo -e "${YELLOW}Instalación cancelada por el usuario.${NC}"
        return 0
    fi

    echo ""
    echo -e "${CYAN}📥 Iniciando instalación de Docker...${NC}"

    case "$DISTRO_FAMILY" in
        arch)
            echo -e "Ejecutando: ${SUDO_CMD} pacman -Sy --needed --noconfirm docker docker-compose"
            $SUDO_CMD pacman -Sy --needed --noconfirm docker docker-compose
            ;;
        debian)
            # Instalar dependencias previas de curl
            echo -e "Actualizando lista de paquetes e instalando certificados..."
            $SUDO_CMD apt-get update -y
            $SUDO_CMD apt-get install -y ca-certificates curl gnupg

            # Intentar el script oficial de Docker
            echo -e "Descargando instalador oficial de Docker..."
            if curl -fsSL https://get.docker.com -o /tmp/get-docker.sh; then
                $SUDO_CMD sh /tmp/get-docker.sh
                rm -f /tmp/get-docker.sh
            else
                echo -e "${YELLOW}Aviso: Falló script oficial. Instalando paquetes directos del repositorio...${NC}"
                $SUDO_CMD apt-get install -y docker.io docker-compose-v2
            fi
            ;;
        rhel)
            echo -e "Instalando paquetes previos..."
            $SUDO_CMD "$PKG_MANAGER" install -y curl
            if curl -fsSL https://get.docker.com -o /tmp/get-docker.sh; then
                $SUDO_CMD sh /tmp/get-docker.sh
                rm -f /tmp/get-docker.sh
            else
                $SUDO_CMD "$PKG_MANAGER" install -y moby-engine docker-compose || $SUDO_CMD "$PKG_MANAGER" install -y docker-ce docker-compose-plugin
            fi
            ;;
        suse)
            $SUDO_CMD zypper refresh
            $SUDO_CMD zypper install -y docker docker-compose
            ;;
        alpine)
            $SUDO_CMD apk update
            $SUDO_CMD apk add docker docker-cli-compose
            ;;
        *)
            echo -e "${RED}Familia de distribución no soportada directamente para autoinstalación.${NC}"
            return 1
            ;;
    esac

    # Habilitar e iniciar servicio Docker
    echo ""
    echo -e "${CYAN}⚙️ Activando e iniciando el servicio de Docker...${NC}"
    if command -v systemctl &>/dev/null; then
        $SUDO_CMD systemctl enable --now docker 2>/dev/null || true
    elif command -v service &>/dev/null; then
        $SUDO_CMD service docker start 2>/dev/null || true
    elif command -v rc-update &>/dev/null; then
        $SUDO_CMD rc-update add docker boot 2>/dev/null || true
        $SUDO_CMD service docker start 2>/dev/null || true
    fi

    # Agregar usuario al grupo docker
    local current_user="${USER:-$(whoami)}"
    if [ "$current_user" != "root" ]; then
        echo -e "${CYAN}👤 Añadiendo a '$current_user' al grupo 'docker' para no requerir sudo...${NC}"
        $SUDO_CMD usermod -aG docker "$current_user" 2>/dev/null || $SUDO_CMD adduser "$current_user" docker 2>/dev/null || true
    fi

    echo ""
    if command -v docker &>/dev/null; then
        echo -e "${GREEN}🎉 ¡Docker se ha instalado correctamente!${NC}"
        echo -e "${CYAN}💡 Nota importante de Linux:${NC}"
        echo -e "Para que tu usuario pueda usar Docker sin 'sudo', los cambios de grupo"
        echo -e "se aplicarán al reiniciar sesión o ejecutando: ${BOLD}newgrp docker${NC}"
    else
        echo -e "${RED}⚠️ No se pudo verificar la instalación de Docker. Por favor revisa los mensajes superiores.${NC}"
    fi
}

# ------------------------------------------------------------------------------
# Asistente: Instalar dependencias de Python del sistema (python3-venv, pip)
# ------------------------------------------------------------------------------
install_python_deps_distro() {
    clear 2>/dev/null || true
    print_banner
    echo -e "${BOLD}🐍 ASISTENTE DE DEPENDENCIAS DE PYTHON DEL SISTEMA${NC}"
    echo -e "──────────────────────────────────────────────────────────────────"
    echo -e "💡 ¿Por qué es necesario este paso?"
    echo -e "En distribuciones como Ubuntu, Debian, Linux Mint o Pop!_OS, Python viene"
    echo -e "dividido en varios paquetes. El comando 'python3 -m venv venv' falla por"
    echo -e "defecto si no está instalado el paquete del sistema ${BOLD}python3-venv${NC}."
    echo ""
    echo -e "• ${BOLD}Distribución detectada:${NC} ${DISTRO_NAME}"
    echo -e "• ${BOLD}Gestor de paquetes:${NC}    ${PKG_MANAGER:-desconocido}"
    echo ""

    if [ -z "$PKG_MANAGER" ]; then
        echo -e "${RED}❌ No se detectó un gestor de paquetes soportado.${NC}"
        return 1
    fi

    if [ -z "$SUDO_CMD" ] && [ "$(id -u)" -ne 0 ]; then
        echo -e "${RED}❌ Se requieren permisos de superusuario (root o sudo) para instalar paquetes.${NC}"
        return 1
    fi

    read -r -p "¿Deseas instalar las dependencias de Python del sistema ahora? [S/n]: " resp
    resp="${resp:-S}"
    if [[ ! "$resp" =~ ^[sSyY]$ ]]; then
        echo -e "${YELLOW}Instalación cancelada por el usuario.${NC}"
        return 0
    fi

    echo ""
    echo -e "${CYAN}📥 Instalando librerías y utilidades de Python...${NC}"

    case "$DISTRO_FAMILY" in
        debian)
            echo -e "Ejecutando: ${SUDO_CMD} apt-get update && ${SUDO_CMD} apt-get install -y python3 python3-venv python3-pip build-essential"
            $SUDO_CMD apt-get update -y
            $SUDO_CMD apt-get install -y python3 python3-venv python3-pip build-essential curl
            ;;
        arch)
            echo -e "Ejecutando: ${SUDO_CMD} pacman -Sy --needed --noconfirm python python-pip python-virtualenv base-devel"
            $SUDO_CMD pacman -Sy --needed --noconfirm python python-pip python-virtualenv base-devel
            ;;
        rhel)
            echo -e "Ejecutando: ${SUDO_CMD} ${PKG_MANAGER} install -y python3 python3-pip python3-virtualenv gcc"
            $SUDO_CMD "$PKG_MANAGER" install -y python3 python3-pip python3-virtualenv gcc
            ;;
        suse)
            echo -e "Ejecutando: ${SUDO_CMD} zypper install -y python3 python3-pip python3-virtualenv gcc"
            $SUDO_CMD zypper install -y python3 python3-pip python3-virtualenv gcc
            ;;
        alpine)
            echo -e "Ejecutando: ${SUDO_CMD} apk add python3 py3-pip py3-virtualenv build-base"
            $SUDO_CMD apk add python3 py3-pip py3-virtualenv build-base
            ;;
        *)
            echo -e "${RED}Distribución no soportada automáticamente.${NC}"
            return 1
            ;;
    esac

    echo ""
    if python3 -c "import venv, ensurepip" &>/dev/null; then
        echo -e "${GREEN}🎉 ¡Dependencias del sistema instaladas con éxito!${NC}"
        echo -e "El módulo 'venv' ahora está operativo para crear entornos virtuales."
    else
        echo -e "${YELLOW}⚠️ Se instalaron los paquetes pero 'venv' aún no responde correctamente.${NC}"
    fi
}

# ------------------------------------------------------------------------------
# 5. Reparar / Recrear Entorno Virtual de Python
# ------------------------------------------------------------------------------
repair_venv() {
    clear 2>/dev/null || true
    print_banner
    echo -e "${BOLD}🔄 RECONSTRUCTOR DE ENTORNO VIRTUAL DE PYTHON (./venv)${NC}"
    echo -e "──────────────────────────────────────────────────────────────────"
    echo -e "Esta herramienta es útil si:"
    echo -e "  1. La instalación previa falló a mitad de camino y el venv quedó roto."
    echo -e "  2. Cambiaste de versión de Python y las librerías dan errores."
    echo -e "  3. Deseas empezar de cero con un entorno limpio."
    echo ""
    echo -e "${YELLOW}⚠️ Se eliminará completamente la carpeta './venv' y se volverá a crear.${NC}"
    echo -e "${GREEN}✓ Tus datos en './data/mercado.db' NO se tocarán.${NC}"
    echo ""

    read -r -p "¿Estás seguro de que deseas reconstruir ./venv? [s/N]: " resp
    if [[ ! "$resp" =~ ^[sSyY]$ ]]; then
        echo -e "${CYAN}Operación cancelada.${NC}"
        return 0
    fi

    # Verificar que el sistema tenga venv
    if ! python3 -c "import venv, ensurepip" &>/dev/null; then
        echo ""
        echo -e "${RED}❌ Tu Python del sistema aún no tiene soporte para venv.${NC}"
        echo -e "Debes instalar 'python3-venv' antes de poder recrearlo."
        read -r -p "¿Deseas instalarlo ahora automáticamente? [S/n]: " inst_resp
        inst_resp="${inst_resp:-S}"
        if [[ "$inst_resp" =~ ^[sSyY]$ ]]; then
            install_python_deps_distro
        else
            return 1
        fi
    fi

    echo ""
    if [ -d "venv" ]; then
        echo -e "${CYAN}🗑️ Eliminando entorno virtual anterior...${NC}"
        rm -rf venv
    fi

    echo -e "${CYAN}📦 Creando entorno virtual nuevo...${NC}"
    if ! python3 -m venv venv; then
        echo -e "${RED}❌ Error crítico al crear el entorno virtual con 'python3 -m venv venv'.${NC}"
        return 1
    fi

    echo -e "${CYAN}📥 Instalando librerías desde requirements.txt...${NC}"
    # shellcheck disable=SC1091
    source venv/bin/activate
    pip install --no-cache-dir -r requirements.txt

    echo ""
    echo -e "${GREEN}🎉 ¡Entorno virtual ./venv reparado y actualizado exitosamente!${NC}"
}

# ------------------------------------------------------------------------------
# 1. Iniciar con Docker (Opción Recomendada)
# ------------------------------------------------------------------------------
start_with_docker() {
    clear 2>/dev/null || true
    print_banner
    echo -e "${BOLD}🐳 INICIANDO FINANZAI CON DOCKER COMPOSE${NC}"
    echo -e "──────────────────────────────────────────────────────────────────"

    # Verificar si Docker está instalado
    if ! command -v docker &>/dev/null; then
        echo -e "${RED}❌ Docker no está instalado en tu sistema (${DISTRO_NAME}).${NC}"
        echo ""
        echo -e "FinanzAI ${BOLD}NO cambiará automáticamente a Python a tus espaldas${NC},"
        echo -e "porque seleccionaste el modo contenedor."
        echo ""
        echo -e "¿Deseas que FinanzAI instale Docker y Docker Compose automáticamente para ti?"
        read -r -p "Instalar Docker ahora con tu gestor (${PKG_MANAGER:-paquetes})? [S/n]: " inst_resp
        inst_resp="${inst_resp:-S}"
        if [[ "$inst_resp" =~ ^[sSyY]$ ]]; then
            install_docker_distro
            echo ""
            if ! command -v docker &>/dev/null; then
                echo -e "${RED}❌ No se pudo completar la instalación de Docker. Abortando inicio.${NC}"
                return 1
            fi
        else
            echo -e "${YELLOW}Inicio con Docker cancelado. Puedes usar la opción 2 para Python local.${NC}"
            return 1
        fi
    fi

    # Verificar si Compose está disponible
    local compose_cmd
    compose_cmd="$(get_docker_compose_cmd)"
    if [ -z "$compose_cmd" ]; then
        echo -e "${RED}❌ Docker está instalado, pero no se encontró 'docker compose' ni 'docker-compose'.${NC}"
        read -r -p "¿Deseas ejecutar el instalador para configurar Compose? [S/n]: " comp_resp
        comp_resp="${comp_resp:-S}"
        if [[ "$comp_resp" =~ ^[sSyY]$ ]]; then
            install_docker_distro
            compose_cmd="$(get_docker_compose_cmd)"
            if [ -z "$compose_cmd" ]; then
                echo -e "${RED}❌ Sigue sin encontrarse docker compose. Abortando.${NC}"
                return 1
            fi
        else
            return 1
        fi
    fi

    # Verificar si el daemon de Docker está activo
    local use_sudo_for_docker=false
    if ! docker info &>/dev/null; then
        echo -e "${YELLOW}⚠️ No se puede comunicar con el servicio de Docker.${NC}"
        
        # Caso 1: El servicio está apagado
        if [ ! -S /var/run/docker.sock ]; then
            echo -e "El demonio de Docker parece estar detenido."
            if [ -n "$SUDO_CMD" ]; then
                read -r -p "¿Deseas iniciar el servicio con 'sudo systemctl start docker'? [S/n]: " srv_resp
                srv_resp="${srv_resp:-S}"
                if [[ "$srv_resp" =~ ^[sSyY]$ ]]; then
                    $SUDO_CMD systemctl start docker 2>/dev/null || $SUDO_CMD service docker start 2>/dev/null || true
                    sleep 2
                fi
            fi
        fi

        # Caso 2: Falta de permisos en socket
        if ! docker info &>/dev/null; then
            if [ -n "$SUDO_CMD" ] && $SUDO_CMD docker info &>/dev/null; then
                echo -e "${YELLOW}ℹ️ Tu usuario no tiene permisos sobre /var/run/docker.sock.${NC}"
                read -r -p "¿Deseas arrancar Docker Compose usando 'sudo'? [S/n]: " sudo_resp
                sudo_resp="${sudo_resp:-S}"
                if [[ "$sudo_resp" =~ ^[sSyY]$ ]]; then
                    use_sudo_for_docker=true
                else
                    echo -e "${RED}No se puede continuar sin acceso al servicio Docker.${NC}"
                    return 1
                fi
            else
                echo -e "${RED}❌ No se pudo conectar con Docker. Asegúrate de que el servicio esté iniciado.${NC}"
                return 1
            fi
        fi
    fi

    # Preparar archivo .env si no existe
    if [ ! -f ".env" ] && [ -f ".env.example" ]; then
        echo -e "📄 Creando archivo .env inicial a partir de .env.example..."
        cp .env.example .env
    fi

    # Preparar directorios persistentes
    mkdir -p data/exports

    # Advertencia de puerto 8000
    if is_port_8000_busy; then
        echo -e "${YELLOW}⚠️ Advertencia: El puerto 8000 ya está en uso en tu máquina.${NC}"
        echo -e "Si ya tienes una instancia anterior de FinanzAI corriendo, el nuevo contenedor fallará al enlazar el puerto."
        read -r -p "¿Deseas intentar levantar el contenedor de todas formas? [S/n]: " port_resp
        port_resp="${port_resp:-S}"
        if [[ ! "$port_resp" =~ ^[sSyY]$ ]]; then
            return 1
        fi
    fi

    echo ""
    echo -e "${GREEN}🚀 Levantando contenedor FinanzAI con Docker Compose...${NC}"
    echo -e "🌐 Una vez iniciado, abre en tu navegador: ${BOLD}${CYAN}http://localhost:8000${NC}"
    echo -e "${DIM}(Presiona Ctrl+C para detener el contenedor en cualquier momento)${NC}"
    echo -e "──────────────────────────────────────────────────────────────────"

    if [ "$use_sudo_for_docker" = true ]; then
        exec $SUDO_CMD $compose_cmd up --build
    else
        exec $compose_cmd up --build
    fi
}

# ------------------------------------------------------------------------------
# 2. Iniciar con Python Local (Entorno Virtual)
# ------------------------------------------------------------------------------
start_with_python() {
    clear 2>/dev/null || true
    print_banner
    echo -e "${BOLD}🐍 INICIANDO FINANZAI CON PYTHON LOCAL (VENV)${NC}"
    echo -e "──────────────────────────────────────────────────────────────────"

    # 1. Comprobar Python3
    if ! command -v python3 &>/dev/null; then
        echo -e "${RED}❌ Python 3 no está instalado en tu sistema.${NC}"
        read -r -p "¿Deseas instalar Python 3 y sus dependencias ahora? [S/n]: " inst_py
        inst_py="${inst_py:-S}"
        if [[ "$inst_py" =~ ^[sSyY]$ ]]; then
            install_python_deps_distro
            if ! command -v python3 &>/dev/null; then
                echo -e "${RED}No se pudo instalar Python 3. Abortando.${NC}"
                return 1
            fi
        else
            return 1
        fi
    fi

    # 2. Comprobar versión mínima
    if ! python3 -c "import sys; exit(0 if sys.version_info >= (3, 10) else 1)" &>/dev/null; then
        echo -e "${YELLOW}⚠️ Se detectó $(python3 --version), pero se recomienda Python 3.10 o superior.${NC}"
        read -r -p "¿Deseas continuar de todos modos? [s/N]: " old_resp
        if [[ ! "$old_resp" =~ ^[sSyY]$ ]]; then
            return 1
        fi
    fi

    # 3. Comprobar módulo 'venv' (Problema habitual en Debian/Ubuntu)
    if ! python3 -c "import venv, ensurepip" &>/dev/null; then
        echo -e "${RED}❌ Tu instalación de Python NO tiene el módulo estándar 'venv'.${NC}"
        echo -e "${YELLOW}💡 Causa habitual:${NC} En distribuciones derivadas de Debian/Ubuntu (Mint, Ubuntu, Pop!_OS),"
        echo -e "el paquete de entornos virtuales no viene preinstalado con Python."
        echo ""
        read -r -p "¿Deseas que FinanzAI instale 'python3-venv' automáticamente con $PKG_MANAGER? [S/n]: " fix_venv
        fix_venv="${fix_venv:-S}"
        if [[ "$fix_venv" =~ ^[sSyY]$ ]]; then
            install_python_deps_distro
            if ! python3 -c "import venv, ensurepip" &>/dev/null; then
                echo -e "${RED}❌ Sigue faltando el módulo 'venv'. No se puede continuar.${NC}"
                return 1
            fi
        else
            echo -e "${YELLOW}Para resolverlo manualmente en tu terminal, ejecuta:${NC}"
            echo -e "  sudo apt-get install python3-venv python3-pip"
            return 1
        fi
    fi

    # 4. Comprobar integridad de ./venv
    if is_python_venv_broken; then
        echo -e "${YELLOW}⚠️ Se detectó una carpeta './venv' incompleta o dañada.${NC}"
        echo -e "Limpiando y creando un entorno virtual nuevo..."
        rm -rf venv
    fi

    if [ ! -d "venv" ]; then
        echo -e "📦 Creando entorno virtual aislado en './venv'..."
        if ! python3 -m venv venv; then
            echo -e "${RED}❌ Falló la creación del entorno virtual con 'python3 -m venv venv'.${NC}"
            echo -e "Revisa si tienes paquetes pendientes o permisos insuficientes."
            return 1
        fi
        
        # shellcheck disable=SC1091
        source venv/bin/activate
        echo -e "📥 Instalando dependencias desde requirements.txt..."
        pip install -r requirements.txt
    else
        # shellcheck disable=SC1091
        source venv/bin/activate
        # Comprobar si faltan librerías clave
        if ! python3 -c "import fastapi, uvicorn, pandas, yfinance" &>/dev/null; then
            echo -e "📥 Se detectaron dependencias pendientes. Instalando requirements.txt..."
            pip install -r requirements.txt
        fi
    fi

    # 5. Preparar archivo .env
    if [ ! -f ".env" ] && [ -f ".env.example" ]; then
        echo -e "📄 Creando archivo .env inicial a partir de .env.example..."
        cp .env.example .env
    fi

    # 6. Preparar directorios persistentes
    mkdir -p data/exports

    # 7. Comprobar puerto 8000
    if is_port_8000_busy; then
        echo -e "${YELLOW}⚠️ Advertencia: El puerto 8000 ya parece estar en uso.${NC}"
        echo -e "Si Uvicorn reporta un error de 'Address already in use', detén el proceso previo."
    fi

    # Prevenir bloqueos del observador de archivos (WatchFiles) en discos externos o particiones Btrfs/NFS
    export WATCHFILES_FORCE_POLLING=true

    echo ""
    echo -e "${GREEN}🚀 Arrancando servidor web en ${BOLD}${CYAN}http://localhost:8000${NC}"
    echo -e "${DIM}(Presiona Ctrl+C para detener el servidor)${NC}"
    echo -e "──────────────────────────────────────────────────────────────────"
    
    exec python3 -m uvicorn app.main:app --host 0.0.0.0 --port 8000 $RELOAD_FLAG
}

# ------------------------------------------------------------------------------
# Submenú: Asistente de Instalación de Dependencias
# ------------------------------------------------------------------------------
submenu_installer() {
    while true; do
        clear 2>/dev/null || true
        print_banner
        echo -e "${BOLD}🛠️  ASISTENTE DE INSTALACIÓN DE DEPENDENCIAS DEL SISTEMA${NC}"
        echo -e "──────────────────────────────────────────────────────────────────"
        echo -e "  [1] 🐳 Instalar Docker y Docker Compose para ${DISTRO_NAME}"
        echo -e "  [2] 🐍 Instalar Python 3, python3-venv y pip para ${DISTRO_NAME}"
        echo -e "  [3] 📦 Instalar TODO (Docker + Python + herramientas de compilación)"
        echo -e "  [0] ↩️  Volver al Menú Principal"
        echo -e "──────────────────────────────────────────────────────────────────"
        read -r -p "Selecciona una opción [0-3]: " sub_opt || break
        case "$sub_opt" in
            1)
                install_docker_distro
                echo ""
                read -r -p "Presiona Enter para continuar..." _
                ;;
            2)
                install_python_deps_distro
                echo ""
                read -r -p "Presiona Enter para continuar..." _
                ;;
            3)
                install_docker_distro
                echo ""
                install_python_deps_distro
                echo ""
                read -r -p "Presiona Enter para continuar..." _
                ;;
            0)
                break
                ;;
            *)
                echo -e "${RED}Opción no válida.${NC}"
                sleep 1
                ;;
        esac
    done
}

# ------------------------------------------------------------------------------
# Menú Principal Interactivo
# ------------------------------------------------------------------------------
show_menu() {
    clear 2>/dev/null || true
    print_banner
    echo -e "${BOLD}¿Cómo deseas ejecutar o configurar FinanzAI?${NC}"
    echo ""
    echo -e "  ${BOLD}[1] 🐳 Iniciar con Docker (Recomendado)${NC}"
    echo -e "      ${DIM}→ Aislamiento total en contenedor. No toca Python en tu sistema.${NC}"
    echo -e "      ${DIM}→ Si Docker no está instalado, te ayudará a instalarlo paso a paso.${NC}"
    echo ""
    echo -e "  ${BOLD}[2] 🐍 Iniciar con Python Local (Entorno Virtual)${NC}"
    echo -e "      ${DIM}→ Ejecuta la app directamente con Uvicorn y entorno './venv'.${NC}"
    echo -e "      ${DIM}→ Detecta y corrige problemas con 'python3-venv' automáticamente.${NC}"
    echo ""
    echo -e "  ${BOLD}[3] 🛠️  Instalar dependencias del sistema (Docker / Python / venv)${NC}"
    echo -e "      ${DIM}→ Asistente para instalar paquetes del sistema operativo según tu distro.${NC}"
    echo ""
    echo -e "  ${BOLD}[4] 🔍 Diagnóstico y comprobación de requisitos${NC}"
    echo -e "      ${DIM}→ Inspecciona Docker, Compose, Python, venv, puertos y permisos.${NC}"
    echo ""
    echo -e "  ${BOLD}[5] 🔄 Reparar / Recrear entorno virtual de Python${NC}"
    echo -e "      ${DIM}→ Elimina y reconstruye ./venv desde cero si hay librerías dañadas.${NC}"
    echo ""
    echo -e "  ${BOLD}[0] 🚪 Salir${NC}"
    echo -e "──────────────────────────────────────────────────────────────────"
    read -r -p "Selecciona una opción [0-5]: " main_opt || { echo ""; exit 0; }
    case "$main_opt" in
        1)
            if ! start_with_docker; then
                echo ""
                read -r -p "Presiona Enter para volver al menú..." _ || true
            fi
            ;;
        2)
            if ! start_with_python; then
                echo ""
                read -r -p "Presiona Enter para volver al menú..." _ || true
            fi
            ;;
        3)
            submenu_installer
            ;;
        4)
            run_diagnostic
            read -r -p "Presiona Enter para volver al menú..." _ || true
            ;;
        5)
            repair_venv
            read -r -p "Presiona Enter para volver al menú..." _ || true
            ;;
        0|q|Q)
            echo -e "\n👋 ¡Hasta pronto! Tus datos están a salvo en ./data."
            exit 0
            ;;
        *)
            echo -e "${RED}Opción no válida.${NC}"
            sleep 1
            ;;
    esac
}

# ------------------------------------------------------------------------------
# Ayuda por línea de comandos
# ------------------------------------------------------------------------------
show_help() {
    print_banner
    echo -e "${BOLD}MODO DE USO:${NC}"
    echo -e "  ./iniciar.sh                  Abre el menú interactivo con asistente de instalación."
    echo -e "  ./iniciar.sh --docker         Arranca directamente con Docker Compose."
    echo -e "  ./iniciar.sh --python         Arranca directamente con Python local (venv)."
    echo -e "  ./iniciar.sh --diagnostico    Ejecuta el diagnóstico de requisitos y sale."
    echo -e "  ./iniciar.sh --install-docker Asistente para instalar Docker en tu distro."
    echo -e "  ./iniciar.sh --install-deps   Asistente para instalar python3-venv y pip."
    echo -e "  ./iniciar.sh --repair-venv    Reconstruye ./venv desde cero limpiamente."
    echo -e "  ./iniciar.sh --no-reload      Desactiva el modo recarga automática de Uvicorn."
    echo -e "  ./iniciar.sh --help           Muestra esta ayuda."
    echo ""
}

# ------------------------------------------------------------------------------
# Punto de Entrada Principal (Main)
# ------------------------------------------------------------------------------
detect_system

# Procesamiento de banderas / argumentos
DIRECT_ACTION=""
for arg in "$@"; do
    case "$arg" in
        --docker|-d)
            DIRECT_ACTION="docker"
            ;;
        --python|-p)
            DIRECT_ACTION="python"
            ;;
        --diagnostico|--check|-c)
            DIRECT_ACTION="diagnostic"
            ;;
        --install-docker)
            DIRECT_ACTION="install_docker"
            ;;
        --install-deps|--install-python-deps)
            DIRECT_ACTION="install_python_deps"
            ;;
        --repair-venv)
            DIRECT_ACTION="repair_venv"
            ;;
        --no-reload)
            RELOAD_FLAG=""
            ;;
        --help|-h)
            show_help
            exit 0
            ;;
    esac
done

if [ -n "$DIRECT_ACTION" ]; then
    case "$DIRECT_ACTION" in
        docker)
            start_with_docker || exit 1
            ;;
        python)
            start_with_python || exit 1
            ;;
        diagnostic)
            run_diagnostic
            exit 0
            ;;
        install_docker)
            install_docker_distro || exit 1
            exit 0
            ;;
        install_python_deps)
            install_python_deps_distro || exit 1
            exit 0
            ;;
        repair_venv)
            repair_venv || exit 1
            exit 0
            ;;
    esac
fi

# Bucle del Menú Principal
trap 'echo -e "\n\n👋 Saliendo de FinanzAI..."; exit 0' INT TERM
while true; do
    show_menu
done
