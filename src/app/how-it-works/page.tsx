"use client";
import Navbar from "@/components/navbar/Navbar";
import Footer from "@/components/Footer";
import Link from "next/link";
import { useLanguage } from "@/providers/language.context";

const CONTENT = {
  en: {
    title: "How EcoSwap Works",
    subtitle: "Swap smarter. Live greener. Connect locally.",
    stepsTitle: "Six simple steps to your first swap",
    steps: [
      { n:1, icon:"👤", color:"#16a34a", title:"Create Your Free Account", desc:"Sign up in under a minute — no credit card, no fees. Ever. You can also sign in with Google for instant access." },
      { n:2, icon:"📦", color:"#0891b2", title:"List Items You No Longer Need", desc:"Snap a photo, add a title, description, category, and condition. Your item is live in under 2 minutes. You can list as many items as you want." },
      { n:3, icon:"🔍", color:"#7c3aed", title:"Discover Items Near You", desc:"Browse thousands of listings from people in your city and nearby areas. Filter by category, condition, distance, urgency, and more." },
      { n:4, icon:"💬", color:"#ea580c", title:"Send a Swap Request & Chat", desc:"Found something you want? Offer one of your listed items in return and write a message. Once connected, use the in-app chat to discuss details, share item photos, and agree on a meeting time — all without leaving EcoSwap." },
      { n:5, icon:"🤝", color:"#0369a1", title:"Meet & Exchange", desc:"Agree on a safe, well-lit public place — a coffee shop, mall entrance, or market. Meet up, inspect the items, and make the swap. No money changes hands." },
      { n:6, icon:"⭐", color:"#b45309", title:"Leave a Review", desc:"Rate your experience to build trust in the community. Reviews help other swappers know who to trust. Great reviews unlock a Verified badge on your profile." },
    ],
    faqTitle: "Frequently Asked Questions",
    faqs: [
      { q:"Is EcoSwap completely free?", a:"Yes — 100% free, forever. No listing fees, no transaction fees, no commission, no premium tiers. We believe sustainable consumption should be accessible to everyone." },
      { q:"What can I swap?", a:"Almost anything legal — electronics, clothes, books, furniture, appliances, tools, toys, sports gear, kitchenware, stationery, and more. Prohibited items include weapons, drugs, and anything illegal under Indian law." },
      { q:"How do I stay safe during a swap?", a:"Always meet in a well-lit, busy public place. Tell a friend where you're going. Use our in-app chat so you never need to share personal contact details. Read our full Safety Tips page for more guidance." },
      { q:"What if the item isn't as described?", a:"Inspect items carefully before completing the swap. If something seems wrong, you're not obligated to proceed. Report misleading listings using the Report button on the item page." },
      { q:"Can I swap with someone outside my city?", a:"Yes — EcoSwap works across India. For long-distance swaps, you can arrange shipping or use a courier service. Just agree on the logistics in the chat before confirming." },
    ],
    ctaTitle: "Ready to start swapping?",
    ctaDesc: "Join thousands of swappers making a difference in Pune and across India.",
    ctaBtn: "Create Free Account →",
  },
  hi: {
    title: "EcoSwap कैसे काम करता है",
    subtitle: "स्मार्ट तरीके से स्वैप करें। हरित जीवन जिएं। स्थानीय रूप से जुड़ें।",
    stepsTitle: "आपके पहले स्वैप के लिए छह सरल चरण",
    steps: [
      { n:1, icon:"👤", color:"#16a34a", title:"अपना निःशुल्क खाता बनाएं", desc:"एक मिनट से भी कम समय में साइन अप करें — कोई क्रेडिट कार्ड नहीं, कोई शुल्क नहीं। आप Google से भी साइन इन कर सकते हैं।" },
      { n:2, icon:"📦", color:"#0891b2", title:"जो वस्तुएं आपको चाहिए नहीं, उन्हें सूचीबद्ध करें", desc:"एक फ़ोटो लें, शीर्षक, विवरण, श्रेणी और स्थिति जोड़ें। आपकी वस्तु 2 मिनट से कम में लाइव हो जाती है।" },
      { n:3, icon:"🔍", color:"#7c3aed", title:"अपने आस-पास की वस्तुएं खोजें", desc:"अपने शहर और आसपास के क्षेत्रों के लोगों की हजारों सूचियां ब्राउज़ करें। श्रेणी, स्थिति, दूरी और तात्कालिकता के आधार पर फ़िल्टर करें।" },
      { n:4, icon:"💬", color:"#ea580c", title:"स्वैप अनुरोध भेजें और चैट करें", desc:"कुछ चाहिए? अपनी सूचीबद्ध वस्तुओं में से एक की पेशकश करें। जुड़ने के बाद, EcoSwap छोड़े बिना इन-ऐप चैट का उपयोग करके विवरण चर्चा करें।" },
      { n:5, icon:"🤝", color:"#0369a1", title:"मिलें और आदान-प्रदान करें", desc:"एक सुरक्षित, व्यस्त सार्वजनिक स्थान पर सहमत हों — कैफे, मॉल प्रवेश, या बाजार। वस्तुओं की जांच करें और स्वैप करें। कोई पैसा नहीं बदलता।" },
      { n:6, icon:"⭐", color:"#b45309", title:"समीक्षा छोड़ें", desc:"समुदाय में विश्वास बनाने के लिए अपना अनुभव रेट करें। अच्छी समीक्षाएं आपकी प्रोफ़ाइल पर Verified बैज अनलॉक करती हैं।" },
    ],
    faqTitle: "अक्सर पूछे जाने वाले प्रश्न",
    faqs: [
      { q:"क्या EcoSwap बिल्कुल मुफ़्त है?", a:"हाँ — 100% मुफ़्त, हमेशा के लिए। कोई लिस्टिंग शुल्क नहीं, कोई लेनदेन शुल्क नहीं, कोई कमीशन नहीं। हमारा मानना है कि टिकाऊ उपभोग सभी के लिए सुलभ होना चाहिए।" },
      { q:"मैं क्या स्वैप कर सकता हूं?", a:"लगभग कुछ भी कानूनी — इलेक्ट्रॉनिक्स, कपड़े, किताबें, फर्नीचर, उपकरण, खिलौने, खेल सामग्री और बहुत कुछ।" },
      { q:"स्वैप के दौरान मैं कैसे सुरक्षित रहूं?", a:"हमेशा एक व्यस्त सार्वजनिक स्थान पर मिलें। किसी मित्र को बताएं कि आप कहां जा रहे हैं। इन-ऐप चैट का उपयोग करें ताकि आपको व्यक्तिगत संपर्क विवरण साझा न करना पड़े।" },
      { q:"अगर वस्तु वर्णन के अनुसार नहीं है तो क्या होगा?", a:"स्वैप पूरा करने से पहले वस्तुओं की सावधानी से जांच करें। अगर कुछ गलत लगे, तो आगे बढ़ने के लिए बाध्य नहीं हैं।" },
      { q:"क्या मैं अपने शहर के बाहर किसी के साथ स्वैप कर सकता हूं?", a:"हाँ — EcoSwap पूरे भारत में काम करता है। लंबी दूरी के स्वैप के लिए, आप शिपिंग की व्यवस्था कर सकते हैं।" },
    ],
    ctaTitle: "स्वैप शुरू करने के लिए तैयार?",
    ctaDesc: "पुणे और पूरे भारत में हजारों स्वैपर्स के साथ जुड़ें।",
    ctaBtn: "निःशुल्क खाता बनाएं →",
  },
  mr: {
    title: "EcoSwap कसे काम करते",
    subtitle: "स्मार्ट पद्धतीने स्वॅप करा. हरित जीवन जगा. स्थानिकपणे जोडा.",
    stepsTitle: "तुमच्या पहिल्या स्वॅपसाठी सहा सोपे टप्पे",
    steps: [
      { n:1, icon:"👤", color:"#16a34a", title:"तुमचे विनामूल्य खाते तयार करा", desc:"एका मिनिटापेक्षा कमी वेळात साइन अप करा — क्रेडिट कार्ड नाही, शुल्क नाही. तुम्ही Google ने देखील साइन इन करू शकता." },
      { n:2, icon:"📦", color:"#0891b2", title:"तुम्हाला नको असलेल्या वस्तू सूचीबद्ध करा", desc:"फोटो काढा, शीर्षक, वर्णन, श्रेणी आणि स्थिती जोडा. तुमची वस्तू 2 मिनिटांपेक्षा कमी वेळात लाइव्ह होते." },
      { n:3, icon:"🔍", color:"#7c3aed", title:"तुमच्या जवळच्या वस्तू शोधा", desc:"तुमच्या शहर आणि आसपासच्या लोकांच्या हजारो यादी ब्राउझ करा. श्रेणी, स्थिती, अंतर आणि निकडीनुसार फिल्टर करा." },
      { n:4, icon:"💬", color:"#ea580c", title:"स्वॅप विनंती पाठवा आणि चॅट करा", desc:"काहीतरी हवे आहे? तुमच्या यादीतील वस्तू ऑफर करा. जोडल्यानंतर, EcoSwap न सोडता इन-अॅप चॅटचा वापर करा." },
      { n:5, icon:"🤝", color:"#0369a1", title:"भेटा आणि एक्सचेंज करा", desc:"सुरक्षित, व्यस्त सार्वजनिक ठिकाणी सहमत व्हा — कॅफे, मॉल प्रवेशद्वार, किंवा बाजार. वस्तू तपासा आणि स्वॅप करा." },
      { n:6, icon:"⭐", color:"#b45309", title:"समीक्षा द्या", desc:"समुदायात विश्वास निर्माण करण्यासाठी तुमचा अनुभव रेट करा. चांगल्या समीक्षा तुमच्या प्रोफाइलवर Verified बॅज अनलॉक करतात." },
    ],
    faqTitle: "वारंवार विचारले जाणारे प्रश्न",
    faqs: [
      { q:"EcoSwap पूर्णपणे मोफत आहे का?", a:"होय — 100% मोफत, कायमचे. कोणतेही लिस्टिंग शुल्क नाही, व्यवहार शुल्क नाही, कमिशन नाही. टिकाऊ उपभोग सर्वांसाठी उपलब्ध असावा असे आमचे मत आहे." },
      { q:"मी काय स्वॅप करू शकतो?", a:"जवळजवळ कोणतीही कायदेशीर गोष्ट — इलेक्ट्रॉनिक्स, कपडे, पुस्तके, फर्निचर, साधने, खेळणी, क्रीडा साहित्य आणि बरेच काही." },
      { q:"स्वॅप दरम्यान मी कसे सुरक्षित राहू?", a:"नेहमी व्यस्त सार्वजनिक ठिकाणी भेटा. एखाद्या मित्राला सांगा. इन-अॅप चॅटचा वापर करा जेणेकरून वैयक्तिक संपर्क माहिती शेअर करण्याची गरज नाही." },
      { q:"वस्तू वर्णनाप्रमाणे नसल्यास काय?", a:"स्वॅप पूर्ण करण्यापूर्वी वस्तू काळजीपूर्वक तपासा. काहीतरी चुकीचे वाटल्यास, पुढे जाण्यास बांधील नाही." },
      { q:"मी माझ्या शहराबाहेरील कोणाशी स्वॅप करू शकतो का?", a:"होय — EcoSwap संपूर्ण भारतात कार्य करते. लांब पल्ल्याच्या स्वॅपसाठी, शिपिंगची व्यवस्था करता येते." },
    ],
    ctaTitle: "स्वॅप सुरू करण्यास तयार आहात?",
    ctaDesc: "पुणे आणि संपूर्ण भारतातील हजारो स्वॅपर्ससह सामील व्हा.",
    ctaBtn: "विनामूल्य खाते तयार करा →",
  },
};

