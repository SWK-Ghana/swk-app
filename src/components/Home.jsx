import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { sendEmail, subscribeContact } from '../utils/brevo'
import Seo from './Seo'
import { FOCUS_AREAS } from '../data/focusAreas'
import { FlowPanel, FlowStrip } from './Patterns'
import { PARTNERSHIPS } from '../data/partnerships'
import { trackConversion } from '../utils/analytics'
import { LuCalendarDays, LuChartColumn, LuCircleCheck, LuClapperboard, LuClipboardList, LuDownload, LuExternalLink, LuFileText, LuGlobe, LuHandshake, LuLightbulb, LuMap, LuMegaphone, LuPlay, LuRecycle, LuWheat } from 'react-icons/lu'

// Lazy so the fluid simulation ships as its own chunk. It is only ever
// requested on a pointer-capable desktop (see fluidAllowed below), so phones —
// where the effect is inert anyway, having no hover — never download it.
const FluidText = React.lazy(() => import('./FluidText'))

// Cloudinary helpers
const CLD = 'https://res.cloudinary.com/dwgj3lovn'

// Single-width optimised image (fallback src)
const img = (path, w = 600) => `${CLD}/image/upload/f_auto,q_auto,w_${w}/${path}`

// Partner logos with no standalone upload yet: cut from the summit flyer, with
// its #F7F7F4 ground knocked out so they sit cleanly on white.
const flyerLogo = (crop) =>
  `${CLD}/image/upload/${crop}/e_make_transparent:10/f_auto,q_auto/v1790846227/SummitFlyer-selection_5_zshe0n.png`

// The Elevator Pitch Workshop thank-you poster is portrait; a wide card would
// cut it mid-text, so cards show its "THANK YOU" header (top 45%). Relative
// crop values, so the crop still holds after the w_ resize the helpers prepend.
const EPW_POSTER_HEADER = 'c_crop,x_0,y_0,w_1.0,h_0.45/v1790860574/SWK_Ghana_EPW_Thank_You_Poster_v4_mw6mdj.png'

// Responsive srcset — Cloudinary serves WebP/AVIF automatically via f_auto
const srcset = (path, widths = [400, 800, 1200]) =>
  widths.map((w) => `${CLD}/image/upload/f_auto,q_auto,w_${w}/${path} ${w}w`).join(', ')

// Hero images — full-width banner breakpoints
const heroSrcset = (path) => srcset(path, [480, 768, 1024, 1280, 1920])

// Card images — smaller breakpoints for thumbnails
const cardSrcset = (path) => srcset(path, [300, 600, 900])

// Hero type. The headline and subtitle boxes hold every slide's text, stacked
// invisibly in one grid cell, so each box is as tall as its longest slide from
// the first paint and nothing below it moves when the slides change.
const HERO_HEADLINE = 'text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-bold leading-[1.05]'
const HERO_SUBTITLE = 'text-lg sm:text-xl md:text-2xl font-light leading-relaxed'

const videoThumb = (ytId) => `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`

