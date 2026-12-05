import { Link } from 'react-router-dom';
import { ShieldCheck, Truck, RefreshCcw, FileText, ArrowLeft, MessageCircle } from 'lucide-react';
import SEO from '../components/common/SEO';

const POLICIES = {
  privacy: {
    title: 'Privacy Policy',
    path: '/privacy-policy',
    icon: ShieldCheck,
    accent: '#2563EB',
    bg: '#EFF6FF',
    updated: 'December 2026',
    summary: 'How Asmalabel collects, uses, and safeguards your personal information when you shop with us.',
    sections: [
      {
        heading: '1. Information We Collect',
        body: 'When you create an account or place an order at Asmalabel (asmalabel.in), we collect only the details required to fulfill your purchase: your full name, phone number, email address, delivery address, and UPI payment confirmation details (such as UTR number or uploaded payment screenshot).'
      },
      {
        heading: '2. How We Use Your Data',
        body: 'Your information is used solely to verify UPI payments, dispatch orders from our Nellore fulfillment center, send real-time order updates via WhatsApp/email, and provide customer support. We never sell, rent, or trade your personal information to third-party marketers.'
      },
      {
        heading: '3. Data Security & Storage',
        body: 'Authentication and order records are secured through Supabase with strict Row Level Security (RLS) and encrypted HTTPS transport. Only authorized store administrators can access order fulfillment details.'
      },
      {
        heading: '4. Contact & Data Requests',
        body: 'You may request updates or deletion of your account data anytime by contacting us at as.businezzz@gmail.com or WhatsApp +91 70139 42909.'
      }
    ]
  },
  refund: {
    title: 'Return & Refund Policy',
    path: '/refund-policy',
    icon: RefreshCcw,
    accent: '#059669',
    bg: '#F0FDF4',
    updated: 'December 2026',
    summary: 'Clear, fair 7-day return & replacement guarantee on defective, damaged, or incorrect items.',
    sections: [
      {
        heading: '1. 7-Day Replacement & Return Window',
        body: 'If you receive a damaged, defective, or incorrect tailoring tool or fashion item, contact us within 7 days of delivery with clear photos or an unboxing video on WhatsApp (+91 70139 42909).'
      },
      {
        heading: '2. Eligibility Conditions',
        body: 'Items must be unused, unwashed, and in their original packaging with tags intact. Custom-cut fabrics or used needles/blades are only eligible if received damaged in transit.'
      },
      {
        heading: '3. Refund Process & Timeline',
        body: 'Once our quality team verifies the issue, we immediately initiate either a free replacement dispatch or a 100% refund directly to your original UPI ID within 2–4 business days.'
      },
      {
        heading: '4. Order Cancellations',
        body: 'Orders can be cancelled before dispatch by messaging us on WhatsApp with your Order ID. Verified payments for cancelled orders are refunded in full.'
      }
    ]
  },
  shipping: {
    title: 'Shipping Policy',
    path: '/shipping-policy',
    icon: Truck,
    accent: '#9A6B32',
    bg: '#FAF7F2',
    updated: 'December 2026',
    summary: 'Fast Pan-India dispatch from Nellore, Andhra Pradesh with live order tracking.',
    sections: [
      {
        heading: '1. Dispatch Timeline',
        body: 'All confirmed orders are carefully quality-checked, packed, and dispatched within 24 hours (Monday–Saturday) from our Nellore center (PIN 524004).'
      },
      {
        heading: '2. Delivery Time Across India',
        body: 'Nellore local orders arrive in 1–2 business days. Andhra Pradesh & Telangana orders take 2–3 business days. South India takes 3–4 business days, and all other Indian states take 4–7 business days.'
      },
      {
        heading: '3. Free Shipping Policy',
        body: 'We offer 100% Free Express Shipping across India on all orders meeting our ₹299 minimum order value — no hidden packaging or convenience fees.'
      },
      {
        heading: '4. Live Order Tracking',
        body: 'You can monitor your order status live anytime on the Track Order page (/track) using your Order ID and registered mobile number.'
      }
    ]
  },
  terms: {
    title: 'Terms & Conditions',
    path: '/terms',
    icon: FileText,
    accent: '#475569',
    bg: '#F8FAFC',
    updated: 'December 2026',
    summary: 'Standard terms governing purchases and usage of Asmalabel.in.',
    sections: [
      {
        heading: '1. Store Overview',
        body: 'Asmalabel (asmalabel.in) is operated out of Nellore, Andhra Pradesh, supplying professional tailoring tools, sewing supplies, and curated apparel across India.'
      },
      {
        heading: '2. Pricing & Payments',
        body: 'All prices are listed in Indian Rupees (INR). We accept direct UPI payments (Google Pay, PhonePe, Paytm, CRED) verified by our team before dispatch. Orders remain pending until payment is verified.'
      },
      {
        heading: '3. Product Accuracy',
        body: 'We strive for accurate color and dimension representation across all product photos and specifications. Slight shade variations may occur due to screen calibration.'
      },
      {
        heading: '4. Support & Disputes',
        body: 'For any order questions, reach us directly via WhatsApp at +91 70139 42909 or email as.businezzz@gmail.com. All disputes are subject to Nellore, Andhra Pradesh jurisdiction.'
      }
    ]
  }
};

