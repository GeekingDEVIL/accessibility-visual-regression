# Same browser build as CI and as the committed baselines: the Playwright image pinned to the @playwright/test version.
FROM mcr.microsoft.com/playwright:v1.63.0-noble
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ENV CI=1
CMD ["npx", "playwright", "test"]
