'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  LayoutDashboard, Image as ImageIcon, Palette, Users, 
  Save, LogOut, Upload, BarChart3, Globe, DollarSign, 
  Plus, Trash2, Loader2, Edit3 
} from 'lucide-react';
import { doc, setDoc, onSnapshot, getDoc } from "firebase/firestore";
import { signInWithEmailAndPassword, onAuthStateChanged, signOut } from "firebase/auth";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, auth, storage } from '../lib/firebase'; 

// --- STYLES ---
const AdminStyles = () => (
  <style jsx global>{`
    @import url('https://fonts.cdnfonts.com/css/ocr-a-extended');
    @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@300;400;500;600&display=swap');
    .font-ocr { font-family: 'OCR A Extended', monospace; }
    .font-bn { font-family: 'Barlow Condensed', sans-serif; }
    .glass-panel { background: rgba(255, 255, 255, 0.4); backdrop-filter: blur(10px); border: 1px solid rgba(74, 59, 50, 0.1); }
    input, textarea { transition: all 0.3s ease; color: #4A3B32; }
    input:focus, textarea:focus { border-color: #7E6E5C; background: white; }
  `}</style>
);

// --- COMPONENT: IMAGE UPLOADER ---
const ImageUpload = ({ label, currentImage, onUpload }) => {
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      const storageRef = ref(storage, `uploads/${Date.now()}_${file.name}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      onUpload(url);
    } catch (err) {
      alert("Upload Failed: " + err.message);
    }
    setUploading(false);
  };

  return (
    <div className="mb-4">
      <label className="block font-ocr text-xs uppercase mb-2 text-[#4A3B32]/70">{label}</label>
      <div className="flex items-center gap-4">
        <div className="relative w-24 h-24 bg-[#D6CEC3] border border-[#4A3B32]/20 overflow-hidden shrink-0 group">
          {currentImage ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={currentImage} alt={label || "Upload Preview"} className="w-full h-full object-cover" />
          ) : (
            <div className="flex items-center justify-center h-full text-[#4A3B32]/40"><ImageIcon size={20}/></div>
          )}
          {uploading && (
             <div className="absolute inset-0 bg-[#4A3B32]/50 flex items-center justify-center">
               <Loader2 className="animate-spin text-[#D6CEC3]" />
             </div>
          )}
        </div>
        <div className="flex-1">
          <label className="cursor-pointer bg-[#4A3B32] text-[#D6CEC3] px-4 py-2 font-ocr text-xs uppercase hover:bg-[#7E6E5C] transition-colors inline-flex items-center gap-2">
            <Upload size={14} /> {uploading ? "Uploading..." : "Select File"}
            <input type="file" className="hidden" onChange={handleFileChange} accept="image/*" disabled={uploading} />
          </label>
        </div>
      </div>
    </div>
  );
};

// --- COMPONENT: PRODUCT LIST EDITOR ---
const ProductEditor = ({ items, onChange }) => {
  const updateItem = (index, field, value) => {
    const newItems = [...items];
    newItems[index][field] = value;
    onChange(newItems);
  };

  const addItem = () => {
    onChange([...items, { id: Date.now(), title: "New Item", price: 0, category: "Category", img: "" }]);
  };

  const removeItem = (index) => {
    onChange(items.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-6">
      {items.map((item, index) => (
        <div key={item.id || index} className="glass-panel p-4 flex flex-col md:flex-row gap-4 items-start">
          <div className="shrink-0">
             <ImageUpload 
               label={`Item ${index + 1}`} 
               currentImage={item.img} 
               onUpload={(url) => updateItem(index, 'img', url)} 
             />
          </div>
          <div className="flex-1 grid grid-cols-2 gap-4 w-full">
            <input 
              type="text" value={item.title} placeholder="Title"
              onChange={(e) => updateItem(index, 'title', e.target.value)}
              className="p-2 border border-[#4A3B32]/20 bg-transparent font-bn text-lg w-full"
            />
            <input 
              type="text" value={item.category} placeholder="Category"
              onChange={(e) => updateItem(index, 'category', e.target.value)}
              className="p-2 border border-[#4A3B32]/20 bg-transparent font-bn text-sm w-full"
            />
             <input 
              type="text" value={item.tag || ''} placeholder="Tag (e.g. New)"
              onChange={(e) => updateItem(index, 'tag', e.target.value)}
              className="p-2 border border-[#4A3B32]/20 bg-transparent font-bn text-sm w-full"
            />
            <div className="relative">
              <span className="absolute left-2 top-2 text-[#4A3B32]">$</span>
              <input 
                type="number" value={item.price} placeholder="Price"
                onChange={(e) => updateItem(index, 'price', Number(e.target.value))}
                className="p-2 pl-6 border border-[#4A3B32]/20 bg-transparent font-bn text-lg w-full"
              />
            </div>
          </div>
          <button onClick={() => removeItem(index)} className="text-red-400 hover:text-red-600 p-2">
            <Trash2 size={20} />
          </button>
        </div>
      ))}
      <button onClick={addItem} className="w-full py-3 border-2 border-dashed border-[#4A3B32]/30 text-[#4A3B32]/50 font-ocr uppercase text-xs hover:border-[#7E6E5C] hover:text-[#7E6E5C] transition-all flex items-center justify-center gap-2">
        <Plus size={16} /> Add New Item
      </button>
    </div>
  );
};

// --- LOGIN SCREEN ---
const Login = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      await signInWithEmailAndPassword(auth, email, password);
      onLogin();
    } catch (err) {
      setError("Invalid Credentials: " + err.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#4A3B32] flex items-center justify-center text-[#D6CEC3] p-4">
      <div className="w-full max-w-md p-8 border border-[#7E6E5C] bg-[#2C241E]/90 backdrop-blur-md">
        <h1 className="text-3xl font-ocr mb-6 text-center uppercase">Admin Protocol</h1>
        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          <input type="email" placeholder="ID" className="bg-transparent border border-[#7E6E5C]/50 p-4 font-ocr outline-none text-[#D6CEC3] placeholder-[#D6CEC3]/50" value={email} onChange={e=>setEmail(e.target.value)} />
          <input type="password" placeholder="Passkey" className="bg-transparent border border-[#7E6E5C]/50 p-4 font-ocr outline-none text-[#D6CEC3] placeholder-[#D6CEC3]/50" value={password} onChange={e=>setPassword(e.target.value)} />
          {error && <p className="text-red-400 font-ocr text-xs">{error}</p>}
          <button type="submit" className="bg-[#D6CEC3] text-[#4A3B32] p-4 font-bold font-ocr uppercase hover:bg-[#7E6E5C] transition-colors">Initialize</button>
        </form>
      </div>
    </div>
  );
};

// --- MAIN DASHBOARD ---
export default function AdminDashboard() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('analytics');
  const [loading, setLoading] = useState(false);
  const [initLoad, setInitLoad] = useState(true);
  
  // INITIAL STATE (Starts at 0, no dummy data)
  const [siteData, setSiteData] = useState({
    colors: { primary: '#D6CEC3', secondary: '#4A3B32', accent: '#7E6E5C' },
    hero: { artImage: '', fashionImage: '', artTitle: 'Fine Art', fashionTitle: 'Apparel' },
    analytics: { visitors: 0, sales: 0, conversion: 0 },
    marquee: [],
    artist: { name: '', quote: '', bio: '', image: '' },
    artworks: [],
    clothing: []
  });

  // REAL-TIME LISTENER
  useEffect(() => {
    if (!user) return;

    const unsub = onSnapshot(doc(db, "settings", "main"), (docSnap) => {
      setInitLoad(false); 
      if (docSnap.exists()) {
        setSiteData(prev => ({ ...prev, ...docSnap.data() }));
      } else {
        // Initialize doc with Earthy Colors
        const initialData = {
           colors: { primary: '#D6CEC3', secondary: '#4A3B32', accent: '#7E6E5C' },
           analytics: { visitors: 0, sales: 0, conversion: 0 },
           hero: { artTitle: 'Fine Art', fashionTitle: 'Apparel' }
        };
        setDoc(doc(db, "settings", "main"), initialData);
        setSiteData(prev => ({ ...prev, ...initialData }));
      }
    }, (error) => {
      console.error("Error fetching real-time data:", error);
      setInitLoad(false);
    });

    return () => unsub();
  }, [user]);

  // Auth Listener
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (!u) setInitLoad(false);
    });
    return () => unsubAuth();
  }, []);

  const handleSave = async () => {
    setLoading(true);
    try {
      await setDoc(doc(db, "settings", "main"), siteData, { merge: true });
      alert("System Synchronized.");
    } catch (error) {
      alert("Error: " + error.message);
    }
    setLoading(false);
  };

  const handleMarqueeUpload = (url) => {
    setSiteData(prev => ({ ...prev, marquee: [...(prev.marquee || []), url] }));
  };

  const removeMarqueeImage = (index) => {
    const newM = siteData.marquee.filter((_, i) => i !== index);
    setSiteData(prev => ({ ...prev, marquee: newM }));
  };

  if (initLoad) return <div className="min-h-screen bg-[#4A3B32] flex items-center justify-center text-[#D6CEC3] font-ocr">CONNECTING...</div>;
  if (!user) return <Login onLogin={() => {}} />;

  return (
    <div className="min-h-screen bg-[#D6CEC3] text-[#4A3B32] flex flex-col md:flex-row font-bn selection:bg-[#7E6E5C] selection:text-white">
      <AdminStyles />
      
      <aside className="w-full md:w-64 bg-[#4A3B32] text-[#D6CEC3] p-6 flex flex-col justify-between md:h-screen sticky top-0 z-50">
        <div>
          <h1 className="text-2xl font-ocr font-black tracking-widest mb-10">DUALITY<br/><span className="text-[#7E6E5C] text-sm">ADMIN</span></h1>
          <nav className="flex flex-col gap-2">
            {[
              { id: 'analytics', label: 'Analytics', icon: BarChart3 },
              { id: 'hero', label: 'Hero Section', icon: Globe },
              { id: 'products', label: 'Products', icon: DollarSign },
              { id: 'marquee', label: 'Carousel', icon: ImageIcon },
              { id: 'artist', label: 'Featured Artist', icon: Users },
              { id: 'colors', label: 'Theme', icon: Palette },
            ].map((tab) => (
              <button 
                key={tab.id}
                onClick={() => setActiveTab(tab.id)} 
                className={`flex items-center gap-3 p-3 font-ocr text-xs uppercase transition-all ${activeTab === tab.id ? 'bg-[#D6CEC3] text-[#4A3B32]' : 'hover:text-[#7E6E5C]'}`}
              >
                <tab.icon size={16} /> {tab.label}
              </button>
            ))}
          </nav>
        </div>
        <button onClick={() => signOut(auth)} className="flex items-center gap-3 p-3 font-ocr text-xs uppercase text-red-300 hover:text-red-200 mt-10 md:mt-0">
          <LogOut size={16} /> Terminate
        </button>
      </aside>

      <main className="flex-1 p-6 md:p-12 overflow-y-auto h-screen">
        <div className="flex justify-between items-center mb-8 sticky top-0 bg-[#D6CEC3]/90 backdrop-blur-md py-4 z-40 border-b border-[#4A3B32]/10">
          <h2 className="text-4xl font-ocr uppercase">{activeTab}</h2>
          <button 
            onClick={handleSave} disabled={loading}
            className="flex items-center gap-2 bg-[#4A3B32] text-[#D6CEC3] px-6 py-3 font-ocr text-xs uppercase tracking-widest hover:bg-[#7E6E5C] transition-colors"
          >
            {loading ? <Loader2 className="animate-spin" size={16}/> : <Save size={16} />} 
            {loading ? "Syncing..." : "Save Changes"}
          </button>
        </div>

        <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
          
          {/* --- ANALYTICS TAB --- */}
          {activeTab === 'analytics' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="glass-panel p-6 border-l-4 border-[#7E6E5C]">
                 <label className="font-ocr text-xs uppercase text-[#4A3B32]/60">Live Visitors</label>
                 <div className="text-6xl font-bn font-bold mt-2">{siteData.analytics?.visitors || 0}</div>
                 <p className="text-xs text-[#4A3B32]/50 mt-2 font-ocr">Updates Automatically</p>
              </div>
              <div className="glass-panel p-6">
                 <label className="font-ocr text-xs uppercase text-[#4A3B32]/60">Sales Value</label>
                 <div className="flex items-center gap-2 mt-2">
                   <span className="text-2xl">$</span>
                   <input type="number" value={siteData.analytics?.sales || 0} onChange={e=>setSiteData({...siteData, analytics: {...siteData.analytics, sales: e.target.value}})} className="text-5xl font-bn font-bold bg-transparent w-full outline-none" />
                 </div>
              </div>
              <div className="glass-panel p-6">
                 <label className="font-ocr text-xs uppercase text-[#4A3B32]/60">Conversion %</label>
                 <input type="number" value={siteData.analytics?.conversion || 0} onChange={e=>setSiteData({...siteData, analytics: {...siteData.analytics, conversion: e.target.value}})} className="text-5xl font-bn font-bold bg-transparent w-full outline-none mt-2" />
              </div>
            </div>
          )}

          {/* --- HERO TAB --- */}
          {activeTab === 'hero' && (
            <div className="grid md:grid-cols-2 gap-8">
              <div className="glass-panel p-6">
                <h3 className="font-ocr text-lg mb-4">Left Side (Art)</h3>
                <ImageUpload label="Background Image" currentImage={siteData.hero?.artImage} onUpload={url => setSiteData({...siteData, hero: {...siteData.hero, artImage: url}})} />
                <label className="block font-ocr text-xs mt-4 mb-2">Title Text</label>
                <input type="text" value={siteData.hero?.artTitle || ''} onChange={e=>setSiteData({...siteData, hero: {...siteData.hero, artTitle: e.target.value}})} className="w-full p-2 border border-[#4A3B32]/20 bg-white" />
              </div>
              <div className="glass-panel p-6">
                <h3 className="font-ocr text-lg mb-4">Right Side (Fashion)</h3>
                <ImageUpload label="Background Image" currentImage={siteData.hero?.fashionImage} onUpload={url => setSiteData({...siteData, hero: {...siteData.hero, fashionImage: url}})} />
                <label className="block font-ocr text-xs mt-4 mb-2">Title Text</label>
                <input type="text" value={siteData.hero?.fashionTitle || ''} onChange={e=>setSiteData({...siteData, hero: {...siteData.hero, fashionTitle: e.target.value}})} className="w-full p-2 border border-[#4A3B32]/20 bg-white" />
              </div>
            </div>
          )}

          {/* --- PRODUCTS TAB --- */}
          {activeTab === 'products' && (
            <div className="space-y-12">
              <div>
                <h3 className="text-2xl font-ocr mb-4 text-[#7E6E5C]">Artworks Collection</h3>
                <ProductEditor items={siteData.artworks || []} onChange={items => setSiteData({...siteData, artworks: items})} />
              </div>
              <div className="border-t border-[#4A3B32]/10 pt-10">
                <h3 className="text-2xl font-ocr mb-4 text-[#7E6E5C]">Fashion Collection</h3>
                <ProductEditor items={siteData.clothing || []} onChange={items => setSiteData({...siteData, clothing: items})} />
              </div>
            </div>
          )}

          {/* --- MARQUEE TAB --- */}
          {activeTab === 'marquee' && (
            <div className="glass-panel p-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                {(siteData.marquee || []).map((url, i) => (
                  <div key={i} className="relative group aspect-3/4 overflow-hidden bg-[#7E6E5C]/20">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt={`Marquee ${i}`} className="w-full h-full object-cover" />
                    <button onClick={() => removeMarqueeImage(i)} className="absolute top-2 right-2 bg-red-500 text-white p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
              <ImageUpload label="Add Image to Carousel" currentImage="" onUpload={handleMarqueeUpload} />
            </div>
          )}

          {/* --- ARTIST TAB --- */}
          {activeTab === 'artist' && (
            <div className="glass-panel p-8 max-w-4xl">
               <div className="grid md:grid-cols-2 gap-8">
                 <div>
                   <ImageUpload label="Artist Portrait" currentImage={siteData.artist?.image} onUpload={url => setSiteData({...siteData, artist: {...siteData.artist, image: url}})} />
                   <div className="mt-4">
                     <label className="font-ocr text-xs">Name</label>
                     <input type="text" value={siteData.artist?.name || ''} onChange={e => setSiteData({...siteData, artist: {...siteData.artist, name: e.target.value}})} className="w-full p-3 border border-[#4A3B32]/20 mt-1" />
                   </div>
                 </div>
                 <div className="space-y-4">
                    <div>
                     <label className="font-ocr text-xs">Quote</label>
                     <textarea rows={3} value={siteData.artist?.quote || ''} onChange={e => setSiteData({...siteData, artist: {...siteData.artist, quote: e.target.value}})} className="w-full p-3 border border-[#4A3B32]/20 mt-1" />
                   </div>
                    <div>
                     <label className="font-ocr text-xs">Biography</label>
                     <textarea rows={6} value={siteData.artist?.bio || ''} onChange={e => setSiteData({...siteData, artist: {...siteData.artist, bio: e.target.value}})} className="w-full p-3 border border-[#4A3B32]/20 mt-1" />
                   </div>
                 </div>
               </div>
            </div>
          )}

          {/* --- COLORS TAB --- */}
          {activeTab === 'colors' && (
             <div className="glass-panel p-8 max-w-xl">
               {Object.entries(siteData.colors || {}).map(([key, value]) => (
                <div key={key} className="flex items-center justify-between mb-4 border-b border-[#4A3B32]/10 pb-2">
                  <label className="font-ocr uppercase text-sm">{key}</label>
                  <div className="flex items-center gap-3">
                    <span className="font-ocr text-xs">{value}</span>
                    <input type="color" value={value} onChange={e => setSiteData({...siteData, colors: {...siteData.colors, [key]: e.target.value}})} className="w-8 h-8 rounded-full border-none cursor-pointer" />
                  </div>
                </div>
               ))}
             </div>
          )}

        </motion.div>
      </main>
    </div>
  );
}