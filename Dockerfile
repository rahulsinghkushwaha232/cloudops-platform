FROM node:22-alpine AS dependencies
WORKDIR /srv/cloudops
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM node:22-alpine AS runtime
ENV NODE_ENV=production \
    PORT=3000 \
    LOG_LEVEL=info
WORKDIR /srv/cloudops
# Remove npm and related tooling from the runtime image to reduce attack surface
# and eliminate vulnerabilities in npm-bundled packages that are not used at runtime.
RUN npm cache clean --force \
    && rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx \
              /usr/local/bin/corepack
COPY --from=dependencies --chown=node:node /srv/cloudops/node_modules ./node_modules
COPY --chown=node:node package.json server.js ./
COPY --chown=node:node src ./src
USER node
EXPOSE 3000
HEALTHCHECK --interval=20s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
