FROM node:20-bookworm-slim
ENV NODE_ENV=production PORT=5001
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY server.js ./
EXPOSE 5001
USER node
CMD ["node", "server.js"]
