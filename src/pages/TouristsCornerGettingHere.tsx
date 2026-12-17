import {
  DARK, GuideLabelled, GuidePage, GuideSectionBlock, GuideText, InfoRowsCard, ListingTileRow, NotePanel,
  NumberedTipsCard, TextCard, press,
} from "@/components/tourists/GuideBlocks";
import { useGuideListings } from "@/hooks/useGuideListings";
import { type } from "@/lib/type";
import { GETTING_HERE as G, GETTING_HERE_PATH, TRANSFER_LISTINGS } from "@/lib/touristsGuides";

const [AIR, ROAD, TRANSFERS, AROUND] = G.sections;

const TouristsCornerGettingHere = () => {
  const { data: transfers } = useGuideListings(TRANSFER_LISTINGS);

  return (
    <GuidePage title={G.title} description="How to get to Hoedspruit by air or road, and how to get around once you're here." path={GETTING_HERE_PATH} hero={G.hero} sections={G.sections}>
      <GuideSectionBlock section={AIR}>
        <GuideText>{G.air.intro}</GuideText>
        <InfoRowsCard rows={G.air.rows} />
        <NotePanel note={G.air.note} />
      </GuideSectionBlock>

      <GuideSectionBlock section={ROAD}>
        <GuideText>{G.road.intro}</GuideText>
        <InfoRowsCard rows={G.road.rows} />
        <GuideLabelled label={G.road.tipsLabel}>
          <NumberedTipsCard tips={G.road.tips} />
        </GuideLabelled>
      </GuideSectionBlock>

      <GuideSectionBlock section={TRANSFERS} viewAllHref={transfers?.viewAllHref ?? "/categories"}>
        <GuideText>{G.transfers.intro}</GuideText>
        <ListingTileRow rule={TRANSFER_LISTINGS} label="Transfers" />
      </GuideSectionBlock>

      <GuideSectionBlock section={AROUND}>
        <TextCard>{G.around.text}</TextCard>
        <div style={{ padding: "0 20px" }}>
          <a
            href={G.around.mapsHref}
            target="_blank"
            rel="noopener noreferrer"
            {...press(0.97)}
            style={{
              height: 48, borderRadius: 999, background: DARK, color: "#FFFFFF", display: "flex", alignItems: "center",
              justifyContent: "center", textDecoration: "none", transition: "transform 150ms ease-out", ...type.button,
            }}
          >
            {G.around.button}
          </a>
        </div>
      </GuideSectionBlock>
    </GuidePage>
  );
};

export default TouristsCornerGettingHere;
