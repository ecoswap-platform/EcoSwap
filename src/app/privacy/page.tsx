"use client";
import Navbar from "@/components/navbar/Navbar";
import Footer from "@/components/Footer";
import { useLanguage } from "@/providers/language.context";

const CONTENT = {
  en: {
    title: "Privacy Policy",
    subtitle: "Last updated: March 2026 · We keep it simple and honest.",
    sections: [
      { title:"1. What We Collect", body:"When you register, we collect your name, email address, and optional profile details such as location, bio, and avatar photo. When you list items or make swaps, we store item details, images, swap history, and reviews left by and for you. When you use messaging, we store conversation history between participants. We may collect anonymised usage data (pages visited, features used) to improve the platform. We never collect payment information — EcoSwap is completely free." },
      { title:"2. How We Use It", body:"We use your data solely to operate EcoSwap — showing your listings to other users, matching you with nearby swappers, enabling in-app messaging, sending notifications about swap requests and messages, and improving platform features. We never use your data for advertising purposes. We never sell, rent, or share your data with third parties for marketing." },
      { title:"3. Messaging & Conversations", body:"When you use EcoSwap's in-app messaging, your messages (text and shared item cards) are stored in our database to enable conversation history. Messages are only visible to the two participants in the conversation. We do not read, scan, or use your private messages for any purpose other than delivering them to the recipient. You can delete your account at any time, which permanently removes all your messages and conversation history." },
      { title:"4. What We Share", body:"We do not sell or rent your personal data. We share limited data only with essential service providers: Supabase (database hosting and authentication), Resend (transactional email delivery), and Vercel (web hosting). All providers are bound by strict data processing agreements and applicable privacy laws. We may disclose data if required by a valid court order or law enforcement request." },
      { title:"5. Cookies", body:"We use only strictly necessary cookies for authentication sessions and user preferences (such as language and dark mode settings). We do not use advertising cookies, tracking cookies, or third-party analytics that sell your data. You can disable cookies in your browser settings, but this may affect login functionality." },
      { title:"6. Data Security", body:"All data transmitted between your browser and our servers is encrypted using HTTPS/TLS. Data stored in our database is encrypted at rest. Authentication is handled by Supabase with industry-standard security practices including password hashing and secure session management. We regularly review our security practices to protect your data." },
      { title:"7. Your Rights", body:"You have the right to access your personal data, request corrections to inaccurate data, and request deletion of your account and all associated data. To exercise these rights, email us at support@ecoswap.in. We will process deletion requests within 7 business days. You also have the right to object to data processing and to lodge a complaint with the relevant data protection authority." },
      { title:"8. Children", body:"EcoSwap is not intended for users under 13 years of age. We do not knowingly collect personal data from children. If you believe a child has provided us with personal data, please contact us and we will delete it promptly." },
      { title:"9. Data Retention", body:"We retain your account data for as long as your account is active. If you delete your account, we permanently delete all associated data within 7 business days, except where retention is required by law." },
      { title:"10. Changes to This Policy", body:"We will notify users of material changes to this Privacy Policy via email and an in-app notification at least 14 days before changes take effect. Continued use of EcoSwap after changes take effect constitutes acceptance of the updated policy." },
    ],
    contactNote: "For privacy-related questions or requests, contact us at support@ecoswap.in",
  },
  hi: {
    title: "गोपनीयता नीति",
    subtitle: "अंतिम अपडेट: मार्च 2026 · हम इसे सरल और ईमानदार रखते हैं।",
    sections: [
      { title:"1. हम क्या एकत्र करते हैं", body:"पंजीकरण के दौरान हम आपका नाम, ईमेल और वैकल्पिक प्रोफ़ाइल विवरण (स्थान, बायो, अवतार) एकत्र करते हैं। आइटम लिस्टिंग और स्वैप के दौरान हम आइटम विवरण, छवियां, स्वैप इतिहास और समीक्षाएं संग्रहीत करते हैं। मैसेजिंग के दौरान हम प्रतिभागियों के बीच वार्तालाप इतिहास संग्रहीत करते हैं। हम कभी भी भुगतान जानकारी एकत्र नहीं करते।" },
      { title:"2. हम इसका उपयोग कैसे करते हैं", body:"हम आपके डेटा का उपयोग केवल EcoSwap संचालित करने के लिए करते हैं — आपकी सूचियां दिखाना, नजदीकी स्वैपर्स के साथ मिलान, इन-ऐप मैसेजिंग सक्षम करना और स्वैप अनुरोधों के बारे में सूचनाएं भेजना। हम आपके डेटा का उपयोग कभी भी विज्ञापन के लिए नहीं करते और न ही इसे बेचते हैं।" },
      { title:"3. मैसेजिंग और वार्तालाप", body:"इन-ऐप मैसेजिंग का उपयोग करने पर, आपके संदेश केवल वार्तालाप इतिहास सक्षम करने के लिए संग्रहीत किए जाते हैं। संदेश केवल दो प्रतिभागियों को दिखाई देते हैं। हम आपके निजी संदेशों को नहीं पढ़ते। खाता हटाने पर सभी संदेश स्थायी रूप से हटा दिए जाते हैं।" },
      { title:"4. हम क्या साझा करते हैं", body:"हम कभी भी आपका व्यक्तिगत डेटा नहीं बेचते। हम केवल Supabase, Resend और Vercel जैसे आवश्यक सेवा प्रदाताओं के साथ सीमित डेटा साझा करते हैं। वैध कानूनी आदेश की आवश्यकता होने पर डेटा का खुलासा किया जा सकता है।" },
      { title:"5. कुकीज़", body:"हम केवल प्रमाणीकरण सत्रों और उपयोगकर्ता प्राथमिकताओं के लिए आवश्यक कुकीज़ का उपयोग करते हैं। हम विज्ञापन या ट्रैकिंग कुकीज़ का उपयोग नहीं करते।" },
      { title:"6. डेटा सुरक्षा", body:"सभी डेटा HTTPS/TLS के माध्यम से एन्क्रिप्टेड है। डेटाबेस में संग्रहीत डेटा भी एन्क्रिप्टेड है। प्रमाणीकरण Supabase द्वारा संभाला जाता है।" },
      { title:"7. आपके अधिकार", body:"आपको अपने व्यक्तिगत डेटा तक पहुंच का अधिकार है, गलत डेटा को सुधारने का अनुरोध करने का अधिकार है, और अपना खाता हटाने का अनुरोध करने का अधिकार है। support@ecoswap.in पर ईमेल करें।" },
      { title:"8. बच्चे", body:"EcoSwap 13 वर्ष से कम आयु के उपयोगकर्ताओं के लिए नहीं है।" },
      { title:"9. डेटा प्रतिधारण", body:"जब तक आपका खाता सक्रिय है तब तक हम आपका डेटा रखते हैं। खाता हटाने के 7 कार्यदिवसों के भीतर सभी डेटा स्थायी रूप से हटा दिया जाता है।" },
      { title:"10. इस नीति में परिवर्तन", body:"हम इस गोपनीयता नीति में महत्वपूर्ण बदलावों की सूचना ईमेल और इन-ऐप नोटिफिकेशन के माध्यम से देंगे।" },
    ],
    contactNote: "गोपनीयता से संबंधित प्रश्नों के लिए support@ecoswap.in पर संपर्क करें",
  },
  mr: {
    title: "गोपनीयता धोरण",
    subtitle: "शेवटचे अपडेट: मार्च 2026 · आम्ही ते सोपे आणि प्रामाणिक ठेवतो.",
    sections: [
      { title:"1. आम्ही काय गोळा करतो", body:"नोंदणीच्या वेळी आम्ही तुमचे नाव, ईमेल आणि पर्यायी प्रोफाइल तपशील गोळा करतो. वस्तू यादी आणि स्वॅप दरम्यान आम्ही वस्तू तपशील, प्रतिमा, स्वॅप इतिहास संग्रहित करतो. मेसेजिंग दरम्यान संभाषण इतिहास संग्रहित केला जातो. आम्ही कधीही पेमेंट माहिती गोळा करत नाही." },
      { title:"2. आम्ही ते कसे वापरतो", body:"आम्ही तुमचा डेटा केवळ EcoSwap चालवण्यासाठी वापरतो — तुमच्या यादी दाखवणे, जवळच्या स्वॅपर्सशी जुळवणे, इन-अॅप मेसेजिंग सक्षम करणे. आम्ही तुमचा डेटा कधीही जाहिरातीसाठी वापरत नाही किंवा विकत नाही." },
      { title:"3. मेसेजिंग आणि संभाषण", body:"इन-अॅप मेसेजिंग वापरताना, तुमचे संदेश केवळ संभाषण इतिहास सक्षम करण्यासाठी संग्रहित केले जातात. संदेश केवळ दोन सहभागींना दिसतात. आम्ही तुमचे खाजगी संदेश वाचत नाही." },
      { title:"4. आम्ही काय शेअर करतो", body:"आम्ही तुमचा वैयक्तिक डेटा कधीही विकत नाही. आम्ही केवळ Supabase, Resend आणि Vercel सारख्या आवश्यक सेवा पुरवठादारांसोबत मर्यादित डेटा शेअर करतो." },
      { title:"5. कुकीज", body:"आम्ही केवळ प्रमाणीकरण सत्रांसाठी आवश्यक कुकीज वापरतो. आम्ही जाहिरात किंवा ट्रॅकिंग कुकीज वापरत नाही." },
      { title:"6. डेटा सुरक्षा", body:"सर्व डेटा HTTPS/TLS द्वारे एन्क्रिप्टेड आहे. प्रमाणीकरण Supabase द्वारे हाताळले जाते." },
      { title:"7. तुमचे अधिकार", body:"तुम्हाला तुमच्या वैयक्तिक डेटामध्ये प्रवेशाचा अधिकार आहे आणि तुमचे खाते हटवण्याची विनंती करण्याचा अधिकार आहे. support@ecoswap.in वर ईमेल करा." },
      { title:"8. मुले", body:"EcoSwap 13 वर्षांपेक्षा कमी वयाच्या वापरकर्त्यांसाठी नाही." },
      { title:"9. डेटा धारणा", body:"तुमचे खाते हटवल्यानंतर 7 कार्यदिवसांत सर्व डेटा कायमचा हटवला जातो." },
      { title:"10. या धोरणातील बदल", body:"आम्ही या गोपनीयता धोरणातील महत्त्वपूर्ण बदलांची सूचना ईमेल आणि इन-अॅप नोटिफिकेशनद्वारे देऊ." },
    ],
    contactNote: "गोपनीयता-संबंधित प्रश्नांसाठी support@ecoswap.in वर संपर्क करा",
  },
};

