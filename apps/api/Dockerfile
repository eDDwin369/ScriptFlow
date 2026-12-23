FROM mcr.microsoft.com/playwright:v1.49.1-noble

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@8.6.10 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json tsconfig.base.json ./
COPY packages ./packages
COPY apps/api ./apps/api

RUN pnpm install --prod=false --frozen-lockfile
RUN pnpm exec turbo run build --filter=@scriptflow/api...

WORKDIR /app/apps/api
EXPOSE 4000
CMD ["node", "dist/main.js"]
