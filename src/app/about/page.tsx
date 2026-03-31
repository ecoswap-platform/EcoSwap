"use client";
import Navbar from "@/components/navbar/Navbar";
import Footer from "@/components/Footer";
import Link from "next/link";
import { useLanguage } from "@/providers/language.context";

const CONTENT = {
  en: {
    title: "About EcoSwap",
    subtitle: "We believe pre-loved items deserve second chances — and so does our planet.",
    storyTitle: "Our Story",
    storyP1: "EcoSwap was born in Pune in 2024 with a simple idea: what if instead of throwing away things you no longer need, you traded them with neighbours who actually want them? We saw landfills overflowing with perfectly usable items while people nearby were looking for exactly those things.",
    storyP2: "We built a platform where trust, sustainability, and community come first. No money changes hands — just items finding new homes and people making genuine connections. Since launching, thousands of swappers across Maharashtra have exchanged electronics, clothes, furniture, books, toys, and much more.",
    missionTitle: "Our Mission",
    missionDesc: "To make sustainable consumption the default choice by making swapping as easy as online shopping — and twice as satisfying.",
    statsTitle: "EcoSwap by the numbers",
    stats: [
      { val: "12K+", lbl: "Active Listings" },
      { val: "4.8K", lbl: "Happy Swappers" },
      { val: "500kg", lbl: "CO₂ Saved" },
      { val: "98%", lbl: "Satisfaction Rate" },
    ],
    valuesTitle: "What We Stand For",
    values: [
      { icon: "♻️", title: "Zero Waste First", desc: "Every item swapped is one less item in a landfill. We measure our success in CO₂ saved, not revenue earned." },
      { icon: "🛡️", title: "Community Trust", desc: "Verified profiles, transparent ratings, and an in-app messaging system keep every swap safe and accountable." },
      { icon: "💚", title: "Truly Free", desc: "No fees, ever. We believe access to a sustainable lifestyle shouldn't cost anything." },
      { icon: "📍", title: "Local First", desc: "We prioritise nearby swaps because lower transport distance means lower environmental impact." },
    ],
    teamTitle: "The team",
    teamSub: "Built with passion by engineering students from Pune",
    ctaTitle: "Join the movement",
    ctaDesc: "Thousands of people in Pune are already swapping. Be part of the change.",
    ctaBtn: "Start Swapping →",
  },
  hi: {
    title: "EcoSwap के बारे में",
    subtitle: "हम मानते हैं कि पुरानी वस्तुएं दूसरे अवसर की हकदार हैं — और हमारा ग्रह भी।",
    storyTitle: "हमारी कहानी",
    storyP1: "EcoSwap का जन्म 2024 में पुणे में एक सरल विचार के साथ हुआ: जो वस्तुएं आपको चाहिए नहीं, उन्हें उन पड़ोसियों के साथ क्यों न बदलें जो वास्तव में उन्हें चाहते हैं? हमने देखा कि पूरी तरह से उपयोगी वस्तुओं से भरे लैंडफिल हैं जबकि पास के लोग ठीक वही ढूंढ रहे थे।",
    storyP2: "हमने एक ऐसा मंच बनाया जहां विश्वास, स्थिरता और समुदाय पहले आते हैं। कोई पैसा नहीं बदलता — बस वस्तुएं नए घर पाती हैं और लोग वास्तविक संबंध बनाते हैं। लॉन्च के बाद से, महाराष्ट्र भर में हजारों स्वैपर्स ने इलेक्ट्रॉनिक्स, कपड़े, फर्नीचर, किताबें, खिलौने और बहुत कुछ का आदान-प्रदान किया है।",
    missionTitle: "हमारा मिशन",
    missionDesc: "स्वैपिंग को ऑनलाइन शॉपिंग जितना आसान बनाकर टिकाऊ उपभोग को डिफ़ॉल्ट विकल्प बनाना — और दोगुना संतोषजनक।",
    statsTitle: "EcoSwap के आंकड़े",
    stats: [
      { val: "12K+", lbl: "सक्रिय सूचियां" },
      { val: "4.8K", lbl: "खुश स्वैपर्स" },
      { val: "500kg", lbl: "CO₂ बचाया" },
      { val: "98%", lbl: "संतुष्टि दर" },
    ],
    valuesTitle: "हम किसके लिए खड़े हैं",
    values: [
      { icon: "♻️", title: "शून्य अपशिष्ट पहले", desc: "हर स्वैप की गई वस्तु एक कम कचरे में जाती है। हम CO₂ बचत में सफलता मापते हैं, राजस्व में नहीं।" },
      { icon: "🛡️", title: "समुदाय का विश्वास", desc: "सत्यापित प्रोफ़ाइल, पारदर्शी रेटिंग और इन-ऐप मैसेजिंग हर स्वैप को सुरक्षित रखती है।" },
      { icon: "💚", title: "सच में मुफ़्त", desc: "कोई शुल्क नहीं, कभी नहीं। हमारा मानना है कि टिकाऊ जीवनशैली तक पहुंच मुफ़्त होनी चाहिए।" },
      { icon: "📍", title: "स्थानीय पहले", desc: "हम नजदीकी स्वैप को प्राथमिकता देते हैं क्योंकि कम परिवहन दूरी का मतलब कम पर्यावरणीय प्रभाव है।" },
    ],
    teamTitle: "हमारी टीम",
    teamSub: "पुणे के इंजीनियरिंग छात्रों द्वारा जुनून के साथ बनाया गया",
    ctaTitle: "आंदोलन में शामिल हों",
    ctaDesc: "पुणे में हजारों लोग पहले से ही स्वैप कर रहे हैं। बदलाव का हिस्सा बनें।",
    ctaBtn: "स्वैपिंग शुरू करें →",
  },
  mr: {
    title: "EcoSwap बद्दल",
    subtitle: "आम्हाला विश्वास आहे की जुन्या वस्तू दुसऱ्या संधींच्या हकदार आहेत — आणि आपला ग्रहही.",
    storyTitle: "आमची कहाणी",
    storyP1: "EcoSwap चा जन्म 2024 मध्ये पुण्यात एका साध्या कल्पनेने झाला: ज्या वस्तू आपल्याला नको आहेत, त्या शेजाऱ्यांशी का बदलू नये? आम्ही पाहिले की उपयुक्त वस्तूंनी भरलेली लँडफिल्स आहेत तर जवळचे लोक तेच शोधत होते.",
    storyP2: "आम्ही एक असे व्यासपीठ तयार केले जिथे विश्वास, टिकाऊपणा आणि समुदाय प्रथम येतात. पैसे बदलत नाहीत — फक्त वस्तू नवीन घरे मिळवतात. प्रारंभापासून, महाराष्ट्रभर हजारो स्वॅपर्सनी इलेक्ट्रॉनिक्स, कपडे, फर्निचर, पुस्तके आणि बरेच काही एक्सचेंज केले आहे.",
    missionTitle: "आमचे ध्येय",
    missionDesc: "स्वॅपिंगला ऑनलाइन शॉपिंगइतके सोपे बनवून टिकाऊ उपभोगाला डीफॉल्ट पर्याय बनवणे.",
    statsTitle: "EcoSwap आकड्यांमध्ये",
    stats: [
      { val: "12K+", lbl: "सक्रिय यादी" },
      { val: "4.8K", lbl: "आनंदी स्वॅपर्स" },
      { val: "500kg", lbl: "CO₂ वाचवले" },
      { val: "98%", lbl: "समाधान दर" },
    ],
    valuesTitle: "आम्ही कशासाठी उभे आहोत",
    values: [
      { icon: "♻️", title: "शून्य कचरा प्रथम", desc: "प्रत्येक स्वॅप केलेली वस्तू एक कमी लँडफिलमध्ये जाते. आम्ही CO₂ बचतीत यश मोजतो." },
      { icon: "🛡️", title: "समुदायाचा विश्वास", desc: "सत्यापित प्रोफाइल, पारदर्शक रेटिंग आणि इन-अॅप मेसेजिंग प्रत्येक स्वॅप सुरक्षित ठेवते." },
      { icon: "💚", title: "खरोखर मोफत", desc: "कोणतेही शुल्क नाही, कधीही नाही. टिकाऊ जीवनशैलीपर्यंत प्रवेश मोफत असावा असे आमचे मत आहे." },
      { icon: "📍", title: "स्थानिक प्रथम", desc: "आम्ही जवळच्या स्वॅपला प्राधान्य देतो कारण कमी वाहतूक अंतर म्हणजे कमी पर्यावरणीय प्रभाव." },
    ],
    teamTitle: "टीम",
    teamSub: "पुण्यातील अभियांत्रिकी विद्यार्थ्यांनी उत्साहाने बनवले",
    ctaTitle: "चळवळीत सामील व्हा",
    ctaDesc: "पुण्यातील हजारो लोक आधीच स्वॅप करत आहेत. बदलाचा भाग व्हा.",
    ctaBtn: "स्वॅपिंग सुरू करा →",
  },
};

