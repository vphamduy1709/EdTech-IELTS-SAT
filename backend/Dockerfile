FROM node:22-alpine AS builder
WORKDIR /app

RUN apk add --no-cache openssl

COPY package*.json ./
RUN npm ci

COPY prisma ./prisma
RUN npx prisma generate

COPY tsconfig.json ./
COPY src ./src
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

RUN apk add --no-cache openssl

COPY package*.json ./
# Install production deps plus the exact Prisma CLI version matching @prisma/client
# so `prisma migrate deploy` works at container startup without fetching Prisma 7 at runtime.
RUN npm ci --omit=dev \
  && npm install --no-save --no-audit --no-fund "prisma@$(node -p "require('./node_modules/@prisma/client/package.json').version")" \
  && npm cache clean --force

COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/dist ./dist

EXPOSE 4000
CMD ["sh", "-c", "./node_modules/.bin/prisma migrate deploy && node dist/server.js"]
