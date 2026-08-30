const TLSSigAPIv2 = require('tls-sig-api-v2');
const axios = require('axios');
const User = require('../models/User');


//helper function for generate UserSig

const generateUserSig = (userId) => {
    const SDKAppID = parseInt(process.env.TRTC_APP_ID);
    const SDKSecretKey = process.env.TRTC_SECRET_KEY;
    if (!SDKAppID || !SDKSecretKey) {
        throw new Error("SDK configuration missing in .env");
    }

    const api = new TLSSigAPIv2.Api(SDKAppID, SDKSecretKey);
    return api.genSig(userId, 15552000);
};

const importUserToTencent = async (userId, nickName) => {
    try {
        const SDKAppID = parseInt(process.env.TRTC_APP_ID);
        const adminSig = generateUserSig('administrator');
        const random = Math.floor(Math.round() * 100000000);

        const url=`https://console.tim.qq.com/v4/im_open_login_svc/account_import?sdkappid=${SDKAppID}&identifier=administrator&usersig=${adminSig}&random=${random}&contenttype=json`;
        const response=await axios.post(url, {
            "UserID": userId,
            "Nick": nickName || userId,
            "FaceUrl": ""
        })
        console.log(response)
        return response.data;
    } catch(error) {
        console.error('tencent Import error', error.message)

    }
}

const loginAndGenerateUserSig = async (req, res) => {
    try {
        const userId = req.body.userID || req.body.userId;
        const nickName = req.body.nickName || req.body.nickname;
        if (!userId) return res.status(400).json({ success: false, error: "User ID is required" });
        let user = await User.findOne({ userId: userId });
        const freshSig = generateUserSig(userId);
        if (!user) {
            user = await User.create({
                userId: userId,
                userSig: freshSig,
                lastLogin: new Date()
            });
            await importUserToTencent(userId, nickName);
        } else {
            user.userSig = freshSig;
            user.lastLogin = new Date();
            await user.save();
        }

        return res.status(200).json({ success: true, user: {
            userId: user.userId,
            userSig: user.userSig
        }});
        
    } catch(error) {
         return res.status(500).json({ success: false, error: error.message });
    }
}

module.exports = {loginAndGenerateUserSig};
