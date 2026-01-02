'use client';

import React, { useState, useRef, useEffect, Suspense } from 'react';
import { 
  motion, AnimatePresence, useScroll, useSpring, 
  useTransform, useMotionValue, useVelocity, useAnimationFrame 
} from 'framer-motion';
import { Canvas } from '@react-three/fiber';
import { MeshDistortMaterial, Sphere, Float } from '@react-three/drei';
import { 
  Menu, ShoppingCart, Search, X, 
  Instagram, Twitter, Facebook, ArrowRight, Star, User, Mail, Globe, CheckCircle
} from 'lucide-react';
import { doc, onSnapshot, updateDoc, increment } from "firebase/firestore";
import { db } from './lib/firebase'; 

// --- 0. UTILS ---
const wrap = (min, max, v) => {
  const rangeSize = max - min;
  return ((((v - min) % rangeSize) + rangeSize) % rangeSize) + min;
};

// --- 1. GLOBAL STYLES (ENFORCED EARTHY PALETTE) ---
const GlobalStyles = ({ colors }) => {
  const earthTheme = {
    primary: '#D9D0C5',  // Warm Oatmeal / Beige
    secondary: '#42362F', // Deep Earth Brown
    accent: '#8C7B70'     // Muted Clay
  };

  let p = colors?.primary || earthTheme.primary;
  let s = colors?.secondary || earthTheme.secondary;
  let a = colors?.accent || earthTheme.accent;

  if (p === '#F0F0EB' || p === '#1A1A1A') p = earthTheme.primary;
  if (s === '#1A1A1A' || s === '#F0F0EB') s = earthTheme.secondary;

  return (
    <style jsx global>{`
      @import url('https://fonts.cdnfonts.com/css/ocr-a-extended');
      @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@300;400;500;600&display=swap');
      
      :root {
        --bg-primary: ${p}; 
        --bg-secondary: ${s};
        --text-primary: ${s};
        --text-secondary: ${p};
        --accent: ${a};
      }

      .font-ocr { font-family: 'OCR A Extended', monospace; }
      .font-bn { font-family: 'Barlow Condensed', sans-serif; letter-spacing: -0.02em; }
      
      .film-grain {
        position: fixed; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; z-index: 9999; opacity: 0.08;
        background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E");
      }
      
      html { scroll-behavior: smooth; }
      body { background-color: var(--bg-primary); color: var(--text-primary); transition: background-color 0.5s ease, color 0.5s ease; }
    `}</style>
  );
};

// --- 2. MARQUEE ---
function ParallaxText({ children, baseVelocity = 100 }) {
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, { damping: 50, stiffness: 400 });
  const velocityFactor = useTransform(smoothVelocity, [0, 1000], [0, 5], { clamp: false });
  const x = useTransform(baseX, (v) => `${wrap(-20, -45, v)}%`);
  const directionFactor = useRef(1);
  useAnimationFrame((t, delta) => {
    let moveBy = directionFactor.current * baseVelocity * (delta / 1000);
    if (velocityFactor.get() < 0) directionFactor.current = -1;
    else if (velocityFactor.get() > 0) directionFactor.current = 1;
    moveBy += directionFactor.current * moveBy * velocityFactor.get();
    baseX.set(baseX.get() + moveBy);
  });
  return (
    <div className="overflow-hidden whitespace-nowrap flex flex-nowrap m-0 w-full">
      <motion.div className="flex flex-nowrap gap-4 md:gap-10" style={{ x }}>
        {children} {children} {children} {children}
      </motion.div>
    </div>
  );
}

// --- 3. 3D BACKGROUND ---
const ArtisticBackground = () => (
  <div className="fixed inset-0 z-0 pointer-events-none opacity-30 mix-blend-multiply">
    <Canvas>
      <ambientLight intensity={0.9} />
      <directionalLight position={[5, 10, 5]} intensity={1.5} color="#8C7B70" />
      <Suspense fallback={null}>
        <Float speed={2} rotationIntensity={0.5} floatIntensity={1.5}>
          <Sphere args={[1, 64, 64]} scale={2.8}>
            <MeshDistortMaterial color="#C8BEB0" attach="material" distort={0.3} speed={1.5} roughness={0.8} />
          </Sphere>
        </Float>
      </Suspense>
    </Canvas>
  </div>
);

