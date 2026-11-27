FROM node:20-slim
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci && npm install --no-save --package-lock=false @rollup/rollup-linux-x64-gnu@4.60.2

COPY . .
RUN npm run build

ENV NODE_ENV=production
EXPOSE 5000
CMD ["sh", "-c", "npm run db:migrate && npm run start"]
