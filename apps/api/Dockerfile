FROM node:20-alpine

WORKDIR /app

# Install deps
COPY package.json pnpm-lock.yaml* ./
RUN npm install -g pnpm && pnpm install

# Copy source
COPY . .

# Build TS (if you already build at runtime, this is fine)
RUN pnpm build || true

EXPOSE 3001

CMD ["pnpm", "start"]
