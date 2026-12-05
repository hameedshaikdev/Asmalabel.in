import { useRef, useState, useEffect } from 'react';
import { motion, useInView } from 'framer-motion';
import {
  BadgeCheck, Truck, ShieldCheck, MessageCircle, Star, Package,
  Mail, Phone, Clock, Scissors, Sparkles, Target, Heart, Award,
  Users, ChevronDown, Zap, RefreshCcw, ArrowRight,
} from 'lucide-react';
import { supabase } from '../config/supabase';
import SEO from '../components/common/SEO';
import { GPayLogo, PhonePeLogo, PaytmLogo, CredLogo, WhatsAppIcon } from '../components/common/UpiIcons';

/* ── Fallback counts shown while loading or if DB not yet set up ── */
const FALLBACK = {
  instagram_tailoring: { followers: 0, handle: '@as_tailoring_tools_textiles', description: 'Professional sewing machines, tailoring tools, daily tips & tutorials for craftsmen', url: 'https://www.instagram.com/as_tailoring_tools_textiles' },
  instagram_fashion:   { followers: 0, handle: '@asma_label.in',              description: "Women's fashion, ethnic wear collections, trending outfits & style inspiration",      url: 'https://www.instagram.com/asma_label.in' },
  youtube:             { followers: 0, handle: '@astailoringtoolstextiles',    description: 'Sewing tutorials, machine reviews, tailoring tips & DIY fashion projects',            url: 'https://youtube.com/@astailoringtoolstextiles' },
  facebook:            { followers: 0, handle: 'AS textile & tailoring',      description: 'Send your fabrics to us and get magic created just for you - online tailoring store', url: 'https://www.facebook.com/share/166X2VepUx/?mibextid=wwXIfr' },
};

const fu = { hidden:{opacity:0,y:32},  visible:{opacity:1,y:0, transition:{duration:.6,ease:[.22,1,.36,1]}} };
const fl = { hidden:{opacity:0,x:-32}, visible:{opacity:1,x:0, transition:{duration:.6,ease:[.22,1,.36,1]}} };
const fr = { hidden:{opacity:0,x:32},  visible:{opacity:1,x:0, transition:{duration:.6,ease:[.22,1,.36,1]}} };
const si = { hidden:{opacity:0,scale:.92}, visible:{opacity:1,scale:1, transition:{duration:.5,ease:[.22,1,.36,1]}} };
const sg = { visible:{ transition:{ staggerChildren:.08 } } };

const CW = { maxWidth:'1100px', margin:'0 auto', padding:'0 20px' };

function R({ v=fu, children, style={} }) {
  const ref = useRef(null);
  const ok  = useInView(ref, { once:true, amount: 0.02 });
  return <motion.div ref={ref} initial="hidden" animate={ok?'visible':'hidden'} variants={v} style={style}>{children}</motion.div>;
}
function SR({ children, className='', style={} }) {
  const ref = useRef(null);
  const ok  = useInView(ref, { once:true, amount: 0.02 });
  return <motion.div ref={ref} initial="hidden" animate={ok?'visible':'hidden'} variants={sg} className={className} style={style}>{children}</motion.div>;
}

function Label({ c='#0284C7', children }) {
  return <p style={{ fontSize:'11px',fontWeight:800,textTransform:'uppercase',letterSpacing:'2.2px',color:c,marginBottom:'10px' }}>{children}</p>;
}
function Badge({ color='#0369A1', bg='#E0F2FE', icon:Icon, children }) {
  return (
    <span style={{ display:'inline-flex',alignItems:'center',gap:'5px',padding:'5px 12px',
      borderRadius:'99px',background:bg,color,border:'1px solid rgba(14,165,233,0.28)',fontSize:'11px',fontWeight:800,letterSpacing:'.2px' }}>
      {Icon && <Icon size={11} strokeWidth={2.2} />}{children}
    </span>
  );
}

function Accordion({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ borderBottom:'1px solid #E0F2FE' }}>
      <button onClick={() => setOpen(o => !o)}
        style={{ width:'100%',display:'flex',alignItems:'center',justifyContent:'space-between',
          padding:'18px 0',background:'none',border:'none',cursor:'pointer',textAlign:'left',gap:'16px' }}>
        <span style={{ fontSize:'15px',fontWeight:700,color:'#0F172A' }}>{q}</span>
        <motion.span animate={{ rotate:open?180:0 }} transition={{ duration:.25 }}
          style={{ flexShrink:0,color:'#0284C7',display:'flex' }}>
          <ChevronDown size={18} />
        </motion.span>
      </button>
      <motion.div initial={false} animate={{ height:open?'auto':0, opacity:open?1:0 }}
        transition={{ duration:.3, ease:[.22,1,.36,1] }} style={{ overflow:'hidden' }}>
        <p style={{ fontSize:'14px',color:'#334155',lineHeight:1.75,paddingBottom:'18px' }}>{a}</p>
      </motion.div>
    </div>
  );
}

function FCard({ icon:Icon, title, desc, ic='#0284C7', ib='#E0F2FE' }) {
  return (
    <div
      className="about-card-item sh-hover-lift"
      style={{ background:'#FFFFFF', borderRadius:'20px', padding:'22px 20px',
        border:'1.5px solid #CFE8FA', boxShadow:'0 8px 24px rgba(2, 132, 199, 0.08)',
        transition:'transform 0.22s ease, box-shadow 0.22s ease' }}>
      <div style={{ width:'44px', height:'44px', borderRadius:'14px', background:ib,
        display:'flex', alignItems:'center', justifyContent:'center', marginBottom:'14px' }}>
        <Icon size={20} strokeWidth={1.9} color={ic} />
      </div>
      <p style={{ fontSize:'14px', fontWeight:800, color:'#0F172A', marginBottom:'6px' }}>{title}</p>
      <p style={{ fontSize:'12.5px', color:'#475569', lineHeight:1.6 }}>{desc}</p>
    </div>
  );
}

