# syntax=docker/dockerfile:1.7

FROM node:20-alpine AS base
RUN corepack enable && corepack prepare pnpm@9.12.0 --activate
WORKDIR /app
RUN apk add --no-cache openssl

FROM base AS deps
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY apps/api/package.json apps/api/
COPY packages/shared/package.json packages/shared/
RUN pnpm install --frozen-lockfile || pnpm install

FROM deps AS dev
COPY packages/shared packages/shared
COPY apps/api apps/api
WORKDIR /app/apps/api
RUN pnpm prisma generate
EXPOSE 3000
CMD ["pnpm", "dev"]

FROM deps AS build
COPY packages/shared packages/shared
COPY apps/api apps/api
WORKDIR /app/apps/api
RUN pnpm prisma generate && pnpm build

FROM base AS prod
ENV NODE_ENV=production
COPY --from=build /app/node_modules /app/node_modules
COPY --from=build /app/packages/shared /app/packages/shared
COPY --from=build /app/apps/api /app/apps/api
WORKDIR /app/apps/api
EXPOSE 3000
CMD ["pnpm", "start"]
