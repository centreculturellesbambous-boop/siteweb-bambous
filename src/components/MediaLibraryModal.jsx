import React, { useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Search, Upload, Check, Copy, FolderPlus, Image as ImageIcon, Video } from 'lucide-react';
import { compressImageFile, uploadToFreeCloudinaryIfConfigured } from '../lib/mediaUtils';
import '../styles/MediaLibraryModal.css';

const DEFAULT_MEDIA_ITEMS = [
    { id: 1, label: 'Accueil / Bâtiment Principal', category: 'Bâtiment', url: '/images/home.jpeg' },
    { id: 2, label: 'Spectacle Amazones de Sya', category: 'Spectacle', url: '/images/ama.jpeg' },
    { id: 3, label: 'Ateliers & Artistes en création', category: 'Artistes', url: '/images/arts.jpeg' },
    { id: 4, label: 'Grande Scène Victor Dème', category: 'Bâtiment', url: '/images/scene.jpg' },
    { id: 5, label: 'Salle de Répétition Insonorisée', category: 'Bâtiment', url: '/images/salle.jpeg' },
    { id: 6, label: 'Scène Extérieure terrasse', category: 'Bâtiment', url: '/images/live.jpg' },
    { id: 7, label: 'Bar & Maquis du Centre', category: 'Bâtiment', url: '/images/bar.jpg' },
    { id: 8, label: 'Résidence Choregraphique Amazones', category: 'Spectacle', url: '/images/AMAZONE DE SIA 02.jpeg' },
    { id: 9, label: 'Concert Troupe Djiguiya', category: 'Spectacle', url: '/images/djiguiya.jpg' },
    { id: 10, label: 'Concert Maya Diya', category: 'Spectacle', url: '/images/maya.jpg' },
    { id: 11, label: 'Cours de Danse Africaine', category: 'Cours', url: '/images/cours-de-danse.jpg' },
    { id: 12, label: 'Atelier Peinture & Arts', category: 'Cours', url: '/images/arts plastique.jpeg' },
    { id: 13, label: 'Camp Vacances Culture', category: 'Cours', url: '/images/CAMPS 00.jpeg' },
    { id: 14, label: 'Le Foot en Direct aux Bambous', category: 'Spectacle', url: '/images/foot-en-direct.jpg' },
    { id: 15, label: 'La Rentrée Culturelle des Bambous', category: 'Spectacle', url: '/images/rentree-culturelle-2026.jpg' },
    { id: 16, label: 'Tremplin des Artistes — Les Frères Unis', category: 'Spectacle', url: '/images/freres-unis-novembre-2026.jpg' },
    { id: 17, label: "Sortie de Résidence Slam — De l'ombre à la Lumière", category: 'Spectacle', url: '/images/sortie-residence-slam-2026.jpg' },
    { id: 18, label: 'Cours de Danse Traditionnelle — Farage Barka', category: 'Cours', url: '/images/cours-danse-traditionnelle.jpg' },
    { id: 19, label: 'Cours de Musique & de Chant', category: 'Cours', url: '/images/cours-musique-chant.jpg' },
    { id: 20, label: "Exposition d'Art Plastique — Camp Vacances Culture", category: 'Spectacle', url: '/images/expo-art-plastique-dec-2026.jpg' },
    { id: 21, label: 'Atelier de Décoration de Noël aux Bambous', category: 'Cours', url: '/images/atelier-decoration-noel-2026.jpg' },
    { id: 22, label: 'Noël des Enfants aux Bambous (23 Déc. 2026)', category: 'Spectacle', url: '/images/noel-des-enfants-2026.jpg' },
    { id: 23, label: 'Kas Boven en Concert Live (05 Déc. 2026)', category: 'Spectacle', url: '/images/kas-boven-concert-2026.jpg' },
    { id: 24, label: 'Tremplin des Artistes — Les Frères Unis (04 Déc. 2026)', category: 'Spectacle', url: '/images/freres-unis-decembre-2026.jpg' },
    { id: 25, label: 'Sada Ba — Concert Live (19 Déc. 2026)', category: 'Spectacle', url: '/images/sada-ba-19-decembre-2026.jpg' },
    { id: 26, label: 'Sada Ba — Spécial Réveillon (31 Déc. 2026)', category: 'Spectacle', url: '/images/sada-ba-reveillon-31-dec-2026.jpg' }
];

