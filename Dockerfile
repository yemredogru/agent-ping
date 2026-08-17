# Use a lightweight official Node.js image
FROM node:20-alpine

# Create and define the application directory
WORKDIR /app

# Copy package descriptors first to leverage caching layers
COPY package*.json ./

# Install only production dependencies
RUN npm ci --only=production

# Copy application source code and configuration files
COPY src/ ./src/
COPY public/ ./public/

# Expose the application port
EXPOSE 3000

# Set default production environment variables
ENV NODE_ENV=production
ENV PORT=3000
ENV MOCK_MODE=false

# Start the monitoring server
CMD ["npm", "start"]
