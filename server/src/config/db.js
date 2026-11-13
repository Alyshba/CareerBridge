import pkg from "pg";
import dotenv from "dotenv";
dotenv.config();

//destructured
const{Pool}=pkg;
const pool=new Pool({
    host:process.env.DB_HOST_NAME,
    port:process.env.DB_PORT_NO,
    user:process.env.DB_USERNAME,
    password:process.env.DB_PASSWORD,
    database:process.env.DATABASE_NAME,

});

pool.connect().then(()=>{
    console.log("Postgresql connected!");
    
}).catch((err)=>{
    console.log("ERROR:",err);
    
});


export default pool;