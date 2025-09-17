import app from "./app/app.js";
import { port } from "./config/dotenvConfig.js";
import connectionDB from "./db/dbConnection.js";

connectionDB()
  .then(() => {
    app.listen(port, () => {
      console.log(`server is running at http://localhost:${port}`);
    });
  })
  .catch((err) => {
    console.error("Mongodb connection error", err);
  });
