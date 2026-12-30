FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./
# Prisma is a dev dependency and updates the tables on start, so keep them all.
RUN npm ci --include=dev --no-audit --no-fund && npm cache clean --force
COPY src ./src
RUN mkdir -p uploads/laptops uploads/photos && chown -R node:node uploads
USER node
EXPOSE 5000
CMD ["sh", "-c", "npx prisma migrate deploy && npm run seed:missing && exec node src/index.js"]
