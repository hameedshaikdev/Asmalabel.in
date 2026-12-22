import { useState, useEffect } from 'react';
import { X, Upload, Search, Check, Image as ImageIcon, FolderOpen, Layers } from 'lucide-react';
import { supabase } from '../../../config/supabase';
import { compressImageFile } from '../../../utils/imageCompressor';
import { toast } from '../AdminUtils';

const BUILTIN_STORE_ASSETS = [
  { name: 'All Tailoring Tools', url: '/images/collections/all_tools.png', category: 'tailoring' },
  { name: 'Tailoring Kit', url: '/images/collections/kit.jpg', category: 'tailoring' },
  { name: 'Sewing Machines (PNG)', url: '/images/collections/sewing_machines.png', category: 'tailoring' },
  { name: 'Sewing Machine Real', url: '/images/collections/sewing_machine_real.jpg', category: 'tailoring' },
  { name: 'Scissors (PNG)', url: '/images/collections/scissors.png', category: 'scissors' },
  { name: 'Scissors Photo', url: '/images/collections/scissors.jpg', category: 'scissors' },
  { name: 'Threads (PNG)', url: '/images/collections/threads.png', category: 'threads' },
  { name: 'Threads Photo', url: '/images/collections/threads.jpg', category: 'threads' },
  { name: 'Needles (PNG)', url: '/images/collections/needles.png', category: 'tailoring' },
  { name: 'Needles Photo', url: '/images/collections/needles.jpg', category: 'tailoring' },
  { name: 'Measuring (PNG)', url: '/images/collections/measuring.png', category: 'tailoring' },
  { name: 'Measuring Photo', url: '/images/collections/measuring.jpg', category: 'tailoring' },
  { name: 'Presser Feet', url: '/images/collections/presser_feet.jpg', category: 'tailoring' },
  { name: 'Fashion Dress 1', url: '/images/fashion_photo_1.jpg', category: 'fashion' },
  { name: 'Fashion Dress 2', url: '/images/fashion_photo_2.jpg', category: 'fashion' },
  { name: 'Fashion Blazer 3', url: '/images/fashion_photo_3.jpg', category: 'fashion' },
  { name: 'Fashion Cream 4', url: '/images/fashion_photo_4.jpg', category: 'fashion' },
  { name: 'Fashion Green 5', url: '/images/fashion_photo_5.jpg', category: 'fashion' },
  { name: 'Fashion Pink 6', url: '/images/fashion_photo_6.jpg', category: 'fashion' },
  { name: 'Kids Wear Collection', url: '/images/collections/kids_wear.jpg', category: 'fashion' },
  { name: 'Tailoring Hero Atelier', url: '/images/tailoring_hero_atelier.jpg', category: 'tailoring' },
  { name: 'Tailoring Hero Ivory', url: '/images/tailoring_hero_ivory.jpg', category: 'tailoring' },
];

/**
 * Compresses and uploads an image file to the Supabase `product-images` bucket (`cms/`).
 */
