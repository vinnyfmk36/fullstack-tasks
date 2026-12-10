FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
RUN npm ci
COPY apps/api/ apps/api/
WORKDIR /app/apps/api
RUN npm run build
EXPOSE 3001
CMD ["npm", "run", "start"]
