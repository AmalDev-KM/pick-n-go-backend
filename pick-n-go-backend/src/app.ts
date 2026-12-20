import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type Request, type Response } from "express";
import swaggerUi from "swagger-ui-express";
import { isProduction } from "./config/jwt.js";
import { openApiDocument } from "./docs/openapi.js";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler.js";
import { adminAuthRouter } from "./modules/adminAuth/routes/adminAuth.routes.js";
import { authRouter } from "./modules/auth/routes/auth.routes.js";
import { sendSuccess } from "./utils/apiResponse.js";

export const app = express();

// CORS: in development every origin is allowed. origin: true echoes the caller's origin
// instead of "*", because browsers reject "*" when cookies are sent.
// In production the web app and the API share one address, so no other site is allowed.
if (!isProduction) {
  app.use(cors({ origin: true, credentials: true }));
}

app.use(express.json());
app.use(cookieParser());

// API documentation (not public in production)
if (!isProduction) {
  app.get("/api-docs.json", (_req: Request, res: Response) => {
    res.json(openApiDocument);
  });
  app.use(
    "/api-docs",
    swaggerUi.serve,
    swaggerUi.setup(openApiDocument, {
      swaggerOptions: { persistAuthorization: true, withCredentials: true },
    })
  );
}

app.get("/", (req: Request, res: Response) => {
  sendSuccess(req, res, 200, "pick-n-go-backend is running", { docs: "/api-docs" });
});

// Routes
app.use("/api/auth", authRouter);
app.use("/api/admin/auth", adminAuthRouter);

// Must come after all routes
app.use(notFoundHandler);
app.use(errorHandler);
