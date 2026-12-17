import {
  GuideButton, GuideLabelled, GuidePage, GuideSectionBlock, GuideText, InfoRowsCard, ListingTileRow, NotePanel, NumberedTipsCard,
} from "@/components/tourists/GuideBlocks";
import { useGuideListings } from "@/hooks/useGuideListings";
import { TOURISTS_CORNER_PATH } from "@/lib/touristsCorner";
import {
  CAR_HIRE_LISTINGS, GETTING_AROUND as G, GETTING_AROUND_PATH, SHUTTLE_LISTINGS, TAXI_LISTINGS, linkCarHireRows,
} from "@/lib/touristsGuides";

const [SHUTTLES, CAR_HIRE, TAXIS, DRIVING] = G.sections;

/** Car hire labels sit a touch bigger and darker than the default eyebrow, and closer to the card below. */
const CAR_HIRE_LABEL = { fontSize: 13, color: "#2B2420", marginBottom: 6 };

const TouristsCornerGettingAround = () => {
  const { data: shuttles } = useGuideListings(SHUTTLE_LISTINGS);
  const { data: carHire } = useGuideListings(CAR_HIRE_LISTINGS);
  const viewAll = shuttles?.viewAllHref ?? "/categories";

  return (
    <GuidePage
      title={G.title}
      description="Shuttles, car hire, taxis and driving around Hoedspruit once you're here."
      path={GETTING_AROUND_PATH}
      hero={G.hero}
      sections={G.sections}
      backTo={TOURISTS_CORNER_PATH}
    >
      <GuideSectionBlock section={SHUTTLES} viewAllHref={viewAll}>
        <GuideText>{G.shuttles.intro}</GuideText>
        <ListingTileRow rule={SHUTTLE_LISTINGS} label={SHUTTLES.title} />
        <NotePanel note={G.shuttles.note} />
      </GuideSectionBlock>

      <GuideSectionBlock section={CAR_HIRE} viewAllHref={viewAll}>
        <GuideText>{G.carHire.intro}</GuideText>
        <GuideLabelled label={G.carHire.desksLabel} labelStyle={CAR_HIRE_LABEL}>
          <InfoRowsCard rows={linkCarHireRows(G.carHire.desks, carHire?.listings)} />
        </GuideLabelled>
        <GuideLabelled label={G.carHire.deliveredLabel} labelStyle={CAR_HIRE_LABEL} style={{ marginTop: 8 }}>
          <InfoRowsCard rows={linkCarHireRows(G.carHire.delivered, carHire?.listings)} />
        </GuideLabelled>
        <NotePanel note={G.carHire.note} />
      </GuideSectionBlock>

      <GuideSectionBlock section={TAXIS} viewAllHref={viewAll}>
        <GuideText>{G.taxis.intro}</GuideText>
        <ListingTileRow rule={TAXI_LISTINGS} label={TAXIS.title} />
      </GuideSectionBlock>

      <GuideSectionBlock section={DRIVING}>
        <GuideText>{G.driving.intro}</GuideText>
        <NumberedTipsCard tips={G.driving.tips} stacked />
        <NotePanel note={G.driving.note} />
        <GuideButton label="View Fuel Stations" to="/fuel-stations" arrow />
      </GuideSectionBlock>
    </GuidePage>
  );
};

export default TouristsCornerGettingAround;
