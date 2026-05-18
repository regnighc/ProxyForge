FROM node:20-alpine

LABEL maintainer="ProxyForge"
LABEL description="Card Proxy Maker — Backend API"

WORKDIR /app

# Install dependencies first (better layer caching)
COPY package.json ./
RUN npm install --omit=dev

# Copy source
COPY src ./src

# Data directory (will be mounted as volume in production)
RUN mkdir -p /data/uploads

ENV PORT=3001
ENV DATA_DIR=/data
ENV NODE_ENV=production

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:3001/api/health || exit 1

CMD ["node", "src/index.js"]
