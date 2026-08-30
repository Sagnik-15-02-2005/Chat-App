const express = require('express');
const { loginAndGenerateUserSig } = require('../controllers/UserController');
const router = express.Router();


router.post('/login', loginAndGenerateUserSig);


module.exports = router;