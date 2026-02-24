const pool = require("../config/db");


exports.createTicket = async (req, res, next) => {
    try {
        const {title, description, priority} = req.body;
        const userId = req.user.id;

        if (!title || !description || !priority) {
            return res.status(400).json({ success: false, message: "All fields are required" });
        }

        const [result] = await pool.query(
            `INSERT INTO tickets (title, description, priority, created_by)
             VALUES (?, ?, ?, ?)`,
            [title, description, priority, userId]
        );

        const [ticketRows] = await pool.query(
            `SELECT t.id, t.title, t.description, t.status, t.priority,
                    t.created_at,
                    u.id AS created_by_id, u.name AS created_by_name, u.email AS created_by_email, r.id AS created_by_role_id, r.name AS created_by_role_name
             FROM tickets t
             join users u ON t.created_by = u.id
             join roles r ON u.role_id = r.id
             WHERE t.id = ?`,
            [result.insertId]
        );

        const ticket = ticketRows[0];

        return res.status(201).json({
            id: ticket.id,
            title: ticket.title,
            description: ticket.description,
            status: ticket.status,
            priority: ticket.priority,
            created_at: ticket.created_at,
            created_by: {
                id: ticket.created_by_id,
                name: ticket.created_by_name,
                email: ticket.created_by_email,
                role: {
                    id: ticket.created_by_role_id,
                    name: ticket.created_by_role_name
                }
            },
            assigned_to: null
        });

    } catch (err) {
        next(err);
    }
};

exports.getTickets = async (req, res, next) => {
    try {
        const user = req.user;
        let query = "";
        let params = [];

        if (user.role === "MANAGER") {
            query = `SELECT t.*, cu.id AS created_by_id, cu.name AS created_by_name, cu.email AS created_by_email, cr.id AS created_by_role_id, cr.name AS created_by_role_name,
                             au.id AS assigned_to_id, au.name AS assigned_to_name, au.email AS assigned_to_email, ar.id AS assigned_to_role_id, ar.name AS assigned_to_role_name
                     FROM tickets t
                     join users cu ON t.created_by = cu.id
                     join roles cr ON cu.role_id = cr.id
                     left join users au ON t.assigned_to = au.id
                     LEFT join roles ar ON au.role_id = ar.id`;
        } else if (user.role === "SUPPORT") {
            query = `SELECT t.*, cu.id AS created_by_id, cu.name AS created_by_name, cu.email AS created_by_email, cr.id AS created_by_role_id, cr.name AS created_by_role_name,
                             au.id AS assigned_to_id, au.name AS assigned_to_name, au.email AS assigned_to_email, ar.id AS assigned_to_role_id, ar.name AS assigned_to_role_name
                     from tickets t
                     join users cu ON t.created_by = cu.id
                     JOIN roles cr ON cu.role_id = cr.id
                     left JOIN users au ON t.assigned_to = au.id
                     LEFT JOIN roles ar ON au.role_id = ar.id
                     WHERE t.assigned_to = ?`;
            params.push(user.id);
        } else {
            query = `SELECT t.*, cu.id AS created_by_id, cu.name AS created_by_name, cu.email AS created_by_email, cr.id AS created_by_role_id, cr.name AS created_by_role_name,
                             au.id AS assigned_to_id, au.name AS assigned_to_name, au.email AS assigned_to_email, ar.id AS assigned_to_role_id, ar.name AS assigned_to_role_name
                     FROM tickets t
                     JOIN users cu ON t.created_by = cu.id
                     JOIN roles cr ON cu.role_id = cr.id
                     LEFT JOIN users au ON t.assigned_to = au.id
                     LEFT JOIN roles ar ON au.role_id = ar.id
                     WHERE t.created_by = ?`;
            params.push(user.id);
        }

        const [tickets] = await pool.query(query, params);

        const formattedTickets = tickets.map(t => ({
            id: t.id,
            title: t.title,
            description: t.description,
            status: t.status,
            priority: t.priority,
            created_at: t.created_at,
            created_by: {
                id: t.created_by_id,
                name: t.created_by_name,
                email: t.created_by_email,
                role: { id: t.created_by_role_id, name: t.created_by_role_name }
            },
            assigned_to: t.assigned_to_id ? {
                id: t.assigned_to_id,
                name: t.assigned_to_name,
                email: t.assigned_to_email,
                role: { id: t.assigned_to_role_id, name: t.assigned_to_role_name },
                created_at: t.created_at
            } : null,
        }));

        res.status(200).json(formattedTickets);

    } catch (err) {
        next(err);
    }
};

