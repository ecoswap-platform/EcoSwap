// ─────────────────────────────────────────────────────────────────────────────
// /pending-approval  — shown to charity/NGO accounts that have registered but
//                      are awaiting admin approval before they can use EcoSwap.
// ─────────────────────────────────────────────────────────────────────────────
import Link from "next/link";

export default function PendingApprovalPage() {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--bg)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
      }}
    >
      <div
        style={{
          maxWidth: "520px",
          width: "100%",
          background: "var(--card)",
          borderRadius: "24px",
          padding: "48px 40px",
          boxShadow: "0 20px 60px rgba(0,0,0,.1)",
          border: "1px solid var(--border)",
          textAlign: "center",
        }}
      >
        {/* Icon */}
        <div
          style={{
            width: "72px",
            height: "72px",
            borderRadius: "50%",
            background: "linear-gradient(135deg,#fef9c3,#fde68a)",
            border: "2px solid #fcd34d",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "32px",
            margin: "0 auto 24px",
          }}
        >
          ⏳
        </div>

        {/* Heading */}
        <h1
          style={{
            fontSize: "24px",
            fontWeight: 900,
            color: "var(--text)",
            margin: "0 0 12px",
            letterSpacing: "-0.5px",
          }}
        >
          Account Pending Approval
        </h1>

        <p
          style={{
            fontSize: "15px",
            color: "var(--muted)",
            lineHeight: 1.7,
            margin: "0 0 28px",
          }}
        >
          Your <strong style={{ color: "var(--text)" }}>Charity / NGO</strong>{" "}
          account has been created and is currently under review by the EcoSwap
          admin team.
        </p>

        {/* Info Box */}
        <div
          style={{
            background: "#fffbeb",
            border: "1px solid #fde68a",
            borderRadius: "14px",
            padding: "18px 20px",
            textAlign: "left",
            marginBottom: "28px",
          }}
        >
          <p
            style={{
              fontSize: "13px",
              fontWeight: 700,
              color: "#92400e",
              margin: "0 0 10px",
            }}
          >
            What happens next?
          </p>
          <ul
            style={{
              margin: 0,
              paddingLeft: "18px",
              fontSize: "13px",
              color: "#78350f",
              lineHeight: 1.9,
            }}
          >
            <li>Our admin team will review your registration details.</li>
            <li>
              You&apos;ll receive an email once your account is approved or if
              more information is needed.
            </li>
            <li>
              After approval, you can log in and access EcoSwap&apos;s charity
              features.
            </li>
          </ul>
        </div>

        {/* Status badge */}
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            padding: "8px 18px",
            borderRadius: "100px",
            background: "#f0fdf4",
            border: "1.5px solid #bbf7d0",
            fontSize: "13px",
            fontWeight: 700,
            color: "#15803d",
            marginBottom: "32px",
          }}
        >
          <span
            style={{
              width: "8px",
              height: "8px",
              borderRadius: "50%",
              background: "#16a34a",
              animation: "pulse 1.5s ease-in-out infinite",
              display: "inline-block",
            }}
          />
          Registration Submitted Successfully
        </div>

        {/* Back link */}
        <div>
          <Link
            href="/login"
            style={{
              display: "inline-block",
              padding: "12px 28px",
              borderRadius: "12px",
              background: "linear-gradient(135deg,#16a34a,#166534)",
              color: "white",
              fontWeight: 800,
              fontSize: "14px",
              textDecoration: "none",
              boxShadow: "0 4px 16px rgba(22,163,74,.3)",
            }}
          >
            Back to Login
          </Link>
        </div>

        {/* Help text */}
        <p
          style={{
            marginTop: "20px",
            fontSize: "12px",
            color: "var(--muted)",
          }}
        >
          Questions?{" "}
          <Link
            href="/about"
            style={{
              color: "var(--brand, #16a34a)",
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            Contact the EcoSwap team
          </Link>
        </p>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `}</style>
    </div>
  );
}
