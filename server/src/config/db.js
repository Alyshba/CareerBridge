
import pkg from "pg";
import dotenv from "dotenv";
dotenv.config();

const { Pool } = pkg;

const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : false,
    })
  : new Pool({
      host: process.env.DB_HOST_NAME,
      port: process.env.DB_PORT_NO,
      user: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DATABASE_NAME,
    });

pool.connect()
  .then((client) => {
    console.log("Postgresql connected!");
    client.release();
  })
  .catch((err) => {
    console.log("ERROR:", err);
  });

export default pool;
