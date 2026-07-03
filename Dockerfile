FROM node:20-bookworm

WORKDIR /app

ENV PLAYWRIGHT_BROWSERS_PATH=0

COPY package*.json ./

RUN npm ci
RUN npx playwright install --with-deps chromium

COPY . .

RUN npm run build
RUN npm prune --omit=dev

ENV NODE_ENV=production

CMD ["npm", "run", "start:prod"]