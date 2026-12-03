import React, { useState } from 'react';
import {
    Plus, Trash2, ArrowUp, ArrowDown, Copy, GripVertical,
    Type, Heading, Image as ImageIcon, Video, Columns, LayoutGrid,
    Sparkles, MousePointerClick, Minus, Upload, Eye, Save, ExternalLink
} from 'lucide-react';
import { compressImageFile, uploadToFreeCloudinaryIfConfigured } from '../lib/mediaUtils';
import { slugify } from '../lib/pagesService';
import MediaLibraryModal from './MediaLibraryModal';
import BlockRenderer from './BlockRenderer';
import '../styles/PageBuilder.css';

let blockCounter = 0;
const makeBlockId = () => `blk_${Date.now()}_${++blockCounter}`;

const BLOCK_TEMPLATES = [
    {
        type: 'hero',
        label: 'Bannière Hero',
        icon: Sparkles,
        defaultData: {
            tag: 'CENTRE CULTUREL LES BAMBOUS',
            title: 'Titre de votre nouvelle page',
            subtitle: 'Présentez votre événement, résidence ou projet culturel.',
            image: '/images/home.jpeg',
            buttonText: 'En savoir plus',
            buttonLink: '/contact',
        },
    },
    {
        type: 'heading',
        label: 'Titre',
        icon: Heading,
        defaultData: { level: 'h2', content: 'Nouveau titre de section', align: 'left' },
    },
    {
        type: 'text',
        label: 'Texte',
        icon: Type,
        defaultData: { content: 'Rédigez votre texte ici. Vous pouvez ajouter plusieurs paragraphes.', align: 'left' },
    },
    {
        type: 'image',
        label: 'Photo',
        icon: ImageIcon,
        defaultData: { url: '/images/scene.jpg', caption: '', width: '100%', align: 'center' },
    },
    {
        type: 'video',
        label: 'Vidéo',
        icon: Video,
        defaultData: { title: 'Vidéo du Centre Culturel', url: '' },
    },
    {
        type: 'columns',
        label: '2 Colonnes',
        icon: Columns,
        defaultData: {
            title: 'À la une aux Bambous',
            content: 'Décrivez cette activité ou ce projet en quelques lignes.',
            image: '/images/arts.jpeg',
        },
    },
    {
        type: 'gallery',
        label: 'Galerie Photos',
        icon: LayoutGrid,
        defaultData: { title: 'Galerie', columns: 3, images: ['/images/ama.jpeg', '/images/live.jpg', '/images/djiguiya.jpg'] },
    },
    {
        type: 'cta',
        label: 'Bouton / CTA',
        icon: MousePointerClick,
        defaultData: {
            title: 'Participez à nos activités',
            subtitle: 'Contactez-nous pour réserver ou obtenir plus d’informations.',
            buttonText: 'Nous contacter',
            buttonLink: '/contact',
        },
    },
    {
        type: 'spacer',
        label: 'Espace',
        icon: Minus,
        defaultData: { height: 48 },
    },
];

