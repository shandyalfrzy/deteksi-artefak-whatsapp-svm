FROM node:22-alpine
WORKDIR /app
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build
CMD ["npm", "start", "--", "-H", "0.0.0.0"]
