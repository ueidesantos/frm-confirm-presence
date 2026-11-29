FROM node:24-bookworm-slim
WORKDIR /app
COPY server.mjs .
COPY public ./public
CMD ["node", "server.mjs"]