// --- 4. NAVIGATION ---
const NavBar = ({ toggleMenu }) => (
  <motion.nav initial={{ y: -100 }} animate={{ y: 0 }} transition={{ duration: 0.8 }} className="fixed top-0 left-0 w-full z-50 flex justify-between items-center p-4 md:p-6 bg-[var(--bg-primary)]/90 backdrop-blur-md border-b border-[var(--bg-secondary)]/10">
    <div className="flex items-center gap-2">
      <div className="text-2xl md:text-3xl font-black tracking-tighter uppercase font-ocr text-[var(--text-primary)]">Duality</div>
    </div>
    <div className="flex gap-4 md:gap-6 items-center text-[var(--text-primary)]">
      <div className="hidden md:flex gap-8 text-sm md:text-lg font-bold uppercase font-ocr tracking-widest">
        {['Art', 'Fashion', 'Philosophy'].map((link) => (
          <a key={link} href={`#${link.toLowerCase()}`} className="hover:text-[var(--accent)] transition-colors">{link}</a>
        ))}
      </div>
      <Search className="w-5 h-5 cursor-pointer hover:text-[var(--accent)] transition-colors hidden md:block" />
      <div className="relative cursor-pointer hover:scale-105 transition-transform">
        <ShoppingCart className="w-5 h-5" />
        <span className="absolute -top-2 -right-2 bg-[var(--accent)] text-[var(--text-secondary)] text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center font-ocr">2</span>
      </div>
      <button onClick={toggleMenu}><Menu className="w-6 h-6 cursor-pointer" /></button>
    </div>
  </motion.nav>
);

const SideMenu = ({ isOpen, onClose }) => (
  <AnimatePresence>
    {isOpen && (
      <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: "spring", stiffness: 300, damping: 30 }} className="fixed top-0 right-0 h-full w-full md:w-[400px] bg-[var(--bg-secondary)] text-[var(--text-secondary)] z-[60] p-8 md:p-10 flex flex-col justify-between shadow-2xl">
        <div className="flex justify-between items-center border-b border-[var(--text-secondary)]/20 pb-6">
          <h2 className="text-xl font-bold uppercase tracking-widest font-ocr">Menu</h2>
          <X onClick={onClose} className="cursor-pointer w-8 h-8 hover:rotate-90 transition-transform" />
        </div>
        <div className="flex flex-col gap-6 text-3xl md:text-4xl font-ocr font-light">
          {['Home', 'Artworks', 'Clothing', 'Philosophy', 'Contact'].map((item, i) => (
            <motion.a key={item} href={`#${item.toLowerCase()}`} onClick={onClose} initial={{ x: 50, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: i * 0.1 }} className="hover:text-[var(--accent)] hover:translate-x-2 transition-all">{item}</motion.a>
          ))}
        </div>
        <div className="flex flex-col gap-4 text-sm font-bn text-[var(--text-secondary)]/60">
          <p>Lagos, Nigeria</p>
          <div className="flex gap-4 text-[var(--text-secondary)]">
            <Instagram className="cursor-pointer hover:text-[var(--accent)]" /> 
            <Twitter className="cursor-pointer hover:text-[var(--accent)]" /> 
            <Facebook className="cursor-pointer hover:text-[var(--accent)]" />
          </div>
        </div>
      </motion.div>
    )}
  </AnimatePresence>
);

