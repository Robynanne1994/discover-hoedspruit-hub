import { avatarTint } from "@/lib/followList";

const INK = "#1A1A1A";
const BROWN = "#423324";
const CREAM = "#F5F0E4";
const SANS = "'Helvetica Neue', Helvetica, Arial, sans-serif";
const HEAD = "'Nohemi', 'Helvetica Neue', Helvetica, Arial, sans-serif";

const initialsOf = (name?: string | null) =>
  (name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

/** Round avatar; without a photo it shows initials on that person's warm tint. */
export const ConnectionAvatar = ({
  userId,
  name,
  avatarUrl,
  size = 48,
}: {
  userId: string;
  name?: string | null;
  avatarUrl?: string | null;
  size?: number;
}) => (
  <div
    aria-hidden="true"
    style={{
      width: size,
      height: size,
      borderRadius: "50%",
      flexShrink: 0,
      overflow: "hidden",
      background: avatarUrl ? "#000" : avatarTint(userId),
      backgroundImage: avatarUrl ? `url(${avatarUrl})` : undefined,
      backgroundSize: "cover",
      backgroundPosition: "center",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: SANS,
      fontWeight: 500,
      fontSize: Math.round(size / 3),
      color: INK,
    }}
  >
    {!avatarUrl && initialsOf(name)}
  </div>
);

type Props = {
  open: boolean;
  onClose: () => void;
  user: { id: string; display_name: string | null; avatar_url: string | null };
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => void;
};

/** The one bottom sheet behind both Unfollow and Remove Follower. */
const ConnectionSheet = ({ open, onClose, user, title, body, confirmLabel, onConfirm }: Props) => {
  if (!open) return null;

  const btn = {
    width: "100%",
    height: 52,
    borderRadius: 9999,
    border: "none",
    fontFamily: SANS,
    fontSize: 15,
    fontWeight: 600,
    cursor: "pointer",
  } as const;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 60,
        background: "rgba(10,10,10,0.4)",
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
      }}
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          fontFamily: SANS,
          width: "100%",
          maxWidth: 560,
          background: "#FFFFFF",
          borderRadius: "24px 24px 0 0",
          padding: "10px 20px calc(24px + env(safe-area-inset-bottom, 0px))",
          textAlign: "center",
          animation: "cs-slide-up 250ms cubic-bezier(0.2, 0.8, 0.2, 1)",
        }}
      >
        <style>{`@keyframes cs-slide-up { from { transform: translateY(100%);} to { transform: translateY(0);} }`}</style>
        <div
          aria-hidden="true"
          style={{ width: 40, height: 4, borderRadius: 999, background: "#D6CFBC", margin: "0 auto 20px" }}
        />
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 14 }}>
          <ConnectionAvatar userId={user.id} name={user.display_name} avatarUrl={user.avatar_url} size={64} />
        </div>
        <h2
          style={{
            fontFamily: HEAD,
            fontWeight: 550,
            fontSize: 22,
            lineHeight: 1.15,
            letterSpacing: "-0.02em",
            color: INK,
            margin: "0 0 8px",
            textTransform: "none",
          }}
        >
          {title}
        </h2>
        <p style={{ fontSize: 14, lineHeight: 1.5, color: "#6E675B", margin: "0 auto", maxWidth: 320 }}>{body}</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 22 }}>
          <button
            onClick={() => {
              onConfirm();
              onClose();
            }}
            style={{ ...btn, background: BROWN, color: "#FFFFFF" }}
          >
            {confirmLabel}
          </button>
          <button onClick={onClose} style={{ ...btn, background: CREAM, color: INK }}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConnectionSheet;
