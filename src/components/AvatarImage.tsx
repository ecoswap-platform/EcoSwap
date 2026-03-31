"use client";
/**
 * AvatarImage — shows a profile picture if available, otherwise falls back
 * to initials on a green gradient. Used consistently everywhere in the app.
 */
interface Props {
  src?:       string | null;
  name:       string;
  size:       number;
  className?: string;
  style?:     React.CSSProperties;
  onClick?:   () => void;
}

function getInitials(name: string): string {
  return (name || "?").trim().split(/\s+/).map(n => n[0]).join("").toUpperCase().slice(0, 2) || "?";
}

export default function AvatarImage({ src, name, size, className, style, onClick }: Props) {
  const ini = getInitials(name);
  const base: React.CSSProperties = {
    width:          `${size}px`,
    height:         `${size}px`,
    borderRadius:   "50%",
    flexShrink:     0,
    overflow:       "hidden",
    display:        "flex",
    alignItems:     "center",
    justifyContent: "center",
    cursor:         onClick ? "pointer" : undefined,
    ...style,
  };

  if (src) {
    return (
      <div style={base} className={className} onClick={onClick}>
        <img
          src={src}
          alt={name}
          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
          onError={e => {
            const img    = e.currentTarget as HTMLImageElement;
            const parent = img.parentElement!;
            img.style.display      = "none";
            parent.style.background = "linear-gradient(135deg,#16a34a,#166534)";
            parent.style.color      = "white";
            parent.style.fontSize   = `${Math.round(size * 0.38)}px`;
            parent.style.fontWeight = "800";
            parent.textContent      = ini;
          }}
        />
      </div>
    );
  }

  return (
    <div
      style={{ ...base, background: "linear-gradient(135deg,#16a34a,#166534)", color: "white", fontSize: `${Math.round(size * 0.38)}px`, fontWeight: 800 }}
      className={className}
      onClick={onClick}
    >
      {ini}
    </div>
  );
}
