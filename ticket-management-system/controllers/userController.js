const bcrypt = require("bcryptjs");
const pool = require("../config/db");


exports.createUser = async (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        // Basic validation
        if (!name || !email || !password || !role) {
            return res.status(400).json({ message: "All fields are required" });
        }

        // Check if role exists
        const [roles] = await pool.query(
            "SELECT id FROM roles WHERE name = ?",
            [role]
        );

        if (!roles.length) {
            return res.status(400).json({ message: "Invalid role" });
        }

        const roleId = roles[0].id;

        // Check if email already exists
        const [existingUsers] = await pool.query(
            "SELECT id FROM users WHERE email = ?",
            [email]
        );

        if (existingUsers.length) {
            return res.status(400).json({ message: "Email already exists" });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Insert user
        const [result] = await pool.query(
            `INSERT INTO users (name, email, password, role_id)
             VALUES (?, ?, ?, ?)`,
            [name, email, hashedPassword, roleId]
        );

        

        // Fetch the newly created user to respond
        const [newUserRows] = await pool.query(
            `SELECT users.id, users.name, users.email, roles.id AS role_id, roles.name AS role_name, users.created_at
             FROM users
             JOIN roles ON users.role_id = roles.id
             WHERE users.id = ?`,
            [result.insertId]
        );

        const newUser = newUserRows[0];

        return res.status(201).json({
            id: newUser.id,
            name: newUser.name,
            email: newUser.email,
            role: {
                id: newUser.role_id,
                name: newUser.role_name
            },
            created_at: newUser.created_at
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Server error" });
    }
};


exports.getUsers = async (req, res) => {
    try {
        const [users] = await pool.query(
            `SELECT users.name, users.email, users.password, roles.name AS role
             FROM users
             JOIN roles ON users.role_id = roles.id`
        );

        return res.status(200).json(users);

    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Server error" });
    }
};