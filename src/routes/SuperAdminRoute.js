import { Navigate } from 'react-router-dom';

import { useAuth } from '../contexts/AuthContext';
import { NAVIGATION, TRANSLATION } from '../utils/Constants';
import { useTranslation } from 'react-i18next';
import { isOnlineUsersPreviewEnabled } from '../utils/SuperAdminUtils';

export default function SuperAdminRoute({ children }) {
    const { currentUser, isSuperAdmin, adminClaimsLoading } = useAuth();
    const { t } = useTranslation(TRANSLATION.COMMON, { keyPrefix: TRANSLATION.COMMON });

    if (!currentUser) return <Navigate to={NAVIGATION.LOGIN} replace />;
    if (adminClaimsLoading) return <div className='app-initial-loading' role='status'>{t('loading')}</div>;
    if (!isSuperAdmin && !isOnlineUsersPreviewEnabled()) return <Navigate to='/' replace />;

    return children;
}
