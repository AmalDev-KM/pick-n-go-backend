// Runs the Express app as a Netlify Function. It answers /api/* on the live site (see netlify.toml).
import serverless from "serverless-http";
import { app } from "../../dist/app.js";
import { connectRedis } from "../../dist/config/redis.js";

// Redis commands wait until this connection is ready. PostgreSQL connects on the first query.
connectRedis().catch((error) => console.error("Redis connection failed:", error));

const handleRequest = serverless(app);

export const handler = async (event, context) =>
  handleRequest(
    {
      ...event,
      body: event.body ?? "",
      // Netlify sets this header itself, so visitors can't fake it. Express reads it as req.ip.
      requestContext: { identity: { sourceIp: event.headers["x-nf-client-connection-ip"] } },
    },
    context
  );
