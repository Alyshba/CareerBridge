//database configuration 
import pool from "./config/db.js";
//tiny express server running due to below code
import express from "express"
const app=express();
const port=5000;

app.get('/db-test',async (req,res)=>{
    const result=await pool.query("SELECT CURRENT_TIME;");
    res.json(result.rows);
});

app.listen(port,()=>{
    console.log(`App is listening on port:${port}`);
});