export default function HowItWorksPage() {
  const { language } = useLanguage();
  const c = CONTENT[language] ?? CONTENT.en;

  return (
    <div style={{ minHeight:"100vh", background:"var(--bg)" }}>
      <Navbar />

      <section style={{ background:"linear-gradient(135deg,#1e1b4b,#4338ca)", padding:"72px 24px", textAlign:"center" }}>
        <h1 style={{ fontSize:"clamp(28px,5vw,48px)", fontWeight:900, color:"white", margin:"0 0 14px", letterSpacing:"-.5px" }}>{c.title}</h1>
        <p style={{ fontSize:"17px", color:"rgba(255,255,255,.8)", maxWidth:"520px", margin:"0 auto", lineHeight:1.6 }}>{c.subtitle}</p>
      </section>

      <section style={{ maxWidth:"960px", margin:"0 auto", padding:"72px 24px" }}>
        <h2 style={{ fontSize:"22px", fontWeight:900, color:"var(--text)", margin:"0 0 36px", textAlign:"center" }}>{c.stepsTitle}</h2>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(280px,1fr))", gap:"24px" }}>
          {c.steps.map(s => (
            <div key={s.n} style={{ background:"var(--card)", border:"1px solid var(--border)", borderRadius:"20px", padding:"28px", position:"relative", overflow:"hidden" }}>
              <div style={{ position:"absolute", top:"16px", right:"20px", fontSize:"42px", fontWeight:900, color:`${s.color}15`, lineHeight:1 }}>{s.n}</div>
              <div style={{ width:"52px", height:"52px", borderRadius:"16px", background:`${s.color}18`, border:`1px solid ${s.color}30`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:"24px", marginBottom:"18px" }}>{s.icon}</div>
              <h3 style={{ fontSize:"15px", fontWeight:800, color:"var(--text)", margin:"0 0 10px" }}>{s.title}</h3>
              <p style={{ fontSize:"13px", color:"var(--muted)", margin:0, lineHeight:1.75 }}>{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section style={{ background:"var(--card)", borderTop:"1px solid var(--border)", padding:"64px 24px" }}>
        <div style={{ maxWidth:"720px", margin:"0 auto" }}>
          <h2 style={{ fontSize:"24px", fontWeight:900, color:"var(--text)", margin:"0 0 36px", textAlign:"center" }}>{c.faqTitle}</h2>
          <div style={{ display:"flex", flexDirection:"column", gap:"14px" }}>
            {c.faqs.map((f, i) => (
              <details key={i} style={{ background:"var(--hover)", border:"1px solid var(--border)", borderRadius:"16px", padding:"20px 22px" }}>
                <summary style={{ fontSize:"14px", fontWeight:700, color:"var(--text)", cursor:"pointer", userSelect:"none", listStyle:"none", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                  {f.q}
                  <span style={{ color:"var(--brand)", flexShrink:0, marginLeft:"12px" }}>↓</span>
                </summary>
                <p style={{ margin:"14px 0 0", fontSize:"14px", color:"var(--muted)", lineHeight:1.75 }}>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section style={{ background:"linear-gradient(135deg,#1e1b4b,#4338ca)", padding:"64px 24px", textAlign:"center" }}>
        <h2 style={{ fontSize:"28px", fontWeight:900, color:"white", margin:"0 0 12px" }}>{c.ctaTitle}</h2>
        <p style={{ fontSize:"15px", color:"rgba(255,255,255,.8)", margin:"0 0 28px" }}>{c.ctaDesc}</p>
        <Link href="/signup" style={{ display:"inline-block", padding:"14px 32px", background:"white", color:"#166534", borderRadius:"14px", fontWeight:800, fontSize:"15px", textDecoration:"none", boxShadow:"0 4px 20px rgba(0,0,0,.2)" }}>{c.ctaBtn}</Link>
      </section>
      <Footer />
    </div>
  );
}
