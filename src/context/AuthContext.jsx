import { useState, useEffect, useCallback } from 'react';
import {
    onAuthStateChanged,
    signInWithEmailAndPassword,
    signInWithPopup,
    signOut,
} from 'firebase/auth';
import { auth, googleProvider, isConfigured } from '../lib/firebase';
import { AuthContext } from './AuthContextObject';

// ─────────────────────────────────────────────────────────────────────────────
//  LISTE DES ADMINISTRATEURS AUTORISÉS
// ─────────────────────────────────────────────────────────────────────────────
const ALLOWED_ADMIN_EMAILS = ['fasoads@icloud.com'];

const isAuthorizedEmail = (email) =>
    Boolean(email && ALLOWED_ADMIN_EMAILS.includes(email.trim().toLowerCase()));

// Nettoyage des anciens jetons locaux (révocation des sessions antérieures)
const purgeLegacyTokens = () => {
    try {
        [
            'bambous_session_token',
            'bambous_session_expiry',
            'bambous_session_sign',
            'bambous_lockout',
            'bambous_attempts',
            'bambous_session_token_v2',
            'bambous_session_expiry_v2',
            'bambous_session_sign_v2',
            'bambous_lockout_v2',
            'bambous_attempts_v2',
        ].forEach((k) => localStorage.removeItem(k));
    } catch {
        // Ignorer si localStorage est indisponible
    }
};

const mapFirebaseError = (code) => {
    switch (code) {
        case 'auth/invalid-credential':
        case 'auth/wrong-password':
        case 'auth/user-not-found':
        case 'auth/invalid-email':
            return 'Adresse e-mail ou mot de passe incorrect.';
        case 'auth/too-many-requests':
            return 'Trop de tentatives. Veuillez réessayer dans quelques minutes.';
        case 'auth/popup-closed-by-user':
            return 'Connexion Google annulée.';
        case 'auth/network-request-failed':
            return 'Erreur réseau. Vérifiez votre connexion Internet.';
        default:
            return 'Échec de la connexion. Vérifiez vos identifiants.';
    }
};

// ─────────────────────────────────────────────────────────────────────────────
//  PROVIDER FIREBASE AUTHENTICATION
// ─────────────────────────────────────────────────────────────────────────────
export const AuthProvider = ({ children }) => {
    const [isAdmin, setIsAdmin] = useState(false);
    const [adminUser, setAdminUser] = useState(null);
    const [authReady, setAuthReady] = useState(!isConfigured || !auth);

    useEffect(() => {
        purgeLegacyTokens();

        if (!isConfigured || !auth) {
            return undefined;
        }

        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user && isAuthorizedEmail(user.email)) {
                setAdminUser(user);
                setIsAdmin(true);
            } else {
                if (user) {
                    await signOut(auth).catch(() => { });
                }
                setAdminUser(null);
                setIsAdmin(false);
            }
            setAuthReady(true);
        });

        return () => unsubscribe();
    }, []);

    const login = useCallback(async (email, password) => {
        if (!isConfigured || !auth) {
            return { success: false, message: 'Firebase Auth non configuré.' };
        }

        const cleanEmail = (email || '').trim().toLowerCase();
        if (!isAuthorizedEmail(cleanEmail)) {
            return {
                success: false,
                message: 'Accès refusé : cette adresse e-mail n’est pas autorisée.',
            };
        }

        try {
            const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
            if (!isAuthorizedEmail(cred.user.email)) {
                await signOut(auth);
                return { success: false, message: 'Accès administrateur refusé.' };
            }
            setAdminUser(cred.user);
            setIsAdmin(true);
            return { success: true };
        } catch (err) {
            return { success: false, message: mapFirebaseError(err.code) };
        }
    }, []);

    const loginWithGoogle = useCallback(async () => {
        if (!isConfigured || !auth) {
            return { success: false, message: 'Firebase Auth non configuré.' };
        }

        try {
            const cred = await signInWithPopup(auth, googleProvider);
            if (!isAuthorizedEmail(cred.user.email)) {
                await signOut(auth);
                return {
                    success: false,
                    message: `Accès refusé (${cred.user.email}). Seul l’administrateur autorisé peut accéder à cet espace.`,
                };
            }
            setAdminUser(cred.user);
            setIsAdmin(true);
            return { success: true };
        } catch (err) {
            return { success: false, message: mapFirebaseError(err.code) };
        }
    }, []);

    const logout = useCallback(async () => {
        if (auth) {
            await signOut(auth).catch(() => { });
        }
        purgeLegacyTokens();
        setAdminUser(null);
        setIsAdmin(false);
    }, []);

    return (
        <AuthContext.Provider value={{ isAdmin, adminUser, authReady, login, loginWithGoogle, logout }}>
            {children}
        </AuthContext.Provider>
    );
};
