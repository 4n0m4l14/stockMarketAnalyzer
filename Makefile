.PHONY: up down restart logs health backup

up:
	docker compose up -d --build

down:
	docker compose down

restart:
	docker compose restart

logs:
	docker compose logs -f --tail=100

health:
	@curl -fsS http://127.0.0.1:$${PORT:-8000}/api/health && echo ""

backup:
	@mkdir -p backups
	@if [ -f data/mercado.db ]; then \
		cp data/mercado.db "backups/mercado_$$(date +%Y%m%d_%H%M%S).db" && \
		echo "Backup guardado en backups/"; \
	else \
		echo "No existe data/mercado.db todavía."; \
	fi
