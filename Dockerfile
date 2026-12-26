FROM node:24-alpine

WORKDIR /app
COPY package.json server.js db.js redis-cache.js ai-teacher.js supabase-sync.js ./
COPY public ./public

RUN mkdir -p /var/data/db /var/data/uploads

ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0
ENV DATA_DIR=/var/data/db
ENV UPLOADS_DIR=/var/data/uploads

EXPOSE 3000
CMD ["sh", "-c", "node supabase-sync.js --restore && node server.js"]
