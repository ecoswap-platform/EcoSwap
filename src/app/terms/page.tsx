"use client";
import Navbar from "@/components/navbar/Navbar";
import Footer from "@/components/Footer";
import { useLanguage } from "@/providers/language.context";

const CONTENT = {
  en: {
    title: "Terms of Use",
    subtitle: "Last updated: March 2026 · Please read these terms carefully before using EcoSwap.",
    sections: [
      { title:"1. Acceptance of Terms", body:"By creating an account, accessing, or using EcoSwap in any way, you agree to be bound by these Terms of Use and our Privacy Policy. If you do not agree to these terms, please do not use the service. These terms constitute a legally binding agreement between you and EcoSwap." },
      { title:"2. Description of the Service", body:"EcoSwap is a free online platform that facilitates the exchange of pre-owned items between registered users. We act solely as a facilitator — we do not own, inspect, guarantee, warrant, or bear responsibility for any items listed or exchanged on the platform. All swap arrangements are made directly between users." },
      { title:"3. Your Account", body:"You must provide accurate, complete, and current information when creating your account. You are solely responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account. Accounts are personal and may not be transferred, sold, or shared with others. You must be at least 13 years old to use EcoSwap." },
      { title:"4. Messaging & In-App Chat", body:"EcoSwap provides an in-app messaging system to help users coordinate swaps safely. You agree to use messages only for legitimate swap-related communication. You must not send spam, unsolicited promotions, harassment, threats, hate speech, or any content that violates these terms. Sharing personal financial information or attempting to move transactions outside EcoSwap via messages is prohibited. EcoSwap does not monitor messages in real time but may review reported conversations to enforce these terms." },
      { title:"5. Prohibited Content & Behaviour", body:"You may not list, offer, or exchange: illegal items under Indian law; weapons, ammunition, or explosives; drugs or controlled substances; counterfeit, stolen, or fraudulent goods; adult or explicit content; live animals; items that infringe intellectual property rights. You may not engage in fraud, misrepresentation, scamming, harassment, or any behaviour that undermines the safety and integrity of the EcoSwap community. Violations may result in immediate account suspension or termination." },
      { title:"6. Swaps, Disputes & Liability", body:"All swaps are voluntary agreements between consenting users. EcoSwap is not a party to any swap transaction and accepts no liability for items exchanged, including their condition, authenticity, or value. If a dispute arises between users, EcoSwap may attempt to mediate in good faith but is under no obligation to do so. EcoSwap accepts no liability for losses arising from user disputes." },
      { title:"7. Intellectual Property", body:"You retain ownership of all photos, descriptions, and other content you upload to EcoSwap. By uploading content, you grant EcoSwap a non-exclusive, royalty-free, worldwide licence to display, store, and share that content for the purpose of operating the platform. This licence ends when you delete the content or your account." },
      { title:"8. Suspension & Termination", body:"EcoSwap reserves the right to suspend, restrict, or permanently terminate any account that violates these terms, engages in fraudulent activity, or poses a risk to the safety of the community — at our sole discretion, with or without prior notice. You may delete your account at any time through your profile settings." },
      { title:"9. Disclaimer & Limitation of Liability", body:'EcoSwap is provided "as is" and "as available" without any warranties, express or implied. To the maximum extent permitted by applicable law, EcoSwap and its founders shall not be liable for any indirect, incidental, consequential, or punitive damages arising from your use of or inability to use the service, including damages arising from user disputes, item transactions, or data loss.' },
      { title:"10. Indemnification", body:"You agree to indemnify and hold harmless EcoSwap and its founders from any claims, damages, losses, or legal fees arising from your use of the platform, your violation of these terms, or your violation of any third-party rights." },
      { title:"11. Governing Law & Jurisdiction", body:"These Terms of Use are governed by the laws of India. Any disputes arising from these terms or your use of EcoSwap shall be resolved exclusively in the courts located in Pune, Maharashtra, India. Both parties consent to the personal jurisdiction of such courts." },
      { title:"12. Changes to Terms", body:"We reserve the right to modify these Terms of Use at any time. Material changes will be communicated via email and an in-app notification at least 14 days before they take effect. Your continued use of EcoSwap after changes take effect constitutes your acceptance of the revised terms." },
    ],
    contactNote: "For questions about these terms, email us at support@ecoswap.in",
  },
  hi: {
    title: "उपयोग की शर्तें",
    subtitle: "अंतिम अपडेट: मार्च 2026 · EcoSwap का उपयोग करने से पहले कृपया इन शर्तों को ध्यान से पढ़ें।",
    sections: [
      { title:"1. शर्तों की स्वीकृति", body:"खाता बनाकर या EcoSwap का उपयोग करके, आप इन उपयोग शर्तों और हमारी गोपनीयता नीति से बंधे होने से सहमत होते हैं। यदि आप इन शर्तों से सहमत नहीं हैं, तो कृपया सेवा का उपयोग न करें।" },
      { title:"2. सेवा का विवरण", body:"EcoSwap एक निःशुल्क ऑनलाइन मंच है जो पंजीकृत उपयोगकर्ताओं के बीच पूर्व-स्वामित्व वाली वस्तुओं के आदान-प्रदान की सुविधा प्रदान करता है। हम केवल एक सुविधाप्रदाता के रूप में कार्य करते हैं।" },
      { title:"3. आपका खाता", body:"खाता बनाते समय आपको सटीक और पूर्ण जानकारी प्रदान करनी होगी। आप अपने खाते की गोपनीयता बनाए रखने के लिए जिम्मेदार हैं। खाते व्यक्तिगत हैं और हस्तांतरित नहीं किए जा सकते। EcoSwap का उपयोग करने के लिए आपकी उम्र कम से कम 13 वर्ष होनी चाहिए।" },
      { title:"4. मैसेजिंग और इन-ऐप चैट", body:"EcoSwap इन-ऐप मैसेजिंग प्रदान करता है। आप संदेशों का उपयोग केवल वैध स्वैप-संबंधित संचार के लिए करने से सहमत हैं। स्पैम, उत्पीड़न, घृणा भाषण, या किसी भी अनुचित सामग्री की अनुमति नहीं है।" },
      { title:"5. प्रतिबंधित सामग्री", body:"आप अवैध वस्तुएं, हथियार, ड्रग्स, नकली सामान, वयस्क सामग्री, या कोई भी चीज़ सूचीबद्ध नहीं कर सकते जो भारतीय कानून का उल्लंघन करती हो। उल्लंघन के परिणामस्वरूप तत्काल खाता निलंबन हो सकता है।" },
      { title:"6. स्वैप, विवाद और दायित्व", body:"सभी स्वैप उपयोगकर्ताओं के बीच स्वैच्छिक समझौते हैं। EcoSwap किसी भी आदान-प्रदान की गई वस्तुओं के लिए कोई दायित्व स्वीकार नहीं करता।" },
      { title:"7. बौद्धिक संपदा", body:"आपकी अपलोड की गई सामग्री पर आपका स्वामित्व बना रहता है। अपलोड करके, आप EcoSwap को प्लेटफ़ॉर्म संचालित करने के लिए सामग्री प्रदर्शित करने का गैर-विशेष लाइसेंस देते हैं।" },
      { title:"8. निलंबन और समाप्ति", body:"EcoSwap इन शर्तों का उल्लंघन करने वाले खातों को निलंबित या समाप्त करने का अधिकार सुरक्षित रखता है।" },
      { title:"9. अस्वीकरण और दायित्व की सीमा", body:'EcoSwap "जैसा है" प्रदान किया जाता है। EcoSwap सेवा के उपयोग से उत्पन्न किसी भी अप्रत्यक्ष, आकस्मिक नुकसान के लिए उत्तरदायी नहीं है।' },
      { title:"10. क्षतिपूर्ति", body:"आप EcoSwap और उसके संस्थापकों को आपके प्लेटफ़ॉर्म के उपयोग या इन शर्तों के उल्लंघन से उत्पन्न किसी भी दावे से क्षतिपूर्ति देने से सहमत हैं।" },
      { title:"11. शासी कानून और अधिकार क्षेत्र", body:"ये उपयोग शर्तें भारत के कानूनों द्वारा शासित हैं। विवाद पुणे, महाराष्ट्र, भारत में स्थित न्यायालयों में हल किए जाएंगे।" },
      { title:"12. शर्तों में परिवर्तन", body:"हम किसी भी समय इन उपयोग शर्तों को संशोधित करने का अधिकार सुरक्षित रखते हैं। महत्वपूर्ण बदलावों की सूचना ईमेल द्वारा दी जाएगी।" },
    ],
    contactNote: "इन शर्तों के बारे में प्रश्नों के लिए support@ecoswap.in पर ईमेल करें",
  },
  mr: {
    title: "वापर अटी",
    subtitle: "शेवटचे अपडेट: मार्च 2026 · EcoSwap वापरण्यापूर्वी कृपया या अटी काळजीपूर्वक वाचा.",
    sections: [
      { title:"1. अटींची स्वीकृती", body:"खाते तयार करून किंवा EcoSwap वापरून, तुम्ही या वापर अटी आणि आमच्या गोपनीयता धोरणाशी बांधील होण्यास सहमत आहात." },
      { title:"2. सेवेचे वर्णन", body:"EcoSwap एक विनामूल्य ऑनलाइन व्यासपीठ आहे जे नोंदणीकृत वापरकर्त्यांमध्ये पूर्व-मालकीच्या वस्तूंची देवाणघेवाण सुलभ करते. आम्ही केवळ सुलभकर्त्याच्या भूमिकेत कार्य करतो." },
      { title:"3. तुमचे खाते", body:"खाते तयार करताना तुम्हाला अचूक माहिती द्यावी लागेल. तुम्ही तुमच्या खात्याची गोपनीयता राखण्यास जबाबदार आहात. खाती वैयक्तिक आहेत आणि हस्तांतरित केली जाऊ शकत नाहीत." },
      { title:"4. मेसेजिंग आणि इन-अॅप चॅट", body:"EcoSwap इन-अॅप मेसेजिंग प्रदान करते. तुम्ही संदेश केवळ वैध स्वॅप-संबंधित संवादासाठी वापरण्यास सहमत आहात. स्पॅम, छळ किंवा कोणतीही अयोग्य सामग्री परवानगी नाही." },
      { title:"5. प्रतिबंधित सामग्री", body:"तुम्ही बेकायदेशीर वस्तू, शस्त्रे, ड्रग्स, बनावट माल किंवा भारतीय कायद्याचे उल्लंघन करणारी कोणतीही गोष्ट सूचीबद्ध करू शकत नाही. उल्लंघनामुळे तातडीने खाते निलंबन होऊ शकते." },
      { title:"6. स्वॅप, वाद आणि दायित्व", body:"सर्व स्वॅप वापरकर्त्यांमधील ऐच्छिक करार आहेत. EcoSwap एक्सचेंज केलेल्या वस्तूंसाठी कोणतेही दायित्व स्वीकारत नाही." },
      { title:"7. बौद्धिक संपदा", body:"तुम्ही अपलोड केलेल्या सामग्रीवर तुमची मालकी राहते. अपलोड करून, तुम्ही EcoSwap ला व्यासपीठ चालवण्यासाठी सामग्री प्रदर्शित करण्याचा परवाना देता." },
      { title:"8. निलंबन आणि समाप्ती", body:"EcoSwap या अटींचे उल्लंघन करणाऱ्या खात्यांना निलंबित किंवा समाप्त करण्याचा अधिकार राखून ठेवते." },
      { title:"9. अस्वीकरण आणि दायित्व मर्यादा", body:'EcoSwap "जसे आहे" तसे प्रदान केले जाते. EcoSwap सेवेच्या वापरामुळे झालेल्या कोणत्याही अप्रत्यक्ष नुकसानीसाठी जबाबदार नाही.' },
      { title:"10. नुकसान भरपाई", body:"तुम्ही EcoSwap आणि त्याच्या संस्थापकांना तुमच्या प्लॅटफॉर्म वापरातून किंवा या अटींच्या उल्लंघनातून उद्भवणाऱ्या कोणत्याही दाव्यांपासून नुकसान भरपाई देण्यास सहमत आहात." },
      { title:"11. शासी कायदा आणि अधिकारक्षेत्र", body:"या वापर अटी भारताच्या कायद्यांद्वारे शासित आहेत. वाद पुणे, महाराष्ट्र, भारत येथील न्यायालयांमध्ये सोडवले जातील." },
      { title:"12. अटींमधील बदल", body:"आम्ही कोणत्याही वेळी या वापर अटी सुधारण्याचा अधिकार राखून ठेवतो. महत्त्वपूर्ण बदलांची सूचना ईमेलद्वारे दिली जाईल." },
    ],
    contactNote: "या अटींबद्दल प्रश्नांसाठी support@ecoswap.in वर ईमेल करा",
  },
};

export default function TermsPage() {
  const { language } = useLanguage();
  const c = CONTENT[language] ?? CONTENT.en;

  return (
    <div style={{ minHeight:"100vh", background:"var(--bg)" }}>
      <Navbar />
      <section style={{ background:"linear-gradient(135deg,#0c4a6e,#0369a1)", padding:"64px 24px", textAlign:"center" }}>
        <h1 style={{ fontSize:"clamp(26px,5vw,44px)", fontWeight:900, color:"white", margin:"0 0 12px" }}>{c.title}</h1>
        <p style={{ fontSize:"14px", color:"rgba(255,255,255,.7)", maxWidth:"540px", margin:"0 auto" }}>{c.subtitle}</p>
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
