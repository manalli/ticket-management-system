const jwt = require("jsonwebtoken");
const connection = require('../config/db')

const protect = async (req, res, next) => {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
        try {
            token = req.headers.authorization.split(" ")[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            const [users] = await connection.query(
                `SELECT users.id, users.name, users.email, roles.name AS role
             FROM users
             JOIN roles ON users.role_id = roles.id
             WHERE users.id = ?`,
                [decoded.id]
            );
            if (!users.length) {
                res.status(401).json({ message: "User Not Found" });
            }
            req.user = users[0];
            next();
        } catch (error) {
            console.log(error);
            res.status(401).json({ message: "Not Authorized, token failed" })
        }
    }

    if (!token) {
        res.status(401).json({ message: "Not Authorized, no token" })
    }
};

module.exports = protect;



// const jwt = require("jsonwebtoken");
// const pool = require("../config/db"); // your mysql2 pool

// const protect = async (req, res, next) => {
//     try {
//         let token;

//         if (
//             req.headers.authorization &&
//             req.headers.authorization.startsWith("Bearer")
//         ) {
//             token = req.headers.authorization.split(" ")[1];
//         }

//         if (!token) {
//             return res.status(401).json({ message: "Not authorized, no token" });
//         }

//         // Verify token
//         const decoded = jwt.verify(token, process.env.JWT_SECRET);

//         // Fetch full user from DB (exclude password)
//         const [users] = await pool.query(
//             `SELECT users.id, users.name, users.email, roles.name AS role
//              FROM users
//              JOIN roles ON users.role_id = roles.id
//              WHERE users.id = ?`,
//             [decoded.id]
//         );

//         if (!users.length) {
//             return res.status(401).json({ message: "User not found" });
//         }

//         // Attach full user object to request
//         req.user = users[0];

//         next();

//     } catch (error) {
//         console.error(error);
//         return res.status(401).json({ message: "Not authorized, token failed" });
//     }
// };

// module.exports = protect;