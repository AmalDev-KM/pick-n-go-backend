// Runs the Express app as a Netlify Function. It answers /api/* on the live site.
import { withLambda } from "@netlify/aws-lambda-compat";
import serverless from "serverless-http";
import { app } from "../../dist/app.js";
import { connectRedis } from "../../dist/config/redis.js";

// Redis commands wait until this connection is ready. PostgreSQL connects on the first query.
connectRedis().catch((error) => console.error("Redis connection failed:", error));

const handleRequest = serverless(app);

// withLambda keeps this file and the app as ES modules, and gives serverless-http
// the event format it understands.
export default withLambda((event, context) =>
  handleRequest(
    {
      ...event,
      body: event.body ?? "",
      // Netlify sets this header itself, so visitors can't fake it. Express reads it as req.ip.
      requestContext: { identity: { sourceIp: event.headers["x-nf-client-connection-ip"] } },
    },
    context
  )
);

export const config = { path: "/api/*" };
