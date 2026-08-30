const API_BASE_URL = process.env.REACT_APP_API_URL;

export const loginAndGenerateUserSig = async (userID, nickName) => {
    try {
        const response = await fetch(`${API_BASE_URL}/users/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ userId: userID, userID: userID, nickName: nickName })
        });

        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.error || 'Login Failed');
        }

        return data;
    } catch (error) {
        throw error;
    }
};