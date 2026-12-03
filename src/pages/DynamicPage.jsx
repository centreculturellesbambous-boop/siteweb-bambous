import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { subscribeToCustomPages } from '../lib/pagesService';
import { useAuth } from '../context/useAuth';
import BlockRenderer from '../components/BlockRenderer';

const DynamicPage = () => {
    const { slug } = useParams();
    const { isAdmin } = useAuth();
    const [pages, setPages] = useState([]);
    const [loaded, setLoaded] = useState(false);

    useEffect(() => {
        const unsub = subscribeToCustomPages(({ pages: list }) => {
            setPages(list);
            setLoaded(true);
        });
        return () => unsub();
    }, []);

    if (!loaded) {
        return (
            <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                Chargement de la page...
            </div>
        );
    }

    const page = pages.find((p) => p.slug === slug || p.id === slug);

    if (!page || (!page.published && !isAdmin)) {
        return (
            <div style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '4rem 1.5rem' }}>
                <h1 style={{ fontSize: '4rem', fontWeight: 800, color: '#22c55e', marginBottom: '0.5rem' }}>404</h1>
                <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>Page introuvable</h2>
                <p style={{ color: '#94a3b8', maxWidth: '420px', marginBottom: '2rem' }}>
                    La page que vous recherchez n&apos;existe pas ou a été déplacée.
                </p>
                <Link to="/" className="btn btn-primary">Retour à l&apos;accueil</Link>
            </div>
        );
    }

    return (
        <div className="dynamic-page-wrapper">
            {!page.published && isAdmin && (
                <div style={{ background: '#f59e0b', color: '#09090b', textAlign: 'center', padding: '0.5rem 1rem', fontWeight: 700, fontSize: '0.88rem' }}>
                    Brouillon (visible uniquement par l&apos;administrateur)
                </div>
            )}
            <BlockRenderer blocks={page.blocks} />
        </div>
    );
};

export default DynamicPage;
