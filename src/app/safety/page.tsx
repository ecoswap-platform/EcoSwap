"use client";
import Navbar from "@/components/navbar/Navbar";
import Footer from "@/components/Footer";
import { useLanguage } from "@/providers/language.context";

const CONTENT = {
  en: {
    title: "Safety Tips",
    subtitle: "Your safety is our top priority. Follow these guidelines for every swap.",
    cats: [
      { title:"Safe Messaging", color:"#16a34a", bg:"#f0fdf4", border:"#bbf7d0",
        tips:["Use EcoSwap's in-app chat — you never need to share your personal phone number or email address with anyone.",
              "Do not click links sent by other users in chat unless you trust them completely. EcoSwap will never ask you to click an external payment link.",
              "Be cautious of users who immediately try to move the conversation to WhatsApp or another external platform — this is a common scam pattern.",
              "If a message feels threatening, inappropriate, or suspicious, use the Report button on the sender's profile and stop responding."] },
      { title:"Meeting in Person", color:"#0891b2", bg:"#f0f9ff", border:"#bae6fd",
        tips:["Always meet in a well-lit, busy public place — a coffee shop, mall entrance, or local market.",
              "Tell a friend or family member where you are going, who you are meeting, and when you expect to return.",
              "Bring a friend if you feel uncertain. Never feel pressured to proceed with a swap if something feels wrong.",
              "Never invite strangers to your home or agree to go to a stranger's home for a swap.",
              "If something feels wrong at any point, trust your instincts and leave immediately. Your safety comes first."] },
      { title:"Protecting Your Privacy", color:"#7c3aed", bg:"#faf5ff", border:"#e9d5ff",
        tips:["Never share your home address, workplace, daily routine, or financial information with other users.",
              "Use the in-app chat for all swap communication — it keeps your personal details completely private.",
              "Be careful about what is visible in your listing photos. Avoid showing identifiable home interiors or landmarks.",
              "Review the privacy settings in your profile and only share what is necessary for swapping."] },
      { title:"Verifying Items", color:"#d97706", bg:"#fffbeb", border:"#fde68a",
        tips:["Inspect the item carefully in good lighting before confirming the swap is complete.",
              "Check that the item matches its description and photos. Test electronics if possible.",
              "If an item seems too good to be true, ask for additional photos or a video before agreeing to meet.",
              "You are never obligated to complete a swap if the item is significantly different from what was listed."] },
      { title:"Reporting Issues", color:"#dc2626", bg:"#fff1f2", border:"#fecdd3",
        tips:["Use the Report button on any profile or listing that seems suspicious or misleading.",
              "Contact us at support@ecoswap.in for urgent safety concerns — we review all reports within 24 hours.",
              "If you experience harassment or feel threatened, report to us immediately and contact local authorities if necessary.",
              "Screenshots of suspicious conversations can help us act faster — feel free to include them in your report."] },
    ],
    emergencyTitle: "Emergency?",
    emergencyDesc: "If you ever feel unsafe during a swap meetup, leave immediately and call emergency services (112 in India). Your safety comes first — items can always be re-listed.",
  },
  hi: {
    title: "सुरक्षा सुझाव",
    subtitle: "आपकी सुरक्षा हमारी सर्वोच्च प्राथमिकता है। हर स्वैप के लिए इन दिशानिर्देशों का पालन करें।",
    cats: [
      { title:"सुरक्षित संदेश", color:"#16a34a", bg:"#f0fdf4", border:"#bbf7d0",
        tips:["EcoSwap की इन-ऐप चैट का उपयोग करें — आपको कभी भी अपना फोन नंबर या ईमेल शेयर नहीं करना होगा।",
              "अन्य उपयोगकर्ताओं द्वारा भेजे गए लिंक पर क्लिक न करें जब तक आप उन पर पूरी तरह भरोसा न करें।",
              "उन उपयोगकर्ताओं से सावधान रहें जो तुरंत WhatsApp पर बात करना चाहते हैं — यह एक सामान्य धोखाधड़ी पैटर्न है।",
              "अगर कोई संदेश खतरनाक या संदिग्ध लगे, तो प्रोफ़ाइल पर रिपोर्ट बटन का उपयोग करें।"] },
      { title:"व्यक्तिगत रूप से मिलना", color:"#0891b2", bg:"#f0f9ff", border:"#bae6fd",
        tips:["हमेशा एक अच्छी तरह से रोशन, व्यस्त सार्वजनिक स्थान पर मिलें — कैफे, मॉल प्रवेश, या स्थानीय बाजार।",
              "किसी मित्र या परिवार के सदस्य को बताएं कि आप कहां जा रहे हैं, किससे मिल रहे हैं।",
              "अगर आप अनिश्चित हैं तो किसी मित्र को साथ लाएं।",
              "अजनबियों को अपने घर न आमंत्रित करें या उनके घर जाने के लिए सहमत न हों।",
              "अगर कुछ गलत लगे, तो अपनी प्रवृत्ति पर भरोसा करें और तुरंत चले जाएं।"] },
      { title:"अपनी गोपनीयता की रक्षा करें", color:"#7c3aed", bg:"#faf5ff", border:"#e9d5ff",
        tips:["कभी भी अपना घर का पता, कार्यस्थल, या वित्तीय जानकारी किसी अजनबी के साथ साझा न करें।",
              "सभी संचार के लिए इन-ऐप चैट का उपयोग करें।",
              "अपनी लिस्टिंग फ़ोटो में क्या दिखाई देता है इस पर ध्यान दें।",
              "केवल स्वैप के लिए आवश्यक जानकारी साझा करें।"] },
      { title:"वस्तुओं की जांच करना", color:"#d97706", bg:"#fffbeb", border:"#fde68a",
        tips:["स्वैप पूरा करने से पहले अच्छी रोशनी में वस्तु की सावधानी से जांच करें।",
              "सुनिश्चित करें कि वस्तु उसके विवरण और फ़ोटो से मेल खाती है।",
              "अगर कोई वस्तु सच होने के लिए बहुत अच्छी लगती है, तो मिलने से पहले अतिरिक्त फ़ोटो मांगें।",
              "अगर वस्तु सूचीबद्ध से काफी अलग है तो स्वैप पूरा करने के लिए बाध्य नहीं हैं।"] },
      { title:"समस्याओं की रिपोर्ट करना", color:"#dc2626", bg:"#fff1f2", border:"#fecdd3",
        tips:["किसी भी संदिग्ध प्रोफ़ाइल या लिस्टिंग पर रिपोर्ट बटन का उपयोग करें।",
              "तत्काल सुरक्षा चिंताओं के लिए support@ecoswap.in पर संपर्क करें।",
              "यदि आप उत्पीड़न या धमकी का अनुभव करते हैं, तो तुरंत हमें रिपोर्ट करें।",
              "संदिग्ध बातचीत के स्क्रीनशॉट हमें तेज़ी से कार्य करने में मदद कर सकते हैं।"] },
    ],
    emergencyTitle: "आपातकाल?",
    emergencyDesc: "अगर आप कभी भी असुरक्षित महसूस करें, तो तुरंत चले जाएं और आपातकालीन सेवाओं को कॉल करें (भारत में 112)। आपकी सुरक्षा पहले है।",
  },
  mr: {
    title: "सुरक्षा टिपा",
    subtitle: "तुमची सुरक्षा आमची सर्वोच्च प्राथमिकता आहे. प्रत्येक स्वॅपसाठी या मार्गदर्शक तत्त्वांचे पालन करा.",
    cats: [
      { title:"सुरक्षित संदेश", color:"#16a34a", bg:"#f0fdf4", border:"#bbf7d0",
        tips:["EcoSwap च्या इन-अॅप चॅटचा वापर करा — तुम्हाला कधीही तुमचा फोन नंबर किंवा ईमेल शेअर करण्याची गरज नाही.",
              "इतर वापरकर्त्यांनी पाठवलेल्या लिंकवर क्लिक करू नका.",
              "WhatsApp वर बोलण्यासाठी लगेच सांगणाऱ्या वापरकर्त्यांपासून सावध राहा.",
              "संशयास्पद संदेश असल्यास प्रोफाइलवरील रिपोर्ट बटण वापरा."] },
      { title:"वैयक्तिकरित्या भेटणे", color:"#0891b2", bg:"#f0f9ff", border:"#bae6fd",
        tips:["नेहमी चांगल्या प्रकाशाच्या, व्यस्त सार्वजनिक ठिकाणी भेटा.",
              "एखाद्या मित्र किंवा कुटुंबातील सदस्याला सांगा.",
              "अनिश्चित असल्यास मित्राला सोबत आणा.",
              "अनोळखी व्यक्तींना घरी आमंत्रित करू नका.",
              "काहीतरी चुकीचे वाटल्यास, लगेच निघून जा."] },
      { title:"तुमची गोपनीयता जपा", color:"#7c3aed", bg:"#faf5ff", border:"#e9d5ff",
        tips:["कधीही तुमचा घराचा पत्ता किंवा आर्थिक माहिती शेअर करू नका.",
              "सर्व संवादासाठी इन-अॅप चॅटचा वापर करा.",
              "तुमच्या यादी फोटोमध्ये काय दिसत आहे याकडे लक्ष द्या.",
              "केवळ स्वॅपसाठी आवश्यक माहिती शेअर करा."] },
      { title:"वस्तू तपासणे", color:"#d97706", bg:"#fffbeb", border:"#fde68a",
        tips:["स्वॅप पूर्ण करण्यापूर्वी चांगल्या प्रकाशात वस्तू काळजीपूर्वक तपासा.",
              "वस्तू तिच्या वर्णन आणि फोटोशी जुळत असल्याची खात्री करा.",
              "भेटण्यापूर्वी अतिरिक्त फोटो मागवा.",
              "वस्तू यादीपेक्षा खूप वेगळी असल्यास स्वॅप पूर्ण करण्यास बांधील नाही."] },
      { title:"समस्या नोंदवणे", color:"#dc2626", bg:"#fff1f2", border:"#fecdd3",
        tips:["संशयास्पद प्रोफाइल किंवा यादीवर रिपोर्ट बटण वापरा.",
              "तातडीच्या सुरक्षा चिंतांसाठी support@ecoswap.in वर संपर्क करा.",
              "त्रास किंवा धमकीचा अनुभव आल्यास लगेच आम्हाला नोंदवा.",
              "संशयास्पद संभाषणांचे स्क्रीनशॉट आम्हाला जलद कार्य करण्यास मदत करतात."] },
    ],
    emergencyTitle: "आणीबाणी?",
    emergencyDesc: "स्वॅप भेटीदरम्यान असुरक्षित वाटल्यास, लगेच निघून जा आणि आणीबाणी सेवांना कॉल करा (भारतात 112). तुमची सुरक्षा प्रथम आहे.",
  },
};

