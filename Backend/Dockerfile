# Image untuk menjalankan back-end di layanan yang memakai Docker (mis. Hugging Face Spaces).
# Hugging Face menjalankan kontainer sebagai pengguna 1000 (pengguna "node") dan mengarahkan lalu lintas ke port 7860.
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
RUN chown -R node:node /app
USER node
ENV NODE_ENV=production PORT=7860
EXPOSE 7860
CMD ["node", "src/server.js"]
