// require("dotenv").config();
// const express = require("express");
// const cors = require("cors");
// const connectDB = require("./config/db");
// const app = express();

// app.use(cors());
// app.use(express.json());
// app.use("/api/auth", require("./routes/authRoutes"));
// app.use("/users", require("./routes/userRoutes"));

// app.get("/", (req, res)=>{
//     res.send("API is running!");
// });

// const PORT = process.env.PORT || 5000;

// app.listen(PORT, ()=> console.log(`Server running on ${PORT}`));


// server.js or app.js
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const pool = require("./config/db"); // this is already your MySQL pool
const app = express();

const bcrypt = require('bcryptjs');

const password = 'manali';
bcrypt.hash(password, 10, (err, hash) => {
  if (err) throw err;
  console.log(hash);
});


app.use(cors());
app.use(express.json());

// now your controllers can do: await pool.query(...)
app.use("/auth", require("./routes/authRoutes"));
app.use("/users", require("./routes/userRoutes"));
app.use("/tickets", require("./routes/ticketRoutes"));

app.get("/", (req, res) => res.send("API is running!"));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));