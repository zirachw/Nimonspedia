# Stage 1: Build React Application
FROM node:20-alpine AS react-builder

RUN npm install -g bun

WORKDIR /app

COPY react/package.json react/bun.lock ./
RUN bun install --frozen-lockfile

COPY react/ ./
RUN bun run build

# Stage 2: Nginx Server
FROM nginx:alpine

COPY --from=react-builder /app/dist /var/www/react/dist
COPY nginx/conf.d/default.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]