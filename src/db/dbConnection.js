import mongoose from "mongoose";
import { mongodbLocal, mongodbURL } from "../config/dotenvConfig.js";

const connectionDB = async () => {
  try {
    await mongoose.connect(mongodbURL || mongodbLocal);
    console.log("mongodb Connected");
  } catch (error) {
    console.error("Mongodb Connection Error", error);
    process.exit(1);
  }
};

export default connectionDB;
