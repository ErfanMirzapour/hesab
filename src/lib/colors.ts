/** Tag swatches: base (dot), soft (chip background), ink (chip text). */
export const TAG_COLORS: { base: string; soft: string; ink: string; name: string }[] = [
  { name: "Orange", base: "#F79009", soft: "#FFF4E5", ink: "#93370D" },
  { name: "Red", base: "#E5484D", soft: "#FDECEC", ink: "#912018" },
  { name: "Pink", base: "#DD2590", soft: "#FDF2FA", ink: "#851651" },
  { name: "Violet", base: "#7A5AF8", soft: "#F4F3FF", ink: "#4A1FB8" },
  { name: "Indigo", base: "#4F46E5", soft: "#EEF2FF", ink: "#3730A3" },
  { name: "Blue", base: "#2E90FA", soft: "#EAF4FF", ink: "#1849A9" },
  { name: "Teal", base: "#0F766E", soft: "#E6F4F1", ink: "#115E59" },
  { name: "Green", base: "#12B76A", soft: "#E8F8F0", ink: "#05603A" },
  { name: "Gold", base: "#CA8504", soft: "#FEF7E0", ink: "#713B12" },
  { name: "Gray", base: "#667085", soft: "#F2F4F7", ink: "#344054" },
];

export function tagPalette(color: string) {
  return (
    TAG_COLORS.find((c) => c.base.toLowerCase() === color.toLowerCase()) ?? {
      name: "Custom",
      base: color,
      soft: `${color}1A`,
      ink: color,
    }
  );
}
