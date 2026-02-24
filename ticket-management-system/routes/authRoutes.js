const express = require('express');
const authController = require('../controllers/authCOntroller');

const router = express.Router();

router.post("/login", authController.login);
router.post("/register-temp", authController.registerTemp);


module.exports = router;
