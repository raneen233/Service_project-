FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
# next.config.js reads these at build time (they are baked into the proxy rules)
ARG QUIZ_URL=http://localhost:3007
ARG ASSIGNMENT_URL=http://localhost:3008
ENV QUIZ_URL=$QUIZ_URL ASSIGNMENT_URL=$ASSIGNMENT_URL
RUN npm run build
EXPOSE 3107
CMD ["npm", "start"]