// --- 5. HERO SECTION ---
const HeroSection = ({ heroData }) => {
  const [hoveredSide, setHoveredSide] = useState(null);
  const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 768;
  const leftWidth = hoveredSide === 'left' ? '70%' : hoveredSide === 'right' ? '30%' : '50%';
  const rightWidth = hoveredSide === 'right' ? '70%' : hoveredSide === 'left' ? '30%' : '50%';

  const fallback = "https://images.unsplash.com/photo-1547891654-e66ed7ebb968?q=80&w=2070";

  return (
    <section className="relative h-dvh w-full flex flex-col md:flex-row overflow-hidden z-10 pt-20 md:pt-0 bg-[var(--bg-primary)]">
      <div className="absolute right-6 top-1/2 -translate-y-1/2 z-40 hidden md:block mix-blend-difference pointer-events-none">
        <h1 className="text-6xl font-black tracking-widest text-[var(--bg-secondary)] opacity-10 font-ocr" style={{ writingMode: 'vertical-rl' }}>TATOO ARTS</h1>
      </div>

      <motion.div className="relative h-[50%] md:h-full bg-[var(--bg-primary)] flex items-center justify-center cursor-pointer border-b md:border-b-0 md:border-r border-[var(--text-primary)]/10 group overflow-hidden" animate={{ width: isDesktop ? leftWidth : '100%' }} onMouseEnter={() => isDesktop && setHoveredSide('left')} onMouseLeave={() => isDesktop && setHoveredSide(null)} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}>
        <div className="absolute inset-0">
           {/* eslint-disable-next-line @next/next/no-img-element */}
           <img src={heroData?.artImage || fallback} className="w-full h-full object-cover grayscale-0 md:grayscale md:group-hover:grayscale-0 transition-all duration-1000 group-hover:scale-105 opacity-80" alt="Art" />
           <div className="absolute inset-0 bg-[var(--bg-primary)]/20 md:bg-[var(--bg-primary)]/40 md:group-hover:bg-transparent transition-colors duration-500" />
        </div>
        <div className="relative z-10 text-center p-6">
          <motion.span className="text-xs font-bold tracking-[0.3em] text-[var(--text-primary)] uppercase mb-2 block font-ocr">Gallery 01</motion.span>
          <h2 className="text-4xl md:text-8xl font-ocr font-medium text-[var(--text-primary)] mb-6 tracking-tight">{heroData?.artTitle || 'Fine Art'}</h2>
          <motion.button whileHover={{ scale: 1.05 }} className="px-6 md:px-8 py-2 md:py-3 border border-[var(--text-primary)] text-[var(--text-primary)] backdrop-blur-sm hover:bg-[var(--text-primary)] hover:text-[var(--text-secondary)] transition-all uppercase tracking-widest text-xs font-bold font-ocr">Enter Gallery</motion.button>
        </div>
      </motion.div>

      <motion.div className="relative h-[50%] md:h-full bg-[var(--bg-secondary)] flex items-center justify-center cursor-pointer group overflow-hidden" animate={{ width: isDesktop ? rightWidth : '100%' }} onMouseEnter={() => isDesktop && setHoveredSide('right')} onMouseLeave={() => isDesktop && setHoveredSide(null)} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}>
        <div className="absolute inset-0">
           {/* eslint-disable-next-line @next/next/no-img-element */}
           <img src={heroData?.fashionImage || fallback} className="w-full h-full object-cover grayscale-0 md:grayscale md:group-hover:grayscale-0 transition-all duration-1000 group-hover:scale-105 opacity-80" alt="Fashion" />
           <div className="absolute inset-0 bg-[var(--bg-secondary)]/40 md:bg-[var(--bg-secondary)]/60 md:group-hover:bg-transparent transition-colors duration-500" />
        </div>
        <div className="relative z-10 text-center p-6">
          <motion.span className="text-xs font-bold tracking-[0.3em] text-[var(--text-secondary)] uppercase mb-2 block font-ocr">Collection 02</motion.span>
          <h2 className="text-4xl md:text-8xl font-ocr font-medium text-[var(--text-secondary)] mb-6 tracking-tight">{heroData?.fashionTitle || 'Apparel'}</h2>
          <motion.button whileHover={{ scale: 1.05 }} className="px-6 md:px-8 py-2 md:py-3 border border-[var(--text-secondary)] text-[var(--text-secondary)] backdrop-blur-sm hover:bg-[var(--text-secondary)] hover:text-[var(--bg-secondary)] transition-all uppercase tracking-widest text-xs font-bold font-ocr">Shop Looks</motion.button>
        </div>
      </motion.div>
    </section>
  );
};