const TEAM = [
  { initials:"RY", name:"Rutik Yadav",    role:"Co-founder & Full-Stack Developer" },
  { initials:"RB", name:"Rupesh Bhadane", role:"Co-founder & Backend Engineer" },
  { initials:"MP", name:"Magdum Pirjade", role:"Co-founder & Full-Stack Developer" },
  { initials:"JT", name:"Janhavi Thoke",  role:"Co-founder & Frontend Developer" },
];

export default function AboutPage() {
  const { language } = useLanguage();
  const c = CONTENT[language] ?? CONTENT.en;

  return (
    <div style={{ minHeight:"100vh", background:"var(--bg)" }}>
      <Navbar />

      {/* Hero */}
      <section style={{ background:"linear-gradient(135deg,#052e1a,#166534)", padding:"72px 24px", textAlign:"center" }}>
        <h1 style={{ fontSize:"clamp(28px,5vw,48px)", fontWeight:900, color:"white", margin:"0 0 14px", letterSpacing:"-.5px" }}>{c.title}</h1>
        <p style={{ fontSize:"17px", color:"rgba(255,255,255,.8)", maxWidth:"600px", margin:"0 auto", lineHeight:1.6 }}>{c.subtitle}</p>
      </section>

      {/* Story */}
      <section style={{ maxWidth:"760px", margin:"0 auto", padding:"64px 24px 40px" }}>
        <h2 style={{ fontSize:"24px", fontWeight:900, color:"var(--text)", marginBottom:"18px" }}>{c.storyTitle}</h2>
        <p style={{ fontSize:"15px", color:"var(--muted)", lineHeight:1.85, marginBottom:"18px" }}>{c.storyP1}</p>
        <p style={{ fontSize:"15px", color:"var(--muted)", lineHeight:1.85, marginBottom:"36px" }}>{c.storyP2}</p>

        {/* Mission */}
        <div style={{ background:"linear-gradient(135deg,rgba(22,163,74,.10),rgba(22,163,74,.04))", border:"1px solid rgba(22,163,74,.22)", borderRadius:"18px", padding:"28px" }}>
          <p style={{ fontSize:"11px", fontWeight:800, color:"#16a34a", margin:"0 0 10px", textTransform:"uppercase", letterSpacing:".8px" }}>{c.missionTitle}</p>
          <p style={{ fontSize:"16px", color:"var(--text)", margin:0, lineHeight:1.7, fontWeight:600 }}>{c.missionDesc}</p>
        </div>
      </section>

      {/* Stats */}
      <section style={{ maxWidth:"760px", margin:"0 auto", padding:"0 20px 60px" }}>
        <h2 style={{ fontSize:"20px", fontWeight:900, color:"var(--text)", marginBottom:"20px" }}>{c.statsTitle}</h2>
        <div className="abt-stats-grid">
          {c.stats.map((s, i) => (
            <div key={i} style={{ background:"var(--card)", border:"1px solid var(--border)", borderRadius:"16px", padding:"20px", textAlign:"center" }}>
              <p style={{ fontSize:"26px", fontWeight:900, color:"#16a34a", margin:"0 0 4px" }}>{s.val}</p>
              <p style={{ fontSize:"12px", color:"var(--muted)", margin:0, fontWeight:600 }}>{s.lbl}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Values */}
      <section style={{ background:"var(--card)", borderTop:"1px solid var(--border)", padding:"48px 20px" }}>
        <div style={{ maxWidth:"900px", margin:"0 auto" }}>
          <h2 style={{ fontSize:"24px", fontWeight:900, color:"var(--text)", margin:"0 0 28px", textAlign:"center" }}>{c.valuesTitle}</h2>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))", gap:"16px" }}>
            {c.values.map((v, i) => (
              <div key={i} style={{ background:"var(--hover)", border:"1px solid var(--border)", borderRadius:"18px", padding:"22px" }}>
                <div style={{ fontSize:"28px", marginBottom:"12px" }}>{v.icon}</div>
                <h3 style={{ fontSize:"15px", fontWeight:800, color:"var(--text)", margin:"0 0 6px" }}>{v.title}</h3>
                <p style={{ fontSize:"13px", color:"var(--muted)", margin:0, lineHeight:1.7 }}>{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section style={{ background:"var(--hover)", borderTop:"1px solid var(--border)", padding:"48px 20px" }}>
        <div style={{ maxWidth:"680px", margin:"0 auto", textAlign:"center" }}>
          <h2 style={{ fontSize:"28px", fontWeight:900, color:"var(--text)", margin:"0 0 10px" }}>{c.teamTitle}</h2>
          <p style={{ fontSize:"15px", color:"var(--muted)", margin:"0 0 40px" }}>{c.teamSub}</p>
          <div className="abt-team-grid">
            {TEAM.map((m, i) => (
              <div key={i} style={{ background:"var(--card)", border:"1px solid var(--border)", borderRadius:"20px", padding:"28px 20px", display:"flex", flexDirection:"column", alignItems:"center", gap:"12px" }}>
                <div style={{ width:"68px", height:"68px", borderRadius:"50%", background:"linear-gradient(135deg,#16a34a,#166534)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:"22px", fontWeight:900, color:"white" }}>{m.initials}</div>
                <div>
                  <p style={{ fontSize:"16px", fontWeight:800, color:"var(--text)", margin:"0 0 4px" }}>{m.name}</p>
                  <p style={{ fontSize:"12px", color:"var(--muted)", margin:0 }}>{m.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{ background:"linear-gradient(135deg,#052e1a,#166534)", padding:"48px 20px", textAlign:"center" }}>
        <h2 style={{ fontSize:"28px", fontWeight:900, color:"white", margin:"0 0 12px" }}>{c.ctaTitle}</h2>
        <p style={{ fontSize:"15px", color:"rgba(255,255,255,.8)", margin:"0 0 28px" }}>{c.ctaDesc}</p>
        <Link href="/items" style={{ display:"inline-block", padding:"14px 32px", background:"white", color:"#166534", borderRadius:"14px", fontWeight:800, fontSize:"15px", textDecoration:"none", boxShadow:"0 4px 20px rgba(0,0,0,.2)" }}>{c.ctaBtn}</Link>
      </section>

      <style dangerouslySetInnerHTML={{ __html:`
        /* Stats: 4 cols → 2 cols on mobile */
        .abt-stats-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 16px;
        }
        /* Team: 2 cols → 1 col on mobile */
        .abt-team-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }
        @media (max-width: 600px) {
          .abt-stats-grid {
            grid-template-columns: repeat(2, 1fr);
            gap: 12px;
          }
          .abt-team-grid {
            grid-template-columns: 1fr;
          }
        }
      `}} />

      <Footer />
    </div>
  );
}
