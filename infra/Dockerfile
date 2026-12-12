FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci && npx playwright install --with-deps chromium
COPY . .
RUN npm run build && mkdir -p /app/.var/reports && chown -R node:node /app
USER node
ENV NODE_ENV=production PORT=4310
EXPOSE 4310
CMD ["node", "dist/api/server.js"]
