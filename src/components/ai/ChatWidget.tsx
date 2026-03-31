"use client";
/**
 * EcoSwap AI ChatWidget — Hybrid (Ollama + Gemini)
 * FIXES:
 *  ✅ dangerouslySetInnerHTML + children conflict → removed, use whiteSpace:pre-wrap
 *  ✅ Draggable button via pointer events (mouse + touch, no visible drag text)
 *  ✅ "How can I help?" welcome tooltip on first visit (sessionStorage guard)
 *  ✅ Button stays above mobile send button (z-index safe margin)
 */

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { useUserContext } from "@/providers/user.context";

interface ChatMessage {
  id: string; role: "user" | "assistant" | "error";
  content: string; items?: SuggestedItem[];
  source?: "ollama" | "gemini" | "fallback"; ts: number;
}
interface SuggestedItem {
  id: string; title: string; category: string;
  condition: string; urgency: string; image: string | null;
}
interface GeoCoords { lat: number; lng: number }

const QUICK_CHIPS = ["Find me a laptop","I want to swap clothes","How does swapping work?","Show electronics","Donate items","Items near me"];
const SOURCE_LABEL: Record<string, { label: string; color: string; bg: string }> = {
  ollama:   { label:"Local AI",  color:"#15803d", bg:"#f0fdf4" },
  gemini:   { label:"Cloud AI",  color:"#1d4ed8", bg:"#eff6ff" },
  fallback: { label:"Offline",   color:"#92400e", bg:"#fffbeb" },
};
const URGENCY_COLOR: Record<string, { bg: string; color: string }> = {
  high:{ bg:"#fff1f2",color:"#be123c" }, medium:{ bg:"#fffbeb",color:"#b45309" }, low:{ bg:"#f0fdf4",color:"#15803d" },
};
function uid() { return Math.random().toString(36).slice(2,9); }
function timeLabel(ts: number) { return new Date(ts).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"}); }

// ── Typing dots ──────────────────────────────────────────────────────────
function TypingDots() {
  return (
    <div style={{ display:"flex", gap:"4px", padding:"10px 14px" }}>
      {[0,1,2].map(i => (
        <span key={i} style={{ width:"7px", height:"7px", borderRadius:"50%", background:"#16a34a",
          animation:`aidot 1.2s ease-in-out ${i*0.2}s infinite`, display:"inline-block" }}/>
      ))}
    </div>
  );
}

// ── Item card ────────────────────────────────────────────────────────────
function AiItemCard({ item }: { item: SuggestedItem }) {
  const urg = URGENCY_COLOR[item.urgency?.toLowerCase()] ?? URGENCY_COLOR.low;
  return (
    <Link href={`/items/${item.id}`} style={{ textDecoration:"none" }} target="_blank">
      <div className="ai-item-card"
        onMouseEnter={e=>{ (e.currentTarget as HTMLDivElement).style.transform="translateY(-2px)"; (e.currentTarget as HTMLDivElement).style.boxShadow="0 6px 18px rgba(0,0,0,.12)"; }}
        onMouseLeave={e=>{ (e.currentTarget as HTMLDivElement).style.transform=""; (e.currentTarget as HTMLDivElement).style.boxShadow=""; }}>
        <div className="ai-item-img">
          {item.image
            ? <img src={item.image} alt={item.title} style={{ width:"100%", height:"100%", objectFit:"cover" }}/>
            : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="1.5" opacity=".4"><rect x="3" y="3" width="18" height="18" rx="3"/></svg>}
        </div>
        <div style={{ flex:1, minWidth:0 }}>
          <p style={{ margin:0, fontSize:"12px", fontWeight:700, color:"var(--text)", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{item.title}</p>
          <p style={{ margin:"2px 0 0", fontSize:"10px", color:"var(--muted)", textTransform:"uppercase", letterSpacing:".4px", fontWeight:600 }}>{item.category} · {item.condition}</p>
        </div>
        <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:"3px", flexShrink:0 }}>
          <span style={{ fontSize:"9px", fontWeight:800, padding:"2px 6px", borderRadius:"100px", background:urg.bg, color:urg.color, textTransform:"capitalize" }}>{item.urgency}</span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
        </div>
      </div>
    </Link>
  );
}

// ── Message bubble ───────────────────────────────────────────────────────
// FIX: Only `children` is used — no dangerouslySetInnerHTML.
// whiteSpace:"pre-wrap" renders newlines (\n) correctly without HTML.
function MessageBubble({ msg }: { msg: ChatMessage }) {
  const isUser  = msg.role === "user";
  const isError = msg.role === "error";
  const src     = msg.source ? SOURCE_LABEL[msg.source] : null;
  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems: isUser?"flex-end":"flex-start", marginBottom:"12px" }}>
      {!isUser && (
        <div style={{ display:"flex", alignItems:"center", gap:"5px", marginBottom:"4px" }}>
          <div style={{ width:"20px", height:"20px", borderRadius:"50%", background:"linear-gradient(135deg,#16a34a,#166534)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
            <svg width="10" height="10" viewBox="0 0 40 40" fill="none">
              <rect x="8" y="12" width="24" height="18" rx="5" fill="white" opacity=".9"/>
              <circle cx="14.5" cy="20" r="3" fill="#16a34a"/><circle cx="25.5" cy="20" r="3" fill="#16a34a"/>
              <circle cx="15.5" cy="19" r="1" fill="white"/><circle cx="26.5" cy="19" r="1" fill="white"/>
            </svg>
          </div>
          <span style={{ fontSize:"10px", fontWeight:700, color:"var(--muted)" }}>EcoSwap AI</span>
          {src && <span style={{ fontSize:"9px", fontWeight:700, padding:"1px 6px", borderRadius:"100px", background:src.bg, color:src.color }}>{src.label}</span>}
        </div>
      )}
      <div style={{
        maxWidth:"85%", padding:"10px 14px",
        borderRadius: isUser?"18px 18px 4px 18px":"18px 18px 18px 4px",
        background: isUser?"linear-gradient(135deg,#16a34a,#166534)": isError?"#fff1f2":"var(--card)",
        color: isUser?"white": isError?"#be123c":"var(--text)",
        border: isUser?"none":`1px solid ${isError?"#fecdd3":"var(--border)"}`,
        fontSize:"13px", lineHeight:1.6, wordBreak:"break-word",
        whiteSpace:"pre-wrap",
        boxShadow: isUser?"0 2px 8px rgba(22,163,74,.25)":"0 1px 4px rgba(0,0,0,.05)",
      }}>
        {msg.content}
      </div>
      {msg.items && msg.items.length > 0 && (
        <div style={{ marginTop:"8px", display:"flex", flexDirection:"column", gap:"6px", width:"100%", maxWidth:"300px" }}>
          {msg.items.map(item => <AiItemCard key={item.id} item={item}/>)}
        </div>
      )}
      <span style={{ fontSize:"9px", color:"var(--muted)", marginTop:"3px" }}>{timeLabel(msg.ts)}</span>
    </div>
  );
}

