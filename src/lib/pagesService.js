// ═══════════════════════════════════════════════════════════
//  Service Pages Dynamiques (Firestore + Fallback localStorage)
//  Centre Culturel Les Bambous — 100% Gratuit
// ═══════════════════════════════════════════════════════════

import {
    collection,
    doc,
    setDoc,
    deleteDoc,
    onSnapshot,
    serverTimestamp,
} from 'firebase/firestore';
import { db, isConfigured } from './firebase';

const COLLECTION = 'custom_pages';
const LOCAL_KEY = 'bambous_custom_pages_local';

const loadLocalPages = () => {
    try {
        const raw = localStorage.getItem(LOCAL_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
};

const saveLocalPages = (pages) => {
    try {
        localStorage.setItem(LOCAL_KEY, JSON.stringify(pages));
        window.dispatchEvent(new Event('storage_custom_pages'));
    } catch (err) {
        console.warn('[PagesService] Erreur sauvegarde locale :', err);
    }
};

export const slugify = (text) =>
    (text || '')
        .toString()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || `page-${Date.now()}`;

export const subscribeToCustomPages = (onData, onError) => {
    if (!isConfigured || !db) {
        onData({ pages: loadLocalPages(), source: 'local' });
        const handleStorage = () => onData({ pages: loadLocalPages(), source: 'local' });
        window.addEventListener('storage_custom_pages', handleStorage);
        window.addEventListener('storage', handleStorage);
        return () => {
            window.removeEventListener('storage_custom_pages', handleStorage);
            window.removeEventListener('storage', handleStorage);
        };
    }

    const colRef = collection(db, COLLECTION);
    const unsubscribe = onSnapshot(
        colRef,
        (snapshot) => {
            const pages = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
            pages.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
            saveLocalPages(pages);
            onData({ pages, source: 'firebase' });
        },
        (err) => {
            console.error('[PagesService] Erreur Firestore :', err);
            onData({ pages: loadLocalPages(), source: 'local' });
            if (onError) onError(err);
        }
    );

    return unsubscribe;
};

export const saveCustomPage = async (pageData) => {
    const cleanSlug = slugify(pageData.slug || pageData.title);
    const pageId = pageData.id || cleanSlug;
    const payload = {
        ...pageData,
        id: pageId,
        slug: cleanSlug,
        published: pageData.published !== false,
        showInMenu: Boolean(pageData.showInMenu),
        blocks: Array.isArray(pageData.blocks) ? pageData.blocks : [],
        updatedAtClient: new Date().toISOString(),
    };

    const current = loadLocalPages();
    const idx = current.findIndex((p) => p.id === pageId || p.slug === cleanSlug);
    const updated = idx >= 0
        ? current.map((p, i) => (i === idx ? payload : p))
        : [...current, payload];
    saveLocalPages(updated);

    if (!isConfigured || !db) {
        return { success: true, page: payload, source: 'local' };
    }

    try {
        await setDoc(doc(db, COLLECTION, pageId), {
            ...payload,
            updatedAt: serverTimestamp(),
        }, { merge: true });
        return { success: true, page: payload, source: 'firebase' };
    } catch (err) {
        console.error('[PagesService] Erreur sauvegarde Firestore :', err);
        return { success: false, error: err.message, page: payload };
    }
};

export const deleteCustomPage = async (pageId) => {
    const updated = loadLocalPages().filter((p) => p.id !== pageId);
    saveLocalPages(updated);

    if (!isConfigured || !db) {
        return { success: true, source: 'local' };
    }

    try {
        await deleteDoc(doc(db, COLLECTION, pageId));
        return { success: true, source: 'firebase' };
    } catch (err) {
        console.error('[PagesService] Erreur suppression Firestore :', err);
        return { success: false, error: err.message };
    }
};
