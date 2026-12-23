# Construir desde la RAÍZ del repositorio:
#   docker build -f services/intelligence/Dockerfile -t florece-scraper .
FROM python:3.12-slim-bookworm
ENV PYTHONUNBUFFERED=1 PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
WORKDIR /app

COPY services/intelligence/requirements.txt services/intelligence/
# libatomic1: la necesita el ejecutable de Playwright en la imagen slim.
RUN apt-get update && apt-get install -y --no-install-recommends libatomic1 \
    && pip install --no-cache-dir -r services/intelligence/requirements.txt \
    && playwright install --with-deps chrome \
    && rm -rf /var/lib/apt/lists/*

# Solo el código: las capturas y datos locales no entran en la imagen.
COPY shared shared
COPY services/intelligence/src services/intelligence/src

RUN useradd --create-home scraper
USER scraper

# Exige EXPO_PUBLIC_SCRAPER_TOKEN (o SCRAPER_TOKEN). El puerto lo da PORT.
CMD ["python", "services/intelligence/src/serve_tiktok.py", "--lan"]
