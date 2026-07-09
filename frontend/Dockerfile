FROM node:20-alpine

WORKDIR /app

# Copy package descriptors
COPY package*.json ./

# React 19 peer resolutions handled by legacy flag
RUN npm install --legacy-peer-deps

# Copy application assets
COPY . .

EXPOSE 3000

# Fire up dev compilation server
CMD ["npm", "run", "dev"]
