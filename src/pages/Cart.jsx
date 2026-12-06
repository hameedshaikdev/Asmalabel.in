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
      <div style={{ background:'linear-gradient(180deg, #F8FAFC 0%, #F1F5F9 100%)', minHeight:'100vh', padding:'28px 0 72px', fontFamily:"'Inter', 'Plus Jakarta Sans', sans-serif" }}>
        <SEO title="Shopping Cart | Asmalabel" robots="noindex, nofollow" canonical="https://asmalabel.in/cart" />
        <div className="sh-container">

          {/* Empty Cart Banner */}
          <div style={{ background:'linear-gradient(180deg, #FFFFFF 0%, #FDF9F2 100%)', borderRadius:'24px', padding:'40px 24px', textAlign:'center', border:'1.5px solid #E5D6BE', boxShadow:'0 16px 38px -10px rgba(154, 107, 50, 0.09)', marginBottom:'32px' }}>
            <div style={{ width:'84px', height:'84px', borderRadius:'50%', background:'#FAF3E6', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 14px', border:'1px solid #E5D5BA', boxShadow:'0 6px 16px rgba(154, 107, 50, 0.08)' }}>
              <ShoppingCart size={36} color="#9A6B32" strokeWidth={1.65} />
            </div>
            <span style={{
              display:'inline-block', marginBottom:'10px',
              fontSize:'10.5px', fontWeight:700, textTransform:'uppercase', letterSpacing:'1.6px',
              color:'#8A5C24', background:'#FAF3E6', border:'1px solid #E5D5BA',
              padding:'4px 12px', borderRadius:'9999px'
            }}>
              Shopping Bag
            </span>
            <h2 style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontSize:'26px', fontWeight:700, color:'#1E293B', marginBottom:'8px', letterSpacing:'-0.02em' }}>Your cart is empty!</h2>
            <p style={{ color:'#475569', marginBottom:'22px', fontSize:'14px', fontWeight:400 }}>Explore our curated tailoring tools and women's fashion to get started.</p>
            <button onClick={() => navigate('/')} style={{
              margin:'0 auto', display:'inline-flex', alignItems:'center', gap:'8px',
              padding:'13px 30px', borderRadius:'9999px',
              background:'linear-gradient(135deg, #243447 0%, #16202C 100%)', color:'#FAF7F2',
              border:'1px solid rgba(184, 131, 70, 0.45)', fontSize:'14px', fontWeight:600,
              boxShadow:'0 10px 24px rgba(15, 23, 42, 0.16)', cursor:'pointer'
            }}>
              Explore Collection <ArrowRight size={16} />
            </button>
          </div>

          {/* ── SCROLLER 1: SUGGESTED FOR YOU ── */}
          {suggestedProducts.length > 0 && (
            <div style={{ marginBottom:'32px' }}>
              <div style={{ marginBottom:'14px' }}>
                <h3 style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontSize:'20px', fontWeight:700, color:'#1E293B', margin:'0 0 2px', letterSpacing:'-0.01em' }}>
                  Suggested for You
                </h3>
                <p style={{ fontSize:'12.5px', color:'#64748B', margin:0, fontWeight:500 }}>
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
                      background:'#FFFDF9', borderRadius:'14px', border:'1px solid #E5D6BE',
                      padding:'10px', display:'flex', flexDirection:'column', boxShadow:'0 4px 14px rgba(154,107,50,0.06)',
                      boxSizing:'border-box'
                    }}>
                      <div style={{ width:'100%', aspectRatio:'1', borderRadius:'10px', overflow:'hidden', background:'#FAF6EE', border:'1px solid #EFE6D8', marginBottom:'8px', position:'relative' }}>
                        <img src={getProductImage(p)} alt={p.name} style={{ width:'100%', height:'100%', objectFit:'cover' }} />
                        {p.category && (
                          <span style={{ position:'absolute', top:'6px', left:'6px', background:'rgba(255, 253, 249, 0.94)', color:'#8A5C24', border:'1px solid #DFCEB4', fontSize:'8.5px', fontWeight:800, padding:'2px 6px', borderRadius:'4px', textTransform:'uppercase', letterSpacing:'.4px', backdropFilter:'blur(4px)' }}>
                            {p.category === 'tailoring' ? 'TAILORING' : 'POPULAR'}
                          </span>
                        )}
                      </div>
                      <p style={{ fontSize:'12.5px', fontWeight:700, color:'#1E293B', margin:'0 0 6px', overflow:'hidden', display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical', lineHeight:1.3, minHeight:'32px' }}>
                        {p.name}
                      </p>
                      <div style={{ display:'flex', alignItems:'baseline', gap:'6px', marginBottom:'4px' }}>
                        <span style={{ fontSize:'14px', fontWeight:800, color:'#0F172A' }}>₹{pPrice.toFixed(0)}</span>
                        {pOrig > pPrice && (
                          <span style={{ fontSize:'11.5px', color:'#94A3B8', textDecoration:'line-through', fontWeight:500 }}>₹{pOrig.toFixed(0)}</span>
                        )}
                      </div>
                      <div style={{ display:'flex', alignItems:'center', gap:'6px', marginBottom:'10px' }}>
                        <span style={{ fontSize:'11px', fontWeight:800, color:'#16A34A' }}>{pDisc}% off</span>
                        <span style={{ display:'inline-flex', alignItems:'center', gap:'2px', fontSize:'9.5px', fontWeight:700, color:'#8A5C24', background:'#FAF5EC', padding:'1px 5px', borderRadius:'4px', border:'1px solid #E8DCCB' }}>
                          <BadgeCheck size={10} color="#9A6B32" /> Assured
                        </span>
                      </div>
                      <button
                        onClick={() => addToCart(p, 1)}
                        style={{
                          marginTop:'auto', width:'100%', padding:'8px 0', borderRadius:'8px',
                          background:'linear-gradient(135deg, #243447 0%, #16202C 100%)',
                          border:'1px solid rgba(184, 131, 70, 0.4)', color:'#FAF7F2',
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

          {/* ── SCROLLER 2: RECENTLY VIEWED (Matching Image 4) ── */}
          {recentlyViewedProducts.length > 0 && (
            <div style={{ marginBottom:'32px' }}>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'14px' }}>
                <h3 style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontSize:'20px', fontWeight:700, color:'#1E293B', margin:0, letterSpacing:'-0.01em' }}>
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
                      background:'#FFFDF9', borderRadius:'14px', border:'1px solid #E5D6BE',
                      padding:'10px', display:'flex', flexDirection:'column', boxShadow:'0 4px 14px rgba(154,107,50,0.06)',
                      boxSizing:'border-box'
                    }}>
                      {/* Image Box with Subtle Badge */}
                      <div style={{ width:'100%', aspectRatio:'1', borderRadius:'10px', overflow:'hidden', background:'#FAF6EE', border:'1px solid #EFE6D8', position:'relative', marginBottom:'8px' }}>
                        <img src={getProductImage(p)} alt={p.name} style={{ width:'100%', height:'100%', objectFit:'cover' }} />
                        {p.category && (
                          <span style={{ position:'absolute', top:'6px', left:'6px', background:'rgba(255, 253, 249, 0.94)', color:'#8A5C24', border:'1px solid #DFCEB4', fontSize:'8.5px', fontWeight:800, padding:'2px 6px', borderRadius:'4px', textTransform:'uppercase', letterSpacing:'.4px', backdropFilter:'blur(4px)' }}>
                            {p.category === 'tailoring' ? 'NEW ARRIVAL' : 'FEATURED'}
                          </span>
                        )}
                      </div>

                      {/* Title */}
                      <p style={{ fontSize:'12.5px', fontWeight:700, color:'#1E293B', margin:'0 0 6px', overflow:'hidden', display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical', lineHeight:1.3, minHeight:'32px' }}>
                        {p.name}
                      </p>

                      {/* Price & Discount Tag */}
                      <div style={{ display:'flex', alignItems:'baseline', gap:'6px', flexWrap:'wrap', marginBottom:'4px' }}>
                        <span style={{ fontSize:'14px', fontWeight:800, color:'#0F172A' }}>₹{pPrice.toFixed(0)}</span>
                        {pOrig > pPrice && (
                          <span style={{ fontSize:'11.5px', color:'#94A3B8', textDecoration:'line-through', fontWeight:500 }}>₹{pOrig.toFixed(0)}</span>
                        )}
                      </div>

                      {/* Green Tag & Verified Assured Badge */}
                      <div style={{ display:'flex', alignItems:'center', gap:'6px', marginBottom:'10px' }}>
                        <span style={{ fontSize:'11px', fontWeight:800, color:'#16A34A' }}>{pDisc}% off</span>
                        <span style={{ display:'inline-flex', alignItems:'center', gap:'2px', fontSize:'9.5px', fontWeight:700, color:'#8A5C24', background:'#FAF5EC', padding:'1px 5px', borderRadius:'4px', border:'1px solid #E8DCCB' }}>
                          <BadgeCheck size={10} color="#9A6B32" /> Assured
                        </span>
                      </div>

                      {/* Add to Cart Button (Theme matched) */}
                      <button
                        onClick={() => addToCart(p, 1)}
                        style={{
                          marginTop:'auto', width:'100%', padding:'8px 0', borderRadius:'8px',
                          background:'linear-gradient(135deg, #243447 0%, #16202C 100%)',
                          border:'1px solid rgba(184, 131, 70, 0.4)', color:'#FAF7F2',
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

          {/* ── Why is Cash on Delivery (COD) Not Available? (Matching Image 1) ── */}
          <div style={{
            marginTop: '24px',
            background: 'linear-gradient(135deg, #FFFDF9 0%, #FAF5EC 100%)',
            borderRadius: '24px',
            border: '1px solid #E8DCCB',
            padding: '28px 24px',
            boxShadow: '0 8px 24px rgba(15, 23, 42, 0.05)',
            position: 'relative',
            width: '100%',
            boxSizing: 'border-box'
          }}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'14px' }}>
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: '6px',
                padding: '5px 14px', borderRadius: '99px',
                background: '#FFFFFF', border: '1px solid #E5D6BE',
                color: '#8A5C24', fontSize: '11px', fontWeight: 800,
                textTransform: 'uppercase', letterSpacing: '0.8px'
              }}>
                <Sparkles size={13} color="#9A6B32" />
                <span>COMING SOON</span>
              </div>
              <span style={{ fontSize: '12px', fontWeight: 800, color: '#8A5C24' }}>
                COD Policy Notice
              </span>
            </div>

            <h2 style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontSize: '21px', fontWeight: 700, color: '#1E293B', margin: '0 0 10px', letterSpacing: '-0.02em', lineHeight: 1.3, textAlign: 'left' }}>
              Why is Cash on Delivery (COD) Not Available?
            </h2>

            <p style={{ fontSize: '13.5px', color: '#475569', lineHeight: 1.75, margin: 0, fontWeight: 400, textAlign: 'left' }}>
              To ensure <strong style={{ color: '#1E293B', fontWeight: 600 }}>100% genuine products</strong>, fast 24–hour dispatch without delivery delays, and prevent fraudulent returns on custom tailoring tools, we currently accept secure instant UPI/Online payments only. Cash on Delivery verification support is coming soon!
            </p>
          </div>

        </div>
      </div>
    );
  }

  return (
    <div style={{ background:'linear-gradient(180deg, #F8FAFC 0%, #F1F5F9 100%)', minHeight:'100vh', padding:'32px 0 72px', fontFamily:"'Inter', 'Plus Jakarta Sans', sans-serif" }}>
      <SEO title="Shopping Cart | Asmalabel" robots="noindex, nofollow" canonical="https://asmalabel.in/cart" />
      <div className="sh-container">

        {/* Header */}
        <div style={{ marginBottom:'28px' }}>
          <span style={{ fontSize:'11px', fontWeight:700, textTransform:'uppercase', letterSpacing:'1.8px', color:'#8A5C24', background:'#FAF5EC', border:'1px solid #E8DCCB', padding:'5px 13px', borderRadius:'9999px', display:'inline-block' }}>
            Shopping Bag
          </span>
          <h1 style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontSize:'clamp(28px, 3.2vw, 36px)', fontWeight:700, color:'#0F172A', letterSpacing:'-0.02em', lineHeight:1.15, marginTop:'10px', marginBottom:0 }}>
            Review Your Order
          </h1>
          <p style={{ color:'#64748B', marginTop:'4px', fontSize:'14px', fontWeight:500 }}>{safeCart.length} item{safeCart.length !== 1 ? 's' : ''} in your cart</p>
        </div>

        {/* Two Column Layout: Cart Items & Order Summary */}
        <div style={{ display:'grid', gap:'28px', gridTemplateColumns: 'minmax(0,1fr)' }} id="cart-layout">

          {/* Left Column: Cart Items */}
          <div style={{ display:'flex', flexDirection:'column', gap:'16px' }}>

            {/* ── MINIMUM ORDER & FREE SHIPPING PROGRESS BAR BANNER ── */}
            <div style={{
              background: pricing.isMinOrderMet
                ? 'linear-gradient(135deg, #F0FDF4 0%, #ECFDF5 100%)'
                : 'linear-gradient(135deg, #FFFDF9 0%, #FAF3E6 100%)',
              border: pricing.isMinOrderMet ? '1px solid #BBF7D0' : '1px solid #E8DCCB',
              borderRadius: '20px',
              padding: '18px 20px',
              boxShadow: '0 6px 20px -4px rgba(15, 23, 42, 0.05)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{
                    width: '36px', height: '36px', borderRadius: '10px', flexShrink: 0,
                    background: pricing.isMinOrderMet ? '#DCFCE7' : '#FFFDF9',
                    border: pricing.isMinOrderMet ? '1px solid #86EFAC' : '1px solid #D6BE99',
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>
                    <Truck size={17} color={pricing.isMinOrderMet ? '#15803D' : '#8A5C24'} />
                  </div>
                  <div>
                    <h3 style={{ fontFamily:"'Inter', sans-serif", fontSize: '14px', fontWeight: 700, color: pricing.isMinOrderMet ? '#15803D' : '#1E293B', margin: 0 }}>
                      {pricing.isMinOrderMet
                        ? 'Minimum Order Reached (₹299)'
                        : `Add ₹${pricing.minOrderDeficit} more to unlock free checkout`}
                    </h3>
                    <p style={{ fontSize: '12px', color: pricing.isMinOrderMet ? '#166534' : '#6A5337', margin: '2px 0 0', fontWeight: 500 }}>
                      {pricing.isMinOrderMet
                        ? 'Complimentary express shipping unlocked across India'
                        : 'Minimum cart value ₹299 · Free shipping across India'}
                    </p>
                  </div>
                </div>

                <span style={{
                  fontSize: '11.5px',
                  fontWeight: 700,
                  color: pricing.isMinOrderMet ? '#15803D' : '#8A5C24',
                  background: '#FFFDF9',
                  padding: '4px 10px',
                  borderRadius: '9999px',
                  border: pricing.isMinOrderMet ? '1px solid #86EFAC' : '1px solid #D6BE99'
                }}>
                  {pricing.progressPercent}% {pricing.isMinOrderMet ? 'Unlocked' : `(₹${pricing.rawSubtotal}/₹299)`}
                </span>
              </div>

              {/* Progress Bar */}
              <div style={{ width: '100%', height: '7px', background: 'rgba(138, 92, 36, 0.14)', borderRadius: '99px', overflow: 'hidden' }}>
                <div style={{
                  width: `${pricing.progressPercent}%`,
                  height: '100%',
                  background: pricing.isMinOrderMet
                    ? 'linear-gradient(90deg, #10B981, #059669)'
                    : 'linear-gradient(90deg, #B88346, #8A5C24)',
                  borderRadius: '99px',
                  transition: 'width 0.4s ease'
                }} />
              </div>

              {/* 1-Tap Quick Add Upsell Carousel (when below ₹299 - Category Aware) */}
              {!pricing.isMinOrderMet && quickAddItems.length > 0 && (
                <div style={{ marginTop: '2px', paddingTop: '12px', borderTop: '1px dashed rgba(138, 92, 36, 0.25)' }}>
                  <span style={{ fontSize: '11.5px', fontWeight: 600, color: '#6A5337', display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '10px' }}>
                    <Sparkles size={13} color="#8A5C24" />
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
                          background: '#FFFDF9',
                          borderRadius: '12px',
                          padding: '7px 9px',
                          border: '1px solid #DCCBB1',
                          boxShadow: '0 2px 8px rgba(138, 92, 36, 0.05)',
                          flexShrink: 0,
                          maxWidth: '230px'
                        }}>
                          <img src={getProductImage(p)} alt="" style={{ width: '36px', height: '36px', borderRadius: '8px', objectFit: 'cover' }} />
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <p style={{ fontSize: '11.5px', fontWeight: 600, color: '#1E293B', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {p.name}
                            </p>
                            <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#8A5C24' }}>₹{pPrice.toFixed(0)}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => addToCart(p, 1)}
                            style={{
                              background: '#1E293B',
                              color: '#FAF7F2',
                              border: '1px solid rgba(184, 131, 70, 0.35)',
                              borderRadius: '9999px',
                              padding: '5px 10px',
                              fontSize: '11px',
                              fontWeight: 600,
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
                <div key={item.id || Math.random()} className="cart-item-row" style={{ background:'#FFFFFF', borderRadius:'20px', padding:'16px', display:'flex', gap:'14px', boxShadow:'0 8px 24px -6px rgba(15,23,42,0.06)', border:'1px solid #E2E8F0', alignItems:'flex-start', position:'relative', boxSizing:'border-box', width:'100%' }}>
                  {/* Image */}
                  <div className="cart-item-img" style={{ width:'84px', height:'84px', borderRadius:'14px', overflow:'hidden', background:'#F8FAFC', border:'1px solid #E2E8F0', flexShrink:0 }}>
                    <img src={getProductImage(item)} alt={item.name || 'Item'}
                      style={{ width:'100%', height:'100%', objectFit:'cover' }} />
                  </div>

                  {/* Info */}
                  <div style={{ flex:1, minWidth:0, overflow:'hidden' }}>
                    <p style={{ fontWeight:600, fontSize:'14.5px', color:'#1E293B', marginBottom:'5px', overflow:'hidden', display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical', letterSpacing:'-0.01em', lineHeight:1.35 }}>{item.name}</p>
                    
                    {/* Variant Info Badge */}
                    {(item.size || item.color) && (
                      <div style={{ display:'flex', alignItems:'center', gap:'6px', marginBottom:'6px', flexWrap:'wrap' }}>
                        {item.size && (
                          <span style={{ fontSize:'11px', fontWeight:600, color:'#1E293B', background:'#FAF8F4', border:'1px solid #E5DDD0', padding:'2px 8px', borderRadius:'6px' }}>
                            Size: {item.size}
                          </span>
                        )}
                        {item.color && (
                          <span style={{ display:'inline-flex', alignItems:'center', gap:'5px', fontSize:'11px', fontWeight:600, color:'#1E293B', background:'#FAF8F4', border:'1px solid #E5DDD0', padding:'2px 8px', borderRadius:'6px' }}>
                            {item.color_value && (
                              <span style={{ width:'8px', height:'8px', borderRadius:'50%', background:item.color_value, border:'1px solid rgba(0,0,0,0.2)' }} />
                            )}
                            Color: {item.color}
                          </span>
                        )}
                      </div>
                    )}

                    {item.unit && !item.size && <p style={{ fontSize:'12px', color:'#64748B', marginBottom:'8px', fontWeight:500 }}>{item.unit}</p>}
                    <div style={{ display:'flex', alignItems:'baseline', gap:'8px' }}>
                      <span style={{ fontWeight:700, fontSize:'18px', color:'#1E293B' }}>₹{itemPrice.toFixed(0)}</span>
                      {itemOrigPrice > itemPrice && (
                        <span style={{ fontSize:'13px', color:'#94A3B8', textDecoration:'line-through', fontWeight:400 }}>₹{itemOrigPrice.toFixed(0)}</span>
                      )}
                    </div>
                  </div>

                  {/* Controls */}
                  <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:'10px', flexShrink:0, minWidth:0 }}>
                    <button onClick={() => removeFromCart(item.id)}
                      title="Remove item"
                      style={{ padding:'7px', borderRadius:'9999px', background:'#FEF2F2', color:'#DC2626', border:'1px solid #FECACA', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', transition:'all .2s' }}>
                      <Trash2 size={15} />
                    </button>

                    <div style={{ display:'flex', alignItems:'center', background:'#FAF8F4', borderRadius:'9999px', border:'1px solid #E5DDD0', padding:'3px 7px' }}>
                      <button onClick={() => updateCartQuantity(item.id, itemQty - 1)}
                        style={{ padding:'4px 7px', background:'none', border:'none', cursor:'pointer', color:'#1E293B', display:'flex', alignItems:'center' }}>
                        <Minus size={14} />
                      </button>
                      <span style={{ padding:'0 6px', fontWeight:700, fontSize:'14px', color:'#1E293B', minWidth:'24px', textAlign:'center' }}>{itemQty}</span>
                      <button onClick={() => updateCartQuantity(item.id, itemQty + 1)}
                        style={{ padding:'4px 7px', background:'none', border:'none', cursor:'pointer', color:'#1E293B', display:'flex', alignItems:'center' }}>
                        <Plus size={14} />
                      </button>
                    </div>

                    <span style={{ fontSize:'14px', fontWeight:700, color:'#1E293B' }}>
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
                  <h3 style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontSize: '20px', fontWeight: 700, color: '#1E293B', margin: 0, letterSpacing: '-0.02em' }}>
                    Frequently Bought Together
                  </h3>
                  <button
                    type="button"
                    onClick={() => setFbtExpanded(!fbtExpanded)}
                    style={{
                      width: '32px', height: '32px', borderRadius: '10px',
                      background: '#FFFFFF', border: '1px solid #E5DDD0',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      cursor: 'pointer', color: '#1E293B', transition: 'all .2s'
                    }}
                    title={fbtExpanded ? "Collapse" : "Expand"}
                  >
                    {fbtExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                </div>

                {fbtExpanded && (
                  <div style={{
                    background: '#FFFFFF',
                    borderRadius: '20px',
                    border: '1px solid #E2E8F0',
                    overflow: 'hidden',
                    boxShadow: '0 8px 24px -6px rgba(15, 23, 42, 0.06)'
                  }}>

                    {/* 1. Primary Product in Cart */}
                    {safeCart[0] && (
                      <div style={{
                        padding: '14px 16px',
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        gap: '12px', background: '#FAF7F0', borderBottom: '1px solid #E2E8F0'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: 1 }}>
                          <div style={{
                            width: '64px', height: '64px', borderRadius: '12px',
                            overflow: 'hidden', background: '#F8FAFC', flexShrink: 0,
                            border: '1px solid #E2E8F0'
                          }}>
                            <img
                              src={getProductImage(safeCart[0])}
                              alt={safeCart[0].name || 'Product'}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          </div>

                          <div style={{ minWidth: 0 }}>
                            <p style={{ fontSize: '12px', color: '#8A5C24', fontWeight: 600, margin: '0 0 2px' }}>
                              Asmalabel · <span style={{ color: '#475569' }}>In your bag</span>
                            </p>
                            <p style={{
                              fontSize: '13.5px', fontWeight: 600, color: '#1E293B', margin: '0 0 4px',
                              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'
                            }}>
                              {safeCart[0].name}
                            </p>
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                              {safeCart[0].original_price > safeCart[0].price && (
                                <span style={{ fontSize: '12px', fontWeight: 600, color: '#15803D' }}>
                                  ↓ {Math.round(((safeCart[0].original_price - safeCart[0].price) / safeCart[0].original_price) * 100)}%
                                </span>
                              )}
                              {safeCart[0].original_price > safeCart[0].price && (
                                <span style={{ fontSize: '12px', color: '#94A3B8', textDecoration: 'line-through' }}>
                                  ₹{Number(safeCart[0].original_price).toFixed(0)}
                                </span>
                              )}
                              <span style={{ fontSize: '14.5px', fontWeight: 700, color: '#1E293B' }}>
                                ₹{Number(safeCart[0].price).toFixed(0)}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Locked In-Cart Checkbox */}
                        <div style={{
                          width: '22px', height: '22px', borderRadius: '6px',
                          background: '#B88346', display: 'flex', alignItems: 'center', justifyContent: 'center',
                          color: '#FFFFFF', flexShrink: 0
                        }}>
                          <Check size={14} strokeWidth={3} />
                        </div>
                      </div>
                    )}

                    {/* 2. Frequently Bought Bundle Candidates (Image 2 Rows 2+) */}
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
                            borderBottom: idx < fbtCandidates.length - 1 ? '1px solid #F1F5F9' : 'none',
                            background: isChecked ? '#FFFFFF' : '#FAFAFA',
                            transition: 'background .15s'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: 1 }}>
                            <div style={{
                              width: '64px', height: '64px', borderRadius: '12px',
                              overflow: 'hidden', background: '#F8FAFC', flexShrink: 0,
                              border: '1px solid #E2E8F0'
                            }}>
                              <img
                                src={getProductImage(p)}
                                alt={p.name}
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              />
                            </div>

                            <div style={{ minWidth: 0 }}>
                              <p style={{ fontSize: '12px', color: '#64748B', fontWeight: 600, margin: '0 0 2px' }}>
                                {p.category === 'tailoring' ? 'Tailoring Supplies' : 'Asmalabel Special'}
                              </p>
                              <p style={{
                                fontSize: '13.5px', fontWeight: 800, color: '#0F172A', margin: '0 0 4px',
                                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'
                              }}>
                                {p.name}
                              </p>
                              <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                                {pDisc && (
                                  <span style={{ fontSize: '12px', fontWeight: 800, color: '#16A34A' }}>
                                    ↓ {pDisc}%
                                  </span>
                                )}
                                {pOrig > pPrice && (
                                  <span style={{ fontSize: '12px', color: '#94A3B8', textDecoration: 'line-through' }}>
                                    ₹{pOrig.toFixed(0)}
                                  </span>
                                )}
                                <span style={{ fontSize: '14.5px', fontWeight: 900, color: '#0F172A' }}>
                                  ₹{pPrice.toFixed(0)}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Interactive Checkbox */}
                          <div style={{
                            width: '22px', height: '22px', borderRadius: '6px',
                            border: isChecked ? '2px solid #1E293B' : '2px solid #D6CBB8',
                            background: isChecked ? '#1E293B' : '#FFFFFF',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            color: '#FAF7F2', flexShrink: 0, transition: 'all .15s'
                          }}>
                            {isChecked && <Check size={14} strokeWidth={3} />}
                          </div>
                        </div>
                      );
                    })}

                    {/* 3. Bottom Action Button */}
                    <div style={{ padding: '12px 16px', background: '#FAF8F4', borderTop: '1px solid #EFEAE0' }}>
                      {fbtAddedMsg ? (
                        <div style={{
                          width: '100%', padding: '12px', borderRadius: '9999px',
                          background: '#DCFCE7', color: '#166534', fontWeight: 600,
                          fontSize: '13.5px', textAlign: 'center', border: '1px solid #86EFAC'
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
                            background: selectedFbtCount > 0 ? 'linear-gradient(135deg, #243447 0%, #16202C 100%)' : '#EFEAE0',
                            color: selectedFbtCount > 0 ? '#FAF7F2' : '#94A3B8',
                            fontWeight: 600, fontSize: '13.5px',
                            border: selectedFbtCount > 0 ? '1px solid rgba(184, 131, 70, 0.35)' : '1px solid #E5DDD0',
                            cursor: selectedFbtCount > 0 ? 'pointer' : 'not-allowed',
                            transition: 'all .15s',
                            boxShadow: selectedFbtCount > 0 ? '0 8px 20px rgba(15,23,42,0.16)' : 'none'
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

          {/* Right Column: Order Summary Atelier Card */}
          <div style={{ display:'flex', flexDirection:'column', gap:'16px' }}>

            <div className="cart-summary-card" style={{ background:'#FFFFFF', borderRadius:'24px', padding:'26px', boxShadow:'0 16px 36px -10px rgba(15,23,42,0.08)', border:'1px solid #E2E8F0', height:'fit-content' }}>
              <h2 style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontWeight:700, fontSize:'22px', color:'#0F172A', marginBottom:'20px', letterSpacing:'-0.02em' }}>Order Summary</h2>

              {pricing.totalSavings > 0 && (
                <div style={{ display:'flex', alignItems:'center', gap:'8px', background:'#F0FDF4', border:'1px solid #BBF7D0', borderRadius:'9999px', padding:'10px 16px', marginBottom:'20px' }}>
                  <Tag size={15} color="#15803D" />
                  <span style={{ fontSize:'13px', fontWeight:600, color:'#166534' }}>You save ₹{pricing.totalSavings.toFixed(0)} on this order</span>
                </div>
              )}

              <div style={{ display:'flex', flexDirection:'column', gap:'14px', marginBottom:'24px' }}>
                {[
                  ['Product Subtotal', `₹${pricing.rawSubtotal.toFixed(0)}`],
                  ['Delivery Across India', 'FREE (₹0)', '#15803D'],
                  ...(pricing.totalSavings > 0 ? [['Discount Savings', `-₹${pricing.totalSavings.toFixed(0)}`, '#15803D']] : []),
                ].map(([label, value, color]) => (
                  <div key={label} style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                    <span style={{ fontSize:'14px', color:'#475569', fontWeight:500 }}>{label}</span>
                    <span style={{ fontSize:'14px', fontWeight:600, color: color || '#0F172A' }}>{value}</span>
                  </div>
                ))}
                <div style={{ borderTop:'1px solid #E2E8F0', paddingTop:'14px', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                  <span style={{ fontWeight:700, fontSize:'16px', color:'#0F172A' }}>Total Payable</span>
                  <span style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontWeight:700, fontSize:'26px', color:'#0F172A', letterSpacing:'-0.02em' }}>₹{pricing.finalPayable.toFixed(0)}</span>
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
                    ? 'linear-gradient(135deg, #243447 0%, #16202C 100%)'
                    : '#E2E8F0',
                  color: pricing.isMinOrderMet ? '#FAF7F2' : '#475569',
                  border: pricing.isMinOrderMet
                    ? '1px solid rgba(184, 131, 70, 0.45)'
                    : '1px solid #CBD5E1',
                  cursor: 'pointer',
                  boxShadow: pricing.isMinOrderMet ? '0 10px 24px rgba(15,23,42,0.18)' : 'none',
                  fontSize: '14.5px',
                  fontWeight: 600,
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
                style={{ width:'100%', marginTop:'12px', padding:'13px', borderRadius:'9999px', border:'1px solid #E5DDD0', background:'#FFFFFF', fontWeight:600, fontSize:'14px', color:'#1E293B', cursor:'pointer' }}>
                Continue Shopping
              </button>

              <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:'6px', marginTop:'20px', fontSize:'12px', color:'#64748B', fontWeight:500 }}>
                <ShieldCheck size={16} color="#15803D" /> Guaranteed 100% Encrypted Payment
              </div>
            </div>

          </div>
        </div>

        {/* ── YOU MAY ALSO LIKE SCROLLER (In Cart Tab) ── */}
        {recommended.length > 0 && (
          <div className="pd-scroller-section" style={{ marginTop: '40px' }}>
            <div className="pd-scroller-header">
              <div>
                <span className="pd-scroller-kicker" style={{ color:'#9A6B32' }}>Frequently Explored</span>
                <h2 className="pd-scroller-title" style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontWeight:700, color:'#1E293B', letterSpacing:'-0.02em' }}>You may also like</h2>
              </div>
              <button onClick={() => navigate('/')} className="pd-scroller-arrow-btn" title="View All" style={{ borderColor:'#E5DDD0', color:'#1E293B' }}>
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

        {/* ── Why is Cash on Delivery (COD) Not Available? (Matching Image 1) ── */}
        <div style={{
          marginTop: '36px',
          background: 'linear-gradient(135deg, #FFFDF9 0%, #FAF5EC 100%)',
          borderRadius: '24px',
          border: '1px solid #E8DCCB',
          padding: '28px 24px',
          boxShadow: '0 8px 24px rgba(15, 23, 42, 0.05)',
          position: 'relative',
          width: '100%',
          boxSizing: 'border-box'
        }}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'14px' }}>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: '6px',
              padding: '5px 14px', borderRadius: '99px',
              background: '#FFFFFF', border: '1px solid #E5D6BE',
              color: '#8A5C24', fontSize: '11px', fontWeight: 800,
              textTransform: 'uppercase', letterSpacing: '0.8px'
            }}>
              <Sparkles size={13} color="#9A6B32" />
              <span>COMING SOON</span>
            </div>
            <span style={{ fontSize: '12px', fontWeight: 800, color: '#8A5C24' }}>
              COD Policy Notice
            </span>
          </div>

          <h2 style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontSize: '21px', fontWeight: 700, color: '#1E293B', margin: '0 0 10px', letterSpacing: '-0.02em', lineHeight: 1.3, textAlign: 'left' }}>
            Why is Cash on Delivery (COD) Not Available?
          </h2>

          <p style={{ fontSize: '13.5px', color: '#475569', lineHeight: 1.75, margin: 0, fontWeight: 400, textAlign: 'left' }}>
            To ensure <strong style={{ color: '#1E293B', fontWeight: 600 }}>100% genuine products</strong>, fast 24–hour dispatch without delivery delays, and prevent fraudulent returns on custom tailoring tools, we currently accept secure instant UPI/Online payments only. Cash on Delivery verification support is coming soon!
          </p>
        </div>

      </div>

      {/* ── MINIMUM ORDER VALUE MODAL & BOTTOM SHEET (For Both Mobile & PC) ── */}
      {showMinOrderModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.72)',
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
            background: '#FFFFFF',
            borderRadius: '24px 24px 0 0',
            width: '100%',
            maxWidth: '520px',
            maxHeight: '88vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 -20px 48px rgba(0, 0, 0, 0.28)',
            overflow: 'hidden'
          }}>
            {/* Header */}
            <div style={{ padding: '18px 20px 14px', borderBottom: '1px solid #EFEAE0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#FAF8F4' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#FFFFFF', border: '1px solid #E4D5BE', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Truck size={17} color={pricing.isMinOrderMet ? '#15803D' : '#9A6B32'} />
                </div>
                <div>
                  <h3 style={{ fontFamily:"'Source Serif 4', Georgia, serif", fontSize: '16.5px', fontWeight: 700, color: '#1E293B', margin: 0 }}>
                    {pricing.isMinOrderMet
                      ? 'Minimum Order Reached (₹299)'
                      : `Add ₹${pricing.minOrderDeficit} more to checkout`}
                  </h3>
                  <p style={{ fontSize: '12px', color: '#475569', margin: '2px 0 0', fontWeight: 500 }}>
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
                  background: '#FFFFFF', border: '1px solid #E5DDD0', borderRadius: '50%',
                  width: '32px', height: '32px', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', cursor: 'pointer', color: '#475569',
                  fontWeight: 700, fontSize: '14px'
                }}
              >
                ✕
              </button>
            </div>

            {/* Progress Bar inside Modal */}
            <div style={{ padding: '12px 20px', background: '#FFFFFF', borderBottom: '1px solid #EFEAE0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                <span style={{ color: '#475569' }}>Cart Total: <strong style={{ color: '#1E293B' }}>₹{pricing.rawSubtotal.toFixed(0)}</strong></span>
                <span style={{ color: pricing.isMinOrderMet ? '#15803D' : '#9A6B32' }}>
                  {pricing.isMinOrderMet ? 'Unlocked' : `Target: ₹299 (${pricing.progressPercent}%)`}
                </span>
              </div>
              <div style={{ width: '100%', height: '7px', background: '#EFEAE0', borderRadius: '99px', overflow: 'hidden' }}>
                <div style={{
                  width: `${pricing.progressPercent}%`,
                  height: '100%',
                  background: pricing.isMinOrderMet
                    ? 'linear-gradient(90deg, #10B981, #059669)'
                    : 'linear-gradient(90deg, #C79658, #9A6B32)',
                  borderRadius: '99px',
                  transition: 'width 0.3s ease'
                }} />
              </div>
            </div>

            {/* Recommended Products Body (Strictly Category-Aware) */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '10px', background: '#FAF8F4' }}>
              <p style={{ fontSize: '11.5px', fontWeight: 600, color: '#786348', margin: '0 0 4px', textTransform: 'uppercase', letterSpacing: '.5px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <Sparkles size={13} color="#9A6B32" /> Quick Add {dominantCategory === 'tailoring' ? 'Tailoring Tools' : 'Items'} to Reach ₹299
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
                    background: '#FFFFFF',
                    borderRadius: '14px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.03)'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                      <img src={getProductImage(p)} alt="" style={{ width: '42px', height: '42px', borderRadius: '8px', objectFit: 'cover', background: '#F8FAFC', flexShrink: 0 }} />
                      <div style={{ minWidth: 0 }}>
                        <p style={{ fontSize: '12.5px', fontWeight: 800, color: '#0F172A', margin: '0 0 2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {p.name}
                        </p>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                          <span style={{ fontSize: '13px', fontWeight: 900, color: '#0F172A' }}>₹{pPrice.toFixed(0)}</span>
                          {pOrig > pPrice && (
                            <span style={{ fontSize: '11px', color: '#94A3B8', textDecoration: 'line-through' }}>₹{pOrig.toFixed(0)}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => addToCart(p, 1)}
                      style={{
                        padding: '7px 14px',
                        borderRadius: '8px',
                        background: '#0F172A',
                        color: '#FFFFFF',
                        border: 'none',
                        fontSize: '12px',
                        fontWeight: 800,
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
            <div style={{ padding: '14px 20px', borderTop: '1px solid #E2E8F0', background: '#F8FAFC', display: 'flex', flexDirection: 'column', gap: '8px' }}>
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
                    borderRadius: '14px',
                    background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                    color: '#FFFFFF',
                    border: 'none',
                    fontWeight: 900,
                    fontSize: '15px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    boxShadow: '0 4px 14px rgba(16, 185, 129, 0.3)'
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
                    borderRadius: '12px',
                    background: '#FFFFFF',
                    border: '1px solid #CBD5E1',
                    color: '#0F172A',
                    fontWeight: 800,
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
