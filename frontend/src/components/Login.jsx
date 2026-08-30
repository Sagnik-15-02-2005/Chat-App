import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { loginAndGenerateUserSig } from '../services/userServices';

const Login = () => {
    const navigate = useNavigate();
    const [userID, setUserID] = useState('');
    const [nickName, setNickName] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        const loggedInUserID = localStorage.getItem('trtc_userId');
        if (loggedInUserID) {
            navigate('/', { replace: true });
        }
    }, [navigate]);

    const handeLogin = async (e) => {
        e.preventDefault();

        if (!userID.trim()) {
            setError('Please enter userId');
            return;
        }

        setLoading(true);
        setError('');
        try {
            const response = await loginAndGenerateUserSig(userID, nickName);
            if (response.success) {
                localStorage.setItem('trtc_userId', userID);
                if (response.user?.userSig) {
                localStorage.setItem('trtc_userSig', response.user.userSig);
            }
            if (nickName) {
                localStorage.setItem('trtc_nickName', nickName);
            }
                navigate('/', { replace: true });
            }
        } catch (error) {
            setError(error.message || 'login failed');
        } finally {
            setLoading(false);
        }

    }
    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-500 to-purple-600">
            <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-gray-800 mb-2">
                        Welcome Chat
                    </h1>
                    <p className="text-gray-500">Login to start messaging</p>
                </div>

                {error && (
                    <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm">
                        {error}
                    </div>
                )}
                <form onSubmit={handeLogin} className="space-y-5">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            UserId (Unique Id)
                        </label>
                        <input
                            type="text"
                            value={userID}
                            onChange={(e) => setUserID(e.target.value)}
                            placeholder="e.g Sagnik123"
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition duration-200"
                            required
                        />
                    </div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Your Name (Optional)
                    </label>
                    <input
                        type="text"
                        value={nickName}
                        onChange={(e) => setNickName(e.target.value)}
                        placeholder="e.g Sagnik"
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition duration-200"
                        
                    />
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-3 bg-blue-500 text-white font-semibold rounded-lg hover:bg-blue-600 transition-all shadow-lg shadow-blue-300 disabled:bg-indigo-300 disabled:cursor-not-allowed"
                    >
                        {loading ? 'processing...' : 'Start Chatting'}
                    </button>
                </form>


            </div>
        </div>
    );
}

export default Login