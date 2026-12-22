/** The site's mark: a navy swatch with the initials. Shared by both icons. */
export default function Mark({ size, radius = 0 }: { size: number; radius?: number }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#1f2a44",
        color: "#f5f8ff",
        fontSize: size * 0.52,
        fontWeight: 700,
        letterSpacing: size * -0.03,
        borderRadius: radius,
      }}
    >
      NS
    </div>
  );
}
