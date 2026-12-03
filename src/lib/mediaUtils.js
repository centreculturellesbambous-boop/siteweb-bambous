// ═══════════════════════════════════════════════════════════
//  Utilitaires Médias 100 % Gratuits (Compression Browser + Vidéo)
// ═══════════════════════════════════════════════════════════

/**
 * Compresse automatiquement une image dans le navigateur (Canvas WebP/JPEG)
 * pour garantir un chargement rapide et un stockage gratuit sans dépasser les quotas.
 */
export const compressImageFile = (file, { maxWidth = 1280, quality = 0.78 } = {}) => {
    return new Promise((resolve, reject) => {
        if (!file || !file.type.startsWith('image/')) {
            reject(new Error('Fichier image invalide'));
            return;
        }

        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Lecture du fichier impossible'));
        reader.onload = (e) => {
            const img = new Image();
            img.onerror = () => reject(new Error('Image corrompue'));
            img.onload = () => {
                const ratio = img.width > maxWidth ? maxWidth / img.width : 1;
                const width = Math.round(img.width * ratio);
                const height = Math.round(img.height * ratio);

                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                // Utiliser WebP si supporté, sinon JPEG
                let dataUrl = canvas.toDataURL('image/webp', quality);
                if (!dataUrl.startsWith('data:image/webp')) {
                    dataUrl = canvas.toDataURL('image/jpeg', quality);
                }
                resolve(dataUrl);
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    });
};

/**
 * Convertit un lien YouTube / Vimeo / MP4 en configuration d'affichage vidéo
 */
export const parseVideoUrl = (url) => {
    if (!url || typeof url !== 'string') return null;
    const clean = url.trim();

    // YouTube watch, youtu.be, shorts, embed
    const ytMatch = clean.match(
        /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
    );
    if (ytMatch) {
        return {
            provider: 'youtube',
            embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}`,
            thumbnail: `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg`,
        };
    }

    // Vimeo
    const vimeoMatch = clean.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (vimeoMatch) {
        return {
            provider: 'vimeo',
            embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
            thumbnail: null,
        };
    }

    // Direct video file or data URL
    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(clean) || clean.startsWith('data:video/')) {
        return {
            provider: 'native',
            embedUrl: clean,
            thumbnail: null,
        };
    }

    return {
        provider: 'external',
        embedUrl: clean,
        thumbnail: null,
    };
};

/**
 * Upload optionnel vers Cloudinary Free (0 € sans carte bancaire) si configuré dans .env
 */
export const uploadToFreeCloudinaryIfConfigured = async (file) => {
    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;
    if (!cloudName || !uploadPreset) return null;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', uploadPreset);

    const resourceType = file.type.startsWith('video/') ? 'video' : 'image';
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`, {
        method: 'POST',
        body: formData,
    });
    if (!res.ok) throw new Error('Échec de l’envoi Cloudinary');
    const data = await res.json();
    return data.secure_url;
};
