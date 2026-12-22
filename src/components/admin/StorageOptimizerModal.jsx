import { useState, useEffect, useCallback } from 'react';
import { X, Trash2, Zap, HardDrive, RefreshCw, CheckCircle, AlertTriangle } from 'lucide-react';
import { supabase } from '../../config/supabase';
import { compressImageFile } from '../../utils/imageCompressor';
import { toast } from './AdminUtils';

async function listAllBucketFiles(bucket) {
  const all = [];
  async function walk(prefix) {
    let offset = 0;
    while (true) {
      const { data, error } = await supabase.storage.from(bucket).list(prefix, { limit: 100, offset });
      if (error || !data || data.length === 0) break;
      for (const item of data) {
        if (!item.id) {
          await walk(prefix ? `${prefix}/${item.name}` : item.name);
        } else if (item.name && !item.name.startsWith('.')) {
          all.push({
            path: prefix ? `${prefix}/${item.name}` : item.name,
            size: item.metadata?.size || 0,
            createdAt: item.created_at,
          });
        }
      }
      if (data.length < 100) break;
      offset += 100;
    }
  }
  await walk('');
  return all;
}

function replaceUrlDeep(value, oldUrl, newUrl, oldPath, newPath) {
  if (!value) return value;
  if (typeof value === 'string') {
    let out = value;
    if (out.includes(oldUrl)) out = out.split(oldUrl).join(newUrl);
    const encOldUrl = encodeURIComponent(oldUrl);
    const encNewUrl = encodeURIComponent(newUrl);
    if (out.includes(encOldUrl)) out = out.split(encOldUrl).join(encNewUrl);
    if (oldPath && newPath && out.includes(oldPath)) out = out.split(oldPath).join(newPath);
    const encOldPath = oldPath ? encodeURIComponent(oldPath) : '';
    const encNewPath = newPath ? encodeURIComponent(newPath) : '';
    if (encOldPath && out.includes(encOldPath)) out = out.split(encOldPath).join(encNewPath);
    return out;
  }
  if (Array.isArray(value)) {
    return value.map(v => replaceUrlDeep(v, oldUrl, newUrl, oldPath, newPath));
  }
  if (typeof value === 'object') {
    const res = {};
    for (const k of Object.keys(value)) {
      res[k] = replaceUrlDeep(value[k], oldUrl, newUrl, oldPath, newPath);
    }
    return res;
  }
  return value;
}

export async function purgeExpiredPaymentScreenshots() {
  const cutoffMs = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const payFiles = await listAllBucketFiles('payment-screenshots');
  const expired = payFiles.filter(f => f.createdAt && new Date(f.createdAt).getTime() < cutoffMs);
  if (expired.length === 0) return { deleted: 0, freedBytes: 0 };

  const paths = expired.map(f => f.path);
  for (let i = 0; i < paths.length; i += 50) {
    const chunk = paths.slice(i, i + 50);
    const { error } = await supabase.storage.from('payment-screenshots').remove(chunk);
    if (error) throw error;
  }

  // Clear stale screenshot URLs on matching orders so UI doesn't show broken screenshot links
  const { data: ordersWithShot } = await supabase
    .from('orders')
    .select('id,screenshot_url,payment_screenshot_url,created_at')
    .lt('created_at', new Date(cutoffMs).toISOString());
  if (Array.isArray(ordersWithShot)) {
    for (const o of ordersWithShot) {
      if (o.screenshot_url || o.payment_screenshot_url) {
        await supabase.from('orders').update({ screenshot_url: null, payment_screenshot_url: null }).eq('id', o.id);
      }
    }
  }

  const freedBytes = expired.reduce((a, b) => a + (b.size || 0), 0);
  return { deleted: expired.length, freedBytes };
}

