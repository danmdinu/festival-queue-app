FROM node:20-bookworm-slim

WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/db/package.json packages/db/package.json
COPY services/api/package.json services/api/package.json
RUN npm ci

COPY packages/db packages/db
COPY services/api services/api
RUN npm run build

ENV NODE_ENV=production
ENV API_PORT=3000
EXPOSE 3000

CMD ["node", "services/api/dist/index.js"]
