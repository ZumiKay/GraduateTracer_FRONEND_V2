# ==========================================
# Stage 1: Build the Vite application
# ==========================================
FROM node:24-alpine AS builder

WORKDIR /app

# Copy dependency definition files. .npmrc sets legacy-peer-deps, which the
# lockfile was made with; without it npm ci reports the lockfile out of sync.
COPY package*.json .npmrc ./

# Install all dependencies (including devDependencies needed for build)
RUN npm ci

# Copy project source code
COPY . .

# Build-time settings. .env is excluded from the image, so Vite reads these
# instead. The default API path is same-origin: nginx forwards /v0/ to the
# backend, which keeps auth cookies first-party.
ARG VITE_API_URL=/v0/api
ARG VITE_TURNSTILE_SITEKEY
ARG VITE_ENV=PROD
ENV VITE_API_URL=$VITE_API_URL \
    VITE_TURNSTILE_SITEKEY=$VITE_TURNSTILE_SITEKEY \
    VITE_ENV=$VITE_ENV

# Build production bundles to dist/
RUN npm run build

# ==========================================
# Stage 2: Serve with Nginx
# ==========================================
FROM nginx:alpine AS runner

# Clean default static assets
RUN rm -rf /usr/share/nginx/html/*

# Copy compiled static assets from builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

# Nginx configuration as a template: the official image fills in ${BACKEND_URL}
# when the container starts (only variables that are set get replaced)
COPY nginx.conf /etc/nginx/templates/default.conf.template

# Where /v0/ requests are forwarded. The default is the backend service in
# docker-compose; set it to the backend's URL when deploying elsewhere.
ENV BACKEND_URL=http://backend:8000

# Expose standard HTTP port
EXPOSE 80

# Health check against /health endpoint defined in nginx.conf
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://127.0.0.1/health || exit 1

# Run nginx in foreground
CMD ["nginx", "-g", "daemon off;"]