export default function Policies({ type = 'privacy' }) {
  const policy = POLICIES[type] || POLICIES.privacy;
  const Icon = policy.icon;

  return (
    <div style={{ background: '#F8FAFC', minHeight: '100vh', padding: '28px 16px 88px' }}>
      <SEO
        title={`${policy.title} | Asmalabel`}
        description={policy.summary}
        canonical={`https://asmalabel.in${policy.path}`}
      />

      <div style={{ maxWidth: '820px', margin: '0 auto' }}>
        <Link
          to="/"
          style={{
            display: 'inline-flex', alignItems: 'center', gap: '6px',
            padding: '8px 16px', borderRadius: '99px',
            background: '#FFFFFF', border: '1px solid #E2E8F0',
            color: '#0F172A', fontSize: '13px', fontWeight: 700,
            textDecoration: 'none', marginBottom: '20px'
          }}
        >
          <ArrowLeft size={15} /> Back to Store
        </Link>

        {/* Policy Navigation Pills */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '20px' }}>
          {Object.entries(POLICIES).map(([key, item]) => (
            <Link
              key={key}
              to={item.path}
              style={{
                padding: '7px 14px', borderRadius: '99px',
                fontSize: '12.5px', fontWeight: 700, textDecoration: 'none',
                background: key === type ? '#0F172A' : '#FFFFFF',
                color: key === type ? '#FFFFFF' : '#475569',
                border: '1px solid #E2E8F0'
              }}
            >
              {item.title}
            </Link>
          ))}
        </div>

        <div style={{
          background: '#FFFFFF',
          borderRadius: '24px',
          border: '1px solid #E2E8F0',
          padding: 'clamp(24px, 4vw, 40px)',
          boxShadow: '0 8px 28px rgba(15, 23, 42, 0.04)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '16px' }}>
            <div style={{
              width: '48px', height: '48px', borderRadius: '14px',
              background: policy.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
            }}>
              <Icon size={22} color={policy.accent} />
            </div>
            <div>
              <h1 style={{
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                fontSize: 'clamp(22px, 3.5vw, 30px)',
                fontWeight: 800, color: '#0F172A', margin: 0, letterSpacing: '-0.02em'
              }}>
                {policy.title}
              </h1>
              <p style={{ fontSize: '12px', color: '#64748B', margin: '3px 0 0', fontWeight: 600 }}>
                Last updated: {policy.updated} · Asmalabel Official Store
              </p>
            </div>
          </div>

          <p style={{
            fontSize: '14.5px', color: '#334155', lineHeight: 1.7,
            padding: '14px 16px', borderRadius: '14px', background: '#F8FAFC',
            border: '1px solid #E2E8F0', marginBottom: '26px', fontWeight: 500
          }}>
            {policy.summary}
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
            {policy.sections.map((sec) => (
              <div key={sec.heading}>
                <h2 style={{
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                  fontSize: '16px', fontWeight: 700, color: '#0F172A',
                  margin: '0 0 6px', letterSpacing: '-0.01em'
                }}>
                  {sec.heading}
                </h2>
                <p style={{ fontSize: '14px', color: '#475569', lineHeight: 1.75, margin: 0 }}>
                  {sec.body}
                </p>
              </div>
            ))}
          </div>

          <div style={{
            marginTop: '30px', paddingTop: '20px', borderTop: '1px solid #E2E8F0',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px'
          }}>
            <span style={{ fontSize: '13px', color: '#64748B', fontWeight: 600 }}>
              Have a question about an order or policy?
            </span>
            <a
              href="https://wa.me/917013942909?text=Hi%20Asmalabel!%20I%20have%20a%20question%20about%20store%20policies."
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '7px',
                padding: '10px 18px', borderRadius: '99px',
                background: '#16A34A', color: '#FFFFFF', fontSize: '13px', fontWeight: 800, textDecoration: 'none'
              }}
            >
              <MessageCircle size={15} /> Chat on WhatsApp
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
