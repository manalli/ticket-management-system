const pool = require('../config/db')

exports.addComment = async (req, res, next) => {
    try {

        const ticketId = req.params.ticketId;
        const { comment } = req.body;
        const userId = req.user.id;


        if (!comment) {
            return res.status(400).json({ message: "Bad Request" });
        }

        const [result] = await pool.query(
            `INSERT INTO ticket_comments (ticket_id, comment, user_id) VALUES (?, ?, ?)`,
            [ticketId, comment, userId]
        );

        const [newComment] = await pool.query(
            `SELECT c.id, c.comment, c.created_at, u.id as user_id, u.name, u.email, r.name as role_name
            FROM ticket_comments c
            join users u on c.user_id = u.id
            JOIN roles r On u.role_id = r.id
            WHERE c.id = ?`,
            [result.insertId]
        )

        const commentResponse = newComment[0];

        const response = {
            id: commentResponse.id,
            comment: commentResponse.comment,
            user: {
                id: commentResponse.user_id,
                name: commentResponse.name,
                email: commentResponse.email,
                role: {
                    id: commentResponse.role_id,
                    name: commentResponse.role_name
                }, created_at: commentResponse.created_at
            },
            created_at: commentResponse.created_at
        };

        return res.status(201).json(response);

    } catch (error) {
        console.log(error);
        next(error);
    }
}

exports.getComments = async (req, res, next) => {
    try{
    const { ticketId } = req.params.ticketId;
    const [rows] = await pool.query(
        `SELECT 
          c.id AS comment_id,
          c.comment,
          c.created_at AS comment_created_at,

          u.id AS user_id,
          u.name AS user_name,
          u.email AS user_email,
          u.created_at AS user_created_at,

          r.id AS role_id,
          r.name AS role_name

       FROM ticket_comments c
       JOIN users u ON c.user_id = u.id
       JOIN roles r ON u.role_id = r.id
       WHERE c.ticket_id = ?
       ORDER BY c.created_at DESC`,
      [ticketId]
    );
    console.log(rows.length)

    const response = rows.map (row=>({
        id: row.comment_id,
        comment: row.comment,
        created_at:row.comment_created_at,
        user :{
            id:row.user_id,
            name: row.user_name, 
            email: user_email,
            created_at: row.user_created_at,
            role:{
                id: row.role_id,
                name: row.role_name
            }
        }
    }))

    return res.status(200).json(response);
} catch(err) {
    console.log(err)
    return res.status(500).json({message:"Server error"});
}
} 


exports.editComment = async (req, res) => {
  try {
    const commentId = req.params.id;
    const { comment } = req.body;

    if (!comment) {
      return res.status(400).json({ message: "Comment text is required" });
    }

    const [rows] = await pool.query(
      `SELECT c.id, c.comment, c.user_id, c.created_at,
              u.name AS user_name, u.email AS user_email,
              r.id AS role_id, r.name AS role_name
       FROM ticket_comments c
       JOIN users u ON c.user_id = u.id
       JOIN roles r ON u.role_id = r.id
       WHERE c.id = ?`,
      [commentId]
    );

    if (!rows.length) {
      return res.status(404).json({ message: "Comment not found" });
    }

    const existingComment = rows[0];

    if (req.user.id !== existingComment.user_id && req.user.role !== "MANAGER") {
      return res.status(403).json({ message: "Forbidden: Cannot edit this comment" });
    }

    const [updateResult] = await pool.query(
      `UPDATE ticket_comments SET comment = ? WHERE id = ?`,
      [comment, commentId]
    );

    const commentResponse = {
      id: existingComment.id,
      comment,
      created_at: existingComment.created_at,
      user: {
        id: existingComment.user_id,
        name: existingComment.user_name,
        email: existingComment.user_email,
        role: {
          id: existingComment.role_id,
          name: existingComment.role_name
        },
        created_at: existingComment.created_at
      }
    };

    return res.status(200).json(commentResponse);

  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error" });
  }
};

exports.deleteComment = async (req, res) => {
  try {
    const commentId = req.params.id;

    // Get comment from DB
    const [rows] = await pool.query(
      `SELECT id, user_id FROM ticket_comments WHERE id = ?`,
      [commentId]
    );

    if (!rows.length) {
      return res.status(404).json({ message: "Comment not found" });
    }

    const comment = rows[0];

    if (req.user.id !== comment.user_id && req.user.role !== "MANAGER") {
      return res.status(403).json({ message: "Forbidden: Cannot delete this comment" });
    }

    await pool.query(`DELETE FROM ticket_comments WHERE id = ?`, [commentId]);

    return res.status(204).send();

  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error" });
  }
};