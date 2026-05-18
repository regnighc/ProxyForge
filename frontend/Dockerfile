# ── Stage 1: Build the React app ──────────────────────────────────────────
FROM node:20-alpine AS builder

LABEL stage="builder"

WORKDIR /app

# Install dependencies first (cached layer)
COPY package.json ./
RUN npm install

# Copy source and build
COPY index.html vite.config.js ./
COPY src ./src

RUN npm run build

# ── Stage 2: Serve with Nginx ──────────────────────────────────────────────
FROM nginx:1.27-alpine AS production

LABEL maintainer="ProxyForge"
LABEL description="Card Proxy Maker — Frontend (Nginx)"

# Copy built assets
COPY --from=builder /app/dist /usr/share/nginx/html

# Replace default nginx config with our SPA config
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Remove default nginx.conf server block (we handle everything in default.conf)
RUN rm -f /etc/nginx/conf.d/default.conf.dpkg-dist 2>/dev/null || true

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost/index.html || exit 1

CMD ["nginx", "-g", "daemon off;"]
