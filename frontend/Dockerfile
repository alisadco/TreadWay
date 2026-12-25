FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .

FROM deps AS test
CMD ["npm", "test", "--", "--reporter=default", "--reporter=junit", "--outputFile.junit=TEST-frontend.xml"]

FROM deps AS build
RUN npm run build

FROM nginx:stable-alpine
LABEL app=treadbay
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
