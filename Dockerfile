FROM node:20-bookworm

WORKDIR /app

ENV NODE_ENV=production
ENV PLAYWRIGHT_BROWSERS_PATH=0

COPY package*.json ./

RUN npm ci
RUN npx playwright install --with-deps chromium

COPY . .

RUN npm run build

CMD ["npm", "run", "start:prod"]