function RCard({ name, initials, bg, rating, text, product }) {
  return (
    <div
      className="about-card-item sh-hover-lift"
      style={{ background:'#FFFFFF', borderRadius:'20px', padding:'20px',
        border:'1.5px solid #CFE8FA', boxShadow:'0 8px 24px rgba(2, 132, 199, 0.08)',
        transition:'transform 0.22s ease, box-shadow 0.22s ease' }}>
      <div style={{ display:'flex', alignItems:'center', gap:'10px', marginBottom:'12px' }}>
        <div style={{ width:'40px', height:'40px', borderRadius:'50%', background:bg,
          display:'flex', alignItems:'center', justifyContent:'center',
          fontSize:'13px', fontWeight:900, color:'white', flexShrink:0 }}>{initials}</div>
        <div>
          <p style={{ fontSize:'13px', fontWeight:800, color:'#0F172A' }}>{name}</p>
          <Badge color='#0369A1' bg='#E0F2FE' icon={BadgeCheck}>Verified Customer</Badge>
        </div>
      </div>
      <div style={{ display:'flex', gap:'2px', marginBottom:'8px' }}>
        {[...Array(5)].map((_,i) =>
          <Star key={i} size={12} fill={i<rating?'#F59E0B':'none'} color={i<rating?'#F59E0B':'#CBD5E1'}/>)}
      </div>
      <p style={{ fontSize:'12.5px', color:'#334155', lineHeight:1.6, marginBottom:'10px', fontStyle:'italic' }}>"{text}"</p>
      <p style={{ fontSize:'11px', color:'#64748B', display:'flex', alignItems:'center', gap:'4px', fontWeight:600 }}>
        <Package size={11} color="#0284C7"/> {product}
      </p>
    </div>
  );
}

