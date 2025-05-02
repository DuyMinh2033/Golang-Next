# Giai đoạn build
FROM node:20-alpine AS builder

WORKDIR /app

COPY . .

RUN \
  if [ -f yarn.lock ]; then yarn install --frozen-lockfile; \
  elif [ -f package-lock.json ]; then npm ci; \
  elif [ -f pnpm-lock.yaml ]; then pnpm i --frozen-lockfile; \
  else echo "Lockfile not found." && exit 1; \
  fi

COPY . .

RUN npm run build

# Giai đoạn chạy
FROM node:20-alpine AS runner

WORKDIR /app

# Sao chép các file cần thiết từ giai đoạn builder
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/public ./public

# Next.js standalone output (tùy chọn, giúp image nhỏ hơn)
# Nếu bạn sử dụng standalone output trong next.config.js
# COPY --from=builder /app/.next/standalone ./
# COPY --from=builder /app/.next/static ./.next/static

EXPOSE 3000

CMD ["npm", "start"]