export default function SafetyPage() {
  const { language } = useLanguage();
  const c = CONTENT[language] ?? CONTENT.en;

  return (
    <div style={{ minHeight:"100vh", background:"var(--bg)" }}>
      <Navbar />
      <section style={{ background:"linear-gradient(135deg,#7c2d12,#c2410c)", padding:"64px 24px", textAlign:"center" }}>
        <h1 style={{ fontSize:"clamp(26px,5vw,44px)", fontWeight:900, color:"white", margin:"0 0 12px" }}>{c.title}</h1>
        <p style={{ fontSize:"15px", color:"rgba(255,255,255,.8)", maxWidth:"540px", margin:"0 auto", lineHeight:1.6 }}>{c.subtitle}</p>
      </section>

      <section style={{ maxWidth:"960px", margin:"0 auto", padding:"64px 24px" }}>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(280px,1fr))", gap:"24px", marginBottom:"40px" }}>
          {c.cats.map((cat, i) => (
            <div key={i} style={{ background:cat.bg, border:`1px solid ${cat.border}`, borderRadius:"18px", padding:"26px" }}>
              <h3 style={{ fontSize:"15px", fontWeight:800, color:cat.color, margin:"0 0 16px" }}>{cat.title}</h3>
              <ul style={{ margin:0, padding:"0 0 0 18px" }}>
                {cat.tips.map((tip, j) => <li key={j} style={{ fontSize:"13px", color:"#374151", lineHeight:1.75, marginBottom:"8px" }}>{tip}</li>)}
              </ul>
            </div>
          ))}
        </div>

        <div style={{ background:"#fff1f2", border:"2px solid #fecdd3", borderRadius:"18px", padding:"28px", textAlign:"center" }}>
          <h3 style={{ fontSize:"18px", fontWeight:800, color:"#be123c", margin:"0 0 10px" }}>{c.emergencyTitle}</h3>
          <p style={{ fontSize:"14px", color:"#9f1239", margin:0, lineHeight:1.75 }}>{c.emergencyDesc}</p>
        </div>
      </section>
      <Footer />
    </div>
  );
}
