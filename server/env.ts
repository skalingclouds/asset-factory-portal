import dotenv from "dotenv";

dotenv.config();
dotenv.config({ path: ".env.local" });

if (process.env.NODE_ENV !== "production") {
  delete process.env.VERCEL;
  delete process.env.VERCEL_ENV;
  delete process.env.VERCEL_URL;
}
