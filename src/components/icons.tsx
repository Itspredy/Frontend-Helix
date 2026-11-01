import Svg, { Circle, Path, Rect } from "react-native-svg";
import { colors } from "@/theme";

export type IconName = "back" | "chevron" | "link" | "camera" | "music" | "play" | "dumbbell" | "file" | "edit" | "bookmark" | "check" | "clock" | "trash" | "weight" | "settings" | "home" | "plus" | "list";
export function Icon({ name, size = 20, color = colors.ink }: { name: IconName; size?: number; color?: string }) {
  const common = { stroke: color, strokeWidth: 1.9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  let content;
  switch (name) {
    case "back": content = <Path d="m15 18-6-6 6-6" {...common} />; break;
    case "chevron": content = <Path d="m9 18 6-6-6-6" {...common} />; break;
    case "link": content = <><Path d="M10 13.8a4 4 0 0 0 5.66.02l2.83-2.83a4 4 0 0 0-5.66-5.66l-1.62 1.62" {...common} /><Path d="M14 10.2a4 4 0 0 0-5.66-.02L5.5 13.01a4 4 0 1 0 5.66 5.66l1.62-1.62" {...common} /></>; break;
    case "camera": content = <><Rect x="3" y="5" width="18" height="16" rx="5" {...common} /><Circle cx="12" cy="13" r="4" {...common} /><Circle cx="17.5" cy="8.5" r=".7" fill={color} /></>; break;
    case "music": content = <><Path d="M9 18V5l10-2v13" {...common} /><Circle cx="6" cy="18" r="3" {...common} /><Circle cx="16" cy="16" r="3" {...common} /></>; break;
    case "play": content = <><Rect x="3" y="5" width="18" height="14" rx="4" {...common} /><Path d="m10 9 5 3-5 3z" fill={color} /></>; break;
    case "dumbbell": content = <><Path d="M5 9v6M8 7v10M16 7v10M19 9v6M8 12h8M3 10v4M21 10v4" {...common} /></>; break;
    case "file": content = <Path d="M6 3h8l4 4v14H6zM14 3v5h5M9 13h6M9 17h5" {...common} />; break;
    case "edit": content = <Path d="m4 20 4.2-1 9.5-9.5a2.1 2.1 0 0 0-3-3L5.2 16zM13.3 7.8l3 3" {...common} />; break;
    case "bookmark": content = <Path d="M6 3h12v18l-6-4-6 4z" {...common} />; break;
    case "check": content = <Path d="m5 12 4.2 4.2L19 6.7" {...common} />; break;
    case "clock": content = <><Circle cx="12" cy="12" r="8.5" {...common} /><Path d="M12 7v5l3 2" {...common} /></>; break;
    case "trash": content = <Path d="M4 7h16M10 11v6M14 11v6M6 7l1 14h10l1-14M9 7V4h6v3" {...common} />; break;
    case "weight": content = <><Path d="M7 8v8M17 8v8M10 10v4M14 10v4M7 12h10" {...common} /><Rect x="3" y="8" width="4" height="8" rx="1" {...common} /><Rect x="17" y="8" width="4" height="8" rx="1" {...common} /></>; break;
    case "settings": content = <><Circle cx="12" cy="12" r="3" {...common} /><Path d="M9.5 3h5l.6 2.4 1.4.8 2.4-.7 2.5 4.3-1.8 1.7v1.6l1.8 1.7-2.5 4.3-2.4-.7-1.4.8-.6 2.4h-5l-.6-2.4-1.4-.8-2.4.7-2.5-4.3 1.8-1.7v-1.6L2.6 9.8l2.5-4.3 2.4.7 1.4-.8z" {...common} /></>; break;
    case "home": content = <Path d="M3 10.8 12 3l9 7.8v8.7a1.5 1.5 0 0 1-1.5 1.5H4.5A1.5 1.5 0 0 1 3 19.5zM9 21v-6h6v6" {...common} />; break;
    case "plus": content = <Path d="M12 5v14M5 12h14" {...common} />; break;
    case "list": content = <Path d="M8 6h11M8 12h11M8 18h11M4 6h.01M4 12h.01M4 18h.01" {...common} />; break;
  }
  return <Svg width={size} height={size} viewBox="0 0 24 24">{content}</Svg>;
}
