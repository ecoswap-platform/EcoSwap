export default function ItemCardSkeleton() {
  return (
    <div style={{ width:"210px", flexShrink:0, overflow:"hidden", borderRadius:"16px", border:"1px solid var(--border)", background:"var(--card)", boxShadow:"0 1px 4px var(--shadow,rgba(0,0,0,.06))" }}>
      <div style={{ height:"176px", width:"100%", background:"var(--skeleton,#e5e7eb)", animation:"pulse 1.5s ease-in-out infinite" }} />
      <div style={{ padding:"12px 14px" }}>
        <div style={{ height:"10px", width:"60px", borderRadius:"100px", background:"var(--skeleton,#e5e7eb)", marginBottom:"10px", animation:"pulse 1.5s ease-in-out infinite" }} />
        <div style={{ height:"13px", width:"100%", borderRadius:"8px", background:"var(--skeleton,#e5e7eb)", marginBottom:"6px", animation:"pulse 1.5s ease-in-out infinite" }} />
        <div style={{ height:"13px", width:"75%", borderRadius:"8px", background:"var(--skeleton,#e5e7eb)", marginBottom:"12px", animation:"pulse 1.5s ease-in-out infinite" }} />
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <div style={{ height:"24px", width:"72px", borderRadius:"100px", background:"var(--skeleton,#e5e7eb)", animation:"pulse 1.5s ease-in-out infinite" }} />
          <div style={{ height:"10px", width:"36px", borderRadius:"6px", background:"var(--skeleton,#e5e7eb)", animation:"pulse 1.5s ease-in-out infinite" }} />
        </div>
      </div>
      <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.5} }`}</style>
    </div>
  );
}