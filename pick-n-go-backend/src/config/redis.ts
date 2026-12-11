import { createClient } from "redis";

export const redisClient = createClient({ url: process.env.REDIS_URL });

redisClient.on("error", (err) => {
  console.error("Redis error:", err);
});

export const connectRedis = async (): Promise<void> => {
  if (!process.env.REDIS_URL) {
    throw new Error("REDIS_URL is not set in .env");
  }
  await redisClient.connect();
  await redisClient.ping();
  console.log("Connected to Redis");
};
