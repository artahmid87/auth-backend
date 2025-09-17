import dotenv from "dotenv";
dotenv.config({
  path: "./.env",
});

export const port = process.env.PORT;
export const corsOrigin = process.env.CORS_ORIGIN;
export const mongodbURL = process.env.MONGO_URL;
export const mongodbLocal = process.env.MONGO_LOCAL;
export const accessTokenSecret = process.env.ACCESS_TOKEN_SECRET;
export const accessTokenExpiry = process.env.ACCESS_TOKEN_EXPIRY;
export const refreshTokenSecret = process.env.REFRESH_TOKEN_SECRET;
export const refreshTokenExpiry = process.env.REFRESH_TOKEN_EXPIRY;

export const mailTrapHost = process.env.MAILTRAP_SMTP_HOST;
export const mailTrapPort = process.env.MAILTRAP_SMTP_PORT;
export const mailTrapUser = process.env.MAILTRAP_SMTP_USER;
export const mailTrapPass = process.env.MAILTRAP_SMTP_PASS;
export const forgotPasswordRedirectUrl =
  process.env.FORGOT_PASSWORD_REDIRECT_URL;
