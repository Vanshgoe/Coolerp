# Deploy CoolERP on one Render web service

The web service builds the React app and Express API from the repository root. In production the browser uses the same origin for /api and /uploads. Local development still defaults to http://localhost:3000/api.

## Existing Coolerp service

1. Commit these changes to the repository and keep the service root directory empty.
2. Set the build command to:
   `npm ci --include=dev && npm run build && npm --prefix server ci --include=dev && npm --prefix server run build`
3. Set the start command to:
   `npm --prefix server run migrate:deploy && npm --prefix server start`
4. Set the health check path to `/health`.
5. Set `VITE_API_URL` to `/api` or remove it. This is embedded at build time, so rebuild after changing it.
6. Set `DATABASE_URL` to the PostgreSQL connection string and `JWT_SECRET` to a strong random secret. Set `HF_TOKEN` if using the Hugging Face integration and optionally `HF_MODEL`. Keep secrets in Render's environment settings.
7. Deploy the latest commit. The start command applies pending Prisma migrations to the configured database. Confirm the database target and review migrations before deploying, especially if it already contains data.
8. Open the service URL and check that requests go to the same host under /api. Check the deploy and runtime logs if startup fails.

The included render.yaml describes a combined service and database for Blueprint use. Review its resource names and plan before applying it. For an existing service, use the settings above unless it is already managed by that Blueprint.

Uploaded files currently live on the instance filesystem. They may be lost on redeploy or restart. Use persistent storage or an object store before relying on them in production.
