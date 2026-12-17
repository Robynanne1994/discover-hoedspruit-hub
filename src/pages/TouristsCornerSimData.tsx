import {
  DARK, GUIDE_ICONS, GuideLabelled, GuidePage, GuideSectionBlock, GuideText, ListingTileRow, NetworksCard, NotePanel,
  NumberedTipsCard, PANEL, whiteCard,
} from "@/components/tourists/GuideBlocks";
import { useGuideListings } from "@/hooks/useGuideListings";
import { INK, type } from "@/lib/type";
import { SIM_DATA as S, SIM_DATA_PATH, SIM_LISTINGS } from "@/lib/touristsGuides";

const [OPTIONS, LOCAL_SIM, WHERE, SIGNAL] = S.sections;

const TouristsCornerSimData = () => {
  const { data: shops } = useGuideListings(SIM_LISTINGS);

  return (
    <GuidePage title={S.title} description="eSIM, local SIM or roaming: how to stay connected in Hoedspruit and the bush." path={SIM_DATA_PATH} hero={S.hero} sections={S.sections}>
      <GuideSectionBlock section={OPTIONS} headingGap={6}>
        <GuideText>{S.options.intro}</GuideText>
        <div style={{ padding: "0 20px", display: "flex", flexDirection: "column", gap: 8 }}>
          {S.options.cards.map((c) => (
            <div key={c.title} style={{ ...whiteCard, padding: 16 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                <span style={type.cardTitleL}>{c.title}</span>
                <span
                  style={{
                    ...type.label, lineHeight: 1, padding: "4px 9px", borderRadius: 999, whiteSpace: "nowrap", flexShrink: 0,
                    background: c.strong ? DARK : PANEL, color: c.strong ? "#FFFFFF" : INK,
                  }}
                >
                  {c.badge}
                </span>
              </div>
              <div style={{ ...type.body, marginTop: 8 }}>{c.text}</div>
            </div>
          ))}
        </div>
      </GuideSectionBlock>

      <GuideSectionBlock section={LOCAL_SIM}>
        <GuideText>{S.localSim.intro}</GuideText>
        <GuideLabelled label={S.localSim.tipsLabel}>
          <NumberedTipsCard tips={S.localSim.tips} stacked />
        </GuideLabelled>
        <GuideLabelled label={S.localSim.networksLabel}>
          <NetworksCard rows={S.localSim.networks} />
        </GuideLabelled>
      </GuideSectionBlock>

      <GuideSectionBlock section={WHERE} viewAllHref={shops?.viewAllHref ?? "/categories"}>
        <GuideText>{S.whereToBuy.intro}</GuideText>
        <ListingTileRow rule={SIM_LISTINGS} label="Where to Buy" />
        <NotePanel note={S.whereToBuy.note} />
      </GuideSectionBlock>

      <GuideSectionBlock section={SIGNAL}>
        <div style={{ padding: "0 20px" }}>
          <div style={{ ...whiteCard, padding: 16, display: "flex", flexDirection: "column", gap: 14 }}>
            {S.signal.map((row) => {
              const Icon = GUIDE_ICONS[row.icon];
              return (
                <div key={row.lead} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                  <Icon size={20} strokeWidth={1.75} color={DARK} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span style={{ ...type.body, display: "flex", flexDirection: "column", gap: 0 }}>
                    <strong style={{ fontWeight: 700, color: INK, display: "block" }}>{row.lead}</strong>
                    <span>{row.text}</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </GuideSectionBlock>
    </GuidePage>
  );
};

export default TouristsCornerSimData;
