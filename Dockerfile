FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev && npm install tsx
COPY --from=build /app/dist ./dist
COPY server ./server
EXPOSE 3000
ENV NODE_ENV=production
CMD ["npx", "tsx", "server/index.ts"]
