import { Switch } from "@/components/ui/switch";

const SANS = "'Helvetica Neue', Helvetica, Arial, sans-serif";

/** The one Open Now switch, shared by Explore and the category pages. */
const OpenNowSwitch = ({ checked, onCheckedChange }: { checked: boolean; onCheckedChange: (checked: boolean) => void }) => (
  <label
    className="inline-flex cursor-pointer items-center gap-2"
    style={{ fontFamily: SANS, fontSize: 12, fontWeight: 500, letterSpacing: "0.01em", color: "#1A1A1A" }}
  >
    <Switch
      aria-label="Open Now"
      checked={checked}
      onCheckedChange={onCheckedChange}
      className="border-transparent bg-input"
    />
    Open Now
  </label>
);

export default OpenNowSwitch;
