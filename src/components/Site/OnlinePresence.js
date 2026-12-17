import { useEffect } from 'react';

import { onDisconnect, onValue, push, ref, remove, serverTimestamp, set } from 'firebase/database';

import { useAuth } from '../../contexts/AuthContext';
import { db } from '../../firebase-config';
import { DB } from '../../utils/Constants';
import { registerOnlinePresence } from '../../utils/OnlinePresence';
import { isOnlineUsersPreviewEnabled } from '../../utils/SuperAdminUtils';

export default function OnlinePresence() {
    const { currentUser } = useAuth();

    useEffect(() => {
        const uid = currentUser?.uid;
        if (!uid || isOnlineUsersPreviewEnabled()) return undefined;

        let isActive = true;
        let hasWrittenPresence = false;
        const connectedRef = ref(db, '.info/connected');
        const userPresenceRef = ref(db, `${DB.ONLINE_USERS}/${uid}`);
        const connectionRef = push(userPresenceRef);
        let setupPromise = Promise.resolve();

        const unsubscribe = onValue(connectedRef, (snapshot) => {
            if (snapshot.val() !== true || !isActive) return;

            setupPromise = (async () => {
                try {
                    await onDisconnect(connectionRef).remove();
                    if (!isActive) return;

                    await set(connectionRef, {
                        uid,
                        email: currentUser.email || '',
                        displayName: currentUser.displayName || '',
                        connectedAt: serverTimestamp()
                    });
                    hasWrittenPresence = true;
                } catch (error) {
                    console.warn('Unable to update online presence', error);
                }
            })();
        });

        const cleanupPresence = async () => {
            isActive = false;
            unsubscribe();
            await setupPromise;
            if (hasWrittenPresence) {
                await remove(connectionRef);
            }
        };

        const unregisterPresence = registerOnlinePresence(uid, cleanupPresence);

        return () => {
            unregisterPresence();
            cleanupPresence().catch((error) => {
                console.warn('Unable to remove online presence', error);
            });
        };
    }, [currentUser]);

    return null;
}
