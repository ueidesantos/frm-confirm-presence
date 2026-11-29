FROM node:24-bookworm-slim
WORKDIR /app
COPY server.mjs organizador.mjs ./
COPY public ./public
CMD ["node", "server.mjs"]
