# Этап сборки клиента
FROM node:18 AS client-build
WORKDIR /app
COPY client ./client
WORKDIR /app/client
RUN npm install && npm run build


FROM node:18 AS server-build
WORKDIR /app
COPY server ./server
WORKDIR /app/server
RUN npm install && npm run build

FROM node:18
WORKDIR /app

COPY --from=server-build /app/server/dist ./server/dist
COPY --from=server-build /app/server/package*.json ./server/

WORKDIR /app/server
RUN npm install --only=production


WORKDIR /app
COPY --from=client-build /app/client/dist ./client/dist

WORKDIR /app/server
CMD ["node", "dist/index.js"]
