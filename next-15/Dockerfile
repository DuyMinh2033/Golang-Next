# frontend/Dockerfile
FROM node:20-alpine

WORKDIR /app 

COPY package*.json ./
RUN npm install

COPY . .

# Đọc biến build-time từ ARG
ARG NEXT_PUBLIC_ENDPOINT
ENV NEXT_PUBLIC_ENDPOINT=$NEXT_PUBLIC_ENDPOINT

RUN npm run build

EXPOSE 3000
CMD ["npm", "start"]
 