FROM node:24-bookworm-slim
WORKDIR /app
COPY server.mjs organizador.mjs comprovante.mjs ./
COPY public ./public
CMD ["node", "server.mjs"]
