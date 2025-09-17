import { ApiRespons } from "../utils/api-respons.js";
import { asyncHandler } from "../utils/async-handler.js";

const healthCheck = asyncHandler(async (req, res) => {
  res.status(200).json(new ApiRespons(200, { message: "server is running" }));
});

const getTest = asyncHandler(async (req, res) => {
  res.status(200).json(new ApiRespons(200, { message: "get test is running" }));
});

export { healthCheck, getTest };
