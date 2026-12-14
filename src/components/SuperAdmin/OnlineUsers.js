import { useEffect, useState } from 'react';
import { ButtonGroup, Table } from 'react-bootstrap';
import { useTranslation } from 'react-i18next';
import { onValue, ref } from 'firebase/database';

import { db } from '../../firebase-config';
import { DB, ICONS, TRANSLATION } from '../../utils/Constants';
import GoBackButton from '../Buttons/GoBackButton';
import PageContentWrapper from '../Site/PageContentWrapper';
import PageTitle from '../Site/PageTitle';
import { isOnlineUsersPreviewEnabled } from '../../utils/SuperAdminUtils';

export default function OnlineUsers() {
    const { t, i18n } = useTranslation(TRANSLATION.TRANSLATION, { keyPrefix: 'superadmin' });
    const { t: tCommon } = useTranslation(TRANSLATION.COMMON, { keyPrefix: TRANSLATION.COMMON });
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const isPreview = isOnlineUsersPreviewEnabled();

    useEffect(() => {
        if (isPreview) {
            const now = Date.now();
            setUsers([
                {
                    uid: 'preview-user-1',
                    displayName: 'Demo User',
                    email: 'demo.user@example.test',
                    connectedAt: now - 7 * 60 * 1000,
                    sessions: 1
                },
                {
                    uid: 'preview-user-2',
                    displayName: 'Example Account',
                    email: 'example.account@example.test',
                    connectedAt: now - 18 * 60 * 1000,
                    sessions: 2
                }
            ]);
            setLoading(false);
            return undefined;
        }

        const unsubscribe = onValue(ref(db, DB.ONLINE_USERS), (snapshot) => {
            const presenceByUser = snapshot.val() || {};
            const onlineUsers = Object.entries(presenceByUser)
                .map(([uid, connections]) => {
                    const activeConnections = Object.values(connections || {})
                        .filter((connection) => connection && typeof connection === 'object');
                    const oldestConnection = activeConnections
                        .reduce((oldest, connection) => (
                            !oldest || Number(connection.connectedAt) < Number(oldest.connectedAt) ? connection : oldest
                        ), null);
                    const latestConnection = activeConnections
                        .reduce((latest, connection) => (
                            !latest || Number(connection.connectedAt) > Number(latest.connectedAt) ? connection : latest
                        ), null);

                    return {
                        uid,
                        email: latestConnection?.email || '',
                        displayName: latestConnection?.displayName || '',
                        connectedAt: oldestConnection?.connectedAt || null,
                        sessions: activeConnections.length
                    };
                })
                .filter((user) => user.sessions > 0)
                .sort((a, b) => (a.displayName || a.email || a.uid).localeCompare(b.displayName || b.email || b.uid));

            setUsers(onlineUsers);
            setLoading(false);
            setLoadError(false);
        }, (subscriptionError) => {
            setLoading(false);
            setLoadError(true);
            console.warn(subscriptionError);
        });

        return () => unsubscribe();
    }, [isPreview]);

    const formatConnectedAt = (timestamp) => {
        if (!timestamp) return '-';
        return new Intl.DateTimeFormat(i18n.resolvedLanguage || i18n.language, {
            dateStyle: 'short',
            timeStyle: 'short'
        }).format(new Date(timestamp));
    };

    return (
        <PageContentWrapper>
            <PageTitle title={t('title')} iconName={ICONS.USER_ALT} />
            <ButtonGroup className='mb-3'><GoBackButton /></ButtonGroup>
            {isPreview && <div className='alert alert-info' role='status'>{t('development_preview')}</div>}
            {loadError && <p role='alert'>{t('load_failed')}</p>}
            {loading ? (
                <p>{tCommon('loading')}</p>
            ) : users.length === 0 ? (
                <p>{t('no_online_users')}</p>
            ) : (
                <Table responsive striped bordered hover>
                    <thead>
                        <tr>
                            <th>{t('user')}</th>
                            <th>{t('email')}</th>
                            <th>{t('connected_since')}</th>
                            <th>{t('sessions')}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map((user) => (
                            <tr key={user.uid}>
                                <td>{user.displayName || user.email || user.uid}</td>
                                <td>{user.email || '-'}</td>
                                <td>{formatConnectedAt(user.connectedAt)}</td>
                                <td>{user.sessions}</td>
                            </tr>
                        ))}
                    </tbody>
                </Table>
            )}
        </PageContentWrapper>
    );
}
