import express from "express";
import cors from "cors";
import { corsOrigin } from "../config/dotenvConfig.js";
import { healthRouter } from "../routes/healthCheck.route.js";
import { authRoute } from "../routes/auth.route.js";
import cookieParser from "cookie-parser";

const app = express();

app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(express.static("public"));
app.use(cookieParser());

app.use(
  cors({
    origin: corsOrigin?.split(",") || "http:localhost:5173",
    credentials: true,
    methods: ["GET", "PUT", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

//routers
app.use("/api/v1", healthRouter);
app.use("/api/v1/auth", authRoute);

app.get("/", async (req, res) => {
  res.send("hello world");
});

export default app;
