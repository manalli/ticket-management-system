const bcrypt = require('bcryptjs')
const pool = require("../config/db")
const generateToken = require('../utils/generateToken')

// TEMP REGISTER (for development only)
exports.registerTemp = async (req, res) => {
  try {
    // Ensure roles exist
    const roles = ['MANAGER', 'SUPPORT', 'USER'];
    for (let role of roles) {
      await pool.query(
        `INSERT IGNORE INTO roles (name) VALUES (?)`,
        [role]
      );
    }

    // Fetch role IDs
    const [managerRole] = await pool.query(`SELECT id FROM roles WHERE name='MANAGER'`);
    const [supportRole] = await pool.query(`SELECT id FROM roles WHERE name='SUPPORT'`);
    const [userRole] = await pool.query(`SELECT id FROM roles WHERE name='USER'`);

    // Create users
    const managerPass = await bcrypt.hash('manager123', 10);
    const supportPass = await bcrypt.hash('support123', 10);
    const userPass = await bcrypt.hash('user123', 10);

    await pool.query(
      `INSERT IGNORE INTO users (name, email, password, role_id)
       VALUES 
       (?, ?, ?, ?),
       (?, ?, ?, ?),
       (?, ?, ?, ?)`,
      [
        'Admin Manager', 'manager@example.com', managerPass, managerRole[0].id,
        'Support One', 'support@example.com', supportPass, supportRole[0].id,
        'Regular User', 'user@example.com', userPass, userRole[0].id
      ]
    );

    res.json({
      message: "✅ Temporary users created!",
      users: [
        { email: "manager@example.com", password: "manager123", role: "MANAGER" },
        { email: "support@example.com", password: "support123", role: "SUPPORT" },
        { email: "user@example.com", password: "user123", role: "USER" }
      ]
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error creating temporary users" });
  }
};

exports.login = async (req, res) => {
    try{
    const { email, password } = req.body;

    const [users] = await pool.query(
        `SELECT users.id, users.name, users.email, users.password, roles.name AS role
             FROM users
             JOIN roles ON users.role_id = roles.id
             WHERE users.email = ?`,
        [email]
    );


    if (!users.length) {
        res.status(401).json({ message: "User Not Found" });
    }
    const user = users[0];

    console.log(users[0]);

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
        res.status(401).json({ message: "Invalid email or password" });
    }

    res.status(200).json({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user.id)

    })} catch(error) {
        console.log(error);
        return res.status(500).json({message: "Server error"})
    }
}




// const bcrypt = require("bcrypt");
// const pool = require("../config/db");
// const generateToken = require("../utils/generateToken");

// exports.login = async (req, res) => {
//     try {
//         const { email, password } = req.body;

//         // Get user with role
//         const [users] = await pool.query(
//             `SELECT users.id, users.name, users.email, users.password, roles.name AS role
//              FROM users
//              JOIN roles ON users.role_id = roles.id
//              WHERE users.email = ?`,
//             [email]
//         );

//         if (!users.length) {
//             return res.status(401).json({ message: "Invalid email or password" });
//         }

//         const user = users[0];

//         const isMatch = await bcrypt.compare(password, user.password);

//         if (!isMatch) {
//             return res.status(401).json({ message: "Invalid email or password" });
//         }

//         res.status(200).json({
//             id: user.id,
//             name: user.name,
//             email: user.email,
//             role: user.role,
//             token: generateToken(user.id),
//         });

//     } catch (error) {
//         console.error(error);
//         res.status(500).json({ message: "Server error" });
//     }
// };