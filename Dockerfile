FROM node:22-bookworm-slim AS base
WORKDIR /app
COPY package.json yarn.lock ./

FROM base AS deps
RUN yarn install --frozen-lockfile

FROM base AS prod-deps
RUN yarn install --frozen-lockfile --production && yarn cache clean

FROM deps AS build
COPY . .
RUN yarn build

FROM node:22-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production

RUN groupadd -r app && useradd -r -g app app
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./
USER app
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=25s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:8080/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/main"]