export async function uploadCmsImageFile(file) {
  if (!file) return null;
  const compressed = await compressImageFile(file, { maxWidth: 1200, maxHeight: 1200, quality: 0.85 });
  const ext = (compressed.name || file.name || 'img.webp').split('.').pop() || 'webp';
  const path = `cms/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
  const { error } = await supabase.storage.from('product-images').upload(path, compressed, {
    upsert: true,
    cacheControl: '31536000',
    contentType: compressed.type || 'image/webp'
  });
  if (error) throw error;
  return supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl;
}

/**
 * Compact 2-button toolbar ("Upload" from device gallery + "Library" picker modal)
 * placed right under any CMS image URL field.
 */
export function CmsImageActionButtons({ onSelect, onOpenLibrary, onAddMedia }) {
  const [uploading, setUploading] = useState(false);

  const handleQuickUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const publicUrl = await uploadCmsImageFile(file);
      if (publicUrl) {
        onAddMedia?.({
          id: 'm-' + Date.now(),
          url: publicUrl,
          name: file.name.replace(/\.[^/.]+$/, '') || 'Uploaded Image',
          category: 'general',
          createdAt: new Date().toISOString()
        });
        onSelect?.(publicUrl);
        toast('Image uploaded & applied!', 'success');
      }
    } catch (err) {
      toast('Upload failed: ' + (err.message || 'Check login/storage policy'), 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div style={{ display: 'flex', gap: '6px', marginTop: '6px', flexWrap: 'wrap' }}>
      <label style={{
        flex: 1, minWidth: '105px',
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '5px',
        padding: '6px 10px', borderRadius: '8px',
        background: '#F8FAFC', border: '1px solid #CBD5E1',
        color: '#0F172A', fontSize: '11px', fontWeight: 700,
        cursor: uploading ? 'wait' : 'pointer'
      }}>
        <Upload size={12} />
        <span>{uploading ? 'Uploading...' : 'Upload'}</span>
        <input type="file" accept="image/*" onChange={handleQuickUpload} disabled={uploading} style={{ display: 'none' }} />
      </label>

      <button
        type="button"
        onClick={onOpenLibrary}
        style={{
          flex: 1, minWidth: '105px',
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '5px',
          padding: '6px 10px', borderRadius: '8px',
          background: '#EFF6FF', border: '1px solid #BFDBFE',
          color: '#1D4ED8', fontSize: '11px', fontWeight: 700,
          cursor: 'pointer'
        }}
      >
        <FolderOpen size={12} />
        <span>Library / Storage</span>
      </button>
    </div>
  );
}

/**
 * Reusable modal to upload an image from device gallery or pick from CMS Media Library,
 * Supabase Storage (`product-images`), product photos, or built-in store assets.
 */
export default function CmsImagePickerModal({
  isOpen,
  onClose,
  onSelect,
  mediaList = [],
  onAddMedia,
  products = [],
  currentValue = '',
}) {
  const [tab, setTab] = useState('storage');
  const [search, setSearch] = useState('');
  const [storageImages, setStorageImages] = useState([]);
  const [loadingStorage, setLoadingStorage] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    (async () => {
      setLoadingStorage(true);
      try {
        const collected = [];
        const seen = new Set();
        const pushUrl = (url, name, source) => {
          if (!url || typeof url !== 'string' || seen.has(url)) return;
          seen.add(url);
          collected.push({ url, name: name || 'Image', source });
        };

        // 1. Fetch files from Supabase product-images storage folders
        for (const folder of ['cms', 'products', '']) {
          const { data } = await supabase.storage.from('product-images').list(folder, {
            limit: 80,
            sortBy: { column: 'created_at', order: 'desc' }
          });
          if (Array.isArray(data)) {
            data.forEach(item => {
              if (!item.name || item.name.startsWith('.') || !item.id) return;
              const fullPath = folder ? `${folder}/${item.name}` : item.name;
              const { data: pub } = supabase.storage.from('product-images').getPublicUrl(fullPath);
              if (pub?.publicUrl) pushUrl(pub.publicUrl, item.name, folder === 'cms' ? 'CMS Upload' : 'Storage');
            });
          }
        }

        // 2. Include existing catalog product images for reuse
        if (Array.isArray(products)) {
          products.forEach(p => {
            if (p?.image_url) pushUrl(p.image_url, p.name, 'Product');
            if (Array.isArray(p?.images)) {
              p.images.forEach((img, idx) => pushUrl(img, `${p.name || 'Product'} #${idx + 1}`, 'Product'));
            }
          });
        }

        if (!cancelled) setStorageImages(collected);
      } catch (err) {
        console.error('Storage list error:', err);
      } finally {
        if (!cancelled) setLoadingStorage(false);
      }
    })();
    return () => { cancelled = true; };
  }, [isOpen, products]);

  if (!isOpen) return null;

  const handleGalleryUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const publicUrl = await uploadCmsImageFile(file);
      if (publicUrl) {
        const cleanName = file.name.replace(/\.[^/.]+$/, '') || 'Uploaded Image';
        onAddMedia?.({
          id: 'm-' + Date.now(),
          url: publicUrl,
          name: cleanName,
          category: 'general',
          createdAt: new Date().toISOString()
        });
        toast('Image uploaded & selected!', 'success');
        onSelect?.(publicUrl);
        onClose?.();
      }
    } catch (err) {
      toast('Upload failed: ' + (err.message || 'Check storage permissions'), 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const query = search.trim().toLowerCase();
  const safeMedia = (Array.isArray(mediaList) ? mediaList : []).filter(m =>
    !query || (m.name || '').toLowerCase().includes(query) || (m.url || '').toLowerCase().includes(query)
  );
  const filteredStorage = storageImages.filter(m =>
    !query || (m.name || '').toLowerCase().includes(query) || (m.source || '').toLowerCase().includes(query)
  );
  const filteredBuiltins = BUILTIN_STORE_ASSETS.filter(m =>
    !query || (m.name || '').toLowerCase().includes(query) || (m.category || '').toLowerCase().includes(query)
  );

  const itemsToShow = tab === 'media'
    ? safeMedia
    : tab === 'storage'
      ? filteredStorage
      : filteredBuiltins;

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 99999,
        background: 'rgba(15, 23, 42, 0.7)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px'
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose?.(); }}
    >
      <div style={{
        background: '#FFFFFF', borderRadius: '22px', width: '100%', maxWidth: '680px', maxHeight: '88vh',
        display: 'flex', flexDirection: 'column', overflow: 'hidden',
        border: '1px solid #E2E8F0', boxShadow: '0 24px 60px rgba(0,0,0,0.25)'
      }}>
        {/* Header */}
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 900, color: '#0F172A' }}>
              Choose Image
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#64748B' }}>
              Upload from your device gallery or pick from Library / Storage
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ width: '32px', height: '32px', borderRadius: '50%', border: '1px solid #E2E8F0', background: '#F8FAFC', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <X size={16} color="#334155" />
          </button>
        </div>

        {/* Upload + Search Controls */}
        <div style={{ padding: '12px 20px', background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <label style={{
              display: 'inline-flex', alignItems: 'center', gap: '7px',
              padding: '9px 14px', borderRadius: '10px',
              background: 'linear-gradient(135deg, #0F172A, #1E293B)', color: '#FFFFFF',
              fontSize: '12px', fontWeight: 800, cursor: uploading ? 'wait' : 'pointer', flexShrink: 0
            }}>
              <Upload size={14} />
              <span>{uploading ? 'Uploading...' : 'Upload from Device Gallery'}</span>
              <input type="file" accept="image/*" onChange={handleGalleryUpload} disabled={uploading} style={{ display: 'none' }} />
            </label>

            <div style={{ position: 'relative', flex: 1, minWidth: '180px' }}>
              <Search size={14} color="#94A3B8" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                placeholder="Search library or product photos..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ width: '100%', padding: '8px 10px 8px 32px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '12px', background: '#FFFFFF', boxSizing: 'border-box' }}
              />
            </div>
          </div>

          {/* Source Tabs */}
          <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', scrollbarWidth: 'none' }}>
            {[
              { id: 'storage', label: `Storage & Products (${filteredStorage.length})`, Icon: FolderOpen },
              { id: 'media', label: `Media Library (${safeMedia.length})`, Icon: ImageIcon },
              { id: 'assets', label: `Store Assets (${filteredBuiltins.length})`, Icon: Layers },
            ].map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '5px',
                  padding: '6px 12px', borderRadius: '999px', fontSize: '11.5px', fontWeight: 800,
                  border: tab === id ? '1px solid #0F172A' : '1px solid #CBD5E1',
                  background: tab === id ? '#0F172A' : '#FFFFFF',
                  color: tab === id ? '#FFFFFF' : '#475569',
                  cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0
                }}
              >
                <Icon size={12} />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Image Grid */}
        <div style={{ padding: '16px 20px', overflowY: 'auto', flex: 1 }}>
          {tab === 'storage' && loadingStorage ? (
            <div style={{ textAlign: 'center', padding: '40px 16px', color: '#64748B', fontSize: '13px', fontWeight: 600 }}>
              Loading storage gallery...
            </div>
          ) : itemsToShow.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 16px', color: '#94A3B8', fontSize: '13px', fontWeight: 600 }}>
              No images found in this tab. Try uploading from your device gallery above or switching tabs!
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(118px, 1fr))', gap: '10px' }}>
              {itemsToShow.map((item, idx) => {
                const isSelected = currentValue === item.url;
                return (
                  <button
                    key={`${item.url}-${idx}`}
                    type="button"
                    onClick={() => {
                      onSelect?.(item.url);
                      onClose?.();
                    }}
                    style={{
                      position: 'relative', aspectRatio: '1', borderRadius: '12px', overflow: 'hidden',
                      border: isSelected ? '2.5px solid #2563EB' : '1px solid #E2E8F0',
                      background: '#F8FAFC', cursor: 'pointer', padding: 0, textAlign: 'left'
                    }}
                  >
                    <img src={item.url} alt={item.name || ''} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(15,23,42,0.72) 0%, transparent 55%)' }} />
                    <div style={{ position: 'absolute', bottom: '6px', left: '6px', right: '6px', color: '#FFFFFF' }}>
                      <div style={{ fontSize: '10px', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.name || 'Asset'}
                      </div>
                      {(item.source || item.category) && (
                        <div style={{ fontSize: '8.5px', color: 'rgba(255,255,255,0.75)', textTransform: 'uppercase' }}>
                          {item.source || item.category}
                        </div>
                      )}
                    </div>
                    {isSelected && (
                      <div style={{ position: 'absolute', top: '6px', right: '6px', width: '20px', height: '20px', borderRadius: '50%', background: '#2563EB', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Check size={12} />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
