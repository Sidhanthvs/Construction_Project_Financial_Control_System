FROM node:20-bookworm-slim AS frontend-builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY index.html ./
COPY postcss.config.mjs ./
COPY vite.config.ts ./
COPY src ./src

ENV VITE_APP_BASENAME=/app
ENV VITE_PUBLIC_BASE=/static/frontend/
ENV VITE_OUT_DIR=construction_finance/static/frontend

RUN npm run build


FROM python:3.12-slim AS app

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
ENV DJANGO_DEBUG=false

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends build-essential libpq-dev \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY construction_finance ./construction_finance
COPY --from=frontend-builder /app/construction_finance/static/frontend ./construction_finance/static/frontend
COPY docker-entrypoint.sh ./docker-entrypoint.sh

RUN chmod +x docker-entrypoint.sh \
    && python construction_finance/manage.py collectstatic --noinput

EXPOSE 8000

CMD ["./docker-entrypoint.sh"]