export default function PrivacyPage() {
  const { language } = useLanguage();
  const c = CONTENT[language] ?? CONTENT.en;

  return (
    <div style={{ minHeight:"100vh", background:"var(--bg)" }}>
      <Navbar />
      <section style={{ background:"linear-gradient(135deg,#1e1b4b,#3730a3)", padding:"64px 24px", textAlign:"center" }}>
        <h1 style={{ fontSize:"clamp(26px,5vw,44px)", fontWeight:900, color:"white", margin:"0 0 12px" }}>{c.title}</h1>
        <p style={{ fontSize:"14px", color:"rgba(255,255,255,.7)", maxWidth:"500px", margin:"0 auto" }}>{c.subtitle}</p>
      </section>
      <section style={{ maxWidth:"760px", margin:"0 auto", padding:"64px 24px" }}>
        <div style={{ display:"flex", flexDirection:"column", gap:"24px" }}>
          {c.sections.map((s, i) => (
            <div key={i} style={{ background:"var(--card)", border:"1px solid var(--border)", borderRadius:"16px", padding:"24px 28px" }}>
              <h2 style={{ fontSize:"16px", fontWeight:800, color:"var(--text)", margin:"0 0 10px" }}>{s.title}</h2>
              <p style={{ fontSize:"14px", color:"var(--muted)", margin:0, lineHeight:1.8 }}>{s.body}</p>
            </div>
          ))}
        </div>
        <div style={{ marginTop:"32px", padding:"18px 22px", background:"rgba(22,163,74,.06)", border:"1px solid rgba(22,163,74,.2)", borderRadius:"14px" }}>
          <p style={{ fontSize:"13px", color:"var(--muted)", margin:0 }}>📩 {c.contactNote}</p>
        </div>
      </section>
      <Footer />
    </div>
  );
}