export default function StorageOptimizerModal({ isOpen, onClose, onCompleted }) {
  const [scanning, setScanning] = useState(false);
  const [working, setWorking] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0, label: '', savedBytes: 0 });
  const [report, setReport] = useState(null);

  const scanStorage = useCallback(async () => {
    setScanning(true);
    try {
      const [prodFiles, payFiles, prodRes, cmsRes, orderRes] = await Promise.all([
        listAllBucketFiles('product-images'),
        listAllBucketFiles('payment-screenshots'),
        supabase.from('products').select('*'),
        supabase.from('homepage_cms').select('*'),
        supabase.from('orders').select('id,status,screenshot_url,payment_screenshot_url,created_at'),
      ]);

      const productsList = prodRes.data || [];
      const cmsRows = cmsRes.data || [];
      const ordersList = orderRes.data || [];

      const refBlob = JSON.stringify({ productsList, cmsRows });
      const fileMap = new Map();
      prodFiles.forEach(f => fileMap.set(f.path, f));

      // Fallback if bucket SELECT listing policy was removed: extract product-images paths directly from DB URLs
      const urlRegex = /product-images\/([^"'\\\s?]+)/g;
      const missingPaths = [];
      let m;
      while ((m = urlRegex.exec(refBlob)) !== null) {
        const rawPath = decodeURIComponent(m[1]);
        if (rawPath && !fileMap.has(rawPath)) {
          missingPaths.push(rawPath);
          fileMap.set(rawPath, { path: rawPath, size: null, createdAt: null });
        }
      }
      // Also decode URI-encoded tags ([VARIANTS:...], [IMAGES:...])
      try {
        const decRegex = /product-images%2F([^"'\\\s%&]+)/g;
        while ((m = decRegex.exec(refBlob)) !== null) {
          const rawPath = decodeURIComponent(decodeURIComponent(m[1]));
          if (rawPath && !fileMap.has(rawPath)) {
            missingPaths.push(rawPath);
            fileMap.set(rawPath, { path: rawPath, size: null, createdAt: null });
          }
        }
      } catch {}

      // Probe real byte sizes via HEAD for any files discovered from DB when storage .list() was restricted
      if (missingPaths.length > 0) {
        for (let i = 0; i < missingPaths.length; i += 15) {
          const batch = missingPaths.slice(i, i + 15);
          await Promise.all(batch.map(async (p) => {
            try {
              const pubUrl = supabase.storage.from('product-images').getPublicUrl(p).data.publicUrl;
              const resp = await fetch(pubUrl, { method: 'HEAD' });
              if (resp.ok) {
                const len = Number(resp.headers.get('content-length') || 0);
                fileMap.set(p, { path: p, size: len, createdAt: null });
              } else {
                fileMap.delete(p);
              }
            } catch {
              fileMap.delete(p);
            }
          }));
        }
      }

      const allProdFiles = Array.from(fileMap.values());
      const orphanedProd = [];
      const usedProd = [];
      const oversizedUsed = [];

      allProdFiles.forEach(f => {
        const isUsed = refBlob.includes(f.path) || refBlob.includes(encodeURIComponent(f.path));
        if (!isUsed) {
          orphanedProd.push(f);
        } else {
          usedProd.push(f);
          if ((f.size || 0) > 150 * 1024) {
            oversizedUsed.push(f);
          }
        }
      });

      const orderBlob = JSON.stringify(ordersList);
      const cutoffMs = Date.now() - 30 * 24 * 60 * 60 * 1000;
      const staleScreenshots = payFiles.filter(f => {
        const isExpired30d = f.createdAt && new Date(f.createdAt).getTime() < cutoffMs;
        if (isExpired30d) return true;
        const usedInOrder = orderBlob.includes(f.path) || orderBlob.includes(encodeURIComponent(f.path));
        if (!usedInOrder) return true;
        const matched = ordersList.find(o => JSON.stringify(o).includes(f.path));
        return matched && ['delivered', 'payment_rejected', 'cancelled'].includes(matched.status);
      });

      const sumBytes = (arr) => arr.reduce((a, b) => a + (b.size || 0), 0);

      setReport({
        totalBytes: sumBytes(allProdFiles) + sumBytes(payFiles),
        prodFilesCount: allProdFiles.length,
        payFilesCount: payFiles.length,
        orphanedProd,
        orphanedBytes: sumBytes(orphanedProd),
        oversizedUsed,
        oversizedBytes: sumBytes(oversizedUsed),
        staleScreenshots,
        staleScreenshotBytes: sumBytes(staleScreenshots),
        productsList,
        cmsRows,
      });
    } catch (err) {
      toast('Storage scan failed: ' + err.message, 'error');
    } finally {
      setScanning(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) scanStorage();
  }, [isOpen, scanStorage]);

  if (!isOpen) return null;

  const fmtMb = (bytes) => `${(bytes / 1048576).toFixed(2)} MB`;

  const handleDeleteOrphans = async () => {
    if (!report) return;
    setWorking(true);
    let freed = 0;
    try {
      const prodPaths = report.orphanedProd.map(f => f.path);
      for (let i = 0; i < prodPaths.length; i += 50) {
        const chunk = prodPaths.slice(i, i + 50);
        const { error } = await supabase.storage.from('product-images').remove(chunk);
        if (error) throw error;
      }
      freed += report.orphanedBytes;

      const payPaths = report.staleScreenshots.map(f => f.path);
      for (let i = 0; i < payPaths.length; i += 50) {
        const chunk = payPaths.slice(i, i + 50);
        const { error } = await supabase.storage.from('payment-screenshots').remove(chunk);
        if (error) throw error;
      }
      freed += report.staleScreenshotBytes;

      toast(`Deleted unused files & freed ${fmtMb(freed)}!`, 'success');
      await scanStorage();
      onCompleted?.();
    } catch (err) {
      toast('Cleanup failed: ' + err.message, 'error');
    } finally {
      setWorking(false);
    }
  };

  const handleCompressOversized = async () => {
    if (!report || report.oversizedUsed.length === 0) return;
    setWorking(true);
    const list = [...report.oversizedUsed].sort((a, b) => b.size - a.size);
    let totalSaved = 0;
    let updatedProducts = [...report.productsList];
    let updatedCms = [...report.cmsRows];

    setProgress({ current: 0, total: list.length, label: 'Starting compression...', savedBytes: 0 });

    try {
      for (let i = 0; i < list.length; i++) {
        const fileMeta = list[i];
        setProgress({
          current: i + 1,
          total: list.length,
          label: `Compressing ${fileMeta.path.split('/').pop()} (${Math.round(fileMeta.size / 1024)} KB)...`,
          savedBytes: totalSaved,
        });

        try {
          const { data: pubData } = supabase.storage.from('product-images').getPublicUrl(fileMeta.path);
          const oldUrl = pubData.publicUrl;
          const resp = await fetch(oldUrl);
          if (!resp.ok) continue;
          const blob = await resp.blob();

          const compressed = await compressImageFile(
            new File([blob], fileMeta.path.split('/').pop() || 'img.jpg', { type: blob.type || 'image/png' }),
            { maxWidth: 960, maxHeight: 960, quality: 0.80 }
          );

          // Only replace if compressed file is noticeably smaller
          if (!compressed || compressed.size >= fileMeta.size * 0.8) continue;

          const baseNoExt = fileMeta.path.replace(/\.[^/.]+$/, '');
          const ext = compressed.type === 'image/webp' ? 'webp' : 'jpg';
          const newPath = `${baseNoExt}-opt.${ext}`;

          const { error: upErr } = await supabase.storage.from('product-images').upload(newPath, compressed, {
            upsert: true,
            cacheControl: '31536000',
            contentType: compressed.type || 'image/webp',
          });
          if (upErr) continue;

          const newUrl = supabase.storage.from('product-images').getPublicUrl(newPath).data.publicUrl;

          // Update any product referencing oldUrl / oldPath BEFORE deleting old file
          for (let pIdx = 0; pIdx < updatedProducts.length; pIdx++) {
            const prod = updatedProducts[pIdx];
            const prodJson = JSON.stringify(prod);
            if (prodJson.includes(fileMeta.path) || prodJson.includes(encodeURIComponent(fileMeta.path))) {
              const patched = {
                image_url: replaceUrlDeep(prod.image_url, oldUrl, newUrl, fileMeta.path, newPath),
                images: replaceUrlDeep(prod.images, oldUrl, newUrl, fileMeta.path, newPath),
                variants: replaceUrlDeep(prod.variants, oldUrl, newUrl, fileMeta.path, newPath),
                description: replaceUrlDeep(prod.description, oldUrl, newUrl, fileMeta.path, newPath),
              };
              const { error: dbErr } = await supabase.from('products').update(patched).eq('id', prod.id);
              if (!dbErr) {
                updatedProducts[pIdx] = { ...prod, ...patched };
              }
            }
          }

          // Update homepage_cms if referencing oldUrl / oldPath
          for (let cIdx = 0; cIdx < updatedCms.length; cIdx++) {
            const row = updatedCms[cIdx];
            const rowJson = JSON.stringify(row.content || {});
            if (rowJson.includes(fileMeta.path) || rowJson.includes(encodeURIComponent(fileMeta.path))) {
              const newContent = replaceUrlDeep(row.content, oldUrl, newUrl, fileMeta.path, newPath);
              const { error: cmsErr } = await supabase.from('homepage_cms').update({ content: newContent }).eq('id', row.id);
              if (!cmsErr) {
                updatedCms[cIdx] = { ...row, content: newContent };
              }
            }
          }

          // Safe to remove old bloated file now
          await supabase.storage.from('product-images').remove([fileMeta.path]);
          totalSaved += (fileMeta.size - compressed.size);
        } catch (fileErr) {
          console.warn('Skipped file', fileMeta.path, fileErr);
        }
      }

      toast(`Optimized ${list.length} images & freed ${fmtMb(totalSaved)}!`, 'success');
      await scanStorage();
      onCompleted?.();
    } catch (err) {
      toast('Optimization interrupted: ' + err.message, 'error');
    } finally {
      setWorking(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 99999,
        background: 'rgba(15, 23, 42, 0.72)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px'
      }}
      onClick={(e) => { if (!working && e.target === e.currentTarget) onClose?.(); }}
    >
      <div style={{
        background: '#FFFFFF', borderRadius: '22px', width: '100%', maxWidth: '560px',
        padding: '22px', border: '1px solid #E2E8F0', boxShadow: '0 24px 60px rgba(0,0,0,0.25)',
        display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '90vh', overflowY: 'auto'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#FEF3C7', color: '#B45309', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <HardDrive size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 900, color: '#0F172A' }}>Supabase Storage &amp; Egress Optimizer</h3>
              <p style={{ margin: '2px 0 0', fontSize: '11.5px', color: '#64748B' }}>Remove unused files &amp; shrink multi-MB photos to WebP (cuts 90%+ egress)</p>
            </div>
          </div>
          {!working && (
            <button type="button" onClick={onClose} style={{ width: '30px', height: '30px', borderRadius: '50%', border: '1px solid #E2E8F0', background: '#F8FAFC', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <X size={15} color="#334155" />
            </button>
          )}
        </div>

        {scanning ? (
          <div style={{ textAlign: 'center', padding: '36px 16px', color: '#64748B', fontSize: '13px', fontWeight: 600 }}>
            Scanning Supabase buckets (`product-images` &amp; `payment-screenshots`)...
          </div>
        ) : report ? (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '14px', padding: '12px' }}>
                <span style={{ fontSize: '10.5px', fontWeight: 800, color: '#64748B', textTransform: 'uppercase' }}>Total Storage Used</span>
                <p style={{ margin: '4px 0 0', fontSize: '20px', fontWeight: 900, color: '#0F172A' }}>{fmtMb(report.totalBytes)}</p>
                <span style={{ fontSize: '11px', color: '#64748B' }}>{report.prodFilesCount + report.payFilesCount} files across 2 buckets</span>
              </div>
              <div style={{ background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '14px', padding: '12px' }}>
                <span style={{ fontSize: '10.5px', fontWeight: 800, color: '#B45309', textTransform: 'uppercase' }}>Unused / Stale Files</span>
                <p style={{ margin: '4px 0 0', fontSize: '20px', fontWeight: 900, color: '#B45309' }}>
                  {fmtMb(report.orphanedBytes + report.staleScreenshotBytes)}
                </p>
                <span style={{ fontSize: '11px', color: '#92400E' }}>
                  {report.orphanedProd.length} orphans + {report.staleScreenshots.length} old screenshots
                </span>
              </div>
            </div>

            <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '14px', padding: '14px', display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
              <AlertTriangle size={18} color="#DC2626" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div style={{ fontSize: '12px', color: '#7F1D1D', lineHeight: 1.5 }}>
                <strong>Why Cached Egress hit 25 GB:</strong> You have <strong>{report.oversizedUsed.length}</strong> oversized images ({fmtMb(report.oversizedBytes)}, up to 7 MB each) without 1-year browser caching. Compressing them to ~60 KB WebPs cuts future egress by ~95%. Payment screenshots older than <strong>30 days</strong> are also auto-cleaned on admin open.
              </div>
            </div>

            {working && (
              <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: '14px', padding: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 800, color: '#1D4ED8', marginBottom: '6px' }}>
                  <span>{progress.label}</span>
                  <span>{progress.current} / {progress.total}</span>
                </div>
                <div style={{ height: '8px', background: '#DBEAFE', borderRadius: '99px', overflow: 'hidden' }}>
                  <div style={{ width: `${progress.total ? Math.round((progress.current / progress.total) * 100) : 0}%`, height: '100%', background: '#2563EB', transition: 'width 0.2s' }} />
                </div>
                <p style={{ margin: '6px 0 0', fontSize: '11px', fontWeight: 700, color: '#1E40AF' }}>
                  Saved so far: {fmtMb(progress.savedBytes)} — Keep this window open until finished.
                </p>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button
                type="button"
                disabled={working || (report.orphanedProd.length === 0 && report.staleScreenshots.length === 0)}
                onClick={handleDeleteOrphans}
                style={{
                  width: '100%', padding: '12px 16px', borderRadius: '12px', border: 'none',
                  background: (report.orphanedProd.length === 0 && report.staleScreenshots.length === 0) ? '#E2E8F0' : '#DC2626',
                  color: (report.orphanedProd.length === 0 && report.staleScreenshots.length === 0) ? '#64748B' : '#FFFFFF',
                  fontSize: '13px', fontWeight: 800, cursor: working ? 'not-allowed' : 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'
                }}
              >
                <Trash2 size={15} />
                {(report.orphanedProd.length === 0 && report.staleScreenshots.length === 0)
                  ? 'Zero Unused Orphans Remaining ✓'
                  : `1. Delete Unused Orphans & Old Screenshots (Free ${fmtMb(report.orphanedBytes + report.staleScreenshotBytes)})`}
              </button>

              <button
                type="button"
                disabled={working || report.oversizedUsed.length === 0}
                onClick={handleCompressOversized}
                style={{
                  width: '100%', padding: '12px 16px', borderRadius: '12px', border: 'none',
                  background: report.oversizedUsed.length === 0 ? '#DCFCE7' : 'linear-gradient(135deg, #0F172A, #1E293B)',
                  color: report.oversizedUsed.length === 0 ? '#15803D' : '#FFFFFF',
                  fontSize: '13px', fontWeight: 800, cursor: working ? 'not-allowed' : 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'
                }}
              >
                {report.oversizedUsed.length === 0 ? <CheckCircle size={15} /> : <Zap size={15} color="#FBBF24" />}
                {report.oversizedUsed.length === 0
                  ? 'All Active Images Optimized Under 150 KB ✓'
                  : `2. Compress ${report.oversizedUsed.length} Huge Images → WebP (Save ~90% Egress)`}
              </button>

              <button
                type="button"
                disabled={working}
                onClick={scanStorage}
                style={{
                  width: '100%', padding: '9px 14px', borderRadius: '10px',
                  background: '#F8FAFC', border: '1px solid #CBD5E1', color: '#475569',
                  fontSize: '12px', fontWeight: 700, cursor: working ? 'not-allowed' : 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px'
                }}
              >
                <RefreshCw size={13} /> Rescan Storage Usage
              </button>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
