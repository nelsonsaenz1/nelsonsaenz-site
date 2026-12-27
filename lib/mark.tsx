/** The site's mark: a dark tile with the initials in white. Shared by both icons. */
export default function Mark({ size, radius = 0 }: { size: number; radius?: number }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#09090b",
        color: "#fafafa",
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
