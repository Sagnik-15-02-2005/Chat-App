const mongoose = require('mongoose');
require('dotenv').config();


const connectDB = async() => {
    try {
        const mongoUri = process.env.MONGO_URI || "";
        const conn = await mongoose.connect(mongoUri, {
            serverSelectionTimeoutMS : 5000,
        }) 
        console.log(`MongoDB Connected: ${conn.connection.host}`)
    } catch (error) {
        console.error(`MongoDB connection error: ${error}`)
        process.exit(1);
        
    }
}

module.exports = connectDB;