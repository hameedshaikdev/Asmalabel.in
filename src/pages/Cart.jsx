import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Trash2, Plus, Minus, ArrowRight, Tag,
  ShoppingCart, ShieldCheck, Sparkles, Heart,
  Scissors, Truck, BadgeCheck, ChevronUp, ChevronDown, Check,
  AlertCircle
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { supabase } from '../config/supabase';
import { getProductImage } from '../utils/productImages';
import { calculateOrderPricing, MIN_ORDER_VALUE, SHIPPING_FEE } from '../utils/pricing';
import SEO from '../components/common/SEO';

export default function Cart() {
  const navigate = useNavigate();
  const { cart, removeFromCart, updateCartQuantity, addToCart, getCartTotal, user, isInWishlist, addToWishlist, removeFromWishlist } = useApp();

  const [recommended, setRecommended] = useState([]);
  const [fbtExpanded, setFbtExpanded] = useState(true);
  const [selectedFBT, setSelectedFBT] = useState({});
  const [fbtAddedMsg, setFbtAddedMsg] = useState(false);
  const [showMinOrderModal, setShowMinOrderModal] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await supabase.from('products').select('*').eq('active', true).limit(60);
        setRecommended(data || []);
      } catch (err) {
        console.error(err);
      }
    })();
  }, []);

  const safeCart = (cart || []).filter(Boolean);
  const pricing = calculateOrderPricing(safeCart);

  const cartProductIds = new Set(safeCart.map(i => i.id || i.product_id));

  // Determine dominant cart category: if customer has tailoring tools, strictly show tailoring tools!
  const dominantCategory = safeCart.find(i => i.category)?.category || 'tailoring';

  const categoryUpsellItems = recommended
    .filter(p => !cartProductIds.has(p.id))
    .filter(p => (p.category || 'tailoring').toLowerCase() === dominantCategory.toLowerCase())
    .sort((a, b) => Number(a.price || 0) - Number(b.price || 0));

  const quickAddItems = categoryUpsellItems.length > 0
    ? categoryUpsellItems.slice(0, 6)
    : recommended.filter(p => !cartProductIds.has(p.id)).sort((a, b) => Number(a.price || 0) - Number(b.price || 0)).slice(0, 6);

  const handleCheckout = () => {
    if (!pricing.isMinOrderMet) {
      setShowMinOrderModal(true);
      return;
    }
    if (!user) navigate('/login?redirect=/checkout');
    else navigate('/checkout');
  };

  const fbtCandidates = categoryUpsellItems.slice(0, 2);

  useEffect(() => {
    if (fbtCandidates.length > 0) {
      setSelectedFBT(prev => {
        const initial = { ...prev };
        fbtCandidates.forEach(p => {
          if (initial[p.id] === undefined) {
            initial[p.id] = true;
          }
        });
        return initial;
      });
    }
  }, [recommended, cart]);

  const toggleFBT = (id) => {
    setSelectedFBT(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const selectedFbtItems = fbtCandidates.filter(p => selectedFBT[p.id]);
  const selectedFbtCount = selectedFbtItems.length;

  const handleAddFbtToCart = () => {
    if (selectedFbtCount === 0) return;
    selectedFbtItems.forEach(p => {
      addToCart(p, 1);
    });
    setFbtAddedMsg(true);
    setTimeout(() => setFbtAddedMsg(false), 2500);
  };

  const savings = safeCart.reduce((acc, item) => {
    const p = Number(item?.price || 0);
    const op = Number(item?.original_price || 0);
    const q = Number(item?.quantity || 1);
    if (op > p) return acc + (op - p) * q;
    return acc;
  }, 0);

  const cartTotal = Number(getCartTotal() || 0);

  if (safeCart.length === 0) {
    const recentlyViewedProducts = recommended.slice(0, 6);
    const suggestedProducts = recommended.slice(2, 10);

    return (
      <div style={{ background:'#18181B', minHeight:'100vh', padding:'28px 0 72px', fontFamily:"'Inter', 'Plus Jakarta Sans', sans-serif" }}>
        <SEO title="Shopping Cart | Asmalabel" robots="noindex, nofollow" canonical="https://asmalabel.in/cart" />
        <div className="sh-container">

          {/* Empty Cart Banner */}
          <div style={{ background:'#27272A', borderRadius:'24px', padding:'40px 24px', textAlign:'center', border:'1px solid #3F3F46', boxShadow:'0 16px 36px -10px rgba(0, 0, 0, 0.35)', marginBottom:'32px' }}>
            <div style={{ width:'84px', height:'84px', borderRadius:'50%', background:'rgba(249, 115, 22, 0.14)', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 18px', border:'1px solid rgba(249, 115, 22, 0.35)' }}>
              <ShoppingCart size={36} color="#FB923C" strokeWidth={1.65} />
            </div>
            <h2 style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontSize:'26px', fontWeight:700, color:'#FAFAFA', marginBottom:'8px', letterSpacing:'-0.02em' }}>Your cart is empty!</h2>
            <p style={{ color:'#A1A1AA', marginBottom:'22px', fontSize:'14px', fontWeight:400 }}>Explore our curated tailoring tools and women's fashion to get started.</p>
            <button onClick={() => navigate('/')} style={{
              margin:'0 auto', display:'inline-flex', alignItems:'center', gap:'8px',
              padding:'13px 30px', borderRadius:'9999px',
              background:'linear-gradient(135deg, #F97316 0%, #EA580C 100%)', color:'#FFFFFF',
              border:'none', fontSize:'14px', fontWeight:700,
              boxShadow:'0 10px 24px rgba(249, 115, 22, 0.28)', cursor:'pointer'
            }}>
              Explore Collection <ArrowRight size={16} />
            </button>
          </div>

          {/* ── SCROLLER 1: SUGGESTED FOR YOU ── */}
          {suggestedProducts.length > 0 && (
            <div style={{ marginBottom:'32px' }}>
              <div style={{ marginBottom:'14px' }}>
                <h3 style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontSize:'20px', fontWeight:700, color:'#FAFAFA', margin:'0 0 2px', letterSpacing:'-0.01em' }}>
                  Suggested for You
                </h3>
                <p style={{ fontSize:'12.5px', color:'#A1A1AA', margin:0, fontWeight:500 }}>
                  Based on Your Activity
                </p>
              </div>

              <div style={{ display:'flex', gap:'12px', overflowX:'auto', paddingBottom:'8px', WebkitOverflowScrolling:'touch', scrollSnapType:'x mandatory', scrollbarWidth:'none' }}>
                {suggestedProducts.map(p => {
                  const pPrice = Number(p.price || 0);
                  const pOrig = Number(p.original_price || 0);
                  const pDisc = pOrig > pPrice ? Math.round((1 - pPrice / pOrig) * 100) : 0;

                  return (
                    <div key={p.id} style={{
                      width:'175px', flexShrink:0, scrollSnapAlign:'start',
                      background:'#27272A', borderRadius:'14px', border:'1px solid #3F3F46',
                      padding:'10px', display:'flex', flexDirection:'column', boxShadow:'0 4px 12px rgba(0,0,0,0.2)',
                      boxSizing:'border-box'
                    }}>
                      <div style={{ width:'100%', aspectRatio:'1', borderRadius:'10px', overflow:'hidden', background:'#18181B', marginBottom:'8px', position:'relative' }}>
                        <img src={getProductImage(p)} alt={p.name} style={{ width:'100%', height:'100%', objectFit:'cover' }} />
                        {p.category && (
                          <span style={{ position:'absolute', top:'6px', left:'6px', background:'#F97316', color:'white', fontSize:'8.5px', fontWeight:800, padding:'2px 6px', borderRadius:'4px', textTransform:'uppercase', letterSpacing:'.4px' }}>
                            {p.category === 'tailoring' ? 'TAILORING' : 'POPULAR'}
                          </span>
                        )}
                      </div>
                      <p style={{ fontSize:'12.5px', fontWeight:700, color:'#FAFAFA', margin:'0 0 6px', overflow:'hidden', display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical', lineHeight:1.3, minHeight:'32px' }}>
                        {p.name}
                      </p>
                      <div style={{ display:'flex', alignItems:'baseline', gap:'6px', marginBottom:'4px' }}>
                        <span style={{ fontSize:'14px', fontWeight:800, color:'#FAFAFA' }}>₹{pPrice.toFixed(0)}</span>
                        {pOrig > pPrice && (
                          <span style={{ fontSize:'11.5px', color:'#71717A', textDecoration:'line-through', fontWeight:500 }}>₹{pOrig.toFixed(0)}</span>
                        )}
                      </div>
                      <div style={{ display:'flex', alignItems:'center', gap:'6px', marginBottom:'10px' }}>
                        <span style={{ fontSize:'11px', fontWeight:800, color:'#FB923C' }}>{pDisc}% off</span>
                        <span style={{ display:'inline-flex', alignItems:'center', gap:'2px', fontSize:'9.5px', fontWeight:700, color:'#D4D4D8', background:'#18181B', padding:'1px 5px', borderRadius:'4px', border:'1px solid #3F3F46' }}>
                          <BadgeCheck size={10} color="#FB923C" /> Assured
                        </span>
                      </div>
                      <button
                        onClick={() => addToCart(p, 1)}
                        style={{
                          marginTop:'auto', width:'100%', padding:'8px 0', borderRadius:'8px',
                          background:'linear-gradient(135deg, #F97316 0%, #EA580C 100%)', border:'none', color:'#FFFFFF',
                          fontWeight:700, fontSize:'12px', cursor:'pointer', transition:'all .2s'
                        }}
                      >
                        Add to cart
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── SCROLLER 2: RECENTLY VIEWED ── */}
          {recentlyViewedProducts.length > 0 && (
            <div style={{ marginBottom:'32px' }}>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'14px' }}>
                <h3 style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontSize:'20px', fontWeight:700, color:'#FAFAFA', margin:0, letterSpacing:'-0.01em' }}>
                  Recently Viewed
                </h3>
              </div>

              <div style={{ display:'flex', gap:'12px', overflowX:'auto', paddingBottom:'8px', WebkitOverflowScrolling:'touch', scrollSnapType:'x mandatory', scrollbarWidth:'none' }}>
                {recentlyViewedProducts.map(p => {
                  const pPrice = Number(p.price || 0);
                  const pOrig = Number(p.original_price || 0);
                  const pDisc = pOrig > pPrice ? Math.round((1 - pPrice / pOrig) * 100) : 0;

                  return (
                    <div key={p.id} style={{
                      width:'175px', flexShrink:0, scrollSnapAlign:'start',
                      background:'#27272A', borderRadius:'14px', border:'1px solid #3F3F46',
                      padding:'10px', display:'flex', flexDirection:'column', boxShadow:'0 4px 12px rgba(0,0,0,0.2)',
                      boxSizing:'border-box'
                    }}>
                      <div style={{ width:'100%', aspectRatio:'1', borderRadius:'10px', overflow:'hidden', background:'#18181B', position:'relative', marginBottom:'8px' }}>
                        <img src={getProductImage(p)} alt={p.name} style={{ width:'100%', height:'100%', objectFit:'cover' }} />
                        {p.category && (
                          <span style={{ position:'absolute', top:'6px', left:'6px', background:'#F97316', color:'white', fontSize:'8.5px', fontWeight:800, padding:'2px 6px', borderRadius:'4px', textTransform:'uppercase', letterSpacing:'.4px' }}>
                            {p.category === 'tailoring' ? 'NEW ARRIVAL' : 'FEATURED'}
                          </span>
                        )}
                      </div>

                      <p style={{ fontSize:'12.5px', fontWeight:700, color:'#FAFAFA', margin:'0 0 6px', overflow:'hidden', display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical', lineHeight:1.3, minHeight:'32px' }}>
                        {p.name}
                      </p>

                      <div style={{ display:'flex', alignItems:'baseline', gap:'6px', flexWrap:'wrap', marginBottom:'4px' }}>
                        <span style={{ fontSize:'14px', fontWeight:800, color:'#FAFAFA' }}>₹{pPrice.toFixed(0)}</span>
                        {pOrig > pPrice && (
                          <span style={{ fontSize:'11.5px', color:'#71717A', textDecoration:'line-through', fontWeight:500 }}>₹{pOrig.toFixed(0)}</span>
                        )}
                      </div>

                      <div style={{ display:'flex', alignItems:'center', gap:'6px', marginBottom:'10px' }}>
                        <span style={{ fontSize:'11px', fontWeight:800, color:'#FB923C' }}>{pDisc}% off</span>
                        <span style={{ display:'inline-flex', alignItems:'center', gap:'2px', fontSize:'9.5px', fontWeight:700, color:'#D4D4D8', background:'#18181B', padding:'1px 5px', borderRadius:'4px', border:'1px solid #3F3F46' }}>
                          <BadgeCheck size={10} color="#FB923C" /> Assured
                        </span>
                      </div>

                      <button
                        onClick={() => addToCart(p, 1)}
                        style={{
                          marginTop:'auto', width:'100%', padding:'8px 0', borderRadius:'8px',
                          background:'linear-gradient(135deg, #F97316 0%, #EA580C 100%)', border:'none', color:'#FFFFFF',
                          fontWeight:700, fontSize:'12px', cursor:'pointer', transition:'all .2s'
                        }}
                      >
                        Add to cart
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── Why is Cash on Delivery (COD) Not Available? ── */}
          <div style={{
            marginTop: '24px',
            background: 'linear-gradient(135deg, #27272A 0%, #1C1C20 100%)',
            borderRadius: '24px',
            border: '1px solid rgba(249, 115, 22, 0.35)',
            padding: '28px 24px',
            boxShadow: '0 10px 28px rgba(0, 0, 0, 0.3)',
            position: 'relative',
            width: '100%',
            boxSizing: 'border-box'
          }}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'14px' }}>
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: '6px',
                padding: '5px 14px', borderRadius: '99px',
                background: 'rgba(249, 115, 22, 0.14)', border: '1px solid rgba(249, 115, 22, 0.35)',
                color: '#FB923C', fontSize: '11px', fontWeight: 800,
                textTransform: 'uppercase', letterSpacing: '0.8px'
              }}>
                <Sparkles size={13} color="#FB923C" />
                <span>COMING SOON</span>
              </div>
              <span style={{ fontSize: '12px', fontWeight: 800, color: '#FB923C' }}>
                COD Policy Notice
              </span>
            </div>

            <h2 style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontSize: '21px', fontWeight: 700, color: '#FAFAFA', margin: '0 0 10px', letterSpacing: '-0.02em', lineHeight: 1.3, textAlign: 'left' }}>
              Why is Cash on Delivery (COD) Not Available?
            </h2>

            <p style={{ fontSize: '13.5px', color: '#D4D4D8', lineHeight: 1.75, margin: 0, fontWeight: 400, textAlign: 'left' }}>
              To ensure <strong style={{ color: '#FAFAFA', fontWeight: 600 }}>100% genuine products</strong>, fast 24–hour dispatch without delivery delays, and prevent fraudulent returns on custom tailoring tools, we currently accept secure instant UPI/Online payments only. Cash on Delivery verification support is coming soon!
            </p>
          </div>

        </div>
      </div>
    );
  }

  return (
    <div className="cart-dark-theme" style={{ background:'#18181B', minHeight:'100vh', padding:'32px 0 72px', fontFamily:"'Inter', 'Plus Jakarta Sans', sans-serif" }}>
      <SEO title="Shopping Cart | Asmalabel" robots="noindex, nofollow" canonical="https://asmalabel.in/cart" />
      <div className="sh-container">

        {/* Header */}
        <div style={{ marginBottom:'28px' }}>
          <span style={{ fontSize:'11px', fontWeight:700, textTransform:'uppercase', letterSpacing:'1.8px', color:'#FB923C', background:'rgba(249,115,22,0.14)', border:'1px solid rgba(249,115,22,0.32)', padding:'5px 13px', borderRadius:'9999px', display:'inline-block' }}>
            Shopping Bag
          </span>
          <h1 style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontSize:'clamp(28px, 3.2vw, 36px)', fontWeight:700, color:'#FAFAFA', letterSpacing:'-0.02em', lineHeight:1.15, marginTop:'10px', marginBottom:0 }}>
            Review Your Order
          </h1>
          <p style={{ color:'#A1A1AA', marginTop:'4px', fontSize:'14px', fontWeight:500 }}>{safeCart.length} item{safeCart.length !== 1 ? 's' : ''} in your cart</p>
        </div>

        {/* Two Column Layout: Cart Items & Order Summary */}
        <div style={{ display:'grid', gap:'28px', gridTemplateColumns: 'minmax(0,1fr)' }} id="cart-layout">

          {/* Left Column: Cart Items */}
          <div style={{ display:'flex', flexDirection:'column', gap:'16px' }}>

            {/* ── MINIMUM ORDER & FREE SHIPPING PROGRESS BAR BANNER ── */}
            <div style={{
              background: pricing.isMinOrderMet
                ? 'linear-gradient(135deg, #1E2E24 0%, #19261E 100%)'
                : 'linear-gradient(135deg, #27272A 0%, #1F1F23 100%)',
              border: pricing.isMinOrderMet ? '1px solid rgba(34, 197, 94, 0.4)' : '1px solid rgba(249, 115, 22, 0.35)',
              borderRadius: '20px',
              padding: '18px 20px',
              boxShadow: '0 10px 28px rgba(0, 0, 0, 0.25)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{
                    width: '36px', height: '36px', borderRadius: '10px', flexShrink: 0,
                    background: pricing.isMinOrderMet ? 'rgba(34, 197, 94, 0.14)' : 'rgba(249, 115, 22, 0.14)',
                    border: pricing.isMinOrderMet ? '1px solid rgba(34, 197, 94, 0.35)' : '1px solid rgba(249, 115, 22, 0.35)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>
                    <Truck size={17} color={pricing.isMinOrderMet ? '#4ADE80' : '#FB923C'} />
                  </div>
                  <div>
                    <h3 style={{ fontFamily:"'Inter', sans-serif", fontSize: '14px', fontWeight: 700, color: '#FAFAFA', margin: 0 }}>
                      {pricing.isMinOrderMet
                        ? 'Minimum Order Reached (₹299)'
                        : `Add ₹${pricing.minOrderDeficit} more to unlock free checkout`}
                    </h3>
                    <p style={{ fontSize: '12px', color: pricing.isMinOrderMet ? '#86EFAC' : '#A1A1AA', margin: '2px 0 0', fontWeight: 500 }}>
                      {pricing.isMinOrderMet
                        ? 'Complimentary express shipping unlocked across India'
                        : 'Minimum cart value ₹299 · Free shipping across India'}
                    </p>
                  </div>
                </div>

                <span style={{
                  fontSize: '11.5px',
                  fontWeight: 700,
                  color: pricing.isMinOrderMet ? '#4ADE80' : '#FB923C',
                  background: '#18181B',
                  padding: '4px 10px',
                  borderRadius: '9999px',
                  border: pricing.isMinOrderMet ? '1px solid rgba(34, 197, 94, 0.35)' : '1px solid rgba(249, 115, 22, 0.35)'
                }}>
                  {pricing.progressPercent}% {pricing.isMinOrderMet ? 'Unlocked' : `(₹${pricing.rawSubtotal}/₹299)`}
                </span>
              </div>

              {/* Progress Bar */}
              <div style={{ width: '100%', height: '7px', background: '#18181B', borderRadius: '99px', overflow: 'hidden' }}>
                <div style={{
                  width: `${pricing.progressPercent}%`,
                  height: '100%',
                  background: pricing.isMinOrderMet
                    ? 'linear-gradient(90deg, #22C55E, #16A34A)'
                    : 'linear-gradient(90deg, #FB923C, #EA580C)',
                  borderRadius: '99px',
                  transition: 'width 0.4s ease'
                }} />
              </div>

              {/* 1-Tap Quick Add Upsell Carousel (when below ₹299 - Category Aware) */}
              {!pricing.isMinOrderMet && quickAddItems.length > 0 && (
                <div style={{ marginTop: '2px', paddingTop: '12px', borderTop: '1px dashed rgba(249, 115, 22, 0.25)' }}>
                  <span style={{ fontSize: '11.5px', fontWeight: 600, color: '#FB923C', display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '10px' }}>
                    <Sparkles size={13} color="#F97316" />
                    Quick Add {dominantCategory === 'tailoring' ? 'Tailoring Tools' : 'Items'} to Reach ₹299
                  </span>
                  <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '4px', scrollbarWidth: 'none' }}>
                    {quickAddItems.map(p => {
                      const pPrice = Number(p.price || 0);
                      return (
                        <div key={p.id} style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '9px',
                          background: '#18181B',
                          borderRadius: '12px',
                          padding: '7px 9px',
                          border: '1px solid #3F3F46',
                          flexShrink: 0,
                          maxWidth: '230px'
                        }}>
                          <img src={getProductImage(p)} alt="" style={{ width: '36px', height: '36px', borderRadius: '8px', objectFit: 'cover' }} />
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <p style={{ fontSize: '11.5px', fontWeight: 600, color: '#FAFAFA', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {p.name}
                            </p>
                            <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#FB923C' }}>₹{pPrice.toFixed(0)}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => addToCart(p, 1)}
                            style={{
                              background: 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)',
                              color: '#FFFFFF',
                              border: 'none',
                              borderRadius: '9999px',
                              padding: '5px 10px',
                              fontSize: '11px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            + Add
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {safeCart.map(item => {
              const itemPrice = Number(item?.price || 0);
              const itemOrigPrice = Number(item?.original_price || 0);
              const itemQty = Number(item?.quantity || 1);

              return (
                <div key={item.id || Math.random()} className="cart-item-row" style={{ background:'#27272A', borderRadius:'20px', padding:'16px', display:'flex', gap:'14px', boxShadow:'0 10px 28px rgba(0,0,0,0.24)', border:'1px solid #3F3F46', alignItems:'flex-start', position:'relative', boxSizing:'border-box', width:'100%' }}>
                  {/* Image */}
                  <div className="cart-item-img" style={{ width:'84px', height:'84px', borderRadius:'14px', overflow:'hidden', background:'#18181B', border:'1px solid #3F3F46', flexShrink:0 }}>
                    <img src={getProductImage(item)} alt={item.name || 'Item'}
                      style={{ width:'100%', height:'100%', objectFit:'cover' }} />
                  </div>

                  {/* Info */}
                  <div style={{ flex:1, minWidth:0, overflow:'hidden' }}>
                    <p style={{ fontWeight:600, fontSize:'14.5px', color:'#FAFAFA', marginBottom:'5px', overflow:'hidden', display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical', letterSpacing:'-0.01em', lineHeight:1.35 }}>{item.name}</p>
                    
                    {/* Variant Info Badge */}
                    {(item.size || item.color) && (
                      <div style={{ display:'flex', alignItems:'center', gap:'6px', marginBottom:'6px', flexWrap:'wrap' }}>
                        {item.size && (
                          <span style={{ fontSize:'11px', fontWeight:600, color:'#D4D4D8', background:'#18181B', border:'1px solid #3F3F46', padding:'2px 8px', borderRadius:'6px' }}>
                            Size: {item.size}
                          </span>
                        )}
                        {item.color && (
                          <span style={{ display:'inline-flex', alignItems:'center', gap:'5px', fontSize:'11px', fontWeight:600, color:'#D4D4D8', background:'#18181B', border:'1px solid #3F3F46', padding:'2px 8px', borderRadius:'6px' }}>
                            {item.color_value && (
                              <span style={{ width:'8px', height:'8px', borderRadius:'50%', background:item.color_value, border:'1px solid rgba(255,255,255,0.25)' }} />
                            )}
                            Color: {item.color}
                          </span>
                        )}
                      </div>
                    )}

                    {item.unit && !item.size && <p style={{ fontSize:'12px', color:'#A1A1AA', marginBottom:'8px', fontWeight:500 }}>{item.unit}</p>}
                    <div style={{ display:'flex', alignItems:'baseline', gap:'8px' }}>
                      <span style={{ fontWeight:700, fontSize:'18px', color:'#FAFAFA' }}>₹{itemPrice.toFixed(0)}</span>
                      {itemOrigPrice > itemPrice && (
                        <span style={{ fontSize:'13px', color:'#71717A', textDecoration:'line-through', fontWeight:400 }}>₹{itemOrigPrice.toFixed(0)}</span>
                      )}
                    </div>
                  </div>

                  {/* Controls */}
                  <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:'10px', flexShrink:0, minWidth:0 }}>
                    <button onClick={() => removeFromCart(item.id)}
                      title="Remove item"
                      style={{ padding:'7px', borderRadius:'9999px', background:'rgba(239, 68, 68, 0.14)', color:'#F87171', border:'1px solid rgba(239, 68, 68, 0.3)', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', transition:'all .2s' }}>
                      <Trash2 size={15} />
                    </button>

                    <div style={{ display:'flex', alignItems:'center', background:'#18181B', borderRadius:'9999px', border:'1px solid #3F3F46', padding:'3px 7px' }}>
                      <button onClick={() => updateCartQuantity(item.id, itemQty - 1)}
                        style={{ padding:'4px 7px', background:'none', border:'none', cursor:'pointer', color:'#FAFAFA', display:'flex', alignItems:'center' }}>
                        <Minus size={14} />
                      </button>
                      <span style={{ padding:'0 6px', fontWeight:700, fontSize:'14px', color:'#FAFAFA', minWidth:'24px', textAlign:'center' }}>{itemQty}</span>
                      <button onClick={() => updateCartQuantity(item.id, itemQty + 1)}
                        style={{ padding:'4px 7px', background:'none', border:'none', cursor:'pointer', color:'#FAFAFA', display:'flex', alignItems:'center' }}>
                        <Plus size={14} />
                      </button>
                    </div>

                    <span style={{ fontSize:'14px', fontWeight:700, color:'#FB923C' }}>
                      ₹{(itemPrice * itemQty).toFixed(0)}
                    </span>
                  </div>
                </div>
              );
            })}

            {/* ── FREQUENTLY BOUGHT TOGETHER ── */}
            {fbtCandidates.length > 0 && safeCart.length > 0 && (
              <div style={{ marginTop: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <h3 style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontSize: '20px', fontWeight: 700, color: '#FAFAFA', margin: 0, letterSpacing: '-0.02em' }}>
                    Frequently Bought Together
                  </h3>
                  <button
                    type="button"
                    onClick={() => setFbtExpanded(!fbtExpanded)}
                    style={{
                      width: '32px', height: '32px', borderRadius: '10px',
                      background: '#27272A', border: '1px solid #3F3F46',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      cursor: 'pointer', color: '#FAFAFA', transition: 'all .2s'
                    }}
                    title={fbtExpanded ? "Collapse" : "Expand"}
                  >
                    {fbtExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                </div>

                {fbtExpanded && (
                  <div style={{
                    background: '#27272A',
                    borderRadius: '20px',
                    border: '1px solid #3F3F46',
                    overflow: 'hidden',
                    boxShadow: '0 10px 28px rgba(0,0,0,0.24)'
                  }}>

                    {/* 1. Primary Product in Cart */}
                    {safeCart[0] && (
                      <div style={{
                        padding: '14px 16px',
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        gap: '12px', background: '#1F1F23', borderBottom: '1px solid #3F3F46'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: 1 }}>
                          <div style={{
                            width: '64px', height: '64px', borderRadius: '12px',
                            overflow: 'hidden', background: '#18181B', flexShrink: 0,
                            border: '1px solid #3F3F46'
                          }}>
                            <img
                              src={getProductImage(safeCart[0])}
                              alt={safeCart[0].name || 'Product'}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          </div>

                          <div style={{ minWidth: 0 }}>
                            <p style={{ fontSize: '12px', color: '#FB923C', fontWeight: 700, margin: '0 0 2px' }}>
                              Asmalabel · <span style={{ color: '#A1A1AA' }}>In your bag</span>
                            </p>
                            <p style={{
                              fontSize: '13.5px', fontWeight: 600, color: '#FAFAFA', margin: '0 0 4px',
                              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'
                            }}>
                              {safeCart[0].name}
                            </p>
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                              {safeCart[0].original_price > safeCart[0].price && (
                                <span style={{ fontSize: '12px', fontWeight: 600, color: '#4ADE80' }}>
                                  ↓ {Math.round(((safeCart[0].original_price - safeCart[0].price) / safeCart[0].original_price) * 100)}%
                                </span>
                              )}
                              {safeCart[0].original_price > safeCart[0].price && (
                                <span style={{ fontSize: '12px', color: '#71717A', textDecoration: 'line-through' }}>
                                  ₹{Number(safeCart[0].original_price).toFixed(0)}
                                </span>
                              )}
                              <span style={{ fontSize: '14.5px', fontWeight: 700, color: '#FAFAFA' }}>
                                ₹{Number(safeCart[0].price).toFixed(0)}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Locked In-Cart Checkbox */}
                        <div style={{
                          width: '22px', height: '22px', borderRadius: '6px',
                          background: '#F97316', display: 'flex', alignItems: 'center', justifyContent: 'center',
                          color: '#FFFFFF', flexShrink: 0
                        }}>
                          <Check size={14} strokeWidth={3} />
                        </div>
                      </div>
                    )}

                    {/* 2. Frequently Bought Bundle Candidates */}
                    {fbtCandidates.map((p, idx) => {
                      const pPrice = Number(p.price || 0);
                      const pOrig = Number(p.original_price || 0);
                      const pDisc = pOrig > pPrice ? Math.round(((pOrig - pPrice) / pOrig) * 100) : null;
                      const isChecked = !!selectedFBT[p.id];

                      return (
                        <div
                          key={p.id}
                          onClick={() => toggleFBT(p.id)}
                          style={{
                            padding: '14px 16px',
                            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                            gap: '12px', cursor: 'pointer',
                            borderBottom: idx < fbtCandidates.length - 1 ? '1px solid #3F3F46' : 'none',
                            background: isChecked ? '#27272A' : '#202024',
                            transition: 'background .15s'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: 1 }}>
                            <div style={{
                              width: '64px', height: '64px', borderRadius: '12px',
                              overflow: 'hidden', background: '#18181B', flexShrink: 0,
                              border: '1px solid #3F3F46'
                            }}>
                              <img
                                src={getProductImage(p)}
                                alt={p.name}
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              />
                            </div>

                            <div style={{ minWidth: 0 }}>
                              <p style={{ fontSize: '12px', color: '#A1A1AA', fontWeight: 600, margin: '0 0 2px' }}>
                                {p.category === 'tailoring' ? 'Tailoring Supplies' : 'Asmalabel Special'}
                              </p>
                              <p style={{
                                fontSize: '13.5px', fontWeight: 700, color: '#FAFAFA', margin: '0 0 4px',
                                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'
                              }}>
                                {p.name}
                              </p>
                              <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                                {pDisc && (
                                  <span style={{ fontSize: '12px', fontWeight: 700, color: '#4ADE80' }}>
                                    ↓ {pDisc}%
                                  </span>
                                )}
                                {pOrig > pPrice && (
                                  <span style={{ fontSize: '12px', color: '#71717A', textDecoration: 'line-through' }}>
                                    ₹{pOrig.toFixed(0)}
                                  </span>
                                )}
                                <span style={{ fontSize: '14.5px', fontWeight: 800, color: '#FAFAFA' }}>
                                  ₹{pPrice.toFixed(0)}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Interactive Checkbox */}
                          <div style={{
                            width: '22px', height: '22px', borderRadius: '6px',
                            border: isChecked ? '2px solid #F97316' : '2px solid #52525B',
                            background: isChecked ? '#F97316' : '#18181B',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            color: '#FFFFFF', flexShrink: 0, transition: 'all .15s'
                          }}>
                            {isChecked && <Check size={14} strokeWidth={3} />}
                          </div>
                        </div>
                      );
                    })}

                    {/* 3. Bottom Action Button */}
                    <div style={{ padding: '12px 16px', background: '#1F1F23', borderTop: '1px solid #3F3F46' }}>
                      {fbtAddedMsg ? (
                        <div style={{
                          width: '100%', padding: '12px', borderRadius: '9999px',
                          background: 'rgba(34, 197, 94, 0.14)', color: '#4ADE80', fontWeight: 700,
                          fontSize: '13.5px', textAlign: 'center', border: '1px solid rgba(34, 197, 94, 0.35)'
                        }}>
                          ✓ Added to Cart Successfully
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={handleAddFbtToCart}
                          disabled={selectedFbtCount === 0}
                          style={{
                            width: '100%', padding: '12px', borderRadius: '9999px',
                            background: selectedFbtCount > 0 ? 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)' : '#27272A',
                            color: selectedFbtCount > 0 ? '#FFFFFF' : '#71717A',
                            fontWeight: 700, fontSize: '13.5px',
                            border: selectedFbtCount > 0 ? 'none' : '1px solid #3F3F46',
                            cursor: selectedFbtCount > 0 ? 'pointer' : 'not-allowed',
                            transition: 'all .15s',
                            boxShadow: selectedFbtCount > 0 ? '0 8px 20px rgba(249,115,22,0.28)' : 'none'
                          }}
                        >
                          Add {selectedFbtCount} {selectedFbtCount === 1 ? 'item' : 'items'} to cart
                        </button>
                      )}
                    </div>

                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Column: Order Summary Dark Card */}
          <div style={{ display:'flex', flexDirection:'column', gap:'16px' }}>

            <div className="cart-summary-card" style={{ background:'#27272A', borderRadius:'24px', padding:'26px', boxShadow:'0 20px 44px rgba(0,0,0,0.3)', border:'1px solid #3F3F46', height:'fit-content' }}>
              <h2 style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontWeight:700, fontSize:'22px', color:'#FAFAFA', marginBottom:'20px', letterSpacing:'-0.02em' }}>Order Summary</h2>

              {pricing.totalSavings > 0 && (
                <div style={{ display:'flex', alignItems:'center', gap:'8px', background:'rgba(34, 197, 94, 0.12)', border:'1px solid rgba(34, 197, 94, 0.3)', borderRadius:'9999px', padding:'10px 16px', marginBottom:'20px' }}>
                  <Tag size={15} color="#4ADE80" />
                  <span style={{ fontSize:'13px', fontWeight:600, color:'#86EFAC' }}>You save ₹{pricing.totalSavings.toFixed(0)} on this order</span>
                </div>
              )}

              <div style={{ display:'flex', flexDirection:'column', gap:'14px', marginBottom:'24px' }}>
                {[
                  ['Product Subtotal', `₹${pricing.rawSubtotal.toFixed(0)}`],
                  ['Delivery Across India', 'FREE (₹0)', '#4ADE80'],
                  ...(pricing.totalSavings > 0 ? [['Discount Savings', `-₹${pricing.totalSavings.toFixed(0)}`, '#4ADE80']] : []),
                ].map(([label, value, color]) => (
                  <div key={label} style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                    <span style={{ fontSize:'14px', color:'#A1A1AA', fontWeight:500 }}>{label}</span>
                    <span style={{ fontSize:'14px', fontWeight:600, color: color || '#FAFAFA' }}>{value}</span>
                  </div>
                ))}
                <div style={{ borderTop:'1px solid #3F3F46', paddingTop:'14px', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                  <span style={{ fontWeight:700, fontSize:'16px', color:'#FAFAFA' }}>Total Payable</span>
                  <span style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontWeight:700, fontSize:'26px', color:'#FB923C', letterSpacing:'-0.02em' }}>₹{pricing.finalPayable.toFixed(0)}</span>
                </div>
              </div>

              {/* Checkout Button */}
              <button
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  borderRadius: '9999px',
                  height: '52px',
                  background: pricing.isMinOrderMet
                    ? 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)'
                    : 'rgba(249, 115, 22, 0.14)',
                  color: pricing.isMinOrderMet ? '#FFFFFF' : '#FB923C',
                  border: pricing.isMinOrderMet
                    ? 'none'
                    : '1px solid rgba(249, 115, 22, 0.35)',
                  cursor: 'pointer',
                  boxShadow: pricing.isMinOrderMet ? '0 10px 24px rgba(249,115,22,0.3)' : 'none',
                  fontSize: '14.5px',
                  fontWeight: 700,
                  transition: 'all .2s'
                }}
                onClick={handleCheckout}
              >
                {pricing.isMinOrderMet ? (
                  <>Proceed to Checkout <ArrowRight size={17} /></>
                ) : (
                  <>Add ₹{pricing.minOrderDeficit} More to Checkout</>
                )}
              </button>

              <button onClick={() => navigate('/')}
                style={{ width:'100%', marginTop:'12px', padding:'13px', borderRadius:'9999px', border:'1px solid #3F3F46', background:'#18181B', fontWeight:600, fontSize:'14px', color:'#D4D4D8', cursor:'pointer' }}>
                Continue Shopping
              </button>

              <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:'6px', marginTop:'20px', fontSize:'12px', color:'#A1A1AA', fontWeight:500 }}>
                <ShieldCheck size={16} color="#4ADE80" /> Guaranteed 100% Encrypted Payment
              </div>
            </div>

          </div>
        </div>

        {/* ── YOU MAY ALSO LIKE SCROLLER (In Cart Tab) ── */}
        {recommended.length > 0 && (
          <div className="pd-scroller-section" style={{ marginTop: '40px' }}>
            <div className="pd-scroller-header">
              <div>
                <span className="pd-scroller-kicker" style={{ color:'#FB923C' }}>Frequently Explored</span>
                <h2 className="pd-scroller-title" style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontWeight:700, color:'#FAFAFA', letterSpacing:'-0.02em' }}>You may also like</h2>
              </div>
              <button onClick={() => navigate('/')} className="pd-scroller-arrow-btn" title="View All" style={{ background:'#27272A', borderColor:'#3F3F46', color:'#FAFAFA' }}>
                <ArrowRight size={16} />
              </button>
            </div>

            <div className="pd-horizontal-card-strip sh-scroll-hide">
              {recommended.map(p => {
                const pPrice = Number(p.price || 0);
                const pOrig = Number(p.original_price || 0);
                const pDisc = pOrig > pPrice ? Math.round(((pOrig - pPrice) / pOrig) * 100) : null;
                const pInWish = isInWishlist(p.id);

                return (
                  <div key={p.id} className="pd-swipe-product-card" onClick={() => navigate(`/product/${p.id}`)}>
                    <div className="pd-swipe-img-box">
                      <span className="pd-swipe-rating-tag">4.3 ★</span>
                      <img src={getProductImage(p)} alt={p.name} />

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          pInWish ? removeFromWishlist(p.id) : addToWishlist(p);
                        }}
                        className="pd-swipe-wish-btn"
                        title={pInWish ? "Remove from Wishlist" : "Add to Wishlist"}
                      >
                        <Heart size={12} fill={pInWish ? '#EF4444' : 'none'} color={pInWish ? '#EF4444' : '#475569'} />
                      </button>
                    </div>

                    <div className="pd-swipe-body">
                      <p className="pd-swipe-title">{p.name}</p>
                      
                      {pDisc && (
                        <span className="pd-swipe-disc-text">{pDisc}% OFF</span>
                      )}

                      <div className="pd-swipe-price-row">
                        {pOrig > pPrice && (
                          <span className="pd-swipe-old-price">₹{pOrig.toFixed(0)}</span>
                        )}
                        <span className="pd-swipe-price">₹{pPrice.toFixed(0)}</span>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          addToCart(p, 1);
                        }}
                        className="pd-swipe-add-btn"
                      >
                        <ShoppingCart size={12} /> Add to Cart
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── Why is Cash on Delivery (COD) Not Available? ── */}
        <div style={{
          marginTop: '36px',
          background: 'linear-gradient(135deg, #27272A 0%, #1C1C20 100%)',
          borderRadius: '24px',
          border: '1px solid rgba(249, 115, 22, 0.35)',
          padding: '28px 24px',
          boxShadow: '0 10px 28px rgba(0, 0, 0, 0.3)',
          position: 'relative',
          width: '100%',
          boxSizing: 'border-box'
        }}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'14px' }}>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: '6px',
              padding: '5px 14px', borderRadius: '99px',
              background: 'rgba(249, 115, 22, 0.14)', border: '1px solid rgba(249, 115, 22, 0.35)',
              color: '#FB923C', fontSize: '11px', fontWeight: 800,
              textTransform: 'uppercase', letterSpacing: '0.8px'
            }}>
              <Sparkles size={13} color="#FB923C" />
              <span>COMING SOON</span>
            </div>
            <span style={{ fontSize: '12px', fontWeight: 800, color: '#FB923C' }}>
              COD Policy Notice
            </span>
          </div>

          <h2 style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontSize: '21px', fontWeight: 700, color: '#FAFAFA', margin: '0 0 10px', letterSpacing: '-0.02em', lineHeight: 1.3, textAlign: 'left' }}>
            Why is Cash on Delivery (COD) Not Available?
          </h2>

          <p style={{ fontSize: '13.5px', color: '#D4D4D8', lineHeight: 1.75, margin: 0, fontWeight: 400, textAlign: 'left' }}>
            To ensure <strong style={{ color: '#FAFAFA', fontWeight: 600 }}>100% genuine products</strong>, fast 24–hour dispatch without delivery delays, and prevent fraudulent returns on custom tailoring tools, we currently accept secure instant UPI/Online payments only. Cash on Delivery verification support is coming soon!
          </p>
        </div>

      </div>

      {/* ── MINIMUM ORDER VALUE MODAL & BOTTOM SHEET (For Both Mobile & PC) ── */}
      {showMinOrderModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(9, 9, 11, 0.78)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          zIndex: 1200,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          padding: '0'
        }}
        onClick={e => { if (e.target === e.currentTarget) setShowMinOrderModal(false); }}>
          <div className="cart-mov-modal-box" style={{
            background: '#27272A',
            borderRadius: '24px 24px 0 0',
            border: '1px solid #3F3F46',
            width: '100%',
            maxWidth: '520px',
            maxHeight: '88vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 -20px 48px rgba(0, 0, 0, 0.48)',
            overflow: 'hidden'
          }}>
            {/* Header */}
            <div style={{ padding: '18px 20px 14px', borderBottom: '1px solid #3F3F46', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#1F1F23' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(249,115,22,0.14)', border: '1px solid rgba(249,115,22,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Truck size={17} color={pricing.isMinOrderMet ? '#4ADE80' : '#FB923C'} />
                </div>
                <div>
                  <h3 style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontSize: '16.5px', fontWeight: 700, color: '#FAFAFA', margin: 0 }}>
                    {pricing.isMinOrderMet
                      ? 'Minimum Order Reached (₹299)'
                      : `Add ₹${pricing.minOrderDeficit} more to checkout`}
                  </h3>
                  <p style={{ fontSize: '12px', color: '#A1A1AA', margin: '2px 0 0', fontWeight: 500 }}>
                    {pricing.isMinOrderMet
                      ? 'Free shipping unlocked across India'
                      : `Minimum order value: ₹299 · Free shipping across India`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowMinOrderModal(false)}
                style={{
                  background: '#27272A', border: '1px solid #3F3F46', borderRadius: '50%',
                  width: '32px', height: '32px', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', cursor: 'pointer', color: '#FAFAFA',
                  fontWeight: 700, fontSize: '14px'
                }}
              >
                ✕
              </button>
            </div>

            {/* Progress Bar inside Modal */}
            <div style={{ padding: '12px 20px', background: '#27272A', borderBottom: '1px solid #3F3F46' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                <span style={{ color: '#A1A1AA' }}>Cart Total: <strong style={{ color: '#FAFAFA' }}>₹{pricing.rawSubtotal.toFixed(0)}</strong></span>
                <span style={{ color: pricing.isMinOrderMet ? '#4ADE80' : '#FB923C' }}>
                  {pricing.isMinOrderMet ? 'Unlocked' : `Target: ₹299 (${pricing.progressPercent}%)`}
                </span>
              </div>
              <div style={{ width: '100%', height: '7px', background: '#18181B', borderRadius: '99px', overflow: 'hidden' }}>
                <div style={{
                  width: `${pricing.progressPercent}%`,
                  height: '100%',
                  background: pricing.isMinOrderMet
                    ? 'linear-gradient(90deg, #22C55E, #16A34A)'
                    : 'linear-gradient(90deg, #FB923C, #EA580C)',
                  borderRadius: '99px',
                  transition: 'width 0.3s ease'
                }} />
              </div>
            </div>

            {/* Recommended Products Body (Strictly Category-Aware) */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '10px', background: '#18181B' }}>
              <p style={{ fontSize: '11.5px', fontWeight: 700, color: '#FB923C', margin: '0 0 4px', textTransform: 'uppercase', letterSpacing: '.5px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <Sparkles size={13} color="#F97316" /> Quick Add {dominantCategory === 'tailoring' ? 'Tailoring Tools' : 'Items'} to Reach ₹299
              </p>

              {quickAddItems.map(p => {
                const pPrice = Number(p.price || 0);
                const pOrig = Number(p.original_price || 0);
                return (
                  <div key={p.id} style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    padding: '10px 12px',
                    background: '#27272A',
                    borderRadius: '14px',
                    border: '1px solid #3F3F46'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                      <img src={getProductImage(p)} alt="" style={{ width: '42px', height: '42px', borderRadius: '8px', objectFit: 'cover', background: '#18181B', flexShrink: 0 }} />
                      <div style={{ minWidth: 0 }}>
                        <p style={{ fontSize: '12.5px', fontWeight: 700, color: '#FAFAFA', margin: '0 0 2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {p.name}
                        </p>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                          <span style={{ fontSize: '13px', fontWeight: 800, color: '#FB923C' }}>₹{pPrice.toFixed(0)}</span>
                          {pOrig > pPrice && (
                            <span style={{ fontSize: '11px', color: '#71717A', textDecoration: 'line-through' }}>₹{pOrig.toFixed(0)}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => addToCart(p, 1)}
                      style={{
                        padding: '7px 14px',
                        borderRadius: '9999px',
                        background: 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)',
                        color: '#FFFFFF',
                        border: 'none',
                        fontSize: '12px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      + Add
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Modal Actions */}
            <div style={{ padding: '14px 20px', borderTop: '1px solid #3F3F46', background: '#1F1F23', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {pricing.isMinOrderMet ? (
                <button
                  type="button"
                  onClick={() => {
                    setShowMinOrderModal(false);
                    if (!user) navigate('/login?redirect=/checkout');
                    else navigate('/checkout');
                  }}
                  style={{
                    width: '100%',
                    padding: '14px',
                    borderRadius: '9999px',
                    background: 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)',
                    color: '#FFFFFF',
                    border: 'none',
                    fontWeight: 800,
                    fontSize: '15px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    boxShadow: '0 6px 18px rgba(249, 115, 22, 0.32)'
                  }}
                >
                  Proceed to Checkout (₹{pricing.finalPayable.toFixed(0)}) →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setShowMinOrderModal(false);
                    navigate('/');
                  }}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '9999px',
                    background: '#27272A',
                    border: '1px solid #3F3F46',
                    color: '#FAFAFA',
                    fontWeight: 700,
                    fontSize: '13px',
                    cursor: 'pointer'
                  }}
                >
                  Explore More {dominantCategory === 'tailoring' ? 'Tailoring Tools' : 'Collection'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <style>{`
        .cart-dark-theme .pd-swipe-product-card {
          background: #27272A !important;
          border-color: #3F3F46 !important;
        }
        .cart-dark-theme .pd-swipe-img-box {
          background: #18181B !important;
        }
        .cart-dark-theme .pd-swipe-title,
        .cart-dark-theme .pd-swipe-price {
          color: #FAFAFA !important;
        }
        .cart-dark-theme .pd-swipe-disc-text {
          color: #FB923C !important;
        }
        .cart-dark-theme .pd-swipe-wish-btn {
          background: rgba(24, 24, 27, 0.85) !important;
          border-color: #3F3F46 !important;
        }
        .cart-dark-theme .pd-swipe-add-btn {
          background: linear-gradient(135deg, #F97316 0%, #EA580C 100%) !important;
          color: #FFFFFF !important;
          border: none !important;
        }
        @media(min-width:768px) {
          #cart-layout {
            grid-template-columns: minmax(0,1.6fr) 380px !important;
          }
          .cart-mov-modal-box {
            border-radius: 24px !important;
            margin: auto !important;
          }
        }
        @media(max-width:640px) {
          .cart-item-row {
            border-radius: 16px !important;
            padding: 12px !important;
            gap: 10px !important;
          }
          .cart-item-img {
            width: 68px !important;
            height: 68px !important;
            border-radius: 12px !important;
            flex-shrink: 0 !important;
          }
          .cart-summary-card {
            padding: 16px !important;
            border-radius: 20px !important;
          }
        }
        @media(max-width:360px) {
          .cart-item-img {
            width: 56px !important;
            height: 56px !important;
          }
        }
      `}</style>
    </div>
  );
}
