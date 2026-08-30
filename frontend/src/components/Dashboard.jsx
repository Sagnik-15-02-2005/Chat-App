import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ChatWindow from './ChatWindow';

const Dashboard = () => {
    const navigate = useNavigate();
    const userID = localStorage.getItem('trtc_userID') || localStorage.getItem('trtc_userId');

    useEffect(() => {
        if (!userID) {
            navigate('/login', { replace: true });
        }
    }, [userID, navigate]);

    if (!userID) {
        return null;
    }

    return (
        <div className="h-screen w-full overflow-hidden bg-white">
            <main className="h-full w-full">
                <ChatWindow />
            </main>
        </div>
    );
};

export default Dashboard;