// ── Main Widget ──────────────────────────────────────────────────────────
export default function ChatWidget() {
  const { profile } = useUserContext();
  const [open,        setOpen]     = useState(false);
  const [input,       setInput]    = useState("");
  const [messages,    setMessages] = useState<ChatMessage[]>([]);
  const [loading,     setLoading]  = useState(false);
  const [error,       setError]    = useState<string|null>(null);
  const [retryMsg,    setRetryMsg] = useState<string|null>(null);
  const [coords,      setCoords]   = useState<GeoCoords|null>(null);
  const [unread,      setUnread]   = useState(0);
  const [showTooltip, setTooltip]  = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef  = useRef<HTMLTextAreaElement>(null);
  const wrapRef   = useRef<HTMLDivElement>(null);

  // Drag state
  // PIXEL THRESHOLD approach:
  // - Record exact (x,y) on pointerdown
  // - Only mark as drag if pointer moves > DRAG_THRESHOLD pixels
  // - Toggle open/close inside onUp based on distance, NOT in onClick
  const dragStart   = useRef({ x:0, y:0 });   // where the press started
  const dragOffset  = useRef({ x:0, y:0 });   // offset inside the element
  const wasDrag     = useRef(false);           // true only if moved > threshold

  // Welcome tooltip — show once per session, 1.5s after page load
  useEffect(() => {
    if (sessionStorage.getItem("cw-seen")) return;
    const t = setTimeout(() => {
      setTooltip(true);
      setTimeout(() => setTooltip(false), 5000);
    }, 1500);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (open) { setTooltip(false); sessionStorage.setItem("cw-seen","1"); }
  }, [open]);

  // Geolocation
  useEffect(() => {
    if (!navigator?.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      p => setCoords({ lat:p.coords.latitude, lng:p.coords.longitude }), ()=>{});
    (window as any).__ecoswap_set_geo = (lat:number,lng:number) => setCoords({lat,lng});
  },[]);

  useEffect(() => { bottomRef.current?.scrollIntoView({behavior:"smooth"}); }, [messages,loading]);
  useEffect(() => {
    if (!open){ const last=messages[messages.length-1]; if(last?.role==="assistant") setUnread(n=>n+1); }
    else setUnread(0);
  },[messages]); // eslint-disable-line
  useEffect(() => { if(open) setUnread(0); },[open]);

  // ── Drag via pointer events — pixel-distance threshold ─────────────────
  // Only a real drag if pointer moved > DRAG_PX pixels from press origin.
  // Everything under that threshold is treated as a tap/click → opens chat.
  // This eliminates the "jitter" false-positive that was blocking clicks.
  // The toggle logic lives in onUp (not onClick) so it fires at exactly
  // the right time — after we know whether it was a drag or a tap.
  useEffect(() => {
    const DRAG_PX = 6; // pixels of movement needed to count as a drag
    const el = wrapRef.current;
    if (!el) return;

    function onDown(e: PointerEvent) {
      wasDrag.current = false;
      // Record the press origin for distance calculation
      dragStart.current  = { x: e.clientX, y: e.clientY };
      // Record offset inside the element for smooth repositioning
      const rect = el!.getBoundingClientRect();
      dragOffset.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      el!.setPointerCapture(e.pointerId);
      e.preventDefault();
    }

    function onMove(e: PointerEvent) {
      if (!el!.hasPointerCapture(e.pointerId)) return;

      // Calculate distance from the original press point
      const dx = e.clientX - dragStart.current.x;
      const dy = e.clientY - dragStart.current.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Only start moving the button once we cross the threshold
      if (dist < DRAG_PX) return;

      wasDrag.current = true; // confirmed drag — suppress click in onUp

      const EW = el!.offsetWidth;
      const EH = el!.offsetHeight;
      const M  = 12;
      let nx = e.clientX - dragOffset.current.x;
      let ny = e.clientY - dragOffset.current.y;
      nx = Math.max(M, Math.min(nx, window.innerWidth  - EW - M));
      ny = Math.max(M, Math.min(ny, window.innerHeight - EH - M));

      el!.style.left   = `${nx}px`;
      el!.style.top    = `${ny}px`;
      el!.style.right  = "auto";
      el!.style.bottom = "auto";
    }

    function onUp(e: PointerEvent) {
      if (el!.hasPointerCapture(e.pointerId)) el!.releasePointerCapture(e.pointerId);

      if (!wasDrag.current) {
        // Distance was under threshold → this was a tap/click → toggle chat
        // We toggle here (not in onClick) because onClick fires before we
        // finish evaluating wasDrag, causing the check to always be wrong.
        setOpen(prev => !prev);
      }
      // Reset for the next press
      wasDrag.current = false;
    }

    el.addEventListener("pointerdown",   onDown,  { passive: false });
    el.addEventListener("pointermove",   onMove,  { passive: true });
    el.addEventListener("pointerup",     onUp,    { passive: true });
    el.addEventListener("pointercancel", (e: PointerEvent) => {
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      wasDrag.current = false;
    }, { passive: true });

    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup",   onUp);
    };
  }, [setOpen]); // setOpen is stable (useState setter), safe dependency

  const sendMessage = useCallback(async (text: string) => {
    const t = text.trim();
    if (!t || loading) return;
    setInput(""); setError(null); setRetryMsg(null);

    const userMsg: ChatMessage = { id:uid(), role:"user", content:t, ts:Date.now() };
    setMessages(prev=>[...prev,userMsg]);
    setLoading(true);

    const history = messages.filter(m=>m.role==="user"||m.role==="assistant").slice(-10)
      .map(m=>({role:m.role as "user"|"assistant", content:m.content}));

    try {
      const res  = await fetch("/api/ai/chat",{
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({
          message:t, history,
          lat:coords?.lat, lng:coords?.lng,
          userName:     profile?.full_name||profile?.username,
          userLocation: profile?.location,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error??"Failed");
      setMessages(prev=>[...prev,{id:uid(), role:"assistant", content:data.reply, items:data.items, source:data.source, ts:Date.now()}]);
    } catch(err:any) {
      setError(err?.message??"AI unavailable. Please try again.");
      setRetryMsg(t);
      setMessages(prev=>prev.filter(m=>m.id!==userMsg.id));
    } finally {
      setLoading(false);
      setTimeout(()=>inputRef.current?.focus(),80);
    }
  },[loading,messages,coords,profile]);

  const handleKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key==="Enter" && !e.shiftKey){ e.preventDefault(); sendMessage(input); }
  };

  return (
    <>
      {/* ── Draggable FAB wrapper ── */}
      <div ref={wrapRef} style={{
        position:"fixed", bottom:"24px", right:"24px", zIndex:9999,
        touchAction:"none", userSelect:"none",
      }}>
        {/* Welcome tooltip */}
        {showTooltip && !open && (
          <div style={{
            position:"absolute", bottom:"74px", right:0,
            background:"var(--card,#fff)", border:"1px solid var(--border,#e2e8f0)",
            borderRadius:"14px", padding:"9px 14px",
            fontSize:"13px", fontWeight:700, color:"var(--text,#0f172a)",
            whiteSpace:"nowrap", boxShadow:"0 8px 24px rgba(0,0,0,.12)",
            animation:"aiSlideUp .3s ease", pointerEvents:"none",
          }}>
            💬 How can I help?
            {/* Arrow */}
            <div style={{
              position:"absolute", bottom:"-7px", right:"24px",
              width:"12px", height:"12px",
              background:"var(--card,#fff)",
              borderRight:"1px solid var(--border,#e2e8f0)",
              borderBottom:"1px solid var(--border,#e2e8f0)",
              transform:"rotate(45deg)",
            }}/>
          </div>
        )}

        {/* The button itself */}
        <button
          // No onClick — toggle is handled by onUp with distance threshold.
          // Having both onClick and the pointer handler would double-fire on tap.
          aria-label={open?"Close AI":"Open AI Assistant"}
          className={`ai-fab ${open?"ai-fab-open":""}`}
        >
          <span className="ai-fab-ring"/>
          {!open && <span className="ai-fab-pulse"/>}
          <span className="ai-fab-icon">
            {open ? (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.8" strokeLinecap="round">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            ) : (
              <svg width="28" height="28" viewBox="0 0 40 40" fill="none">
                <rect x="8" y="12" width="24" height="18" rx="5" fill="white" opacity=".95"/>
                <line x1="20" y1="12" x2="20" y2="6" stroke="white" strokeWidth="2" strokeLinecap="round"/>
                <circle cx="20" cy="5" r="2.5" fill="#86efac"/>
                <circle cx="14.5" cy="20" r="3" fill="#16a34a"/><circle cx="25.5" cy="20" r="3" fill="#16a34a"/>
                <circle cx="15.5" cy="19" r="1" fill="white"/><circle cx="26.5" cy="19" r="1" fill="white"/>
                <path d="M14 26 Q20 30 26 26" stroke="#16a34a" strokeWidth="2" strokeLinecap="round" fill="none"/>
                <path d="M32 22 Q36 18 36 14 Q32 14 32 18 Q28 18 28 22 Q30 22 32 22Z" fill="#86efac" opacity=".9"/>
              </svg>
            )}
          </span>
          {unread>0 && !open && <span className="ai-fab-badge">{unread>9?"9+":unread}</span>}
          {!open && (<><span className="ai-leaf ai-leaf-1">🌿</span><span className="ai-leaf ai-leaf-2">🍃</span></>)}
        </button>
      </div>

      {/* ── Chat panel ── */}
      {open && (
        <div className="ai-panel">
          <div className="ai-header">
            <div className="ai-header-avatar">
              <svg width="22" height="22" viewBox="0 0 40 40" fill="none">
                <rect x="6" y="11" width="28" height="20" rx="6" fill="white" opacity=".95"/>
                <line x1="20" y1="11" x2="20" y2="5" stroke="white" strokeWidth="2" strokeLinecap="round"/>
                <circle cx="20" cy="4" r="3" fill="#86efac"/>
                <circle cx="13.5" cy="20" r="3.5" fill="#16a34a"/><circle cx="26.5" cy="20" r="3.5" fill="#16a34a"/>
                <circle cx="14.5" cy="19" r="1.2" fill="white"/><circle cx="27.5" cy="19" r="1.2" fill="white"/>
                <path d="M13 27 Q20 31 27 27" stroke="#16a34a" strokeWidth="2" strokeLinecap="round" fill="none"/>
              </svg>
            </div>
            <div style={{flex:1}}>
              <p style={{margin:0,fontSize:"14px",fontWeight:800,color:"white"}}>EcoSwap AI</p>
              <p style={{margin:0,fontSize:"10px",color:"rgba(255,255,255,.75)",display:"flex",alignItems:"center",gap:"4px"}}>
                <span style={{width:"6px",height:"6px",borderRadius:"50%",background:"#86efac",display:"inline-block",animation:"aiPing 2s ease-in-out infinite"}}/>
                Smart Marketplace Assistant
                {coords && <span title="Location active" style={{marginLeft:"4px"}}>📍</span>}
              </p>
            </div>
          </div>

          <div className="ai-messages">
            {messages.length===0 && (
              <div style={{marginBottom:"16px"}}>
                <MessageBubble msg={{id:"w",role:"assistant",ts:Date.now(),
                  content:`Hi${profile?.full_name?` ${profile.full_name.split(" ")[0]}`:""}\! 👋 I'm your EcoSwap AI assistant.\n\nI can help you find items to swap, suggest listings, and guide you through the process. What are you looking for today?`}}/>
                <div style={{display:"flex",flexWrap:"wrap",gap:"6px",marginTop:"6px"}}>
                  {QUICK_CHIPS.map(chip=>(
                    <button key={chip} className="ai-chip" onClick={()=>sendMessage(chip)}>{chip}</button>
                  ))}
                </div>
              </div>
            )}
            {messages.map(msg=><MessageBubble key={msg.id} msg={msg}/>)}
            {loading && (
              <div style={{display:"flex",alignItems:"center",gap:"6px",marginBottom:"8px"}}>
                <div style={{width:"20px",height:"20px",borderRadius:"50%",flexShrink:0,background:"linear-gradient(135deg,#16a34a,#166534)",display:"flex",alignItems:"center",justifyContent:"center"}}>
                  <svg width="10" height="10" viewBox="0 0 40 40" fill="none">
                    <rect x="8" y="12" width="24" height="18" rx="5" fill="white" opacity=".9"/>
                    <circle cx="14.5" cy="20" r="3" fill="#16a34a"/><circle cx="25.5" cy="20" r="3" fill="#16a34a"/>
                  </svg>
                </div>
                <div style={{background:"var(--card)",border:"1px solid var(--border)",borderRadius:"18px 18px 18px 4px"}}>
                  <TypingDots/>
                </div>
              </div>
            )}
            {error && (
              <div style={{display:"flex",alignItems:"center",gap:"8px",padding:"10px 14px",background:"#fff1f2",border:"1px solid #fecdd3",borderRadius:"12px",marginBottom:"8px"}}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#be123c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0}}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                <p style={{margin:0,fontSize:"12px",color:"#be123c",flex:1}}>{error}</p>
                {retryMsg && <button onClick={()=>sendMessage(retryMsg!)} style={{padding:"4px 10px",borderRadius:"8px",border:"1.5px solid #be123c",background:"transparent",color:"#be123c",fontSize:"11px",fontWeight:700,cursor:"pointer"}}>Retry</button>}
              </div>
            )}
            <div ref={bottomRef}/>
          </div>

          <div className="ai-input-area">
            <div style={{display:"flex",gap:"8px",alignItems:"flex-end"}}>
              <textarea ref={inputRef} value={input} onChange={e=>setInput(e.target.value)} onKeyDown={handleKey}
                placeholder="Ask about items, swaps…" disabled={loading} rows={1}
                className="ai-input"
                onFocus={e=>(e.currentTarget.style.borderColor="#16a34a")}
                onBlur={e=>(e.currentTarget.style.borderColor="var(--border)")}
              />
              <button onClick={()=>sendMessage(input)} disabled={!input.trim()||loading} className={`ai-send-btn ${input.trim()&&!loading?"active":""}`}>
                {loading
                  ? <svg style={{animation:"aispin .8s linear infinite"}} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10" opacity=".2"/><path d="M12 2a10 10 0 019.8 8"/></svg>
                  : <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>}
              </button>
            </div>
            <p style={{margin:"6px 0 0",fontSize:"9px",color:"var(--muted)",textAlign:"center"}}>
              Powered by Ollama (local AI) · EcoSwap data only · Press Enter to send
            </p>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{__html:`
        .ai-fab {
          position:relative; width:62px; height:62px; border-radius:50%; border:none;
          background:linear-gradient(135deg,#16a34a 0%,#14532d 100%);
          cursor:pointer; display:flex; align-items:center; justify-content:center;
          box-shadow:0 6px 24px rgba(22,163,74,.55);
          transition:transform .25s cubic-bezier(.34,1.56,.64,1),box-shadow .25s;
          overflow:visible; padding:0; -webkit-user-drag:none;
        }
        .ai-fab:hover { transform:scale(1.1) rotate(-5deg); box-shadow:0 10px 32px rgba(22,163,74,.7); }
        .ai-fab:active { transform:scale(0.95); }
        .ai-fab-open { transform:scale(0.92) rotate(90deg) !important; box-shadow:0 4px 16px rgba(22,163,74,.4) !important; }
        .ai-fab-open:hover { transform:scale(0.97) rotate(90deg) !important; }
        .ai-fab-ring {
          position:absolute; inset:-6px; border-radius:50%;
          border:2px dashed rgba(34,197,94,.5);
          animation:aiSpin 8s linear infinite; pointer-events:none;
        }
        .ai-fab-pulse {
          position:absolute; inset:-2px; border-radius:50%;
          background:rgba(22,163,74,.25);
          animation:aiPulse 2.5s ease-in-out infinite; pointer-events:none;
        }
        .ai-fab-icon { position:relative; z-index:1; display:flex; align-items:center; justify-content:center; }
        .ai-fab-badge {
          position:absolute; top:-4px; right:-4px;
          background:#ef4444; color:white; width:20px; height:20px;
          border-radius:50%; font-size:10px; font-weight:900;
          display:flex; align-items:center; justify-content:center;
          border:2.5px solid var(--bg,#fff); z-index:2; animation:aiBounce .4s ease;
        }
        .ai-leaf { position:absolute; font-size:12px; pointer-events:none; animation:aiFloat 3s ease-in-out infinite; opacity:0; }
        .ai-leaf-1 { top:-8px; left:-4px; animation-delay:0s; }
        .ai-leaf-2 { top:-6px; right:-4px; animation-delay:1.2s; }
        .ai-panel {
          position:fixed; bottom:100px; right:24px; z-index:9998;
          width:min(384px,calc(100vw - 32px));
          height:min(560px,calc(100vh - 124px));
          background:var(--card); border:1px solid var(--border);
          border-radius:22px; box-shadow:0 24px 64px rgba(0,0,0,.18);
          display:flex; flex-direction:column; overflow:hidden;
          animation:aiSlideUp .22s cubic-bezier(.34,1.3,.64,1);
        }
        .ai-header {
          padding:14px 16px; flex-shrink:0;
          background:linear-gradient(135deg,#16a34a 0%,#14532d 100%);
          display:flex; align-items:center; gap:10px;
        }
        .ai-header-avatar {
          width:38px; height:38px; border-radius:50%;
          background:rgba(255,255,255,.18); border:2px solid rgba(255,255,255,.3);
          display:flex; align-items:center; justify-content:center; flex-shrink:0;
          animation:aiWobble 4s ease-in-out infinite;
        }
        .ai-messages { flex:1; overflow-y:auto; padding:16px; scroll-behavior:smooth; }
        .ai-messages::-webkit-scrollbar { width:4px; }
        .ai-messages::-webkit-scrollbar-track { background:transparent; }
        .ai-messages::-webkit-scrollbar-thumb { background:var(--border); border-radius:2px; }
        .ai-input-area { padding:10px 12px 12px; border-top:1px solid var(--border); flex-shrink:0; }
        .ai-input {
          flex:1; resize:none; border:1.5px solid var(--border); border-radius:14px;
          padding:9px 13px; font-size:13px; background:var(--input-bg,var(--hover));
          color:var(--text); font-family:inherit; outline:none;
          max-height:90px; overflow-y:auto; line-height:1.5; transition:border-color .15s;
        }
        .ai-send-btn {
          width:38px; height:38px; border-radius:50%; border:none; flex-shrink:0;
          background:var(--border); color:var(--muted);
          display:flex; align-items:center; justify-content:center;
          cursor:not-allowed; transition:all .15s;
        }
        .ai-send-btn.active { background:linear-gradient(135deg,#16a34a,#166534); color:white; cursor:pointer; box-shadow:0 2px 8px rgba(22,163,74,.35); }
        .ai-send-btn.active:hover { transform:scale(1.08); }
        .ai-chip {
          padding:5px 12px; border-radius:100px; border:1.5px solid var(--border);
          background:var(--card); color:var(--text); font-size:11px; font-weight:700;
          cursor:pointer; transition:all .15s; white-space:nowrap; font-family:inherit;
        }
        .ai-chip:hover { border-color:#16a34a; background:#f0fdf4; transform:translateY(-1px); }
        .ai-item-card {
          display:flex; align-items:center; gap:10px; padding:9px 11px;
          background:var(--card); border:1px solid var(--border); border-radius:12px;
          transition:transform .15s,box-shadow .15s;
        }
        .ai-item-img {
          width:42px; height:42px; border-radius:8px; background:var(--hover);
          overflow:hidden; flex-shrink:0; display:flex; align-items:center; justify-content:center;
        }
        @keyframes aiSpin    { to{transform:rotate(360deg)} }
        @keyframes aiPulse   { 0%,100%{transform:scale(1);opacity:.6} 50%{transform:scale(1.3);opacity:0} }
        @keyframes aiPing    { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.4;transform:scale(1.3)} }
        @keyframes aiWobble  { 0%,100%{transform:rotate(-3deg)} 50%{transform:rotate(3deg)} }
        @keyframes aiFloat   { 0%{opacity:0;transform:translateY(0) rotate(0)} 30%{opacity:.9} 70%{opacity:.6} 100%{opacity:0;transform:translateY(-22px) rotate(20deg)} }
        @keyframes aidot     { 0%,80%,100%{transform:scale(.6);opacity:.4} 40%{transform:scale(1);opacity:1} }
        @keyframes aispin    { to{transform:rotate(360deg)} }
        @keyframes aiBounce  { 0%{transform:scale(0)} 60%{transform:scale(1.2)} 100%{transform:scale(1)} }
        @keyframes aiSlideUp { from{opacity:0;transform:translateY(16px) scale(.96)} to{opacity:1;transform:translateY(0) scale(1)} }
      `}}/>
    </>
  );
}
