import { app } from "./app.js";
import { connectDB } from "./config/prisma.js";
import { verifyMailer } from "./config/mailer.js";
import { connectRedis } from "./config/redis.js";

const PORT = process.env.PORT ?? 3000;

const startServer = async () => {
  try {
    await connectDB();
    await connectRedis();
    await verifyMailer();

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
      console.log(`Swagger docs at http://localhost:${PORT}/api-docs`);
    });
  } catch (error) {
    console.error("Failed to start the server:", error);
    process.exit(1);
  }
};

startServer();