exports.assignTicket = async (req, res, next) => {
    try {
        const ticketId = req.params.id;
        const { userId } = req.body;

        if (!userId) {
            return res.status(400).json({ success: false, message: "userId is required" });
        }
        const [userRows] = await pool.query(`
            select u.id, u.name, u.email, r.id, r.name as rolename, u.created_at
            from users u
            join roles r on u.role_id = r.id
            where u.id=?
        `, [userId]);
        if(userRows.length==0){
            throw new ApiError(400, "User not found");
        }

        const user = userRows[0];
        if(user.rolename !== "SUPPORT") {
            throw new ApiError("Tickets can be asigned to SUPPORT users");
        }

        await pool.query(
            "UPDATE tickets SET assigned_to = ? WHERE id = ?",
            [userId, ticketId]
        );

        const [ticketRows] = await pool.query(
            `SELECT t.id, t.title, t.description, t.status, t.priority, t.created_at,
                    cu.id AS created_by_id, cu.name AS created_by_name, cu.email AS created_by_email, cr.name AS created_by_role,
                    au.id AS assigned_to_id, au.name AS assigned_to_name, au.email AS assigned_to_email, ar.name AS assigned_to_role
             FROM tickets t
             JOIN users cu ON t.created_by = cu.id
             JOIN roles cr ON cu.role_id = cr.id
             LEFT JOIN users au ON t.assigned_to = au.id
             LEFT JOIN roles ar ON au.role_id = ar.id
             WHERE t.id = ?`,
            [ticketId]
        );

        const ticket = ticketRows[0];

        const response = {
            id: ticket.id,
            title: ticket.title,
            description: ticket.description,
            status: ticket.status,
            priority: ticket.priority,
            created_by: {
                id: ticket.created_by_id,
                name: ticket.created_by_name,
                email: ticket.created_by_email,
                role: {
                    id: ticket.created_by_role_id,
                    name: ticket.created_by_role
                },
                created_at: ticket.created_at
            },
            assigned_to: {
                id: ticket.assigned_to_id,
                name: ticket.assigned_to_name,
                email: ticket.assigned_to_email,
                role: {
                    id: ticket.assigned_to_role_id,
                    name: ticket.assigned_to_role
                },
                created_at: ticket.created_at
            }, 
            created_at: ticket.created_at
        };

        res.status(200).json(response);
    } catch (err) {
        console.error("Error:", err);
        next(err);
    }
};

exports.updateTicketStatus = async (req, res, next) => {
    try {
        const ticketId = req.params.id;
        const { status } = req.body;
        const userId = req.user.id;

        if (!status || !['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'].includes(status)) {
            return res.status(400).json({ success: false, message: "Invalid status" });
        }

        const [ticketRows] = await pool.query(
            "SELECT status FROM tickets WHERE id = ?",
            [ticketId]
        );

        const ticket = ticketRows[0];
        if (!ticket) {
            return res.status(404).json({ success: false, message: "Ticket not found" });
        }

        const oldStatus = ticket.status;

        await pool.query(
            "UPDATE tickets SET status = ? WHERE id = ?",
            [status, ticketId]
        );
        await pool.query(
            `INSERT INTO ticket_status_logs (ticket_id, old_status, new_status, changed_by) 
             VALUES (?, ?, ?, ?)`,
            [ticketId, oldStatus, status, userId]
        );
        const [updatedTicketRows] = await pool.query(
            `SELECT t.id, t.title, t.description, t.status, t.priority, t.created_at,
                    cu.id AS created_by_id, cu.name AS created_by_name, cu.email AS created_by_email, cr.name AS created_by_role,
                    au.id AS assigned_to_id, au.name AS assigned_to_name, au.email AS assigned_to_email, ar.name AS assigned_to_role
             FROM tickets t
             JOIN users cu ON t.created_by = cu.id
             JOIN roles cr ON cu.role_id = cr.id
             LEFT JOIN users au ON t.assigned_to = au.id
             LEFT JOIN roles ar ON au.role_id = ar.id
             WHERE t.id = ?`,
            [ticketId]
        );

        const updatedTicket = updatedTicketRows[0];  
        const response = {
            id: updatedTicket.id,
            title: updatedTicket.title,
            description: updatedTicket.description,
            status: updatedTicket.status,
            priority: updatedTicket.priority,
            created_by: {
                id: updatedTicket.created_by_id,
                name: updatedTicket.created_by_name,
                email: updatedTicket.created_by_email,
                role: {
                    id: updatedTicket.created_by_role_id,
                    name: updatedTicket.created_by_role
                },
                created_at: updatedTicket.created_at 
            },
            assigned_to : {
                id: updatedTicket.assigned_to_id,
                name: updatedTicket.assigned_to_name,
                email: updatedTicket.assigned_to_email,
                role: {
                    id: updatedTicket.assigned_to_role_id,
                    name: updatedTicket.assigned_to_role
                },
                created_at: updatedTicket.created_at 
            }, created_at: updatedTicket.created_at
        };
        res.status(200).json(response);
    } catch (err) {
        console.error("Error:", err);
        next(err);
    }
};

exports.deleteTicket = async (req, res, next) => {
    try {
        const ticketId = req.params.id;
        await pool.query("delete from tickets where id = ?", [ticketId]);
    } catch (err) {
        next(err);
    }
};