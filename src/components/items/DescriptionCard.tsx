"use client";

import { useState } from "react";

const LINE_LIMIT = 10; // show this many lines before truncating

export default function DescriptionCard({ description }: { description?: string }) {
  const [expanded, setExpanded] = useState(false);

  // Approximate 10 lines ≈ 500 chars. We also check actual line breaks.
  const text = description?.trim() ?? "";
  const lines = text.split("\n");
  const isLong = lines.length > LINE_LIMIT || text.length > 500;

  return (
    <div style={{
      background:"var(--card)", border:"1px solid var(--border)",
      borderRadius:"16px", padding:"16px 18px",
    }}>
      <p style={{ fontSize:"11px", fontWeight:800, color:"var(--muted)", textTransform:"uppercase", letterSpacing:".5px", margin:"0 0 10px" }}>
        📝 About this item
      </p>

      {!text ? (
        <p style={{ fontSize:"14px", color:"var(--muted)", fontStyle:"italic", margin:0 }}>
          No description provided.
        </p>
      ) : (
        <>
          <p style={{
            fontSize:"14px", lineHeight:1.75, color:"var(--text)", margin:0,
            whiteSpace:"pre-line",
            // clamp when not expanded
            ...(!expanded && isLong ? {
              display:"-webkit-box",
              WebkitLineClamp:LINE_LIMIT,
              WebkitBoxOrient:"vertical" as const,
              overflow:"hidden",
            } : {}),
          }}>
            {text}
          </p>

          {isLong && (
            <button
              onClick={() => setExpanded(e => !e)}
              style={{
                marginTop:"10px", padding:0, border:"none", background:"none",
                color:"var(--brand)", fontSize:"13px", fontWeight:700,
                cursor:"pointer", display:"flex", alignItems:"center", gap:"4px",
              }}
            >
              {expanded ? "See less ↑" : "See more ↓"}
            </button>
          )}
        </>
      )}
    </div>
  );
}