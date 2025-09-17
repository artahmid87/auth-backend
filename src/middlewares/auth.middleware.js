import { accessTokenSecret } from "../config/dotenvConfig.js";
import { User } from "../models/user.models.js";
import { ApiErrors } from "../utils/api-errors.js";
import { asyncHandler } from "../utils/async-handler.js";
import jwt from "jsonwebtoken";

export const verifyJWT = asyncHandler(async (req, res, next) => {
  const token =
    req.cookies?.accessToken ||
    req.header("Authorization")?.replace("Bearer ", "");

  if (!token) {
    throw new ApiErrors(401, "Unauthorized new request");
  }
  try {
    const decodedToken = jwt.verify(token, accessTokenSecret);
    const user = await User.findById(decodedToken?._id).select(
      "-password -refreshToken -emailVerificationToken -emailVeficationExpiry"
    );
    if (!user) {
      throw new ApiErrors(401, "Invalid access token");
    }
    req.user = user;
    next();
  } catch (error) {
    throw new ApiErrors(401, "Invalid access token");
  }
});
