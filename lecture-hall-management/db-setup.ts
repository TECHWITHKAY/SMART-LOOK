import { initDatabase } from "./db.js";

initDatabase()
  .then(() => {
    console.log("LHMS database setup complete.");
    process.exit(0);
  })
  .catch((err) => {
    console.error("LHMS database setup failed:", err);
    process.exit(1);
  });
