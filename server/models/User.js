const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    userId: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        index: true,
    },
    userSig: {
        type: String,
        required: true,
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
    LastLogin: {
        type: Date,
        default: null, 
    }
},{
    timestamps:false
});



const user = mongoose.model('User',userSchema);

module.exports = user;