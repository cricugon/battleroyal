FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,id=robledo-public,target=/root/.npm npm ci --prefer-offline --no-audit --no-fund
COPY . .
RUN --mount=type=cache,id=robledo-public,target=/root/.npm npm run build && npm prune --omit=dev --prefer-offline --no-audit --no-fund

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist/server.mjs ./dist/server.mjs
COPY --from=build --chown=node:node /app/dist/panel ./dist/panel
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "--enable-source-maps", "dist/server.mjs"]
