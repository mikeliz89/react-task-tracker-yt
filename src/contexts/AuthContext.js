import { createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { createContext, useContext, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { auth } from '../firebase-config';
import { TRANSLATION } from '../utils/Constants';
import { removeOnlinePresence } from '../utils/OnlinePresence';

const AuthContext = createContext();

export const useAuth = () => {
    return useContext(AuthContext);
};

export const AuthProvider = ({ children }) => {
    const { t: tCommon } = useTranslation(TRANSLATION.COMMON, { keyPrefix: TRANSLATION.COMMON });

    //user
    const [currentUser, setCurrentUser] = useState();

    //states
    const [loading, setLoading] = useState(true);
    const [isSuperAdmin, setIsSuperAdmin] = useState(false);
    const [adminClaimsLoading, setAdminClaimsLoading] = useState(false);

    function signup(email, password) {
        return createUserWithEmailAndPassword(auth, email, password)
    }

    function logout() {
        return (async () => {
            if (currentUser?.uid) {
                try {
                    await removeOnlinePresence(currentUser.uid);
                } catch (error) {
                    console.warn('Unable to remove online presence before logout', error);
                }
            }
            return signOut(auth);
        })();
    }

    function login(email, password) {
        return signInWithEmailAndPassword(auth, email, password)
    }

    function resetPassword(email) {
        return sendPasswordResetEmail(auth, email);
    }

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged(user => {
            setCurrentUser(user)
            setAdminClaimsLoading(Boolean(user))
            setLoading(false)
        })

        return unsubscribe;
    }, [])

    useEffect(() => {
        let isActive = true;

        if (!currentUser) {
            setIsSuperAdmin(false);
            setAdminClaimsLoading(false);
            return undefined;
        }

        setIsSuperAdmin(false);
        setAdminClaimsLoading(true);
        currentUser.getIdTokenResult(true)
            .then(({ claims }) => {
                if (isActive) setIsSuperAdmin(claims.superadmin === true);
            })
            .catch((error) => {
                console.warn('Unable to load superadmin claim', error);
                if (isActive) setIsSuperAdmin(false);
            })
            .finally(() => {
                if (isActive) setAdminClaimsLoading(false);
            });

        return () => {
            isActive = false;
        };
    }, [currentUser]);

    //expose functions to others to see
    const value = {
        currentUser,
        isSuperAdmin,
        adminClaimsLoading,
        login,
        signup,
        logout,
        resetPassword
    }
    return (
        <AuthContext.Provider value={value}>
            {loading ? (
                <div className='app-initial-loading' role='status' aria-live='polite'>
                    <span className='app-initial-loading-spinner' aria-hidden='true' />
                    <span>{tCommon('loading')}</span>
                </div>
            ) : children}
        </AuthContext.Provider>
    )
}



