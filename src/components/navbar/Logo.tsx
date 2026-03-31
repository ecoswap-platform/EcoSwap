import Link from "next/link";
import Image from "next/image";

export default function Logo() {
  return (
    <>
      <style>{`
        /* Logo */
        .nb-logo { display:flex; align-items:center; gap:8px; text-decoration:none; flex-shrink:0; }
        .nb-logo-icon {
          width:40px; height:40px; border-radius:10px;
          background: linear-gradient(135deg,#16a34a,#166534);
          display:flex; align-items:center; justify-content:center; font-size:18px;
          flex-shrink:0;
          border: 2px solid #73AD21;
          border-radius: 25px;
        }
        .object-contain { border-radius: 25px; }
        .nb-logo-text { font-size:20px; font-weight:900; color:var(--text); letter-spacing:-.5px; }
        .nb-logo-text span { color:#16a34a; }

        /* Hide text on mobile, show icon only */
        @media (max-width: 639px) { .nb-logo-text { display:none; } }
      `}</style>
      <Link href="/items" className="nb-logo">
        <div className="nb-logo-icon">
          <Image
            src="/ecoswap-logo.png"
            alt="EcoSwap"
            width={60}
            height={60}
            priority
            className="object-contain"
          />
        </div>
            <span className="nb-logo-text">Eco<span>Swap</span></span>
      </Link>
    </>
  );
}
