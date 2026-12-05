import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Search, Package, ArrowRight, Truck, CheckCircle2, Clock, MessageCircle, ShieldCheck } from 'lucide-react';
import { supabase } from '../config/supabase';
import { useApp } from '../context/AppContext';
import SEO from '../components/common/SEO';

const STATUS_LABELS = {
  pending_payment:   { label: 'Pending Payment',   color: '#D97706', bg: '#FFFBEB' },
  payment_submitted: { label: 'Payment Submitted', color: '#2563EB', bg: '#EFF6FF' },
  payment_verified:  { label: 'Payment Verified',  color: '#059669', bg: '#ECFDF5' },
  confirmed:         { label: 'Confirmed',         color: '#059669', bg: '#ECFDF5' },
  preparing:         { label: 'Preparing Order',   color: '#7C3AED', bg: '#F5F3FF' },
  shipped:           { label: 'Shipped',           color: '#2563EB', bg: '#EFF6FF' },
  delivered:         { label: 'Delivered',         color: '#16A34A', bg: '#DCFCE7' },
  payment_rejected:  { label: 'Payment Issue',     color: '#DC2626', bg: '#FEF2F2' },
  cancelled:         { label: 'Cancelled',         color: '#64748B', bg: '#F1F5F9' },
};

export default function TrackOrder() {
  const navigate = useNavigate();
  const { user } = useApp();
  const [orderRef, setOrderRef] = useState('');
  const [phone, setPhone] = useState('');
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleTrack = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);

    const cleanRef = orderRef.replace(/[#\s]/g, '').trim();
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);

    if (cleanRef.length < 6) {
      setError('Please enter at least the 8-character Order ID (e.g. A1B2C3D4).');
      return;
    }
    if (cleanPhone.length !== 10) {
      setError('Please enter the 10-digit mobile number used at checkout.');
      return;
    }

    setSearching(true);
    try {
      // 1. Try secure server-side RPC lookup (works for guests & all users)
      const { data, error: rpcErr } = await supabase.rpc('lookup_order_status', {
        p_order_ref: cleanRef,
        p_phone: cleanPhone,
      });

      if (!rpcErr && Array.isArray(data) && data.length > 0) {
        setResult(data[0]);
        return;
      }

      // 2. Graceful fallback if user is signed in & RPC isn't migrated yet
      if (user) {
        const { data: ownOrders } = await supabase
          .from('orders')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(30);

        const match = (ownOrders || []).find(o => {
          const idMatch = o.id.toLowerCase().startsWith(cleanRef.toLowerCase()) || o.id.toLowerCase() === cleanRef.toLowerCase();
          const phMatch = (o.shipping_address?.phone || '').replace(/\D/g, '').slice(-10) === cleanPhone;
          return idMatch && phMatch;
        });

        if (match) {
          setResult({
            id: match.id,
            status: match.status,
            payment_status: match.payment_status,
            total_amount: match.total_amount,
            created_at: match.created_at,
            items: match.items,
            city: match.shipping_address?.city,
            state: match.shipping_address?.state,
            customer_name: match.shipping_address?.fullName,
          });
          return;
        }
      }

      setError('No matching order found. Please check your Order ID and 10-digit mobile number.');
    } catch (err) {
      console.error(err);
      setError('Unable to look up order right now. Please try again or contact WhatsApp support.');
    } finally {
      setSearching(false);
    }
  };

  const badge = result ? (STATUS_LABELS[result.status] || { label: result.status, color: '#475569', bg: '#F1F5F9' }) : null;

  return (
    <div style={{ minHeight: '85vh', background: 'linear-gradient(180deg, #F3ECE0 0%, #EDE2CF 60%, #E6D8C1 100%)', padding: '40px 16px 88px', fontFamily: "'Inter', 'Plus Jakarta Sans', sans-serif" }}>
      <SEO
        title="Track Your Order | Asmalabel"
        description="Track your Asmalabel tailoring tools or fashion order live using your Order ID and mobile number."
        canonical="https://asmalabel.in/track"
      />

      <div style={{ maxWidth: '560px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '26px' }}>
          <div style={{
            width: '58px', height: '58px', borderRadius: '18px',
            background: 'linear-gradient(135deg, #243447 0%, #16202C 100%)', color: '#E6C38E',
            border: '1px solid rgba(184, 131, 70, 0.45)',
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            marginBottom: '14px', boxShadow: '0 10px 24px rgba(30, 41, 59, 0.16)'
          }}>
            <Truck size={26} />
          </div>
          <h1 style={{
            fontFamily: "'Source Serif 4', Georgia, serif",
            fontSize: 'clamp(26px, 4vw, 34px)', fontWeight: 700,
            color: '#1E293B', margin: '0 0 6px', letterSpacing: '-0.02em'
          }}>
            Track Your Order
          </h1>
          <p style={{ fontSize: '14px', color: '#5C4B37', margin: 0, fontWeight: 500 }}>
            Enter your Order ID and registered mobile number for live order updates.
          </p>
        </div>

        <form onSubmit={handleTrack} style={{
          background: '#FFFDF9', borderRadius: '22px', padding: '26px',
          border: '1.5px solid #D9C8AE', boxShadow: '0 14px 36px -10px rgba(138, 92, 36, 0.12)',
          display: 'flex', flexDirection: 'column', gap: '16px'
        }}>
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#5C4326', marginBottom: '6px', letterSpacing: '0.2px' }}>
              Order ID
            </label>
            <input
              type="text"
              value={orderRef}
              onChange={(e) => setOrderRef(e.target.value)}
              placeholder="e.g. A1B2C3D4"
              style={{
                width: '100%', padding: '12px 14px', borderRadius: '12px',
                border: '1.5px solid #DCCBB1', fontSize: '14px', fontWeight: 600,
                background: '#F7F0E3', color: '#1E293B', boxSizing: 'border-box'
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#5C4326', marginBottom: '6px', letterSpacing: '0.2px' }}>
              Registered Mobile Number
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="10-digit mobile number"
              maxLength={13}
              style={{
                width: '100%', padding: '12px 14px', borderRadius: '12px',
                border: '1.5px solid #DCCBB1', fontSize: '14px', fontWeight: 600,
                background: '#F7F0E3', color: '#1E293B', boxSizing: 'border-box'
              }}
            />
          </div>

          {error && (
            <div style={{
              padding: '10px 14px', borderRadius: '12px',
              background: '#FEF2F2', border: '1px solid #FECACA',
              color: '#B91C1C', fontSize: '12.5px', fontWeight: 600
            }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={searching}
            style={{
              width: '100%', padding: '14px', borderRadius: '9999px',
              background: 'linear-gradient(135deg, #243447 0%, #16202C 100%)', color: '#FAF7F2',
              border: '1px solid rgba(184, 131, 70, 0.45)',
              boxShadow: '0 10px 24px rgba(15, 23, 42, 0.18)',
              fontSize: '14.5px', fontWeight: 600, cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'
            }}
          >
            <Search size={16} />
            {searching ? 'Checking Status...' : 'Track Order'}
          </button>
        </form>

        {result && (
          <div style={{
            marginTop: '18px', background: '#FFFDF9', borderRadius: '22px',
            padding: '22px', border: '1.5px solid #D9C8AE',
            boxShadow: '0 12px 32px rgba(138, 92, 36, 0.1)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '12px', flexWrap: 'wrap' }}>
              <div>
                <p style={{ fontSize: '11px', fontWeight: 700, color: '#8A5C24', margin: '0 0 2px', textTransform: 'uppercase' }}>
                  Order #{result.id.slice(0, 8).toUpperCase()}
                </p>
                <p style={{ fontSize: '17px', fontWeight: 800, color: '#1E293B', margin: 0 }}>
                  ₹{Number(result.total_amount || 0).toFixed(0)} · {result.customer_name || 'Customer'}
                </p>
              </div>
              <span style={{
                padding: '6px 12px', borderRadius: '99px',
                background: badge.bg, color: badge.color,
                fontSize: '12px', fontWeight: 800
              }}>
                {badge.label}
              </span>
            </div>

            <div style={{ fontSize: '12.5px', color: '#475569', display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Clock size={14} color="#8A5C24" />
                <span>Placed on {new Date(result.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
              </div>
              {(result.city || result.state) && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <CheckCircle2 size={14} color="#16A34A" />
                  <span>Destination: {[result.city, result.state].filter(Boolean).join(', ')}</span>
                </div>
              )}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Package size={14} color="#8A5C24" />
                <span>{Array.isArray(result.items) ? result.items.length : 1} item(s)</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate(`/order-status/${result.id}`)}
              style={{
                width: '100%', padding: '12px', borderRadius: '9999px',
                background: '#FAF3E6', color: '#8A5C24', border: '1px solid #DFCAAB',
                fontSize: '13.5px', fontWeight: 700, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px'
              }}
            >
              Open Full Live Timeline <ArrowRight size={15} />
            </button>
          </div>
        )}

        <div style={{ textAlign: 'center', marginTop: '22px', display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'center' }}>
          {user && (
            <Link to="/orders" style={{ fontSize: '13px', fontWeight: 700, color: '#8A5C24', textDecoration: 'none' }}>
              View all my orders →
            </Link>
          )}
          <a
            href="https://wa.me/917013942909?text=Hi%20Asmalabel!%20I%20need%20help%20tracking%20my%20order."
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '6px',
              fontSize: '12.5px', fontWeight: 700, color: '#15803D', textDecoration: 'none'
            }}
          >
            <MessageCircle size={14} /> Need help? Message us on WhatsApp
          </a>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: '#786348' }}>
            <ShieldCheck size={12} /> Protected by Order ID + Phone Verification
          </span>
        </div>
      </div>
    </div>
  );
}
