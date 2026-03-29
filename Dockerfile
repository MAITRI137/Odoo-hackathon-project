FROM node:20-bookworm-slim

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update \
  && apt-get install -y --no-install-recommends \
    curl \
    dumb-init \
    postgresql \
    postgresql-contrib \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci

COPY . .

ENV DATABASE_URL="postgresql://expenseflow:expenseflow@127.0.0.1:5432/expenseflow?schema=public"
ENV NEXTAUTH_SECRET="expenseflow-docker-build-secret"
ENV UPLOAD_DIR="/app/public/uploads"
ENV NEXT_TELEMETRY_DISABLED="1"
ENV SMTP_HOST=""
ENV SMTP_PORT=""
ENV SMTP_USER=""
ENV SMTP_PASS=""
ENV SMTP_FROM=""

RUN mkdir -p /app/public/uploads /app/.cache/expenseflow /var/lib/postgresql/data /var/run/postgresql \
  && chown -R postgres:postgres /var/lib/postgresql /var/run/postgresql \
  && chmod +x /app/docker/entrypoint.sh \
  && npm run build

EXPOSE 3000

ENTRYPOINT ["dumb-init", "--", "/app/docker/entrypoint.sh"]
