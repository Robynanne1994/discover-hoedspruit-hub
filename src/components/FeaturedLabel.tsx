/** Small "Featured" chip for paid-featured items. Cream fill, dark brown text. */
const FeaturedLabel = ({ style }: { style?: React.CSSProperties }) => (
  <span style={{ background: "#F5F0E8", color: "#423324", fontSize: 11, fontWeight: 600, borderRadius: 999, padding: "3px 9px", lineHeight: 1.2, letterSpacing: "0.01em", ...style }}>
    Featured
  </span>
);
export default FeaturedLabel;
