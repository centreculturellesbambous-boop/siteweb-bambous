import React from 'react';
import { Link } from 'react-router-dom';
import { parseVideoUrl } from '../lib/mediaUtils';

const BlockRenderer = ({ blocks = [] }) => {
    if (!blocks || blocks.length === 0) {
        return null;
    }

    return (
        <div className="dynamic-blocks-container">
            {blocks.map((block) => {
                const style = {
                    textAlign: block.align || 'left',
                    backgroundColor: block.bgColor || 'transparent',
                    color: block.textColor || 'inherit',
                };

                switch (block.type) {
                    case 'hero':
                        return (
                            <section
                                key={block.id}
                                className="dp-hero-block"
                                style={{
                                    backgroundImage: block.image ? `linear-gradient(rgba(9,9,11,0.62), rgba(9,9,11,0.78)), url("${block.image}")` : 'linear-gradient(135deg, #052e16, #09090b)',
                                    backgroundSize: 'cover',
                                    backgroundPosition: 'center',
                                }}
                            >
                                <div className="container dp-hero-inner">
                                    {block.tag && <span className="section-tag">{block.tag}</span>}
                                    <h1>{block.title || 'Titre de la section'}</h1>
                                    {block.subtitle && <p>{block.subtitle}</p>}
                                    {block.buttonText && (
                                        block.buttonLink?.startsWith('http') ? (
                                            <a href={block.buttonLink} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                                                {block.buttonText}
                                            </a>
                                        ) : (
                                            <Link to={block.buttonLink || '/contact'} className="btn btn-primary">
                                                {block.buttonText}
                                            </Link>
                                        )
                                    )}
                                </div>
                            </section>
                        );

                    case 'heading': {
                        const Tag = block.level || 'h2';
                        return (
                            <section key={block.id} className="dp-block-section" style={style}>
                                <div className="container">
                                    <Tag className="dp-heading">{block.content || 'Titre'}</Tag>
                                </div>
                            </section>
                        );
                    }

                    case 'text':
                        return (
                            <section key={block.id} className="dp-block-section" style={style}>
                                <div className="container">
                                    <div className="dp-rich-text">
                                        {(block.content || '').split('\n').map((line, i) => (
                                            <p key={i}>{line}</p>
                                        ))}
                                    </div>
                                </div>
                            </section>
                        );

                    case 'image':
                        return (
                            <section key={block.id} className="dp-block-section" style={style}>
                                <div className="container">
                                    <figure className="dp-image-figure">
                                        {block.url && (
                                            <img
                                                src={block.url}
                                                alt={block.caption || 'Image'}
                                                loading="lazy"
                                                style={{ maxWidth: block.width || '100%' }}
                                            />
                                        )}
                                        {block.caption && <figcaption>{block.caption}</figcaption>}
                                    </figure>
                                </div>
                            </section>
                        );

                    case 'video': {
                        const parsed = parseVideoUrl(block.url);
                        return (
                            <section key={block.id} className="dp-block-section" style={style}>
                                <div className="container">
                                    {block.title && <h3 className="dp-video-title">{block.title}</h3>}
                                    {parsed && (parsed.provider === 'youtube' || parsed.provider === 'vimeo') ? (
                                        <div className="dp-video-aspect">
                                            <iframe
                                                src={parsed.embedUrl}
                                                title={block.title || 'Vidéo'}
                                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                                allowFullScreen
                                            />
                                        </div>
                                    ) : parsed?.embedUrl ? (
                                        <video controls className="dp-native-video" src={parsed.embedUrl} />
                                    ) : (
                                        <p className="dp-placeholder">Aucune vidéo configurée.</p>
                                    )}
                                </div>
                            </section>
                        );
                    }

                    case 'columns':
                        return (
                            <section key={block.id} className="dp-block-section" style={style}>
                                <div className="container dp-two-cols">
                                    <div className="dp-col-text">
                                        {block.title && <h2>{block.title}</h2>}
                                        {(block.content || '').split('\n').map((p, i) => (
                                            <p key={i}>{p}</p>
                                        ))}
                                    </div>
                                    <div className="dp-col-media">
                                        {block.image && <img src={block.image} alt={block.title || 'Illustration'} loading="lazy" />}
                                    </div>
                                </div>
                            </section>
                        );

                    case 'gallery':
                        return (
                            <section key={block.id} className="dp-block-section" style={style}>
                                <div className="container">
                                    {block.title && <h2 className="dp-heading" style={{ marginBottom: '1.5rem' }}>{block.title}</h2>}
                                    <div className="dp-gallery-grid" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(${block.columns === 2 ? '320px' : '240px'}, 1fr))` }}>
                                        {(block.images || []).map((imgUrl, idx) => (
                                            <div key={idx} className="dp-gallery-item">
                                                <img src={imgUrl} alt={`Galerie ${idx + 1}`} loading="lazy" />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </section>
                        );

                    case 'cta':
                        return (
                            <section key={block.id} className="dp-block-section dp-cta-section" style={style}>
                                <div className="container dp-cta-box">
                                    <div>
                                        <h3>{block.title || 'Passez à l’action'}</h3>
                                        {block.subtitle && <p>{block.subtitle}</p>}
                                    </div>
                                    {block.buttonLink?.startsWith('http') ? (
                                        <a href={block.buttonLink} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                                            {block.buttonText || 'Découvrir'}
                                        </a>
                                    ) : (
                                        <Link to={block.buttonLink || '/contact'} className="btn btn-primary">
                                            {block.buttonText || 'Nous contacter'}
                                        </Link>
                                    )}
                                </div>
                            </section>
                        );

                    case 'spacer':
                        return <div key={block.id} style={{ height: `${block.height || 48}px` }} />;

                    default:
                        return null;
                }
            })}
        </div>
    );
};

export default BlockRenderer;