const PageBuilder = ({ page, onSave, onCancel }) => {
    const [form, setForm] = useState(() => ({
        id: page?.id || '',
        title: page?.title || '',
        slug: page?.slug || '',
        description: page?.description || '',
        published: page?.published !== false,
        showInMenu: Boolean(page?.showInMenu),
        blocks: Array.isArray(page?.blocks) ? page.blocks : [
            { id: makeBlockId(), ...BLOCK_TEMPLATES[0].defaultData, type: 'hero' },
        ],
    }));

    const [selectedBlockId, setSelectedBlockId] = useState(form.blocks[0]?.id || null);
    const [draggedIdx, setDraggedIdx] = useState(null);
    const [paletteDragType, setPaletteDragType] = useState(null);
    const [mediaTarget, setMediaTarget] = useState(null); // { blockId, field, isGalleryAppend? }
    const [showPreview, setShowPreview] = useState(false);
    const [saving, setSaving] = useState(false);

    const selectedBlock = form.blocks.find((b) => b.id === selectedBlockId) || null;

    const addBlock = (type, insertAtIndex = null) => {
        const tpl = BLOCK_TEMPLATES.find((t) => t.type === type);
        if (!tpl) return;
        const newBlock = {
            id: makeBlockId(),
            type: tpl.type,
            ...JSON.parse(JSON.stringify(tpl.defaultData)),
        };
        setForm((prev) => {
            const next = [...prev.blocks];
            if (insertAtIndex !== null && insertAtIndex >= 0 && insertAtIndex <= next.length) {
                next.splice(insertAtIndex, 0, newBlock);
            } else {
                next.push(newBlock);
            }
            return { ...prev, blocks: next };
        });
        setSelectedBlockId(newBlock.id);
    };

    const updateBlock = (id, patch) => {
        setForm((prev) => ({
            ...prev,
            blocks: prev.blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)),
        }));
    };

    const moveBlock = (idx, dir) => {
        const target = idx + dir;
        if (target < 0 || target >= form.blocks.length) return;
        setForm((prev) => {
            const next = [...prev.blocks];
            const [item] = next.splice(idx, 1);
            next.splice(target, 0, item);
            return { ...prev, blocks: next };
        });
    };

    const duplicateBlock = (idx) => {
        const orig = form.blocks[idx];
        const copy = {
            ...JSON.parse(JSON.stringify(orig)),
            id: makeBlockId(),
        };
        setForm((prev) => {
            const next = [...prev.blocks];
            next.splice(idx + 1, 0, copy);
            return { ...prev, blocks: next };
        });
        setSelectedBlockId(copy.id);
    };

    const removeBlock = (id) => {
        setForm((prev) => ({
            ...prev,
            blocks: prev.blocks.filter((b) => b.id !== id),
        }));
        if (selectedBlockId === id) setSelectedBlockId(null);
    };

    // Drag & drop reorder on canvas + drop from palette + drop files directly!
    const handleCanvasDrop = async (e, dropIndex) => {
        e.preventDefault();
        e.stopPropagation();

        // 1. Dropped external files (photos/videos from computer!)
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            const file = e.dataTransfer.files[0];
            if (file.type.startsWith('image/')) {
                const url = (await uploadToFreeCloudinaryIfConfigured(file)) || (await compressImageFile(file));
                const newBlock = {
                    id: makeBlockId(),
                    type: 'image',
                    url,
                    caption: file.name.replace(/\.[^/.]+$/, ''),
                    width: '100%',
                    align: 'center',
                };
                setForm((prev) => {
                    const next = [...prev.blocks];
                    next.splice(dropIndex, 0, newBlock);
                    return { ...prev, blocks: next };
                });
                setSelectedBlockId(newBlock.id);
            } else if (file.type.startsWith('video/')) {
                const cloudUrl = await uploadToFreeCloudinaryIfConfigured(file);
                if (cloudUrl) {
                    const newBlock = { id: makeBlockId(), type: 'video', title: file.name, url: cloudUrl };
                    setForm((prev) => {
                        const next = [...prev.blocks];
                        next.splice(dropIndex, 0, newBlock);
                        return { ...prev, blocks: next };
                    });
                    setSelectedBlockId(newBlock.id);
                } else {
                    alert('Pour héberger gratuitement une vidéo sans frais, collez un lien YouTube / Facebook dans le bloc Vidéo.');
                }
            }
            setDraggedIdx(null);
            setPaletteDragType(null);
            return;
        }

        // 2. Dropped from left palette
        if (paletteDragType) {
            addBlock(paletteDragType, dropIndex);
            setPaletteDragType(null);
            return;
        }

        // 3. Reordered existing block
        if (draggedIdx !== null && draggedIdx !== dropIndex) {
            setForm((prev) => {
                const next = [...prev.blocks];
                const [moved] = next.splice(draggedIdx, 1);
                const adjusted = draggedIdx < dropIndex ? dropIndex - 1 : dropIndex;
                next.splice(adjusted, 0, moved);
                return { ...prev, blocks: next };
            });
        }
        setDraggedIdx(null);
    };

    const handleDirectFileForBlock = async (e, blockId, field) => {
        const file = e.target.files?.[0];
        if (!file || !file.type.startsWith('image/')) return;
        const url = (await uploadToFreeCloudinaryIfConfigured(file)) || (await compressImageFile(file));
        if (field === 'gallery_append') {
            const blk = form.blocks.find((b) => b.id === blockId);
            updateBlock(blockId, { images: [...(blk?.images || []), url] });
        } else {
            updateBlock(blockId, { [field]: url });
        }
    };

    const handleSaveClick = async () => {
        if (!form.title.trim()) {
            alert('Veuillez donner un titre à votre page.');
            return;
        }
        setSaving(true);
        const cleanSlug = slugify(form.slug || form.title);
        await onSave({ ...form, slug: cleanSlug });
        setSaving(false);
    };

    return (
        <div className="pb-shell">
            {/* Top Bar */}
            <div className="pb-topbar">
                <div className="pb-page-meta">
                    <input
                        type="text"
                        className="pb-title-input"
                        placeholder="Titre de la page (ex: Festival 2027)"
                        value={form.title}
                        onChange={(e) => {
                            const title = e.target.value;
                            setForm((prev) => ({
                                ...prev,
                                title,
                                slug: prev.id ? prev.slug : slugify(title),
                            }));
                        }}
                    />
                    <div className="pb-slug-row">
                        <span>URL : <code>/p/{slugify(form.slug || form.title || 'nouvelle-page')}</code></span>
                        <label className="pb-check">
                            <input
                                type="checkbox"
                                checked={form.published}
                                onChange={(e) => setForm((p) => ({ ...p, published: e.target.checked }))}
                            />
                            Publiée
                        </label>
                        <label className="pb-check">
                            <input
                                type="checkbox"
                                checked={form.showInMenu}
                                onChange={(e) => setForm((p) => ({ ...p, showInMenu: e.target.checked }))}
                            />
                            Afficher dans le menu
                        </label>
                    </div>
                </div>

                <div className="pb-top-actions">
                    <button type="button" className="btn btn-outline" onClick={() => setShowPreview(!showPreview)}>
                        <Eye size={16} /> {showPreview ? 'Retour Éditeur' : 'Aperçu Réel'}
                    </button>
                    {form.slug && (
                        <a href={`/p/${slugify(form.slug)}`} target="_blank" rel="noopener noreferrer" className="btn btn-outline">
                            <ExternalLink size={16} /> Ouvrir
                        </a>
                    )}
                    <button type="button" className="btn btn-outline" onClick={onCancel}>
                        Fermer
                    </button>
                    <button type="button" className="btn btn-primary" onClick={handleSaveClick} disabled={saving}>
                        <Save size={16} /> {saving ? 'Enregistrement...' : 'Enregistrer la page'}
                    </button>
                </div>
            </div>

            {showPreview ? (
                <div className="pb-preview-frame">
                    <BlockRenderer blocks={form.blocks} />
                </div>
            ) : (
                <div className="pb-workspace">
                    {/* Left Palette */}
                    <aside className="pb-palette">
                        <h4>Blocs Drag & Drop</h4>
                        <p className="pb-hint">Glissez un bloc vers le centre ou cliquez pour l&apos;ajouter.</p>
                        <div className="pb-palette-grid">
                            {BLOCK_TEMPLATES.map((tpl) => {
                                const Icon = tpl.icon;
                                return (
                                    <button
                                        key={tpl.type}
                                        type="button"
                                        draggable
                                        onDragStart={() => setPaletteDragType(tpl.type)}
                                        onDragEnd={() => setPaletteDragType(null)}
                                        onClick={() => addBlock(tpl.type)}
                                        className="pb-palette-item"
                                    >
                                        <Icon size={20} />
                                        <span>{tpl.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </aside>

                    {/* Center Canvas */}
                    <div
                        className="pb-canvas"
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => handleCanvasDrop(e, form.blocks.length)}
                    >
                        {form.blocks.length === 0 ? (
                            <div className="pb-empty-canvas">
                                <Plus size={32} />
                                <p>Glissez un bloc ou une photo depuis votre ordinateur ici</p>
                            </div>
                        ) : (
                            form.blocks.map((block, idx) => (
                                <div
                                    key={block.id}
                                    draggable
                                    onDragStart={() => setDraggedIdx(idx)}
                                    onDragOver={(e) => e.preventDefault()}
                                    onDrop={(e) => handleCanvasDrop(e, idx)}
                                    onClick={() => setSelectedBlockId(block.id)}
                                    className={`pb-canvas-block ${selectedBlockId === block.id ? 'selected' : ''}`}
                                >
                                    <div className="pb-block-toolbar">
                                        <span className="pb-block-badge">
                                            <GripVertical size={14} /> {block.type.toUpperCase()}
                                        </span>
                                        <div className="pb-block-controls">
                                            <button type="button" onClick={(e) => { e.stopPropagation(); moveBlock(idx, -1); }} title="Monter"><ArrowUp size={14} /></button>
                                            <button type="button" onClick={(e) => { e.stopPropagation(); moveBlock(idx, 1); }} title="Descendre"><ArrowDown size={14} /></button>
                                            <button type="button" onClick={(e) => { e.stopPropagation(); duplicateBlock(idx); }} title="Dupliquer"><Copy size={14} /></button>
                                            <button type="button" onClick={(e) => { e.stopPropagation(); removeBlock(block.id); }} className="danger" title="Supprimer"><Trash2 size={14} /></button>
                                        </div>
                                    </div>
                                    <div className="pb-block-preview-mini">
                                        <BlockRenderer blocks={[block]} />
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {/* Right Inspector */}
                    <aside className="pb-inspector">
                        <h4>Propriétés du bloc</h4>
                        {!selectedBlock ? (
                            <p className="pb-hint">Cliquez sur un bloc au centre pour modifier son contenu, ses photos, vidéos ou couleurs.</p>
                        ) : (
                            <div className="pb-inspector-fields">
                                {selectedBlock.type === 'hero' && (
                                    <>
                                        <label>Badge</label>
                                        <input className="form-control" value={selectedBlock.tag || ''} onChange={(e) => updateBlock(selectedBlock.id, { tag: e.target.value })} />
                                        <label>Titre</label>
                                        <input className="form-control" value={selectedBlock.title || ''} onChange={(e) => updateBlock(selectedBlock.id, { title: e.target.value })} />
                                        <label>Sous-titre</label>
                                        <textarea className="form-control" rows={3} value={selectedBlock.subtitle || ''} onChange={(e) => updateBlock(selectedBlock.id, { subtitle: e.target.value })} />
                                        <label>Image de fond</label>
                                        <div className="pb-media-actions">
                                            <button type="button" className="btn btn-outline btn-sm" onClick={() => setMediaTarget({ blockId: selectedBlock.id, field: 'image' })}>
                                                <ImageIcon size={14} /> Médiathèque
                                            </button>
                                            <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                                                <Upload size={14} /> Importer
                                                <input type="file" accept="image/*" hidden onChange={(e) => handleDirectFileForBlock(e, selectedBlock.id, 'image')} />
                                            </label>
                                        </div>
                                        <label>Texte du bouton</label>
                                        <input className="form-control" value={selectedBlock.buttonText || ''} onChange={(e) => updateBlock(selectedBlock.id, { buttonText: e.target.value })} />
                                        <label>Lien du bouton</label>
                                        <input className="form-control" value={selectedBlock.buttonLink || ''} onChange={(e) => updateBlock(selectedBlock.id, { buttonLink: e.target.value })} />
                                    </>
                                )}

                                {selectedBlock.type === 'heading' && (
                                    <>
                                        <label>Texte du titre</label>
                                        <input className="form-control" value={selectedBlock.content || ''} onChange={(e) => updateBlock(selectedBlock.id, { content: e.target.value })} />
                                        <label>Niveau</label>
                                        <select className="form-control" value={selectedBlock.level || 'h2'} onChange={(e) => updateBlock(selectedBlock.id, { level: e.target.value })}>
                                            <option value="h1">Grand Titre (H1)</option>
                                            <option value="h2">Titre Section (H2)</option>
                                            <option value="h3">Sous-titre (H3)</option>
                                        </select>
                                    </>
                                )}

                                {selectedBlock.type === 'text' && (
                                    <>
                                        <label>Contenu texte</label>
                                        <textarea className="form-control" rows={6} value={selectedBlock.content || ''} onChange={(e) => updateBlock(selectedBlock.id, { content: e.target.value })} />
                                    </>
                                )}

                                {selectedBlock.type === 'image' && (
                                    <>
                                        <label>Photo</label>
                                        <div className="pb-media-actions">
                                            <button type="button" className="btn btn-outline btn-sm" onClick={() => setMediaTarget({ blockId: selectedBlock.id, field: 'url' })}>
                                                <ImageIcon size={14} /> Médiathèque
                                            </button>
                                            <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                                                <Upload size={14} /> Importer
                                                <input type="file" accept="image/*" hidden onChange={(e) => handleDirectFileForBlock(e, selectedBlock.id, 'url')} />
                                            </label>
                                        </div>
                                        <input className="form-control" placeholder="URL de l'image" value={selectedBlock.url || ''} onChange={(e) => updateBlock(selectedBlock.id, { url: e.target.value })} />
                                        <label>Légende</label>
                                        <input className="form-control" value={selectedBlock.caption || ''} onChange={(e) => updateBlock(selectedBlock.id, { caption: e.target.value })} />
                                    </>
                                )}

                                {selectedBlock.type === 'video' && (
                                    <>
                                        <label>Titre de la vidéo</label>
                                        <input className="form-control" value={selectedBlock.title || ''} onChange={(e) => updateBlock(selectedBlock.id, { title: e.target.value })} />
                                        <label>Lien YouTube, Vimeo ou MP4</label>
                                        <input className="form-control" placeholder="https://www.youtube.com/watch?v=..." value={selectedBlock.url || ''} onChange={(e) => updateBlock(selectedBlock.id, { url: e.target.value })} />
                                        <button type="button" className="btn btn-outline btn-sm" onClick={() => setMediaTarget({ blockId: selectedBlock.id, field: 'url' })}>
                                            <Video size={14} /> Choisir dans Médiathèque
                                        </button>
                                    </>
                                )}

                                {selectedBlock.type === 'columns' && (
                                    <>
                                        <label>Titre</label>
                                        <input className="form-control" value={selectedBlock.title || ''} onChange={(e) => updateBlock(selectedBlock.id, { title: e.target.value })} />
                                        <label>Texte</label>
                                        <textarea className="form-control" rows={5} value={selectedBlock.content || ''} onChange={(e) => updateBlock(selectedBlock.id, { content: e.target.value })} />
                                        <label>Photo</label>
                                        <div className="pb-media-actions">
                                            <button type="button" className="btn btn-outline btn-sm" onClick={() => setMediaTarget({ blockId: selectedBlock.id, field: 'image' })}>
                                                <ImageIcon size={14} /> Médiathèque
                                            </button>
                                            <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                                                <Upload size={14} /> Importer
                                                <input type="file" accept="image/*" hidden onChange={(e) => handleDirectFileForBlock(e, selectedBlock.id, 'image')} />
                                            </label>
                                        </div>
                                    </>
                                )}

                                {selectedBlock.type === 'gallery' && (
                                    <>
                                        <label>Titre de la galerie</label>
                                        <input className="form-control" value={selectedBlock.title || ''} onChange={(e) => updateBlock(selectedBlock.id, { title: e.target.value })} />
                                        <label>Ajouter une photo</label>
                                        <div className="pb-media-actions">
                                            <button type="button" className="btn btn-outline btn-sm" onClick={() => setMediaTarget({ blockId: selectedBlock.id, field: 'gallery_append' })}>
                                                <Plus size={14} /> Médiathèque
                                            </button>
                                            <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                                                <Upload size={14} /> Importer
                                                <input type="file" accept="image/*" hidden onChange={(e) => handleDirectFileForBlock(e, selectedBlock.id, 'gallery_append')} />
                                            </label>
                                        </div>
                                        <div className="pb-gallery-thumbs">
                                            {(selectedBlock.images || []).map((img, i) => (
                                                <div key={i} className="pb-thumb-item">
                                                    <img src={img} alt="" />
                                                    <button type="button" onClick={() => updateBlock(selectedBlock.id, { images: selectedBlock.images.filter((_, idx) => idx !== i) })}>×</button>
                                                </div>
                                            ))}
                                        </div>
                                    </>
                                )}

                                {selectedBlock.type === 'cta' && (
                                    <>
                                        <label>Titre</label>
                                        <input className="form-control" value={selectedBlock.title || ''} onChange={(e) => updateBlock(selectedBlock.id, { title: e.target.value })} />
                                        <label>Sous-titre</label>
                                        <input className="form-control" value={selectedBlock.subtitle || ''} onChange={(e) => updateBlock(selectedBlock.id, { subtitle: e.target.value })} />
                                        <label>Texte du bouton</label>
                                        <input className="form-control" value={selectedBlock.buttonText || ''} onChange={(e) => updateBlock(selectedBlock.id, { buttonText: e.target.value })} />
                                        <label>Lien</label>
                                        <input className="form-control" value={selectedBlock.buttonLink || ''} onChange={(e) => updateBlock(selectedBlock.id, { buttonLink: e.target.value })} />
                                    </>
                                )}

                                {selectedBlock.type === 'spacer' && (
                                    <>
                                        <label>Hauteur (px) : {selectedBlock.height || 48}px</label>
                                        <input type="range" min="16" max="160" value={selectedBlock.height || 48} onChange={(e) => updateBlock(selectedBlock.id, { height: Number(e.target.value) })} />
                                    </>
                                )}

                                {selectedBlock.type !== 'hero' && selectedBlock.type !== 'spacer' && (
                                    <>
                                        <label>Alignement</label>
                                        <select className="form-control" value={selectedBlock.align || 'left'} onChange={(e) => updateBlock(selectedBlock.id, { align: e.target.value })}>
                                            <option value="left">Gauche</option>
                                            <option value="center">Centré</option>
                                            <option value="right">Droite</option>
                                        </select>
                                    </>
                                )}
                            </div>
                        )}
                    </aside>
                </div>
            )}

            <MediaLibraryModal
                isOpen={Boolean(mediaTarget)}
                onClose={() => setMediaTarget(null)}
                onSelectImage={(url) => {
                    if (!mediaTarget) return;
                    if (mediaTarget.field === 'gallery_append') {
                        const blk = form.blocks.find((b) => b.id === mediaTarget.blockId);
                        updateBlock(mediaTarget.blockId, { images: [...(blk?.images || []), url] });
                    } else {
                        updateBlock(mediaTarget.blockId, { [mediaTarget.field]: url });
                    }
                    setMediaTarget(null);
                }}
            />
        </div>
    );
};

export default PageBuilder;