/* ── Format follower count nicely ─────────────────────────── */
// Accepts raw numbers: 20000 → "20K+", 1500 → "1.5K+", 1000000 → "1M+"
function fmtCount(n) {
  const num = Number(n);
  if (!num || num === 0) return '—';
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M+`;
  if (num >= 1_000)     return `${(num / 1_000).toFixed(num >= 10_000 ? 0 : 1).replace(/\.0$/, '')}K+`;
  return `${num}+`;
}

export default function About() {
  const [socialStats, setSocialStats] = useState(FALLBACK);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const timeoutId = setTimeout(() => {
      if (active) setLoading(false);
    }, 4500);

    async function fetchSocialStats() {
      try {
        const { data, error } = await supabase
          .from('social_media_stats')
          .select('*');
        if (error) throw error;
        if (active && data && data.length > 0) {
          const merged = { ...FALLBACK };
          data.forEach(item => {
            if (merged[item.platform]) {
              merged[item.platform] = {
                followers:   item.followers   ?? merged[item.platform].followers,
                handle:      item.handle      || merged[item.platform].handle,
                description: item.description || merged[item.platform].description,
                url:         item.platform_url || merged[item.platform].url,
              };
            }
          });
          setSocialStats(merged);
        }
      } catch (err) {
        // silently fall back to FALLBACK values already set in state
        console.error('Social stats fetch error:', err);
      } finally {
        clearTimeout(timeoutId);
        if (active) setLoading(false);
      }
    }
    fetchSocialStats();
    return () => { active = false; clearTimeout(timeoutId); };
  }, []);

  const FEATURES = [
    { icon:BadgeCheck,    title:'Genuine Products',    desc:'Every product verified before listing.',         ic:'#059669', ib:'#ECFDF5' },
    { icon:Truck,         title:'Fast Delivery',       desc:'Pan India. Dispatched within 24 hours.',        ic:'#0284C7', ib:'#E0F2FE' },
    { icon:ShieldCheck,   title:'Secure UPI Payments', desc:'100% safe, encrypted checkout. No hidden fees.',ic:'#0369A1', ib:'#E0F2FE' },
    { icon:MessageCircle, title:'WhatsApp Support',    desc:'Real support. Average reply: 10 minutes.',      ic:'#059669', ib:'#ECFDF5' },
    { icon:Star,          title:'Premium Quality',     desc:'Curated top-quality tools and fashion items.',  ic:'#0284C7', ib:'#E0F2FE' },
    { icon:Zap,           title:'Best Prices',         desc:'No middlemen. Lowest prices guaranteed.',       ic:'#D97706', ib:'#FFFBEB' },
  ];
  const VALUES = [
    { icon:Award,    title:'Quality',               desc:'We never compromise on product quality.',  ic:'#0284C7', ib:'#E0F2FE' },
    { icon:Heart,    title:'Trust',                 desc:'Transparency and honesty in everything.',  ic:'#E11D48', ib:'#FFF1F2' },
    { icon:Sparkles, title:'Innovation',            desc:'Constantly improving our catalog.',         ic:'#0369A1', ib:'#E0F2FE' },
    { icon:Users,    title:'Customer Satisfaction', desc:'Every decision puts the customer first.',  ic:'#059669', ib:'#ECFDF5' },
  ];
  const REVIEWS = [
    { name:'Priya Sharma',  initials:'PS', bg:'#0284C7', rating:5, text:'Amazing quality sewing machine! Runs so smoothly, exactly what I needed.', product:'Professional Sewing Machine' },
    { name:'Meena Reddy',   initials:'MR', bg:'#0369A1', rating:5, text:'Dress quality outstanding. Got so many compliments! Will order again.', product:'Floral Maxi Dress' },
    { name:'Lakshmi Devi',  initials:'LD', bg:'#0EA5E9', rating:4, text:'Thread quality is excellent. Colors vibrant and don\'t fade at all.', product:'Polyester Thread Set' },
    { name:'Sunitha Rao',   initials:'SR', bg:'#059669', rating:5, text:'Fast delivery, genuine products. Scissors are razor sharp and balanced.', product:'Fabric Cutting Scissors' },
    { name:'Kavitha Nair',  initials:'KN', bg:'#0C4A6E', rating:5, text:'Best quality ethnic wear. The embroidery work is gorgeous. Love it!', product:'Embroidered Kurti' },
    { name:'Rekha Pillai',  initials:'RP', bg:'#1E293B', rating:4, text:'Needles are exactly what I wanted. Strong, sharp and don\'t break.', product:'Universal Needle Set' },
  ];
  const FAQS = [
    { q:'Do you ship across India?', a:'Yes! We ship pan India. Delivery takes 3–7 business days depending on your location.' },
    { q:'How do I contact support?', a:'WhatsApp at +91 70139 42909 or email as.businezzz@gmail.com. We reply within 10 minutes on WhatsApp.' },
    { q:'Why UPI only? No Cash on Delivery?', a:'UPI ensures faster processing, prevents fake orders, and lets us keep prices low. Payments are instant.' },
    { q:'How long does delivery take?', a:'Orders dispatched within 24 hours of payment. Delivery: 3–7 business days.' },
    { q:'Can I return or exchange a product?', a:'Yes, 7-day return policy. Contact us on WhatsApp with photos for defective or incorrect items.' },
    { q:'Are all products genuine?', a:'100%. Every product is sourced from verified manufacturers and quality-checked before listing.' },
  ];
  const TRUST = [
    { icon:BadgeCheck, text:'100% Genuine' },
    { icon:ShieldCheck, text:'Secure Payments' },
    { icon:Truck, text:'Fast Delivery' },
    { icon:RefreshCcw, text:'Easy Returns' },
    { icon:MessageCircle, text:'24/7 Support' },
  ];

  return (
    <div style={{ background:'#F0F9FF', minHeight:'100vh', paddingBottom:'88px', fontFamily:"'Inter', 'Plus Jakarta Sans', sans-serif" }}>
      <SEO
        title="About Us | Asmalabel - Premium Tailoring Tools & Women's Fashion"
        description="Learn about Asmalabel, Nellore's trusted online store for professional tailoring tools, sewing supplies, textiles, and women's fashion."
        canonical="https://asmalabel.in/about"
        schema={{
          "@context": "https://schema.org",
          "@type": "AboutPage",
          "name": "About Asmalabel",
          "url": "https://asmalabel.in/about",
          "mainEntity": {
            "@type": "Organization",
            "name": "Asmalabel",
            "url": "https://asmalabel.in/",
            "logo": "https://asmalabel.in/logo.png"
          }
        }}
      />

      {/* HERO — Fresh Crisp Sky Blue Theme */}
      <div style={{ background:'linear-gradient(155deg, #F0F9FF 0%, #E0F2FE 52%, #BAE6FD 100%)',
        position:'relative', overflow:'hidden', padding:'56px 20px 64px',
        borderBottom:'1.5px solid #BAE6FD' }}>
        <div
          style={{ position:'absolute', width:'480px', height:'480px', borderRadius:'50%',
            background:'radial-gradient(circle, rgba(14, 165, 233, 0.24) 0%, transparent 70%)',
            top:'-150px', right:'-90px', pointerEvents:'none' }} />
        <div style={CW}>
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
            <div style={{ marginBottom:'14px' }}>
              <Badge color='#0369A1' bg='rgba(255, 255, 255, 0.92)' icon={Users}>
                Trusted by 2,400+ Customers
              </Badge>
            </div>
            <h1
              style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontSize:'clamp(32px,5vw,56px)', fontWeight:700, color:'#0C4A6E',
                letterSpacing:'-0.02em', lineHeight:1.08, marginBottom:'14px', maxWidth:'700px' }}>
              About <span style={{ color:'#0284C7' }}>Asmalabel</span>
            </h1>
            <p
              style={{ fontSize:'clamp(15px,1.8vw,18px)', color:'#1E3A5F', fontWeight:500,
                maxWidth:'540px', lineHeight:1.65, marginBottom:'32px' }}>
              Premium tailoring tools and curated women's fashion delivered across India.
            </p>
            <div className="about-stats-row sh-scroll-hide">
              {[
                {icon:Star, stat:'4.9', label:'Rating'},
                {icon:Package, stat:'500+', label:'Products'},
                {icon:Truck, stat:'Pan India', label:'Delivery'},
                {icon:Users, stat:'2,400+', label:'Customers'},
              ].map(({ icon:Icon, stat, label }) => (
                <div key={label}
                  style={{ display:'flex', alignItems:'center', gap:'10px', flexShrink:0,
                    background:'rgba(255, 255, 255, 0.88)', padding:'8px 14px 8px 10px', borderRadius:'14px',
                    border:'1.5px solid #BAE6FD', boxShadow:'0 4px 12px rgba(2, 132, 199, 0.08)' }}>
                  <div style={{ width:'36px', height:'36px', borderRadius:'10px',
                    background:'#E0F2FE',
                    display:'flex', alignItems:'center', justifyContent:'center' }}>
                    <Icon size={16} strokeWidth={2} color='#0284C7' />
                  </div>
                  <div>
                    <p style={{ fontSize:'15.5px', fontWeight:800, color:'#0C4A6E', lineHeight:1.1, margin:0 }}>{stat}</p>
                    <p style={{ fontSize:'11px', color:'#475569', marginTop:'2px', margin:0, fontWeight:600 }}>{label}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>

      {/* CONNECT WITH US - Social Media Section */}
      <div style={{ padding:'72px 20px 80px', background:'linear-gradient(180deg, #F0F9FF 0%, #FFFFFF 100%)' }}>
        <div style={CW}>
          <R><div style={{ marginBottom:'48px', textAlign:'center', maxWidth:'640px', margin:'0 auto 48px' }}>
            <Label c='#0284C7'>Connect With Us</Label>
            <h2 style={{ fontSize:'clamp(26px,4vw,38px)', fontWeight:700, color:'#0F172A',
              fontFamily: "'Source Serif 4', Georgia, serif",
              letterSpacing:'-0.02em', lineHeight:1.15, marginBottom:'12px' }}>
              Our Social Media
            </h2>
            <p style={{ fontSize:'15px', color:'#475569', lineHeight:1.65 }}>
              Follow us for daily inspiration, tailoring tutorials, and exclusive new collection updates.
            </p>
          </div></R>

          {/* 2-col responsive grid */}
          <div className="social-grid">

            {[
              {
                key: 'instagram_tailoring',
                platform: 'Instagram',
                sub: 'Tailoring Tools',
                badgeBg: '#E0F2FE',
                badgeColor: '#0369A1',
                handleColor: '#0284C7',
                borderColor: '#CFE8FA',
                statLabel: 'Followers',
                actionText: 'Follow',
                url: socialStats.instagram_tailoring.url || 'https://www.instagram.com/as_tailoring_tools_textiles',
                handle: socialStats.instagram_tailoring.handle,
                desc: socialStats.instagram_tailoring.description || 'Professional sewing tools, machines & tailoring tips for craftsmen',
                count: socialStats.instagram_tailoring.followers,
                icon: (
                  <svg width="52" height="52" viewBox="0 0 24 24">
                    <defs>
                      <linearGradient id="ig-fill-abt-1" x1="0%" y1="100%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#f09433" />
                        <stop offset="25%" stopColor="#e6683c" />
                        <stop offset="50%" stopColor="#dc2743" />
                        <stop offset="75%" stopColor="#cc2366" />
                        <stop offset="100%" stopColor="#bc1888" />
                      </linearGradient>
                    </defs>
                    <rect x="0" y="0" width="24" height="24" rx="6.5" ry="6.5" fill="url(#ig-fill-abt-1)" />
                    <rect x="5.2" y="5.2" width="13.6" height="13.6" rx="3.8" ry="3.8" fill="none" stroke="#FFFFFF" strokeWidth="1.6" />
                    <circle cx="12" cy="12" r="3.3" fill="none" stroke="#FFFFFF" strokeWidth="1.6" />
                    <circle cx="16.1" cy="7.9" r="0.9" fill="#FFFFFF" />
                  </svg>
                ),
              },
              {
                key: 'instagram_fashion',
                platform: 'Instagram',
                sub: 'Fashion Label',
                badgeBg: '#E0F2FE',
                badgeColor: '#0369A1',
                handleColor: '#0284C7',
                borderColor: '#CFE8FA',
                statLabel: 'Followers',
                actionText: 'Follow',
                url: socialStats.instagram_fashion.url || 'https://www.instagram.com/asma_label.in',
                handle: socialStats.instagram_fashion.handle,
                desc: socialStats.instagram_fashion.description || "Women's fashion, ethnic wear & style inspiration",
                count: socialStats.instagram_fashion.followers,
                icon: (
                  <svg width="52" height="52" viewBox="0 0 24 24">
                    <defs>
                      <linearGradient id="ig-fill-abt-2" x1="0%" y1="100%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#f09433" />
                        <stop offset="25%" stopColor="#e6683c" />
                        <stop offset="50%" stopColor="#dc2743" />
                        <stop offset="75%" stopColor="#cc2366" />
                        <stop offset="100%" stopColor="#bc1888" />
                      </linearGradient>
                    </defs>
                    <rect x="0" y="0" width="24" height="24" rx="6.5" ry="6.5" fill="url(#ig-fill-abt-2)" />
                    <rect x="5.2" y="5.2" width="13.6" height="13.6" rx="3.8" ry="3.8" fill="none" stroke="#FFFFFF" strokeWidth="1.6" />
                    <circle cx="12" cy="12" r="3.3" fill="none" stroke="#FFFFFF" strokeWidth="1.6" />
                    <circle cx="16.1" cy="7.9" r="0.9" fill="#FFFFFF" />
                  </svg>
                ),
              },
              {
                key: 'youtube',
                platform: 'YouTube',
                sub: 'Video Channel',
                badgeBg: '#E0F2FE',
                badgeColor: '#0369A1',
                handleColor: '#0284C7',
                borderColor: '#CFE8FA',
                statLabel: 'Subscribers',
                actionText: 'Subscribe',
                url: socialStats.youtube.url || 'https://youtube.com/@astailoringtoolstextiles',
                handle: socialStats.youtube.handle,
                desc: socialStats.youtube.description || 'Sewing tutorials, machine reviews & DIY fashion projects',
                count: socialStats.youtube.followers,
                icon: (
                  <svg width="54" height="38" viewBox="0 0 24 17" fill="none">
                    <path fill="#FF0000" d="M23.498 2.686A3.016 3.016 0 0 0 21.376.55C19.505.045 12 .045 12 .045s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 2.686C0 4.57 0 8.5 0 8.5s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 12.43 24 8.5 24 8.5s0-3.93-.502-5.814z"/>
                    <path fill="#FFFFFF" d="M9.545 12.068V4.932L15.818 8.5l-6.273 3.568z"/>
                  </svg>
                ),
              },
              {
                key: 'facebook',
                platform: 'Facebook',
                sub: 'Business Page',
                badgeBg: '#E0F2FE',
                badgeColor: '#0369A1',
                handleColor: '#0284C7',
                borderColor: '#CFE8FA',
                statLabel: 'Followers',
                actionText: 'Follow',
                url: socialStats.facebook.url || 'https://facebook.com/share/166X2VepUx/?mibextid=wwXIfr',
                handle: socialStats.facebook.handle,
                desc: socialStats.facebook.description || 'Latest products, customer reviews & special offers',
                count: socialStats.facebook.followers,
                icon: (
                  <svg width="52" height="52" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="12" fill="#1877F2"/>
                    <path d="M13.67 19.5V12.65H16.02L16.37 9.94H13.67V8.21C13.67 7.42 13.89 6.89 15.02 6.89L16.46 6.89V4.46C15.82 4.37 15.18 4.33 14.54 4.33C12.64 4.33 11.34 5.49 11.34 7.62V9.94H9V12.65H11.34V19.5H13.67Z" fill="#FFFFFF"/>
                  </svg>
                ),
              },
            ].map((s) => (
              <a
                key={s.key}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="social-card sh-hover-lift"
                style={{
                  background: '#FFFFFF',
                  borderRadius: '22px',
                  padding: '24px',
                  border: `1.5px solid ${s.borderColor}`,
                  boxShadow: '0 4px 20px rgba(15, 23, 42, 0.03)',
                  position: 'relative',
                  overflow: 'hidden',
                  textDecoration: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '18px',
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                  transition: 'transform 0.22s ease, box-shadow 0.22s ease, border-color 0.22s ease'
                }}>

                {/* Left: Pure Brand Icon Image (Zoomed) */}
                <div style={{ width:'54px', height:'54px', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                  {s.icon}
                </div>

                {/* Middle: Title, Handle, Description */}
                <div className="social-card-content" style={{ flex:1, minWidth:0 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:'8px', marginBottom:'4px', flexWrap:'wrap', justifyContent:'inherit' }}>
                    <span style={{ fontSize:'16px', fontWeight:800, color:'#0F172A', whiteSpace:'nowrap' }}>{s.platform}</span>
                    <span style={{ fontSize:'11px', fontWeight:800, color: s.badgeColor,
                      background: s.badgeBg, padding:'4px 10px', borderRadius:'99px',
                      whiteSpace:'nowrap', letterSpacing:'0.2px' }}>{s.sub}</span>
                  </div>
                  <p className="social-card-handle" style={{ fontSize:'13px', fontWeight:700, color: s.handleColor, margin:'0 0 4px',
                    overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{s.handle}</p>
                  <p className="social-card-desc" style={{ fontSize:'12px', color:'#64748B', margin:0, lineHeight:1.5,
                    wordBreak:'break-word', display:'-webkit-box', WebkitLineClamp:2,
                    WebkitBoxOrient:'vertical', overflow:'hidden' }}>{s.desc}</p>
                </div>

                {/* Right: Stat count + Slight Blue Button */}
                <div className="social-card-right" style={{ textAlign:'right', flexShrink:0, display:'flex', flexDirection:'column', alignItems:'center' }}>
                  <p className="social-card-count" style={{ fontSize:'24px', fontWeight:900, color: '#0F172A', margin:0, lineHeight:1.1, letterSpacing:'-0.5px' }}>
                    {loading ? '…' : fmtCount(s.count)}
                  </p>
                  <p style={{ fontSize:'11px', color:'#94A3B8', margin:'3px 0 8px', fontWeight:700, whiteSpace:'nowrap' }}>{s.statLabel}</p>
                  <span className="social-card-btn" style={{
                    fontSize: '12.5px', fontWeight: 700, color: '#FFFFFF',
                    background: 'linear-gradient(135deg, #0EA5E9 0%, #0284C7 100%)',
                    padding: '8px 18px', borderRadius: '99px',
                    display: 'inline-flex', alignItems: 'center', gap: '5px',
                    boxShadow: '0 6px 16px rgba(2, 132, 199, 0.28)',
                    border: '1px solid rgba(255, 255, 255, 0.25)',
                    transition: 'all .2s'
                  }}>
                    {s.actionText} <ArrowRight size={12} strokeWidth={2.5} />
                  </span>
                </div>

              </a>
            ))}

          </div>
        </div>
      </div>

      {/* TRUST STRIP moved down - keeping original position */}
      <div style={{ background:'#FFFFFF', borderTop:'1px solid #E0F2FE', borderBottom:'1px solid #E0F2FE' }}>
        <div style={CW}>
          <div className="sh-scroll-hide" style={{ display:'flex', overflowX:'auto', gap:'12px', padding:'12px 4px' }}>
            {TRUST.map(({ icon:Icon, text }) => (
              <div key={text} style={{ display:'flex', alignItems:'center', gap:'6px',
                padding:'8px 14px', borderRadius:'9999px', background:'#F0F9FF', border:'1px solid #BAE6FD', flexShrink:0 }}>
                <Icon size={14} strokeWidth={2} color='#0284C7' />
                <span style={{ fontSize:'12px', fontWeight:700, color:'#0C4A6E', whiteSpace:'nowrap' }}>{text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* OUR STORY */}
      <div style={{ padding:'56px 20px', background:'#FFFFFF' }}>
        <div style={CW}>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(280px,1fr))',
            gap:'40px', alignItems:'center' }}>
            <R v={fl}>
              <Label>Our Story</Label>
              <h2 style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontSize:'clamp(26px,3.5vw,38px)', fontWeight:700, color:'#0F172A',
                letterSpacing:'-0.02em', lineHeight:1.15, marginBottom:'24px' }}>
                Built for craftsmen,<br/>loved by fashionistas
              </h2>
              <div style={{ display:'flex', flexDirection:'column', gap:'16px' }}>
                {[
                  {year:'2022',text:'Started as a small tailoring tools supplier focused on quality scissors and threads.'},
                  {year:'2023',text:'Expanded into sewing machines and professional equipment after customer demand grew.'},
                  {year:'2024',text:'Launched Women\'s Fashion — curated ethnic wear, dresses, and accessories.'},
                  {year:'2026',text:'Now serving 2,000+ happy customers across India with 500+ premium products.'},
                ].map(({ year, text }) => (
                  <div key={year} style={{ display:'flex', gap:'12px', alignItems:'flex-start' }}>
                    <div style={{ flexShrink:0, width:'48px', height:'24px', borderRadius:'7px',
                      background:'#0284C7', boxShadow:'0 2px 6px rgba(2,132,199,.25)', display:'flex', alignItems:'center', justifyContent:'center' }}>
                      <span style={{ fontSize:'10.5px', fontWeight:800, color:'#FFFFFF' }}>{year}</span>
                    </div>
                    <p style={{ fontSize:'13.5px', color:'#334155', lineHeight:1.6 }}>{text}</p>
                  </div>
                ))}
              </div>
            </R>
            <R v={fr}>
              <div style={{ background:'linear-gradient(145deg, #0C4A6E 0%, #0369A1 55%, #0284C7 100%)',
                boxShadow:'0 18px 42px -10px rgba(2, 132, 199, 0.3)',
                borderRadius:'24px', padding:'28px 24px', position:'relative', overflow:'hidden' }}>
                <div
                  style={{ position:'absolute', width:'220px', height:'220px', borderRadius:'50%',
                    background:'radial-gradient(circle, rgba(125, 211, 252, 0.25) 0%, transparent 70%)',
                    top:'-50px', right:'-50px', pointerEvents:'none' }} />
                
                {/* Horizontal scroll on mobile for feature items */}
                <div className="about-dark-features-row sh-scroll-hide">
                  {[
                    {icon:Scissors, title:'Tailoring First',  desc:'We started with professional tools because we believe in craftsmen.'},
                    {icon:Heart,    title:'Quality Promise',  desc:'Every product tested before going on our shelves.'},
                    {icon:Users,    title:'Customer Focused', desc:'Your satisfaction is our only KPI. Period.'},
                  ].map(({ icon:Icon, title, desc }) => (
                    <div key={title} style={{ display:'flex', gap:'12px', marginBottom:'20px' }}>
                      <div style={{ width:'40px', height:'40px', borderRadius:'12px', flexShrink:0,
                        background:'rgba(255, 255, 255, 0.16)', border:'1px solid rgba(186, 230, 253, 0.3)',
                        display:'flex', alignItems:'center', justifyContent:'center' }}>
                        <Icon size={17} strokeWidth={1.9} color='#BAE6FD' />
                      </div>
                      <div>
                        <p style={{ fontSize:'14px', fontWeight:800, color:'#FFFFFF', marginBottom:'3px' }}>{title}</p>
                        <p style={{ fontSize:'12.5px', color:'#E0F2FE', lineHeight:1.55 }}>{desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </R>
          </div>
        </div>
      </div>

      {/* MISSION & VISION (Horizontal Carousel on Mobile) */}
      <div style={{ padding:'56px 20px', background:'#F0F9FF' }}>
        <div style={CW}>
          <R><div style={{ marginBottom:'32px' }}>
            <Label>What Drives Us</Label>
            <h2 style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontSize:'clamp(24px,3.5vw,34px)', fontWeight:700, color:'#0F172A', letterSpacing:'-0.02em' }}>
              Mission &amp; Vision
            </h2>
          </div></R>
          <div className="about-horizontal-row sh-scroll-hide">
            {[
              {icon:Target, label:'Our Mission', color:'#0369A1', bg:'#E0F2FE',
               title:'Empower Every Craftsman',
               text:'To provide every tailor and fashion lover in India with access to premium quality tools and clothing at affordable prices — delivered to their doorstep.'},
              {icon:Sparkles, label:'Our Vision', color:'#0C4A6E', bg:'#E0F2FE',
               title:"India's Most Trusted Fashion Hub",
               text:'To become the most trusted destination for tailoring tools and women\'s fashion in India, known for unmatched quality, transparency, and customer delight.'},
            ].map(item => (
              <div key={item.label}
                className="about-card-item sh-hover-lift"
                style={{ background:'#FFFFFF', borderRadius:'22px', padding:'24px',
                  border:'1.5px solid #CFE8FA', boxShadow:'0 8px 24px rgba(2,132,199,.08)', flex:1,
                  transition:'transform 0.22s ease, box-shadow 0.22s ease' }}>
                <Badge color={item.color} bg={item.bg} icon={item.icon}>{item.label}</Badge>
                <h3 style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontSize:'20px', fontWeight:700, color:'#0F172A',
                  letterSpacing:'-0.01em', margin:'12px 0 8px' }}>{item.title}</h3>
                <p style={{ fontSize:'13.5px', color:'#334155', lineHeight:1.65 }}>{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* WHY CHOOSE US (Horizontal Carousel on Mobile) */}
      <div style={{ padding:'56px 20px', background:'#FFFFFF' }}>
        <div style={CW}>
          <R><div style={{ marginBottom:'32px' }}>
            <Label>Why Asmalabel</Label>
            <h2 style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontSize:'clamp(24px,3.5vw,34px)', fontWeight:700, color:'#0F172A', letterSpacing:'-0.02em' }}>
              Why Choose Us?
            </h2>
          </div></R>
          <div className="about-horizontal-row sh-scroll-hide">
            {FEATURES.map(f => <FCard key={f.title} {...f} />)}
          </div>
        </div>
      </div>

      {/* COMPANY VALUES (Horizontal Carousel on Mobile) */}
      <div style={{ padding:'56px 20px', background:'#F0F9FF' }}>
        <div style={CW}>
          <R><div style={{ marginBottom:'32px' }}>
            <Label>What We Stand For</Label>
            <h2 style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontSize:'clamp(24px,3.5vw,34px)', fontWeight:700, color:'#0F172A', letterSpacing:'-0.02em' }}>
              Our Values
            </h2>
          </div></R>
          <div className="about-horizontal-row sh-scroll-hide">
            {VALUES.map(v => <FCard key={v.title} {...v} />)}
          </div>
        </div>
      </div>

      {/* WHY NO COD */}
      <div style={{ padding:'56px 20px', background:'#FFFFFF' }}>
        <div style={CW}>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(280px,1fr))', gap:'32px', alignItems:'flex-start' }}>
            <R v={fl}>
              <Badge color='#0369A1' bg='#E0F2FE' icon={ShieldCheck}>UPI Only</Badge>
              <h2 style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontSize:'clamp(22px,3vw,30px)', fontWeight:700, color:'#0F172A',
                letterSpacing:'-0.02em', margin:'12px 0 10px' }}>
                Why No Cash on Delivery?
              </h2>
              <p style={{ fontSize:'13.5px', color:'#334155', lineHeight:1.65, marginBottom:'16px' }}>
                We are a small team focused on delivering quality products. To maintain service standards and keep prices low, we accept <strong style={{ color:'#0C4A6E' }}>UPI payments only</strong>.
              </p>
              <div style={{ display:'flex', flexDirection:'column', gap:'8px' }}>
                {[
                  {icon:Zap,         text:'Faster processing — no waiting for cash collection'},
                  {icon:ShieldCheck, text:'Eliminates fake orders and reduces cancellations'},
                  {icon:BadgeCheck,  text:'Lower costs means better prices for you'},
                  {icon:Truck,       text:'Same-day dispatch once payment is confirmed'},
                ].map(({ icon:Icon, text }) => (
                  <div key={text} style={{ display:'flex', alignItems:'center', gap:'10px',
                    padding:'10px 14px', background:'#F0F9FF', borderRadius:'12px', border:'1px solid #CFE8FA' }}>
                    <Icon size={15} strokeWidth={2} color='#0284C7' style={{ flexShrink:0 }} />
                    <span style={{ fontSize:'12.5px', color:'#0F172A', fontWeight:600 }}>{text}</span>
                  </div>
                ))}
              </div>
            </R>
            <R v={fr}>
              <div style={{ background:'#F0F9FF', borderRadius:'20px', padding:'24px',
                border:'1.5px solid #BAE6FD' }}>
                <p style={{ fontSize:'13.5px', fontWeight:800, color:'#0C4A6E', marginBottom:'10px',
                  display:'flex', alignItems:'center', gap:'6px' }}>
                  <Zap size={15} color='#0284C7' /> Accepted UPI Apps
                </p>
                <div className="sh-scroll-hide" style={{ display:'flex', gap:'8px', overflowX:'auto', paddingBottom:'4px', marginBottom:'14px', alignItems:'center' }}>
                  {[
                    { name: 'Google Pay', Logo: GPayLogo },
                    { name: 'PhonePe',    Logo: PhonePeLogo },
                    { name: 'Paytm',      Logo: PaytmLogo },
                    { name: 'CRED',       Logo: CredLogo }
                  ].map(({ name, Logo }) => (
                    <div key={name} style={{
                      display: 'inline-flex', alignItems: 'center', gap: '7px',
                      padding: '6px 12px', borderRadius: '10px',
                      background: '#FFFFFF', border: '1px solid #BAE6FD',
                      boxShadow: '0 2px 6px rgba(2, 132, 199, 0.06)',
                      flexShrink: 0
                    }}>
                      <Logo size={18} />
                      <span style={{ fontSize: '12px', fontWeight: 800, color: '#0C4A6E' }}>{name}</span>
                    </div>
                  ))}
                </div>
                <p style={{ fontSize:'12.5px', color:'#0369A1', lineHeight:1.6, fontWeight:500 }}>
                  Payment takes under 30 seconds! Your order is confirmed immediately after payment.
                </p>
              </div>
            </R>
          </div>
        </div>
      </div>

      {/* REVIEWS (Horizontal Carousel on Mobile) */}
      <div style={{ padding:'56px 20px', background:'#F0F9FF' }}>
        <div style={CW}>
          <R><div style={{ display:'flex', alignItems:'flex-end', justifyContent:'space-between',
            marginBottom:'32px', flexWrap:'wrap', gap:'12px' }}>
            <div>
              <Label>Testimonials</Label>
              <h2 style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontSize:'clamp(24px,3.5vw,34px)', fontWeight:700, color:'#0F172A',
                letterSpacing:'-0.02em', marginBottom:'6px' }}>
                What Customers Say
              </h2>
              <div style={{ display:'flex', alignItems:'center', gap:'5px' }}>
                {[...Array(5)].map((_,i) => <Star key={i} size={15} fill='#F59E0B' color='#F59E0B'/>)}
                <span style={{ fontSize:'13px', fontWeight:700, color:'#334155', marginLeft:'4px' }}>
                  4.9 / 5 · 200+ Reviews
                </span>
              </div>
            </div>
          </div></R>
          <div className="about-horizontal-row sh-scroll-hide">
            {REVIEWS.map(r => <RCard key={r.name} {...r} />)}
          </div>
        </div>
      </div>

      {/* FAQ */}
      <div style={{ padding:'56px 20px', background:'#FFFFFF' }}>
        <div style={CW}>
          <R><div style={{ marginBottom:'32px' }}>
            <Label>Got Questions?</Label>
            <h2 style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontSize:'clamp(24px,3.5vw,34px)', fontWeight:700, color:'#0F172A',
              letterSpacing:'-0.02em' }}>Frequently Asked Questions</h2>
          </div></R>
          <div style={{ maxWidth:'720px' }}>
            {FAQS.map(f => <Accordion key={f.q} q={f.q} a={f.a} />)}
          </div>
        </div>
      </div>

      {/* CONTACT */}
      <div style={{ padding:'56px 20px', background:'#F0F9FF' }}>
        <div style={CW}>
          <R><div style={{ marginBottom:'32px' }}>
            <Label>Get In Touch</Label>
            <h2 style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontSize:'clamp(24px,3.5vw,34px)', fontWeight:700, color:'#0F172A', letterSpacing:'-0.02em' }}>
              Contact Us
            </h2>
          </div></R>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(280px,1fr))', gap:'24px' }}>
            <R v={fl}>
              <div style={{ display:'flex', flexDirection:'column', gap:'10px' }}>
                {[
                  {icon:Mail,    label:'Email',    value:'as.businezzz@gmail.com', href:'mailto:as.businezzz@gmail.com', ic:'#0284C7', ib:'#E0F2FE'},
                  {icon:Phone,   label:'Phone',    value:'+91 70139 42909',         href:'tel:+917013942909',             ic:'#059669', ib:'#ECFDF5'},
                  {icon:MessageCircle,label:'WhatsApp',value:'Chat with us',        href:'https://wa.me/917013942909',    ic:'#059669', ib:'#ECFDF5'},
                  {icon:Clock,   label:'Hours',    value:'Sun–Sat: 8 AM to 12 PM',                       href:null,                            ic:'#0369A1', ib:'#E0F2FE'},
                ].map(({ icon:Icon, label, value, href, ic, ib }) => (
                  <a key={label} href={href || undefined}
                    target={href?.startsWith('http') ? '_blank' : undefined}
                    rel="noopener noreferrer"
                    style={{ display:'flex', alignItems:'center', gap:'14px', padding:'14px 16px',
                      background:'#FFFFFF', borderRadius:'14px', textDecoration:'none',
                      border:'1.5px solid #CFE8FA', boxShadow:'0 4px 14px rgba(2,132,199,.06)',
                      transition:'box-shadow .2s, transform .2s', cursor: href ? 'pointer' : 'default' }}
                    onMouseEnter={e => { if(href){ e.currentTarget.style.transform='translateY(-2px)'; e.currentTarget.style.boxShadow='0 8px 24px rgba(2,132,199,.12)'; }}}
                    onMouseLeave={e => { e.currentTarget.style.transform='translateY(0)'; e.currentTarget.style.boxShadow='0 4px 14px rgba(2,132,199,.06)'; }}>
                    <div style={{ width:'40px', height:'40px', borderRadius:'12px', background:ib,
                      display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                      <Icon size={18} strokeWidth={1.9} color={ic} />
                    </div>
                    <div>
                      <p style={{ fontSize:'10px', fontWeight:700, color:'#64748B',
                        textTransform:'uppercase', letterSpacing:'.5px', marginBottom:'2px' }}>{label}</p>
                      <p style={{ fontSize:'13.5px', fontWeight:700, color:'#0F172A' }}>{value}</p>
                    </div>
                  </a>
                ))}
              </div>
            </R>
            <R v={fr}>
              <div style={{ background:'linear-gradient(145deg, #0C4A6E 0%, #0369A1 55%, #0284C7 100%)',
                boxShadow:'0 18px 42px -10px rgba(2, 132, 199, 0.32)',
                borderRadius:'24px', padding:'28px 24px', height:'100%', minHeight:'240px',
                display:'flex', flexDirection:'column', justifyContent:'center',
                position:'relative', overflow:'hidden' }}>
                <div
                  style={{ position:'absolute', width:'220px', height:'220px', borderRadius:'50%',
                    background:'radial-gradient(circle, rgba(125, 211, 252, 0.28) 0%, transparent 70%)',
                    top:'-50px', right:'-50px', pointerEvents:'none' }} />
                <p style={{ fontSize:'11px', fontWeight:800, textTransform:'uppercase',
                  letterSpacing:'2.2px', color:'#7DD3FC', marginBottom:'10px' }}>Need Help?</p>
                <h3 style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontSize:'24px', fontWeight:700, color:'#FFFFFF',
                  letterSpacing:'-0.01em', marginBottom:'8px' }}>We're here for you</h3>
                <p style={{ fontSize:'13.5px', color:'#E0F2FE',
                  lineHeight:1.6, marginBottom:'20px' }}>
                  Our team usually replies within 10 minutes on WhatsApp. Don't hesitate to reach out!
                </p>
                <div style={{ display:'flex', flexDirection:'column', gap:'10px' }}>
                  <a href="https://wa.me/917013942909" target="_blank" rel="noopener noreferrer"
                    style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:'8px',
                      padding:'12px 20px', borderRadius:'12px', background:'#25D366',
                      color:'white', fontSize:'13px', fontWeight:800, textDecoration:'none' }}>
                    <WhatsAppIcon size={18} /> Chat on WhatsApp
                  </a>
                  <a href="mailto:as.businezzz@gmail.com"
                    style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:'8px',
                      padding:'12px 20px', borderRadius:'12px',
                      background:'rgba(255,255,255,.1)', border:'1px solid rgba(255,255,255,.2)',
                      color:'white', fontSize:'13px', fontWeight:700, textDecoration:'none' }}>
                    <Mail size={15} /> Email Us
                  </a>
                </div>
              </div>
            </R>
          </div>
        </div>
      </div>

    </div>
  );
}