const CATEGORIES = ['Tous', 'Bâtiment', 'Spectacle', 'Cours', 'Artistes', 'Vidéo', 'Perso'];

const MediaLibraryModal = ({ isOpen, onClose, onSelectImage, currentUrl = '', acceptVideos = true }) => {
    const [mediaItems, setMediaItems] = useState(() => {
        try {
            const saved = localStorage.getItem('bambous_custom_media_items');
            if (saved) return [...DEFAULT_MEDIA_ITEMS, ...JSON.parse(saved)];
        } catch (err) {
            console.warn('[MediaLibrary] Impossible de lire le cache local :', err);
        }
        return DEFAULT_MEDIA_ITEMS;
    });

    const [selectedCategory, setSelectedCategory] = useState('Tous');
    const [searchQuery, setSearchQuery] = useState('');
    const [customUrlInput, setCustomUrlInput] = useState('');
    const [copiedUrl, setCopiedUrl] = useState(null);
    const [isDragging, setIsDragging] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [uploadNotice, setUploadNotice] = useState('');
    const fileInputRef = useRef(null);

    if (!isOpen) return null;

    const filteredItems = mediaItems.filter(item => {
        const matchesCategory = selectedCategory === 'Tous' || item.category === selectedCategory;
        const matchesSearch = item.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
            item.url.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesCategory && matchesSearch;
    });

    const handleSelect = (url) => {
        if (onSelectImage) onSelectImage(url);
        onClose();
    };

    const processFile = async (file) => {
        if (!file) return;
        const isImg = file.type.startsWith('image/');
        const isVid = file.type.startsWith('video/');
        if (!isImg && !isVid) {
            setUploadNotice('Format non supporté. Choisissez une image ou une vidéo.');
            return;
        }

        setIsProcessing(true);
        setUploadNotice('');

        try {
            let finalUrl = await uploadToFreeCloudinaryIfConfigured(file);

            if (!finalUrl && isImg) {
                finalUrl = await compressImageFile(file, { maxWidth: 1280, quality: 0.78 });
            } else if (!finalUrl && isVid) {
                if (file.size > 4 * 1024 * 1024) {
                    setUploadNotice('Vidéo > 4 Mo : pour rester 100 % gratuit, publiez-la sur YouTube/Facebook et collez son lien ci-dessous.');
                    setIsProcessing(false);
                    return;
                }
                finalUrl = await new Promise((res, rej) => {
                    const reader = new FileReader();
                    reader.onload = (ev) => res(ev.target.result);
                    reader.onerror = rej;
                    reader.readAsDataURL(file);
                });
            }

            const newItem = {
                id: `custom_${Date.now()}`,
                label: file.name.replace(/\.[^/.]+$/, ''),
                category: isVid ? 'Vidéo' : 'Perso',
                mediaType: isVid ? 'video' : 'image',
                url: finalUrl,
            };
            const updated = [newItem, ...mediaItems];
            setMediaItems(updated);
            try {
                const customOnly = updated.filter(i => String(i.id).startsWith('custom_')).slice(0, 15);
                localStorage.setItem('bambous_custom_media_items', JSON.stringify(customOnly));
            } catch (err) {
                console.warn('[MediaLibrary] Impossible de sauvegarder le média localement :', err);
            }
            handleSelect(finalUrl);
        } catch (err) {
            setUploadNotice(err.message || 'Erreur lors du traitement du fichier.');
        } finally {
            setIsProcessing(false);
        }
    };

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        processFile(file);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        processFile(file);
    };

    const handleCopyUrl = (url, e) => {
        e.stopPropagation();
        navigator.clipboard.writeText(url);
        setCopiedUrl(url);
        setTimeout(() => setCopiedUrl(null), 2000);
    };

    const handleAddCustomUrl = (e) => {
        e.preventDefault();
        if (!customUrlInput.trim()) return;
        handleSelect(customUrlInput.trim());
    };

    return createPortal(
        <AnimatePresence>
            <div className="media-modal-overlay" onClick={onClose}>
                <motion.div
                    className="media-modal-content"
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 20 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                    onClick={(e) => e.stopPropagation()}
                >
                    {/* Header */}
                    <div className="media-modal-header">
                        <div className="media-modal-title">
                            <ImageIcon size={22} className="title-icon" />
                            <div>
                                <h2>Médiathèque du Centre Culturel</h2>
                                <p>Sélectionnez une image ou téléversez une photo depuis votre appareil</p>
                            </div>
                        </div>
                        <button className="btn-close-media-modal" onClick={onClose} aria-label="Fermer">
                            <X size={20} />
                        </button>
                    </div>

                    {/* Toolbar / Search & Filter */}
                    <div className="media-modal-toolbar">
                        <div className="media-search-box">
                            <Search size={16} />
                            <input
                                type="text"
                                placeholder="Rechercher une photo..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                            {searchQuery && (
                                <button className="clear-search-btn" onClick={() => setSearchQuery('')}><X size={14} /></button>
                            )}
                        </div>

                        <div className="category-pills">
                            {CATEGORIES.map(cat => (
                                <button
                                    key={cat}
                                    className={`category-pill ${selectedCategory === cat ? 'active' : ''}`}
                                    onClick={() => setSelectedCategory(cat)}
                                >
                                    {cat}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Drag Drop & Upload Section */}
                    <div
                        className={`media-upload-dropzone ${isDragging ? 'dragging' : ''}`}
                        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={handleDrop}
                    >
                        <input
                            type="file"
                            ref={fileInputRef}
                            accept={acceptVideos ? 'image/*,video/mp4,video/webm' : 'image/*'}
                            onChange={handleFileChange}
                            style={{ display: 'none' }}
                        />
                        <div className="dropzone-info">
                            <FolderPlus size={24} className="upload-icon" />
                            <span>
                                {isProcessing
                                    ? 'Compression et optimisation en cours...'
                                    : acceptVideos
                                        ? 'Glissez-déposez une photo ou courte vidéo ici, ou '
                                        : 'Glissez-déposez une photo ici ou '}
                            </span>
                            <button
                                type="button"
                                className="btn-browse-file"
                                disabled={isProcessing}
                                onClick={() => fileInputRef.current?.click()}
                            >
                                <Upload size={14} /> Parcourir vos fichiers...
                            </button>
                        </div>
                    </div>
                    {uploadNotice && (
                        <div style={{ padding: '0.6rem 1rem', margin: '0 1.25rem 0.75rem', borderRadius: '8px', background: 'rgba(245,158,11,0.15)', color: '#fbbf24', fontSize: '0.85rem' }}>
                            {uploadNotice}
                        </div>
                    )}

                    {/* Custom URL form */}
                    <form onSubmit={handleAddCustomUrl} className="custom-url-form">
                        <input
                            type="text"
                            placeholder="Ou coller une URL d'image ou vidéo YouTube / MP4 (https://...)"
                            value={customUrlInput}
                            onChange={(e) => setCustomUrlInput(e.target.value)}
                        />
                        <button type="submit" className="btn-use-url">Utiliser ce lien</button>
                    </form>

                    {/* Media Grid */}
                    <div className="media-grid-container">
                        {filteredItems.length === 0 ? (
                            <div className="empty-media-msg">
                                <ImageIcon size={36} />
                                <p>Aucune photo ne correspond à votre recherche.</p>
                            </div>
                        ) : (
                            <div className="media-grid">
                                {filteredItems.map(item => {
                                    const isSelected = currentUrl === item.url;
                                    return (
                                        <div
                                            key={item.id}
                                            className={`media-card ${isSelected ? 'selected' : ''}`}
                                            onClick={() => handleSelect(item.url)}
                                        >
                                            <div className="media-thumb-wrapper">
                                                {item.mediaType === 'video' ? (
                                                    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a', color: '#22c55e' }}>
                                                        <Video size={32} />
                                                    </div>
                                                ) : (
                                                    <img src={item.url} alt={item.label} loading="lazy" />
                                                )}
                                                {isSelected && (
                                                    <div className="selected-badge">
                                                        <Check size={16} />
                                                    </div>
                                                )}
                                                <div className="media-hover-overlay">
                                                    <button
                                                        type="button"
                                                        className="action-btn copy-btn"
                                                        onClick={(e) => handleCopyUrl(item.url, e)}
                                                        title="Copier le lien"
                                                    >
                                                        {copiedUrl === item.url ? <Check size={14} /> : <Copy size={14} />}
                                                    </button>
                                                </div>
                                            </div>
                                            <div className="media-card-info">
                                                <span className="media-card-label" title={item.label}>{item.label}</span>
                                                <span className="media-card-tag">{item.category}</span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>,
        document.body
    );
};

export default MediaLibraryModal;
