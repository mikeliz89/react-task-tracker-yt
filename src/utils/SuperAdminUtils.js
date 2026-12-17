export const isOnlineUsersPreviewEnabled = () => (
    process.env.NODE_ENV === 'development'
    && process.env.REACT_APP_ENABLE_ONLINE_USERS_PREVIEW === 'true'
);