// --- 6. INFINITE GALLERY ---
const InfiniteGallery = ({ images }) => {
  const defaultImages = [
    "https://images.unsplash.com/photo-1549490349-8643362247b5?w=500&q=60",
    "https://images.unsplash.com/photo-1551583899-d3f6258ec7c9?w=500&q=60",
  ];
  const displayImages = (images && images.length > 0) ? images : defaultImages;

  return (
    <section className="py-20 overflow-hidden bg-[var(--bg-secondary)]">
       <ParallaxText baseVelocity={-2}>
          {displayImages.map((src, i) => (
            <div key={i} className="w-50 h-75 md:w-100 md:h-125 mx-2 md:mx-4 overflow-hidden relative grayscale hover:grayscale-0 transition-all duration-500 shrink-0">
               {/* eslint-disable-next-line @next/next/no-img-element */}
               <img src={src} className="w-full h-full object-cover" alt="Gallery Item" />
               <div className="absolute inset-0 bg-[var(--bg-secondary)]/20" />
            </div>
          ))}
       </ParallaxText>
    </section>
  );
};

// --- 7. PRODUCT CARD ---
const ProductCard = ({ img, title, price, category, tag }) => (
  <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-50px" }} className="group cursor-pointer flex flex-col h-full">
    <div className="relative aspect-3/4 overflow-hidden bg-[var(--bg-secondary)]/5 mb-4 w-full">
      {tag && <span className="absolute top-2 left-2 bg-[var(--bg-primary)] text-[var(--text-primary)] text-[10px] font-bold px-3 py-1 z-10 uppercase tracking-wider font-ocr">{tag}</span>}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={img || "https://via.placeholder.com/400x600?text=No+Image"} alt={title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
      <div className="absolute bottom-0 left-0 w-full p-4 translate-y-full group-hover:translate-y-0 transition-transform duration-300 flex justify-between items-center bg-[var(--bg-primary)]/90 backdrop-blur-md">
        <span className="text-xs font-bold uppercase font-ocr text-[var(--text-primary)]">Quick Add</span>
        <div className="bg-[var(--text-primary)] text-[var(--bg-primary)] p-2 rounded-full hover:bg-[var(--accent)] hover:text-white transition-colors"><ShoppingCart size={14}/></div>
      </div>
    </div>
    <div className="flex justify-between items-start px-1 mt-auto text-[var(--text-primary)]">
      <div>
        <p className="text-[10px] text-[var(--text-primary)]/60 uppercase tracking-widest mb-1 font-bn font-bold">{category}</p>
        <h3 className="text-xl font-bn font-medium leading-none uppercase tracking-tight group-hover:underline underline-offset-4">{title}</h3>
      </div>
      <span className="font-bold text-lg font-bn tracking-tight">${price}</span>
    </div>
  </motion.div>
);

// --- 8. FEATURED ARTIST ---
const FeaturedArtist = ({ data }) => {
  const fallbackImg = "https://images.unsplash.com/photo-1551583899-d3f6258ec7c9?q=80&w=1935";
  return (
    <section className="py-24 bg-[var(--bg-secondary)] text-[var(--text-secondary)] overflow-hidden relative">
      <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
        <div className="order-2 md:order-1 relative">
           <motion.div initial={{ opacity: 0, x: -50 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} className="relative z-10">
             <span className="text-[var(--accent)] font-bold tracking-widest uppercase text-sm mb-4 block font-ocr">Artist of the Month</span>
             <h2 className="text-4xl md:text-6xl font-ocr mb-6 leading-none">{data?.name || 'Artist Name'}</h2>
             <p className="text-[var(--text-secondary)]/80 text-xl md:text-2xl leading-7 mb-8 font-bn tracking-tight">&quot;{data?.quote || 'Art is life.'}&quot;</p>
             <p className="text-sm font-ocr text-[var(--text-secondary)]/60 mb-6">{data?.bio || 'Biography text here.'}</p>
             <button className="bg-[var(--text-secondary)] text-[var(--bg-secondary)] px-8 py-4 font-bold uppercase tracking-widest hover:bg-[var(--accent)] transition-colors font-ocr text-sm">View Portfolio</button>
           </motion.div>
           <div className="absolute -top-20 -left-20 w-64 h-64 bg-[var(--accent)] opacity-20 rounded-full blur-[100px]" />
        </div>
        <div className="order-1 md:order-2 relative h-[400px] md:h-[600px] w-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={data?.image || fallbackImg} className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-700" alt="Artist" />
        </div>
      </div>
    </section>
  );
}

const TrustIndicators = () => (
    <div className="grid grid-cols-1 md:grid-cols-4 border-b border-[var(--bg-secondary)]/10 bg-[var(--bg-primary)]">
      {[
        { icon: CheckCircle, title: "Authenticity", text: "Signed certificate included." },
        { icon: User, title: "Custom Fit", text: "Tailored to your measurements." },
        { icon: Globe, title: "Global Shipping", text: "Free delivery over $200." },
        { icon: Mail, title: "24/7 Support", text: "Art advisory team on standby." },
      ].map((f, i) => (
        <div key={i} className="p-8 border-b md:border-b-0 md:border-r border-[var(--bg-secondary)]/10 last:border-r-0 text-center hover:bg-[var(--bg-secondary)]/5 transition-colors">
          <f.icon className="w-8 h-8 mx-auto mb-4 text-[var(--accent)]" />
          <h3 className="font-bold uppercase tracking-wider mb-2 text-sm font-ocr text-[var(--text-primary)]">{f.title}</h3>
          <p className="text-base font-bn tracking-tight text-[var(--text-primary)]/60">{f.text}</p>
        </div>
      ))}
    </div>
);

// --- 9. MAIN COMPONENT ---
export default function Home() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  
  // Initial State is NOW EARTHY BEIGE by default (avoids black flicker)
  const [cmsData, setCmsData] = useState({
    colors: { 
      primary: '#D9D0C5', 
      secondary: '#42362F', 
      accent: '#8C7B70' 
    }
  });

  useEffect(() => {
    try {
      const unsub = onSnapshot(doc(db, "settings", "main"), (doc) => {
        if (doc.exists()) {
          const data = doc.data();
          // SAFETY CHECK: If DB has the old black colors, IGNORE them.
          if (data.colors?.primary === '#F0F0EB' || data.colors?.primary === '#1A1A1A') {
             // Keep local beige defaults, only update content
             setCmsData(prev => ({ ...prev, ...data, colors: prev.colors }));
          } else {
             // Valid new colors or content update
             setCmsData(data);
          }
        }
      });
      return () => unsub();
    } catch (e) {
      console.log("Firebase Disconnected");
    }
  }, []);

  useEffect(() => {
    const trackVisitor = async () => {
      try {
        const hasVisited = sessionStorage.getItem("visited");
        if (!hasVisited) {
          const docRef = doc(db, "settings", "main");
          await updateDoc(docRef, { "analytics.visitors": increment(1) });
          sessionStorage.setItem("visited", "true");
        }
      } catch (error) {
        console.error("Analytics tracking skipped:", error);
      }
    };
    trackVisitor();
  }, []);

  // --- MOCK DATA FOR 4 ITEMS ---
  const defaultArtworks = [
    { id: 1, title: "Crimson Silence", price: 1250, category: "Oil on Canvas", tag: "Best Seller", img: "https://images.unsplash.com/photo-1541963463532-d68292c34b19?q=80&w=800&auto=format&fit=crop" },
    { id: 2, title: "Geometric Dreams", price: 890, category: "Mixed Media", tag: "New", img: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?q=80&w=800&auto=format&fit=crop" },
    { id: 3, title: "Fade to Black", price: 600, category: "Charcoal", img: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?q=80&w=800&auto=format&fit=crop" },
    { id: 4, title: "Liquid Gold", price: 2100, category: "Acrylic Pour", tag: "Exclusive", img: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?q=80&w=800&auto=format&fit=crop" },
  ];

  const defaultClothing = [
    { id: 1, title: "Oversized Utility Jacket", price: 185, category: "Outerwear", tag: "Limited", img:"https://images.unsplash.com/photo-1544441893-675973e31985?q=80&w=800&auto=format&fit=crop"  },
    { id: 2, title: "Graphic Noir Tee", price: 55, category: "Essentials", img: "https://images.unsplash.com/photo-1503342394128-c104d54dba01?q=80&w=800&auto=format&fit=crop" },
    { id: 3, title: "Distressed Artisan Denim", price: 140, category: "Bottoms", img: "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?q=80&w=800&auto=format&fit=crop" },
    { id: 4, title: "Canvas Tote Bag", price: 45, category: "Accessories", tag: "Eco", img: "https://images.unsplash.com/photo-1544441893-675973e31985?q=80&w=800&auto=format&fit=crop" },
  ];

  const artworks = cmsData?.artworks && cmsData.artworks.length > 0 ? cmsData.artworks : defaultArtworks;
  const clothing = cmsData?.clothing && cmsData.clothing.length > 0 ? cmsData.clothing : defaultClothing;

  return (
    <main className="min-h-screen selection:bg-[var(--accent)] selection:text-white overflow-x-hidden">
      <GlobalStyles colors={cmsData?.colors} />
      <div className="film-grain" />
      <ArtisticBackground />
      <NavBar toggleMenu={() => setIsMenuOpen(true)} />
      <SideMenu isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />

      <div id="home"><HeroSection heroData={cmsData?.hero} /></div>
      <TrustIndicators />

      <section id="artworks" className="py-24 px-6 md:px-12 max-w-400 mx-auto relative z-10">
        <div className="mb-16 md:flex justify-between items-end border-b border-[var(--text-primary)]/20 pb-6">
          <h2 className="text-3xl md:text-5xl font-ocr text-[var(--text-primary)]">Curated Artworks</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-y-12 gap-x-8">
          {artworks.map(item => <ProductCard key={item.id} {...item} />)}
        </div>
      </section>

      <InfiniteGallery images={cmsData?.marquee} />
      <FeaturedArtist data={cmsData?.artist} />

      <section id="clothing" className="py-24 px-6 md:px-12 max-w-400 mx-auto relative z-10">
         <div className="mb-16 md:flex justify-between items-end border-b border-[var(--text-primary)]/20 pb-6">
          <h2 className="text-3xl md:text-5xl font-ocr text-[var(--text-primary)]">The Atelier</h2>
        </div>
         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-y-12 gap-x-8">
          {clothing.map(item => <ProductCard key={item.id} {...item} />)}
        </div>
      </section>

      <section id="philosophy" className="py-24 bg-[var(--bg-primary)] px-6 text-center">
        <h2 className="text-3xl md:text-5xl font-ocr mb-8 text-[var(--text-primary)]">The Dual Vision</h2>
        <p className="text-xl md:text-3xl text-[var(--text-primary)]/80 font-bn tracking-tighter">We exist at the intersection of the gallery and the street.</p>
      </section>

      <footer className="bg-[var(--bg-secondary)] text-[var(--text-secondary)]/60 py-16 px-6 border-t border-[var(--text-secondary)]/10 text-sm">
        <div className="max-w-400 mx-auto grid grid-cols-1 md:grid-cols-4 gap-12">
            <div><h3 className="text-[var(--text-secondary)] font-ocr">DUALITY</h3></div>
        </div>
      </footer>
    </main>
  );
}