// Video card using YouTube embed
const VideoCard = ({ bg, border, ytId, title, description }) => {
  const [playing, setPlaying] = useState(false)
  const embedUrl = `https://www.youtube.com/embed/${ytId}?autoplay=1&rel=0&playsinline=1&enablejsapi=1`

  return (
    <div className={`${bg} rounded-xl border ${border} overflow-hidden hover:shadow-md transition-all duration-200 flex flex-col`}>
      {!playing ? (
        <div className="relative cursor-pointer group" onClick={() => setPlaying(true)}>
          <img
            src={videoThumb(ytId)}
            alt={title}
            className="w-full h-44 object-cover bg-gray-200"
            loading="lazy"
            onError={(e) => {
              e.currentTarget.style.display = 'none'
              e.currentTarget.nextElementSibling.style.display = 'flex'
            }}
          />
          <div className="hidden w-full h-44 bg-gray-100 items-center justify-center flex-col gap-2">
            <LuClapperboard className="h-10 w-10 text-[#17702D]" aria-hidden="true" />
            <span className="text-xs text-gray-500">Click to play</span>
          </div>
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/40 transition-colors">
            <div className="bg-[#17702D] group-hover:bg-[#0F5A24] rounded-2xl px-5 py-3 shadow-lg transition-all group-hover:scale-110 flex items-center gap-2">
              <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
              <span className="text-white text-xs font-bold">Play</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="relative w-full bg-black" style={{ aspectRatio: '16/9' }}>
          <iframe
            className="w-full h-full"
            src={embedUrl}
            title={title}
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>
      )}
      <div className="p-4 flex flex-col flex-1 text-center">
        <h3 className="text-sm xs:text-base font-semibold text-gray-900 mb-1 leading-snug">{title}</h3>
        <p className="text-xs text-gray-800 leading-relaxed flex-1">{description}</p>
        <a
          href={`https://www.youtube.com/watch?v=${ytId}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 self-center py-1.5 text-xs font-bold text-[#17702D] hover:text-[#0F5A24] hover:underline flex items-center gap-1"
        >
          <LuPlay className="h-3.5 w-3.5" aria-hidden="true" /> Watch on YouTube
        </a>
      </div>
    </div>
  )
}

const Faqs = () => {
  const [open, setOpen] = useState(null)
  const items = [
    {
      q: 'How do I join SWK Ghana?',
      a: 'There are several ways to join! You can volunteer, partner with us, or simply stay connected through our community. Visit the Get Involved page to fill out a volunteer application or reach out to us at info@swkghana.org. We welcome young people aged 15–35 who are passionate about sustainability and community development.',
    },
    {
      q: 'Do you have a WhatsApp group I can join for updates and to meet other people?',
      a: 'Yes! We have an active WhatsApp community where we share updates, opportunities, and connect with like-minded youth across Ghana and Africa. Click the "Join our WhatsApp Community" button anywhere on the site or use this link: https://chat.whatsapp.com/LrSVJrNFHGY6kdPnW8xoTu',
    },
    {
      q: 'I have a project and/or collaboration suggestion. What do I do?',
      a: 'We love new ideas! Send us a message through the Contact page or email us directly at info@swkghana.org with your project idea or collaboration proposal. You can also fill out the Partner With Us form on the Get Involved page. Our team reviews all submissions and will get back to you within 3–5 business days.',
    },
    {
      q: 'I am a young entrepreneur. Can I list my product on SWK Marketplace?',
      a: 'Absolutely! SWK Marketplace is built specifically to support youth-led ventures in agribusiness and the circular economy. Head to the Marketplace page and click "List Your Product". All products must align with UN SDG 12 and be eco-friendly. Our team will review your submission within 24–48 hours.',
    },
    {
      q: 'Does SWK Ghana operate outside of Accra?',
      a: 'Our current base is in Accra, Greater Accra Region, but our programs — especially our webinar series — reach youth across Ghana and beyond. We have had participants from 9+ countries. Our vision is to scale across Africa.',
    },
    {
      q: 'How can my organization partner with SWK Ghana?',
      a: 'We are always open to meaningful partnerships with organizations, businesses, NGOs, and institutions that share our vision. Visit the Get Involved page and click "Become a Partner", or email us at info@swkghana.org with details about your organization and the type of partnership you have in mind.',
    },
    {
      q: 'Are your programs free to participate in?',
      a: 'Yes! Most of our programs, webinars, and community events are free of charge. Our mission is to make youth development and sustainability education accessible to all young people regardless of their financial situation.',
    },
    {
      q: 'How can I support SWK Ghana financially?',
      a: 'You can support us through our Donate page — by card, Mobile Money, MoMo Pay, or international card payment in USD, GBP, or EUR. Every contribution — big or small — goes directly towards funding our programs, events, and community initiatives. We also welcome in-kind support and sponsorships.',
    },
  ]
  return (
    <div className="max-w-3xl mx-auto divide-y divide-gray-200">
      {items.map((item, idx) => (
        <div key={idx} className="py-4">
          <button className="w-full text-left flex items-center justify-between gap-3" onClick={() => setOpen(v => v === idx ? null : idx)}>
            <span className="font-semibold text-sm xs:text-base text-gray-900">{item.q}</span>
            <span className="text-gray-500 text-xl flex-shrink-0">{open === idx ? '−' : '+'}</span>
          </button>
          {open === idx && <p className="mt-2 text-xs xs:text-sm text-gray-600 leading-relaxed">{item.a}</p>}
        </div>
      ))}
    </div>
  )
}

const Testimonials = () => {
  // NOTE: These are representative community quotes. Replace with real,
  // attributed testimonials (with consent) as you collect them.
  const items = [
    { name: 'Agribusiness Webinar participant', text: 'The webinars gave me practical agribusiness knowledge and a network I could not have built on my own.' },
    { name: 'SWK Ghana volunteer', text: 'Volunteering with SWK has been incredibly rewarding — the impact on young people is real and visible.' },
    { name: 'Community program attendee', text: 'The community projects brought people together and created genuine opportunities for youth in our area.' },
  ]
  const [idx, setIdx] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setIdx((v) => (v + 1) % items.length), 7000)
    return () => clearInterval(id)
  }, [items.length])
  return (
    <div className="max-w-3xl mx-auto text-center">
      <blockquote className="text-sm xs:text-base sm:text-lg text-gray-700 bg-[#F2FAE8] border border-[#D4F0A0] rounded-xl p-5 xs:p-6 sm:p-8 mb-4 italic">
        "{items[idx].text}"
      </blockquote>
      <div className="text-sm font-semibold text-gray-800">— {items[idx].name}</div>
      <div className="mt-4 flex justify-center gap-1">
        {items.map((_, i) => (
          <button key={i} onClick={() => setIdx(i)}
            aria-label={`Go to testimonial ${i + 1}`}
            aria-current={i === idx ? 'true' : undefined}
            className="p-2 flex items-center justify-center"
          >
            <span className={`block h-2.5 w-2.5 rounded-full transition-colors ${i === idx ? 'bg-[#78C31E]' : 'bg-[#D4F0A0] hover:bg-[#A8E04A]'}`} />
          </button>
        ))}
      </div>
    </div>
  )
}

// Section shells. Keep them at module scope: declared inside Home they were a
// new component type on every render, so each slide change or keystroke
// remounted every section, which dropped focus from the newsletter field.
const Section = ({ children, className = '' }) => (
  <div className={`bg-white rounded-2xl p-6 sm:p-10 md:p-14 shadow-sm border border-gray-100 mb-10 sm:mb-16 ${className}`}>
    {children}
  </div>
)

const SectionHeader = ({ title, subtitle }) => (
  <div className="text-center mb-10 sm:mb-14">
    <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 mb-4 leading-tight">{title}</h2>
    {subtitle && <p className="text-lg sm:text-xl text-gray-500 font-light max-w-2xl mx-auto leading-relaxed">{subtitle}</p>}
  </div>
)

// Number pop-in: a figure that starts below the fold rises and fades in once as
// it scrolls into view. It is fully visible without JavaScript and when the
// visitor prefers reduced motion.
const StatNumber = ({ children }) => {
  const ref = useRef(null)
  const [waiting, setWaiting] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    if (el.getBoundingClientRect().top < window.innerHeight) return undefined
    setWaiting(true)
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setWaiting(false); io.disconnect() }
    }, { threshold: 0.6 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <div ref={ref} className={`text-4xl sm:text-5xl font-bold text-white mb-2 tabular-nums transition duration-500 ease-out ${waiting ? 'translate-y-3 opacity-0' : ''}`}>
      {children}
    </div>
  )
}

// A link arrow that moves a few pixels on hover or keyboard focus.
const Arrow = () => (
  <span aria-hidden="true" className="inline-block transition-transform duration-200 group-hover:translate-x-1 group-focus-visible:translate-x-1 motion-reduce:transform-none">→</span>
)

const Home = () => {
  const navigate = useNavigate()
  const [activeArea, setActiveArea] = useState(0)
  const [isVolunteerOpen, setIsVolunteerOpen] = useState(false)
  const [isPartnerOpen, setIsPartnerOpen] = useState(false)
  const [currentSlide, setCurrentSlide] = useState(0)
  const [volunteerFullName, setVolunteerFullName] = useState('')
  const [volunteerAge, setVolunteerAge] = useState('')
  const [volunteerEmail, setVolunteerEmail] = useState('')
  const [volunteerRole, setVolunteerRole] = useState('')
  const [volunteerHours, setVolunteerHours] = useState('')
  const [volunteerMotivation, setVolunteerMotivation] = useState('')
  const [volunteerDocLink, setVolunteerDocLink] = useState('')
  const [volunteerDocFile, setVolunteerDocFile] = useState(null)
  const [volunteerStatus, setVolunteerStatus] = useState('idle')
  const [partnerOrg, setPartnerOrg] = useState('')
  const [partnerName, setPartnerName] = useState('')
  const [partnerEmail, setPartnerEmail] = useState('')
  const [partnerMessage, setPartnerMessage] = useState('')
  const [partnerStatus, setPartnerStatus] = useState('idle')
  const [newsletterEmail, setNewsletterEmail] = useState('')
  const [newsletterStatus, setNewsletterStatus] = useState('idle')

  // Fluid headline gating.
  //
  // `fluidAllowed` — device qualifies: a wide viewport with a real hovering
  //   pointer. The effect responds only to pointer movement, so on touch it
  //   would burn CPU to render a static headline. Starts false, which is what
  //   the prerenderer emits, so the static HTML keeps the plain <h1>.
  // `fluidReady`   — a frame has actually been drawn in the real typeface.
  //   Only then does the <h1> fade out under the canvas, so the headline is
  //   never missing mid-load.
  // The canvas is drawn over the <h1>'s own box, at the <h1>'s own size, so
  // switching between them never moves anything.
  const [fluidAllowed, setFluidAllowed] = useState(false)
  const [fluidReady, setFluidReady] = useState(false)
  const headlineRef = useRef(null)
  const [headlinePx, setHeadlinePx] = useState(96)

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const mq = window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)')
    const apply = () => {
      if (mq.matches && headlineRef.current) {
        setHeadlinePx(parseFloat(getComputedStyle(headlineRef.current).fontSize) || 96)
      }
      setFluidAllowed(mq.matches)
      if (!mq.matches) setFluidReady(false)
    }
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [])

  // 'unsupported' covers no WebGL, no float render targets, and
  // prefers-reduced-motion — all handled inside FluidText.
  const handleFluidStatus = useCallback((status) => {
    if (status === 'ready') setFluidReady(true)
    else if (status === 'unsupported') { setFluidAllowed(false); setFluidReady(false) }
  }, [])

  // Upcoming events, soonest first. These link to standalone static pages
  // outside the React router, so they use plain <a> — a router <Link> would be
  // intercepted client-side and land on the SPA 404.
  const events = useMemo(() => ([
    {
      day: '7', month: 'Nov', year: '2026',
      flag: 'Just held',
      tag: 'Summit',
      tagClass: 'bg-[#1E963C] text-white',
      title: 'Agribusiness Summit 2026: what happened',
      desc: 'The crown of Phase 1 of our agribusiness journey, after five webinars: our first in-person Summit brought young people, farmers, founders and partners together in Accra for a panel, Spotlight talks from the field and a hands-on Agribusiness Model Canvas workshop. Phase 2, the Mentorship Programme, follows in 2027.',
      meta: '138 registrations, 13 speakers and facilitators, and 6 partners',
      href: '/reports/agribusiness-summit-2026',
      cta: 'See what happened',
      // A photo from the day, served from public/ (1600×822), shown whole.
      photo: { src: '/summit-2026/group-800.webp', srcSet: '/summit-2026/group-800.webp 800w, /summit-2026/group-1600.webp 1600w', width: 1600, height: 822, alt: 'Participants, speakers and volunteers together at the close of the Agribusiness Summit 2026.' },
    },
  ]), [])

  const slides = useMemo(() => ([
    { _path: 'v1773615456/photo_2026-03-15_22-53-09_kvzvfr.jpg', image: img('v1773615456/photo_2026-03-15_22-53-09_kvzvfr.jpg', 1280), title: 'Empowering Youth for Sustainable Change', subtitle: 'Youth-focused programs driving resilient communities across Africa.', position: 'object-center' },
    { _path: 'v1773663233/photo_4_2026-03-16_12-13-08_ox4qsx.jpg', image: img('v1773663233/photo_4_2026-03-16_12-13-08_ox4qsx.jpg', 1280), title: 'Climate Action & Environmental Stewardship', subtitle: 'Youth-led initiatives protecting our planet for future generations.', position: 'object-center' },
    { _path: 'v1760294683/SWK_at_Ga_West_n0c3fz.jpg', image: img('v1760294683/SWK_at_Ga_West_n0c3fz.jpg', 1280), title: 'Building Resilient Communities', subtitle: 'Connecting young people across Ghana and Africa for lasting impact.', position: 'object-center' },
    { _path: 'v1773615456/photo_2026-03-15_22-53-24_iqemaf.jpg', image: img('v1773615456/photo_2026-03-15_22-53-24_iqemaf.jpg', 1280), title: 'Agribusiness Development', subtitle: 'Equipping youth with the knowledge and tools to thrive in agribusiness.', position: 'object-top' },
    { _path: 'v1773660247/photo_2026-03-16_11-22-15_enjvh6.jpg', image: img('v1773660247/photo_2026-03-16_11-22-15_enjvh6.jpg', 1280), title: 'Technology & Innovation', subtitle: 'Building digital skills and solutions for sustainable development.', position: 'object-center' },
  ]), [])

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') { setIsVolunteerOpen(false); setIsPartnerOpen(false) } }
    window.addEventListener('keydown', onKey)
    const id = setInterval(() => setCurrentSlide((prev) => (prev + 1) % slides.length), 6000)
    return () => { clearInterval(id); window.removeEventListener('keydown', onKey) }
  }, [slides.length])

  const handleVolunteerSubmit = async (e) => {
    e.preventDefault()
    setVolunteerStatus('sending')
    try {
      await sendEmail({
        _subject: `Volunteer Application — ${volunteerFullName}`,
        name: volunteerFullName,
        age: volunteerAge,
        email: volunteerEmail,
        role: volunteerRole || 'N/A',
        hours_per_week: volunteerHours || 'N/A',
        motivation: volunteerMotivation,
        document_link: volunteerDocLink || 'N/A',
        file_name: volunteerDocFile?.name || 'N/A',
        form_type: 'Volunteer Application',
      })
      trackConversion('volunteer_signup', { role: volunteerRole || 'N/A' })
      setVolunteerStatus('success')
    } catch {
      setVolunteerStatus('error')
    }
  }

  const handlePartnerSubmit = async (e) => {
    e.preventDefault()
    setPartnerStatus('sending')
    try {
      await sendEmail({
        _subject: `Partnership Inquiry — ${partnerOrg}`,
        organisation: partnerOrg,
        contact_name: partnerName,
        email: partnerEmail,
        message: partnerMessage,
        form_type: 'Partnership Inquiry',
      })
      trackConversion('partnership_inquiry', { organisation: partnerOrg })
      setPartnerStatus('success')
    } catch {
      setPartnerStatus('error')
    }
  }

  const handleNewsletterSubmit = async (e) => {
    e.preventDefault()
    setNewsletterStatus('sending')
    try {
      await subscribeContact(newsletterEmail)
      trackConversion('newsletter_signup')
      setNewsletterStatus('success')
      setNewsletterEmail('')
    } catch {
      setNewsletterStatus('error')
    }
  }

  const resetVolunteer = () => { setVolunteerFullName(''); setVolunteerAge(''); setVolunteerEmail(''); setVolunteerRole(''); setVolunteerHours(''); setVolunteerMotivation(''); setVolunteerDocLink(''); setVolunteerDocFile(null); setVolunteerStatus('idle') }
  const resetPartner = () => { setPartnerOrg(''); setPartnerName(''); setPartnerEmail(''); setPartnerMessage(''); setPartnerStatus('idle') }

  const videoProjects = [
    { id: 'taka', bg: 'bg-[#F2FAE8]', border: 'border-[#D4F0A0]', ytId: 'mqVJMGlINt4', title: 'Taka Kipawa App', description: 'Digital solutions for waste management and circular economy.' },
    { id: 'circular', bg: 'bg-[#F2FAE8]', border: 'border-[#D4F0A0]', ytId: '2SIXUJJppP4', title: 'Circular Economy Innovation', description: 'Youth-led solutions for sustainable consumption and waste reduction.' },
    { id: 'climate', bg: 'bg-[#F2FAE8]', border: 'border-[#D4F0A0]', ytId: 'GAE6AL3NWBo', title: 'Climate Action', description: 'Children advocating for environmental protection and climate action.' },
    { id: 'galamsey', bg: 'bg-[#F2FAE8]', border: 'border-[#D4F0A0]', ytId: 'zDywICh3Ay0', title: 'Fight Against Galamsey', description: "Youth voices against illegal mining to protect Ghana's natural resources." },
  ]

  return (
    <main className="min-h-screen swk-weave">
      <Seo
        title="SWK Ghana – Empowering Youth for Sustainable Change"
        description="SWK Ghana is a youth-focused nonprofit empowering young people across Ghana and Africa through climate action, circular economy, agribusiness, technology, and community development."
        path="/"
      />
      <div className="px-0 pb-0">

        {/* ══ 1. HERO SLIDER ══════════════════════════════════════════════════ */}
        {/* Deep green behind the photos, so the hero is on-brand even before the first image arrives */}
        <div className="relative w-full h-screen min-h-[600px] max-h-[900px] overflow-hidden bg-[#0C2E11]">
          {slides.map((s, idx) => (
            <img key={s.image} src={s.image}
              srcSet={heroSrcset(s._path)}
              sizes="100vw"
              alt={s.title}
              fetchPriority={idx === 0 ? 'high' : 'low'}
              loading={idx === 0 ? 'eager' : 'lazy'}
              decoding={idx === 0 ? 'sync' : 'async'}
              className={`absolute inset-0 w-full h-full object-cover ${s.position || 'object-center'} transition-opacity duration-1000 ${idx === currentSlide ? 'opacity-100' : 'opacity-0'}`}
            />
          ))}
          {/* Flat dark scrim so the headline stays readable over any photo */}
          <div className="absolute inset-0 bg-black/55" />

          {/* Hero content. Nothing here changes size after the first paint, so
              the page never jumps as it loads or as the slides turn. */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-5 sm:px-10">
            {/* The fluid effect draws the headline into a WebGL canvas, which
                crawlers and screen readers cannot read. So the real <h1> always
                stays in the DOM: it is the visible headline until the canvas
                reports a drawn frame, and then fades out beneath it. If WebGL is
                missing or the visitor prefers reduced motion, the canvas
                reports 'unsupported' and the <h1> simply stays. */}
            <div className="relative grid w-full max-w-5xl mb-6">
              {slides.map((s) => (
                <span key={s._path} aria-hidden="true" className={`invisible [grid-area:1/1] ${HERO_HEADLINE}`}>
                  {s.title}
                </span>
              ))}
              <h1
                ref={headlineRef}
                className={`[grid-area:1/1] flex items-center justify-center text-white transition-opacity duration-700 ${HERO_HEADLINE} ${fluidReady ? 'opacity-0' : 'opacity-100'}`}
              >
                {slides[currentSlide].title}
              </h1>
              {fluidAllowed && (
                <div
                  aria-hidden="true"
                  className={`absolute inset-0 transition-opacity duration-700 ${fluidReady ? 'opacity-100' : 'opacity-0'}`}
                >
                  <Suspense fallback={null}>
                    <FluidText
                      text={slides[currentSlide].title}
                      color="#FFFFFF"
                      paletteColors={['#78C31E', '#A8E04A', '#1E963C', '#D4F0A0', '#2E7D32']}
                      font={{ fontFamily: 'Ubuntu', fontWeight: 700, lineHeight: '1.05em', textAlign: 'center' }}
                      minFontSize={headlinePx}
                      maxFontSize={headlinePx}
                      padding={0}
                      onStatus={handleFluidStatus}
                    />
                  </Suspense>
                </div>
              )}
            </div>
            <div className="grid w-full max-w-2xl mb-10">
              {slides.map((s) => (
                <span key={s._path} aria-hidden="true" className={`invisible [grid-area:1/1] ${HERO_SUBTITLE}`}>
                  {s.subtitle}
                </span>
              ))}
              <p className={`[grid-area:1/1] flex items-center justify-center text-white/80 ${HERO_SUBTITLE}`}>
                {slides[currentSlide].subtitle}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button className="btn-gradient text-base sm:text-lg px-8 py-4 rounded-xl" onClick={() => navigate('/get-involved')}>
                Get Involved
              </button>
              <button
                className="border-2 border-white text-white hover:bg-white hover:text-[#1E963C] px-8 py-4 rounded-xl font-bold transition-all text-base sm:text-lg"
                onClick={() => navigate('/about')}>
                Learn More
              </button>
            </div>
          </div>

          {/* Slide dots */}
          <div className="absolute inset-x-0 bottom-8 flex justify-center gap-2">
            {slides.map((_, idx) => (
              <button key={idx} onClick={() => setCurrentSlide(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className="p-2.5">
                <span className={`block rounded-full transition-all duration-300 ${idx === currentSlide ? 'bg-white w-8 h-2' : 'bg-white/40 w-2 h-2 hover:bg-white/70'}`} />
              </button>
            ))}
          </div>

          {/* Flow, the signature pattern, as a ribbon along the hero's edge */}
          <FlowStrip className="absolute inset-x-0 bottom-0 h-2.5" />
        </div>

        <div className="swk-shell pt-12 sm:pt-16">

        {/* ══ 1b. UPCOMING EVENTS ═════════════════════════════════════════════
             Top billing, directly under the hero: these are time-bound and are
             the main thing we want a first-time visitor to act on. Replaces the
             old featured-summit block and the events list further down, so
             there is one authoritative place for what is coming up. */}
        <div className="mb-10 sm:mb-16">
          <div className="text-center mb-6 sm:mb-8">
            <h2 className="text-2xl xs:text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 leading-tight">
              {events.some((e) => e.photo) ? 'Fresh from the Summit' : 'Join us next'}
            </h2>
          </div>

          {/* A lone event with a flyer or photo gets the wide layout: the image
              beside the details on large screens, above them on small ones. */}
          <div className={`grid grid-cols-1 gap-5 xs:gap-6 ${events.length > 1 ? 'lg:grid-cols-2' : (events[0]?.flyer || events[0]?.photo) ? 'max-w-5xl mx-auto' : 'max-w-3xl mx-auto'}`}>
            {events.map((e) => {
              const wide = (e.flyer || e.photo) && events.length === 1
              return (
                <a
                  key={e.href}
                  href={e.href}
                  className={`group flex flex-col ${wide ? 'lg:grid lg:grid-cols-2 lg:items-center lg:gap-10' : ''} bg-[#0C2E11] rounded-2xl border border-[#78C31E]/40 p-6 xs:p-8 sm:p-10 no-underline hover:border-[#78C31E] hover:-translate-y-1 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#78C31E]`}
                >
                  {e.flyer && (
                    <img
                      src={img(e.flyer, 800)}
                      srcSet={srcset(e.flyer, [480, 800, 1200])}
                      sizes={wide ? '(min-width: 1024px) 452px, (min-width: 640px) 512px, calc(100vw - 80px)' : '(min-width: 1024px) 480px, calc(100vw - 80px)'}
                      width="2160"
                      height="2160"
                      alt={`${e.title} flyer`}
                      loading="lazy"
                      decoding="async"
                      className={`w-full h-auto max-w-lg mx-auto mb-6 rounded-xl shadow-xl shadow-black/30 ${wide ? 'lg:max-w-none lg:mb-0' : ''}`}
                    />
                  )}
                  {e.photo && (
                    <img
                      src={e.photo.src}
                      srcSet={e.photo.srcSet}
                      sizes={wide ? '(min-width: 1024px) 452px, (min-width: 640px) 512px, calc(100vw - 80px)' : '(min-width: 1024px) 480px, calc(100vw - 80px)'}
                      width={e.photo.width}
                      height={e.photo.height}
                      alt={e.photo.alt}
                      loading="lazy"
                      decoding="async"
                      className={`w-full h-auto max-w-lg mx-auto mb-6 rounded-xl shadow-xl shadow-black/30 ${wide ? 'lg:max-w-none lg:mb-0' : ''}`}
                    />
                  )}

                  <div className="flex flex-col flex-1 text-center">
                    {/* The flag sits in the date row rather than the card's
                        corner, where it would cover the flyer's partner logos. */}
                    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-3 mb-5">
                      <div className="flex-shrink-0 flex flex-col items-center justify-center bg-white/10 border border-white/20 rounded-xl px-4 py-2.5 text-center">
                        <span className="text-2xl xs:text-3xl font-bold text-white leading-none">{e.day}</span>
                        <span className="text-xs font-bold text-white/75 uppercase tracking-wide mt-1">
                          {e.month} {e.year}
                        </span>
                      </div>
                    </div>

                    <h3 className="text-xl xs:text-2xl sm:text-3xl font-bold text-white mb-3 leading-tight">
                      {e.title}
                    </h3>
                    <p className="text-sm xs:text-base text-white/75 leading-relaxed mb-4 flex-1">{e.desc}</p>
                    <p className="text-xs xs:text-sm text-[#A8E04A] font-semibold mb-5">{e.meta}</p>

                    <span className="self-center inline-flex items-center gap-2 bg-[#78C31E] group-hover:bg-[#8AD62B] text-[#123D16] text-sm xs:text-base font-bold px-5 py-2.5 rounded-full transition-colors">
                      {e.cta} <span aria-hidden="true">→</span>
                    </span>
                  </div>
                </a>
              )
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-8">
            <button className="btn-gradient text-sm xs:text-base px-6 xs:px-8 py-2.5 xs:py-3" onClick={() => navigate('/get-involved')}>
              Get Notified About Events
            </button>
            <a
              href="https://chat.whatsapp.com/LrSVJrNFHGY6kdPnW8xoTu?mode=gi_t"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-sm xs:text-base font-semibold text-[#0C2E11] bg-[#25D366] hover:bg-[#1ebe5d] px-6 xs:px-8 py-2.5 xs:py-3 rounded-xl transition-colors"
            >
              <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z" />
              </svg>
              Join our WhatsApp Community
            </a>
          </div>
        </div>

        {/* ══ 2. IMPACT STATS ═════════════════════════════════════════════════ */}
        <FlowPanel className="p-8 sm:p-12 mb-10 sm:mb-16">
          <div className="max-w-5xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-6 sm:gap-10 text-center">
            {[
              { n: '300+', label: 'People Impacted' },
              { n: '223', label: 'WhatsApp Community' },
              { n: '100+', label: 'Women Impacted' },
              { n: '5', label: 'Program Editions' }
            ].map((s, i) => (
              <div key={i}>
                <StatNumber>{s.n}</StatNumber>
                <div className="text-sm sm:text-base text-white/85 font-light">{s.label}</div>
              </div>
            ))}
          </div>
        </FlowPanel>

        {/* ══ 3. ABOUT US SNAPSHOT ════════════════════════════════════════════ */}
        <Section>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 sm:gap-16 items-center">
            {/* Image */}
            <div className="overflow-hidden rounded-2xl order-2 lg:order-1 h-full">
              <img
                src={img('v1773615639/photo_2026-03-15_23-00-07_ggjpdz.jpg', 900)}
                srcSet={srcset('v1773615639/photo_2026-03-15_23-00-07_ggjpdz.jpg', [480, 768, 900])}
                sizes="(max-width: 1024px) 100vw, 50vw"
                alt="SWK Ghana team"
                className="w-full h-full min-h-[400px] object-cover"
                loading="lazy"
                decoding="async"
              />
            </div>
            {/* Text */}
            <div className="order-1 lg:order-2 text-center">
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 mb-6 leading-tight">
                Building Africa's Next Generation of Changemakers
              </h2>
              <p className="text-lg text-gray-500 font-light leading-relaxed mb-4">
                SWK Ghana is a youth-focused nonprofit founded in Accra, Ghana. We empower young people aged 15–35 to lead sustainable change through programs in agribusiness, climate action, circular economy, technology, and community development.
              </p>
              <p className="text-lg text-gray-500 font-light leading-relaxed mb-8">
                Founded in 2024, our vision is a thriving Africa where empowered youth shape resilient communities and rewrite the future of the continent.
              </p>
              <div className="flex flex-wrap justify-center gap-3 mb-8">
                {[
                  { label: 'Founded', value: '2024' },
                  { label: 'Based in', value: 'Accra, Ghana' },
                  { label: 'Target', value: 'Ages 15–35' },
                  { label: 'Vision', value: 'Pan-African' },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-[#F2FAE8] border border-[#D4F0A0] rounded-xl px-4 py-3 text-center">
                    <div className="text-sm text-gray-700 mb-0.5">{label}</div>
                    <div className="text-sm font-bold text-[#17702D]">{value}</div>
                  </div>
                ))}
              </div>
              <button className="btn-gradient text-base px-8 py-4" onClick={() => navigate('/about')}>
                Learn More About Us →
              </button>
            </div>
          </div>
        </Section>

        {/* ══ 4. FOCUS AREAS ══════════════════════════════════════════════════ */}
        <Section>
          <SectionHeader title="Our Focus Areas" subtitle="Six pillars driving sustainable youth development across Ghana and Africa, led by agribusiness." />
          {/* Image accordion on wide screens: the panel you point at or tab to widens. */}
          <div className="hidden lg:flex gap-3 h-[28rem]" onMouseLeave={() => setActiveArea(0)}>
            {FOCUS_AREAS.map((a, i) => {
              const open = i === activeArea
              return (
                <a
                  key={a.slug}
                  href={`/our-work/${a.slug}`}
                  onMouseEnter={() => setActiveArea(i)}
                  onFocus={() => setActiveArea(i)}
                  aria-label={a.name}
                  style={{ flex: open ? '3.2 1 0%' : '1 1 0%' }}
                  className="group relative min-w-0 overflow-hidden rounded-xl bg-[#0C2E11] transition-[flex-grow] duration-300 ease-out motion-reduce:transition-none focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#17702D]"
                >
                  <img
                    src={a.hero.src || img(a.hero.path)}
                    srcSet={a.hero.srcSet || cardSrcset(a.hero.path)}
                    sizes="(min-width: 1024px) 40vw, 100vw"
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-[#0C2E11]/90 p-4 text-white">
                    <h3 className="text-base font-bold leading-tight !text-white">{a.name}</h3>
                    <div className={`grid transition-all duration-300 ease-out motion-reduce:transition-none ${open ? 'mt-2 grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                      <div className="overflow-hidden">
                        <p className="text-sm leading-relaxed text-white/90">{a.short}</p>
                        <span className="mt-2 inline-block text-sm font-bold text-[#A8E04A]">Explore <Arrow /></span>
                      </div>
                    </div>
                  </div>
                </a>
              )
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:hidden gap-5 xs:gap-6">
            {FOCUS_AREAS.map((a) => (
              <a key={a.slug} href={`/our-work/${a.slug}`} className="group bg-white rounded-xl overflow-hidden shadow-sm border border-gray-200 hover:shadow-md hover:border-[#78C31E] transition-all flex flex-col">
                <img
                  src={a.hero.src || img(a.hero.path)}
                  srcSet={a.hero.srcSet || cardSrcset(a.hero.path)}
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  alt={a.hero.alt}
                  className="w-full h-40 object-cover"
                  loading="lazy"
                  decoding="async"
                />
                <div className="p-4 xs:p-5 text-center flex flex-col flex-1">
                  <h3 className="text-base xs:text-lg font-semibold text-gray-900 mb-2 group-hover:text-[#17702D]">{a.name}</h3>
                  <p className="text-sm text-gray-600 leading-relaxed flex-1">{a.short}</p>
                  <span className="mt-3 text-sm font-bold text-[#17702D] group-hover:underline">Explore <Arrow /></span>
                </div>
              </a>
            ))}
          </div>
        </Section>

        {/* ══ 5. PHOTO HIGHLIGHTS ═════════════════════════════════════════════ */}
        <Section>
          <SectionHeader title="Moments in Action" subtitle="A glimpse into our programs, events, and community impact across Ghana." />
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 mb-8">
            {[
              { path: 'v1773615456/photo_2026-03-15_22-53-09_kvzvfr.jpg', caption: 'Youth Empowerment' },
              { path: 'v1773663233/photo_4_2026-03-16_12-13-08_ox4qsx.jpg', caption: 'Climate Action' },
              { path: 'v1760294683/SWK_at_Ga_West_n0c3fz.jpg', caption: 'Community Engagement' },
              { path: 'v1773615456/photo_2026-03-15_22-53-24_iqemaf.jpg', caption: 'Agribusiness' },
              { path: 'v1773660247/photo_2026-03-16_11-22-33_gfsqwy.jpg', caption: 'Circular Economy' },
              { path: 'v1773615639/photo_2026-03-15_23-00-07_ggjpdz.jpg', caption: 'SWK Ghana Team' },
            ].map((photo, i) => (
              <div key={i} className="relative overflow-hidden rounded-xl cursor-pointer group aspect-square">
                <img
                  src={img(photo.path, 500)}
                  alt={photo.caption}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all duration-300 flex items-end">
                  <p className="text-white text-xs font-semibold px-3 py-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    {photo.caption}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <div className="text-center">
            <button className="btn-gradient px-8 py-3 text-base" onClick={() => navigate('/our-work')}>
              View Full Gallery →
            </button>
          </div>
        </Section>

        {/* ══ 6. PROJECTS & IMPACT ════════════════════════════════════════════ */}
        <Section>
          <SectionHeader title="Our Projects & Impact" subtitle="From agribusiness webinars to climate action — here's what we've been building." />

          {/* Featured: the Agribusiness Summit 2026. Its report and the mentorship
              form are static pages, so plain <a> rather than router links. */}
          <article className="mb-6 grid overflow-hidden rounded-2xl border border-[#D4F0A0] bg-white shadow-sm lg:grid-cols-[1.1fr_1fr]">
            <a href="/reports/agribusiness-summit-2026" tabIndex={-1} aria-hidden="true" className="block bg-[#0C2E11]">
              <img
                src="/summit-2026/group-800.webp"
                srcSet="/summit-2026/group-800.webp 800w, /summit-2026/group-1600.webp 1600w"
                sizes="(min-width: 1024px) 52vw, 100vw"
                width="1600"
                height="822"
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full min-h-[14rem] w-full object-cover"
              />
            </a>
            <div className="flex flex-col justify-center gap-4 p-6 text-center sm:p-8">
              <h3 className="text-2xl font-bold leading-tight text-gray-900 sm:text-3xl">Agribusiness Summit 2026</h3>
              <p className="text-sm leading-relaxed text-gray-600 sm:text-base">
                On 7 November 2026, our first in-person Summit in Accra crowned five webinars of sensitisation and education: a panel on
                building profitable agribusinesses, Spotlight talks from the field, and a hands-on Agribusiness Model Canvas
                workshop where groups pitched their ideas.
              </p>
              <ul className="flex flex-wrap justify-center gap-2 text-xs font-semibold text-[#17702D]">
                {['138 registrations', '62 in the room', '13 speakers and facilitators', '6 partners'].map((s) => (
                  <li key={s} className="rounded-full border border-[#C0E870] bg-[#F2FAE8] px-3 py-1">{s}</li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3 pt-1">
                <a href="/reports/agribusiness-summit-2026" className="btn-gradient rounded-xl px-5 py-2.5 text-sm font-semibold">
                  See what happened →
                </a>
                <a href="/mentorship-programme" className="text-sm font-bold text-[#17702D] hover:underline">
                  Phase 2: Mentorship Programme 2027 →
                </a>
              </div>
            </div>
          </article>

          {/* The webinar series, then our partnerships (src/data/partnerships.js),
              each linking to its full story on Our Work. */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 xs:gap-6 mb-8">
            {[
              {
                gradient: 'bg-[#F2FAE8]', border: 'border-[#D4F0A0]',
                path: EPW_POSTER_HEADER, title: 'Agribusiness Webinar Series',
                desc: 'Latest edition: Elevator Pitch Workshop with Aequitas Foundation — September 2026. An ongoing webinar series empowering youth with agribusiness knowledge and networks.', stat: '230+ Registrants',
              },
            ].map((p, i) => (
              <div key={i} className={`${p.gradient} rounded-xl border ${p.border} overflow-hidden hover:shadow-md transition-shadow flex flex-col`}>
                <img
                  src={img(p.path)}
                  srcSet={cardSrcset(p.path)}
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  alt={p.title}
                  className="w-full h-48 object-cover"
                  loading="lazy"
                  decoding="async"
                />
                <div className="p-4 xs:p-5 flex flex-col flex-1 text-center">
                  <h3 className="text-base xs:text-lg font-semibold text-gray-900 mb-1">{p.title}</h3>
                  <p className="text-xs xs:text-sm text-gray-600 leading-relaxed flex-1 mb-3">{p.desc}</p>
                  <span className="self-center text-xs font-semibold text-[#17702D] bg-[#F2FAE8] border border-[#C0E870] px-3 py-1 rounded-full">{p.stat}</span>
                  {p.title === 'Agribusiness Webinar Series' && (
                    <a
                      href="https://chat.whatsapp.com/LrSVJrNFHGY6kdPnW8xoTu?mode=gi_t"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 flex items-center gap-2 text-xs font-semibold text-[#0C2E11] bg-[#25D366] hover:bg-[#1ebe5d] px-3 py-2 rounded-lg transition-colors self-center"
                    >
                      <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/>
                      </svg>
                      Join our WhatsApp Community
                    </a>
                  )}
                </div>
              </div>
            ))}
            {PARTNERSHIPS.map((p) => {
              const cover = p.photos.find((ph) => !ph.poster)
              return (
                <Link
                  key={p.id}
                  to={`/our-work#${p.id}`}
                  className="group bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-md hover:border-[#78C31E] transition-all flex flex-col"
                >
                  <div className="overflow-hidden">
                    <img
                      src={img(cover.path)}
                      srcSet={cardSrcset(cover.path)}
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      alt={cover.alt}
                      className="w-full h-48 object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                  <div className="p-4 xs:p-5 flex flex-col flex-1 text-center">
                    <h3 className="text-base xs:text-lg font-semibold text-gray-900 mb-1">{p.title}</h3>
                    <p className="text-xs xs:text-sm text-gray-600 leading-relaxed flex-1 mb-3">{p.short}</p>
                    <span className="text-sm font-bold text-[#17702D] group-hover:text-[#1E963C]">Read the story <Arrow /></span>
                  </div>
                </Link>
              )
            })}
          </div>

          {/* Video stories */}
          <div>
            <h3 className="text-base xs:text-lg font-semibold text-gray-800 mb-4 flex items-center justify-center gap-2">
              <LuClapperboard className="h-5 w-5 text-[#17702D]" aria-hidden="true" /> Video Stories
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 xs:gap-5">
              {videoProjects.map((v) => <VideoCard key={v.id} {...v} />)}
            </div>
          </div>
        </Section>

        {/* ══ 6b. DIGITAL SOLUTIONS ══════════════════════════════════════════════ */}
        <Section>
          <SectionHeader
            title="Our Digital Solutions"
            subtitle="Technology-driven tools built by SWK Ghana to solve real community challenges."
          />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            {/* Left — app info */}
            <div className="text-center">
              <div className="flex items-center justify-center gap-3 mb-4">
                <div className="w-14 h-14 rounded-2xl bg-[#EAF6DC] flex items-center justify-center shadow-inner">
                  <LuRecycle className="h-7 w-7 text-[#17702D]" aria-hidden="true" />
                </div>
                <div className="text-left">
                  <h3 className="text-xl font-bold text-gray-900">Taka Kipawa App</h3>
                  <span className="text-xs font-semibold text-[#17702D] bg-[#F2FAE8] border border-[#D4F0A0] px-2.5 py-1 rounded-full">
                    Live & Active
                  </span>
                </div>
              </div>
              <p className="text-base text-gray-500 font-light leading-relaxed mb-4">
                Taka Kipawa — meaning <em>"Our Waste"</em> in Swahili — is SWK Ghana's waste management
                platform connecting households, waste collectors, and recyclers across Ga West Municipality.
              </p>
              <div className="grid grid-cols-2 gap-3 mb-6">
                {[
                  { icon: LuMap, label: 'Waste Mapping' },
                  { icon: LuCalendarDays, label: 'Collection Scheduling' },
                  { icon: LuRecycle, label: 'Recycler Network' },
                  { icon: LuChartColumn, label: 'Impact Tracking' },
                ].map((feature) => (
                  <div key={feature.label} className="flex items-center gap-2 bg-[#F2FAE8] border border-[#D4F0A0] rounded-xl px-3 py-2.5">
                    <feature.icon className="h-4 w-4 flex-none text-[#17702D]" aria-hidden="true" />
                    <span className="text-xs font-semibold text-[#0F5A24]">{feature.label}</span>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap justify-center gap-3">
                <a
                  href="https://takakipawa.swkghana.org"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-[#17702D] hover:bg-[#0F5A24] text-white font-bold text-sm px-6 py-3 rounded-xl transition-colors"
                >
                  Visit the app <LuExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
                <button
                  className="inline-flex items-center gap-2 border-2 border-[#78C31E] text-[#17702D] hover:bg-[#F2FAE8] font-bold text-sm px-6 py-3 rounded-xl transition-colors"
                  onClick={() => navigate('/taka-kipawa')}
                >
                  Learn More →
                </button>
              </div>
            </div>
            {/* Right — video */}
            <div className="rounded-2xl overflow-hidden shadow-md border border-[#D4F0A0]">
              <VideoCard
                bg="bg-[#F2FAE8]"
                border="border-[#D4F0A0]"
                ytId="mqVJMGlINt4"
                title="Taka Kipawa — Waste Management App"
                description="See how the Taka Kipawa app is transforming waste management in Ga West Municipality."
              />
            </div>
          </div>
        </Section>

        {/* ══ 7. WHAT WE'RE DOING ═════════════════════════════════════════════ */}
        <Section>
          <SectionHeader title="What We're Doing" subtitle="Programs and initiatives SWK Ghana is actively running right now." />
          <div className="flex flex-wrap justify-center gap-4 xs:gap-5">
            {[
              { icon: LuWheat, title: 'Agribusiness Webinar Series', desc: "Ongoing webinar series equipping youth with agribusiness knowledge, tools, and networks." },
              { icon: LuGlobe, title: 'Climate Action Campaigns', desc: 'Youth-led campaigns raising awareness about climate change and sustainable practices across Ghana.' },
              { icon: LuHandshake, title: 'Community Outreach Programs', desc: 'Grassroots programs engaging communities in sustainable development and education across Greater Accra.' },
              { icon: LuLightbulb, title: 'Skills & Leadership Workshops', desc: 'Practical workshops building leadership, entrepreneurship, and digital skills for young Ghanaians.' },
              { icon: LuMegaphone, title: 'Youth Advocacy Initiatives', desc: 'Amplifying youth voices in policy discussions on climate and sustainability at local and continental levels.' },
            ].map((a, idx) => (
              <div key={idx} className="w-full sm:w-[calc(50%-0.625rem)] lg:w-[calc(33.333%-0.834rem)] bg-[#F2FAE8] rounded-xl p-5 border border-[#D4F0A0] hover:shadow-md transition-shadow flex flex-col">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-white text-[#17702D] shadow-sm ring-1 ring-[#D4F0A0]">
                  <a.icon className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3 className="text-center text-base font-semibold text-gray-900 mb-2">{a.title}</h3>
                <p className="text-center text-xs xs:text-sm text-gray-600 leading-relaxed flex-1">{a.desc}</p>
              </div>
            ))}
          </div>
        </Section>

        {/* ══ 9. REPORTS & RESOURCES ══════════════════════════════════════════ */}
        <Section>
          <SectionHeader title="Reports & Resources" subtitle="Access our latest impact reports, annual reviews, and research publications." />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 xs:gap-6 mb-8">

            {/* Report 1 — September 2026 Elevator Pitch Workshop Report */}
            <div className="bg-[#F2FAE8] rounded-xl border border-[#D4F0A0] overflow-hidden hover:shadow-md transition-shadow flex flex-col">
              <div className="relative">
                <img
                  src={img(EPW_POSTER_HEADER)}
                  srcSet={cardSrcset(EPW_POSTER_HEADER)}
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  alt="Webinar Report: Elevator Pitch Workshop — September 2026" className="w-full h-48 object-cover" loading="lazy" decoding="async" />
              </div>
              <div className="p-4 xs:p-5 flex flex-col flex-1 text-center">
                <h3 className="text-base font-semibold text-gray-900 mb-2">Elevator Pitch Workshop — September 2026</h3>
                <p className="text-xs text-gray-600 leading-relaxed mb-4 flex-1">Our workshop with Aequitas Foundation: 30+ joined live, 63 registered from 4 countries. Who took part, what we learned, and what is next.</p>
                <div className="flex gap-2">
                  <a href="/reports/elevator-pitch-workshop-2026"
                    className="flex-1 text-center text-xs font-semibold text-[#0C2E11] bg-[#78C31E] hover:bg-[#8AD62B] px-3 py-2 rounded-lg transition-colors"><LuFileText className="inline h-3.5 w-3.5 -mt-0.5 mr-1" aria-hidden="true" />View</a>
                  <a href="/reports/SWK-Ghana-Elevator-Pitch-Workshop-Report-2026.pdf" target="_blank" rel="noopener noreferrer"
                    className="flex-1 text-center text-xs font-semibold text-[#17702D] border border-[#78C31E] hover:bg-[#F2FAE8] px-3 py-2 rounded-lg transition-colors"><LuDownload className="inline h-3.5 w-3.5 -mt-0.5 mr-1" aria-hidden="true" />PDF</a>
                </div>
              </div>
            </div>

            {/* Report 2 — Annual Report (cover = SWK team photo) */}
            <div className="bg-[#F2FAE8] rounded-xl border border-[#D4F0A0] overflow-hidden hover:shadow-md transition-shadow flex flex-col">
              <div className="relative">
                <img
                  src={img('v1773615456/photo_2026-03-15_22-53-24_iqemaf.jpg')}
                  srcSet={cardSrcset('v1773615456/photo_2026-03-15_22-53-24_iqemaf.jpg')}
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  alt="SWK Ghana Annual Report 2025"
                  className="w-full h-48 object-cover"
                  loading="lazy"
                  decoding="async"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none'
                    e.currentTarget.nextElementSibling.style.display = 'flex'
                  }}
                />
                {/* Fallback cover */}
                <div className="hidden w-full h-48 bg-[#D4F0A0] items-center justify-center">
                  <LuChartColumn className="h-12 w-12 text-[#17702D]" aria-hidden="true" />
                </div>
              </div>
              <div className="p-4 xs:p-5 flex flex-col flex-1 text-center">
                <h3 className="text-base font-semibold text-gray-900 mb-2">SWK Ghana Annual Report 2025</h3>
                <p className="text-xs text-gray-600 leading-relaxed mb-4 flex-1">Our annual review of programs, partnerships, community impact, and organizational milestones for 2025.</p>
                <div className="flex gap-2">
                  <a href="https://drive.google.com/file/d/17wNhPEXy1_VCo8uDD1rWzwRqvm8bmQx4/view?usp=sharing" target="_blank" rel="noopener noreferrer"
                    className="flex-1 text-center text-xs font-semibold text-white bg-[#17702D] hover:bg-[#0F5A24] px-3 py-2 rounded-lg transition-colors"><LuFileText className="inline h-3.5 w-3.5 -mt-0.5 mr-1" aria-hidden="true" />View</a>
                  <a href="https://drive.google.com/uc?export=download&id=17wNhPEXy1_VCo8uDD1rWzwRqvm8bmQx4" target="_blank" rel="noopener noreferrer"
                    className="flex-1 text-center text-xs font-semibold text-[#17702D] border border-[#78C31E] hover:bg-[#F2FAE8] px-3 py-2 rounded-lg transition-colors"><LuDownload className="inline h-3.5 w-3.5 -mt-0.5 mr-1" aria-hidden="true" />PDF</a>
                </div>
              </div>
            </div>

            {/* Report 3 — Coming soon */}
            <div className="bg-[#F2FAE8] rounded-xl border border-[#D4F0A0] overflow-hidden hover:shadow-md transition-shadow flex flex-col">
              <div className="h-48 bg-[#D4F0A0] flex flex-col items-center justify-center gap-2">
                <LuClipboardList className="h-12 w-12 text-[#17702D]" aria-hidden="true" />
                <span className="text-sm font-semibold text-[#0F5A24]">Coming Soon</span>
              </div>
              <div className="p-4 xs:p-5 flex flex-col flex-1 text-center">
                <h3 className="text-base font-semibold text-gray-900 mb-2">Youth Development Program Summary</h3>
                <p className="text-xs text-gray-600 leading-relaxed mb-4 flex-1">A comprehensive summary of SWK Ghana's youth development programs, reach, and outcomes across Ghana.</p>
                <span className="self-center text-xs font-semibold text-[#17702D] bg-[#F2FAE8] border border-[#D4F0A0] px-3 py-2 rounded-lg">Coming Soon</span>
              </div>
            </div>
          </div>
          <div className="text-center">
            <button className="btn-gradient text-sm xs:text-base px-6 xs:px-8 py-2.5 xs:py-3" onClick={() => navigate('/reports')}>
              View All Reports & Publications →
            </button>
          </div>
        </Section>

        {/* ══ 10. UN SDG ALIGNMENT (moved down) ═══════════════════════════════ */}
        <Section>
          <SectionHeader title="UN SDG Alignment" subtitle="SWK Ghana's mission directly contributes to eight Sustainable Development Goals." />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 xs:gap-8 items-center">
            <div className="overflow-hidden rounded-xl border border-gray-200">
              <img
                src={img('v1760551738/photo_2025-07-30_10-50-49_snxydg.jpg', 900)}
                srcSet={srcset('v1760551738/photo_2025-07-30_10-50-49_snxydg.jpg', [480, 768, 900])}
                sizes="(max-width: 1024px) 100vw, 50vw"
                alt="SWK team" className="w-full h-auto" loading="lazy" decoding="async" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { n: '4', title: 'Quality Education', color: 'bg-[#F2FAE8] text-[#17702D] border-[#D4F0A0]' },
                { n: '8', title: 'Decent Work & Economic Growth', color: 'bg-[#F2FAE8] text-[#0F5A24] border-[#D4F0A0]' },
                { n: '10', title: 'Reduced Inequalities', color: 'bg-[#F2FAE8] text-[#0F5A24] border-[#D4F0A0]' },
                { n: '11', title: 'Sustainable Cities', color: 'bg-[#F2FAE8] text-[#0F5A24] border-[#D4F0A0]' },
                { n: '12', title: 'Responsible Consumption', color: 'bg-[#F2FAE8] text-[#17702D] border-[#D4F0A0]' },
                { n: '13', title: 'Climate Action', color: 'bg-[#F2FAE8] text-[#0F5A24] border-[#D4F0A0]' },
                { n: '15', title: 'Life on Land', color: 'bg-[#F2FAE8] text-[#17702D] border-[#D4F0A0]' },
                { n: '17', title: 'Partnerships for the Goals', color: 'bg-[#F2FAE8] text-[#0F5A24] border-[#D4F0A0]' },
              ].map((g, i) => (
                <div key={i} className={`flex items-center gap-3 rounded-xl border ${g.color} p-3`}>
                  <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-white shadow-inner border flex-shrink-0">
                    <span className="font-bold text-base">{g.n}</span>
                  </div>
                  <div className="font-medium text-sm leading-tight">{g.title}</div>
                </div>
              ))}
            </div>
          </div>
        </Section>

        {/* ══ 11. FAQs ═════════════════════════════════════════════════════════ */}
        <Section>
          <h2 className="text-xl xs:text-2xl sm:text-3xl font-bold text-gray-900 mb-6 xs:mb-8 text-center">FAQs</h2>
          <Faqs />
        </Section>

        {/* ══ 12. TESTIMONIALS ════════════════════════════════════════════════ */}
        <Section>
          <h2 className="text-xl xs:text-2xl sm:text-3xl font-bold text-gray-900 mb-6 xs:mb-8 text-center">What People Say</h2>
          <Testimonials />
        </Section>

        {/* ══ 12b. WELCOME NEW VOLUNTEERS ═════════════════════════════════════ */}
        <Section>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 sm:gap-14 items-center">
            {/* Flyer image */}
            <div className="order-2 lg:order-1">
              <img
                src={img('v1785748363/SWK_Ghana_Vols_re2vg6.png', 900)}
                srcSet={srcset('v1785748363/SWK_Ghana_Vols_re2vg6.png', [480, 768, 900])}
                sizes="(max-width: 1024px) 100vw, 50vw"
                alt="Welcome to the team — Moses B. Agyapong, Esther Antonio, and Prince Laar join SWK Ghana as volunteers"
                className="w-full h-auto rounded-2xl shadow-md border border-gray-100"
                loading="lazy"
                decoding="async"
              />
            </div>
            {/* Text */}
            <div className="order-1 lg:order-2 text-center">
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 mb-6 leading-tight">
                Welcome to the Team
              </h2>
              <p className="text-lg text-gray-500 font-light leading-relaxed mb-4">
                We welcome <strong className="text-gray-800 font-semibold">Moses B. Agyapong</strong> (Research &amp; Development),{' '}
                <strong className="text-gray-800 font-semibold">Esther Antonio</strong> (Communications &amp; Media), and{' '}
                <strong className="text-gray-800 font-semibold">Prince Laar</strong> (Communications &amp; Media) as our newest volunteers.
              </p>
              <p className="text-lg text-gray-500 font-light leading-relaxed mb-8">
                The mission grows stronger with every person who joins it — we're glad to be building this with you.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <button className="btn-gradient text-base px-8 py-4" onClick={() => navigate('/team')}>
                  Meet the Full Team →
                </button>
                <button
                  className="border-2 border-[#78C31E] text-[#17702D] hover:bg-[#78C31E] hover:text-[#0C2E11] px-8 py-4 rounded-xl font-semibold transition-all duration-200"
                  onClick={() => setIsVolunteerOpen(true)}
                >
                  Become a Volunteer
                </button>
              </div>
            </div>
          </div>
        </Section>

        {/* ══ 13. PARTNERS ════════════════════════════════════════════════════ */}
        <Section>
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-10 text-center">Partners & Supporters</h2>
          <div className="flex flex-wrap justify-center items-center gap-y-6 sm:gap-y-8">
            {[
              { src: img('v1773661462/AEQUITAS-08-1536x361_pcxgvy.png', 400), alt: 'Aequitas Foundation' },
              { src: img('v1773661462/1715875277298_tjdnsb.jpg', 400), alt: 'Agribusiness e-Academy' },
              { src: img('v1773661461/cropped-tglc-logo-q1ubu2o8mbbpktpnzd608sx1q4jd6s8hmd4b4yek8w_vilk2e.png', 400), alt: 'The GracedLife Leadership Centre' },
              { src: img('v1773661734/World-Inspiring-Network-Logo-1024x366_v8it3x.png', 400), alt: 'World Inspiring Network' },
              { src: img('v1773661462/311331075_3157445151233536_1506695373056214199_n_lqwu03.jpg', 400), alt: 'Charter House Ghana' },
              { src: flyerLogo('c_crop,x_1538,y_150,w_305,h_106'), alt: 'Calidad Farms Ltd' },
              { src: flyerLogo('c_crop,x_1888,y_122,w_160,h_160'), alt: 'The Food Discourse' },
            ].map(({ src, alt }) => (
              <div key={alt} className="basis-1/2 sm:basis-1/3 md:basis-1/4 flex items-center justify-center p-3">
                <img
                  src={src}
                  alt={alt}
                  className="max-h-20 w-auto object-contain opacity-90 hover:opacity-100 transition"
                  loading="lazy"
                  title={alt}
                />
              </div>
            ))}
          </div>
        </Section>

        {/* ══ 14. NEWSLETTER ══════════════════════════════════════════════════ */}
        <Section>
          <h2 className="text-xl xs:text-2xl sm:text-3xl font-bold text-gray-900 mb-3 text-center">Newsletter</h2>
          <p className="text-sm xs:text-base text-gray-600 mb-6 text-center max-w-2xl mx-auto">Sign up to receive updates and news from SWK Ghana directly in your inbox.</p>
          {newsletterStatus === 'success' ? (
            <div className="text-center py-4">
              <span className="text-[#17702D] font-semibold text-lg"><LuCircleCheck className="mr-1.5 inline h-5 w-5 -mt-0.5" aria-hidden="true" />You're subscribed. Welcome to the SWK Ghana community.</span>
            </div>
          ) : (
            <form className="max-w-xl mx-auto flex flex-col sm:flex-row gap-3" onSubmit={handleNewsletterSubmit}>
              <label htmlFor="newsletter-email" className="sr-only">Email address</label>
              <input
                id="newsletter-email"
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="your.email@example.com"
                className="flex-1 px-4 py-3 text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#78C31E] focus:border-[#78C31E]"
              />
              <button type="submit" disabled={newsletterStatus === 'sending'}
                className="btn-gradient px-6 py-3 rounded-xl text-sm disabled:opacity-60 disabled:cursor-not-allowed">
                {newsletterStatus === 'sending' ? 'Subscribing...' : 'Subscribe'}
              </button>
            </form>
          )}
          {newsletterStatus === 'error' && (
            <p className="text-center text-sm text-red-500 mt-2">Something went wrong. Please try again.</p>
          )}
        </Section>

        {/* ══ 15. CTA ═════════════════════════════════════════════════════════ */}
        <FlowPanel className="text-center py-10 sm:py-16 mb-10 sm:mb-16 px-6 sm:px-12">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-4">Join the Movement</h2>
          <p className="text-lg sm:text-xl text-white/90 font-light mb-10 max-w-2xl mx-auto">Give your time, your skills or your support to young people building agribusinesses and cleaner communities in Ghana.</p>
          <div className="flex flex-col gap-4 justify-center items-stretch max-w-xs mx-auto sm:max-w-none sm:flex-row sm:items-center">
            <button className="bg-white text-[#17702D] font-bold text-base px-8 py-4 rounded-xl hover:bg-gray-100 transition-colors w-full sm:w-auto" onClick={() => setIsVolunteerOpen(true)}>Volunteer Today</button>
            <button className="border-2 border-white text-white hover:bg-white hover:text-[#1E963C] px-8 py-4 rounded-xl font-bold transition-colors text-base w-full sm:w-auto" onClick={() => setIsPartnerOpen(true)}>Partner With Us</button>
            <a
              href="https://chat.whatsapp.com/LrSVJrNFHGY6kdPnW8xoTu?mode=gi_t"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 text-base font-bold text-[#0C2E11] bg-[#25D366] hover:bg-[#1ebe5d] px-8 py-4 rounded-xl transition-colors w-full sm:w-auto"
            >
              <svg className="h-5 w-5 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/>
              </svg>
              Join our WhatsApp Community
            </a>
          </div>
        </FlowPanel>

        </div>{/* end inner padding div */}

      </div>{/* end outer wrapper */}

      {/* VOLUNTEER MODAL */}
      {isVolunteerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/50" onClick={() => setIsVolunteerOpen(false)} />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-xl mx-auto p-5 xs:p-6 sm:p-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold text-gray-900">Volunteer Sign-Up</h3>
              <button className="text-gray-500 hover:text-gray-600 text-xl" aria-label="Close volunteer form" onClick={() => { setIsVolunteerOpen(false); resetVolunteer() }}>✕</button>
            </div>
            {volunteerStatus === 'success' ? (
              <div className="flex flex-col items-center py-10 text-center">
                <div className="w-14 h-14 bg-[#F2FAE8] rounded-full flex items-center justify-center mb-3">
                  <svg className="w-7 h-7 text-[#17702D]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h4 className="text-lg font-semibold text-gray-900 mb-2">Application received</h4>
                <p className="text-sm text-gray-600 mb-5">Thank you, {volunteerFullName.split(' ')[0]}! We'll be in touch soon.</p>
                <button onClick={() => { setIsVolunteerOpen(false); resetVolunteer() }} className="btn-gradient px-6 py-2 text-sm">Close</button>
              </div>
            ) : (
            <form className="space-y-4" onSubmit={handleVolunteerSubmit}>
              <div>
                <label htmlFor="vol-name" className="block text-sm font-medium text-gray-700 mb-1">Full name</label>
                <input required id="vol-name" type="text" value={volunteerFullName} onChange={(e) => setVolunteerFullName(e.target.value)} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#78C31E]" placeholder="Your full name" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="vol-age" className="block text-sm font-medium text-gray-700 mb-1">Age</label>
                  <input required id="vol-age" type="number" min={10} max={120} value={volunteerAge} onChange={(e) => setVolunteerAge(e.target.value)} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#78C31E]" placeholder="e.g. 24" />
                </div>
                <div>
                  <label htmlFor="vol-email" className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input required id="vol-email" type="email" value={volunteerEmail} onChange={(e) => setVolunteerEmail(e.target.value)} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#78C31E]" placeholder="you@email.com" />
                </div>
              </div>
              <div>
                <label htmlFor="vol-role" className="block text-sm font-medium text-gray-700 mb-1">Preferred volunteer role *</label>
                <select required id="vol-role" value={volunteerRole} onChange={(e) => setVolunteerRole(e.target.value)} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#78C31E] bg-white">
                  <option value="">— Select a role —</option>
                  <option>Media & Communications</option>
                  <option>Programs & Events</option>
                  <option>Agribusiness & Agriculture</option>
                  <option>Climate & Environment</option>
                  <option>Technology & Innovation</option>
                  <option>Community Outreach</option>
                  <option>Research & Documentation</option>
                  <option>Fundraising & Partnerships</option>
                  <option>Admin & Operations</option>
                  <option>Open to Any Role</option>
                </select>
              </div>
              <div>
                <label htmlFor="vol-hours" className="block text-sm font-medium text-gray-700 mb-1">Hours available per week *</label>
                <select required id="vol-hours" value={volunteerHours} onChange={(e) => setVolunteerHours(e.target.value)} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#78C31E] bg-white">
                  <option value="">— Select hours —</option>
                  <option>1–3 hours</option>
                  <option>4–6 hours</option>
                  <option>7–10 hours</option>
                  <option>10+ hours</option>
                  <option>Flexible / Project-based</option>
                </select>
              </div>
              <div>
                <label htmlFor="vol-motivation" className="block text-sm font-medium text-gray-700 mb-1">Why do you want to volunteer? *</label>
                <textarea required id="vol-motivation" rows={3} value={volunteerMotivation} onChange={(e) => setVolunteerMotivation(e.target.value)} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#78C31E]" placeholder="Tell us about your passion and what you'd like to contribute…" />
              </div>
              <div className="space-y-2">
                <div>
                  <label htmlFor="vol-file" className="block text-sm font-medium text-gray-700 mb-1">Upload CV / Resume <span className="text-gray-500 font-normal">(optional)</span></label>
                  <input id="vol-file" type="file" accept=".pdf,.doc,.docx" onChange={(e) => setVolunteerDocFile(e.target.files?.[0] || null)} className="w-full px-3 py-2 border rounded-lg bg-white text-sm" />
                  <p className="text-xs text-gray-500 mt-0.5">PDF or Word document</p>
                </div>
                <div>
                  <label htmlFor="vol-link" className="block text-sm font-medium text-gray-700 mb-1">Or paste a link <span className="text-gray-500 font-normal">(Google Drive, LinkedIn, etc.)</span></label>
                  <input id="vol-link" type="url" value={volunteerDocLink} onChange={(e) => setVolunteerDocLink(e.target.value)} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#78C31E]" placeholder="https://drive.google.com/…" />
                </div>
              </div>
              {volunteerStatus === 'error' && (
                <p className="text-xs text-red-500">Something went wrong. Please try again.</p>
              )}
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" className="px-4 py-2 rounded-lg border text-gray-700" onClick={() => { resetVolunteer(); setIsVolunteerOpen(false) }}>Cancel</button>
                <button type="submit" disabled={volunteerStatus === 'sending'} className="btn-gradient px-5 py-2 disabled:opacity-60">
                  {volunteerStatus === 'sending' ? 'Sending...' : 'Send Application'}
                </button>
              </div>
            </form>
            )}
          </div>
        </div>
      )}

      {/* PARTNER MODAL */}
      {isPartnerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/50" onClick={() => { setIsPartnerOpen(false); resetPartner() }} />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-xl mx-auto p-5 xs:p-6 sm:p-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold text-gray-900">Partnership Inquiry</h3>
              <button className="text-gray-500 hover:text-gray-600 text-xl" aria-label="Close partnership form" onClick={() => { setIsPartnerOpen(false); resetPartner() }}>✕</button>
            </div>
            {partnerStatus === 'success' ? (
              <div className="flex flex-col items-center py-10 text-center">
                <div className="w-14 h-14 bg-[#F2FAE8] rounded-full flex items-center justify-center mb-3">
                  <svg className="w-7 h-7 text-[#17702D]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h4 className="text-lg font-semibold text-gray-900 mb-2">Inquiry received</h4>
                <p className="text-sm text-gray-600 mb-5">Thank you for your interest in partnering with SWK Ghana. We'll be in touch soon.</p>
                <button onClick={() => { setIsPartnerOpen(false); resetPartner() }} className="btn-gradient px-6 py-2 text-sm">Close</button>
              </div>
            ) : (
              <form className="space-y-4" onSubmit={handlePartnerSubmit}>
                <div>
                  <label htmlFor="partner-org" className="block text-sm font-medium text-gray-700 mb-1">Organization Name</label>
                  <input required id="partner-org" type="text" value={partnerOrg} onChange={(e) => setPartnerOrg(e.target.value)} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#78C31E]" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="partner-name" className="block text-sm font-medium text-gray-700 mb-1">Contact Name</label>
                    <input required id="partner-name" type="text" value={partnerName} onChange={(e) => setPartnerName(e.target.value)} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#78C31E]" />
                  </div>
                  <div>
                    <label htmlFor="partner-email" className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                    <input required id="partner-email" type="email" value={partnerEmail} onChange={(e) => setPartnerEmail(e.target.value)} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#78C31E]" />
                  </div>
                </div>
                <div>
                  <label htmlFor="partner-message" className="block text-sm font-medium text-gray-700 mb-1">How would you like to partner?</label>
                  <textarea id="partner-message" rows={4} value={partnerMessage} onChange={(e) => setPartnerMessage(e.target.value)} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#78C31E]" placeholder="Describe your partnership interest" />
                </div>
                {partnerStatus === 'error' && (
                  <p className="text-xs text-red-500">Something went wrong. Please try again.</p>
                )}
                <div className="flex justify-end gap-3 pt-2">
                  <button type="button" className="px-4 py-2 rounded-lg border text-gray-700" onClick={() => { setIsPartnerOpen(false); resetPartner() }}>Cancel</button>
                  <button type="submit" disabled={partnerStatus === 'sending'} className="btn-gradient px-5 py-2 disabled:opacity-60">
                    {partnerStatus === 'sending' ? 'Sending...' : 'Submit'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </main>
  )
}

export default Home