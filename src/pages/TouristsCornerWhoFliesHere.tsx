import {
  AirlineCards, GuideButton, GuideLabelled, GuidePage, GuideSectionBlock, GuideText, ListingTileRow, NotePanel, NumberedTipsCard,
} from "@/components/tourists/GuideBlocks";
import { useGuideListings } from "@/hooks/useGuideListings";
import {
  CHARTER_LISTINGS, GETTING_AROUND_PATH, GETTING_HERE_PATH, WHO_FLIES_HERE as W, WHO_FLIES_HERE_PATH,
} from "@/lib/touristsGuides";

const [AIRLINES, LODGE, TIPS] = W.sections;

const TouristsCornerWhoFliesHere = () => {
  const { data: charters } = useGuideListings(CHARTER_LISTINGS);

  return (
    <GuidePage
      title={W.title}
      description="The airlines and lodge flights that land at Hoedspruit's Eastgate Airport."
      path={WHO_FLIES_HERE_PATH}
      hero={W.hero}
      sections={W.sections}
      backTo={GETTING_HERE_PATH}
    >
      <GuideSectionBlock section={AIRLINES}>
        <GuideText>{W.airlines.intro}</GuideText>
        <AirlineCards airlines={W.airlines.cards} />
      </GuideSectionBlock>

      <GuideSectionBlock section={LODGE}>
        <GuideText>{W.lodge.intro}</GuideText>
        <AirlineCards airlines={[W.lodge.card]} />
        {!!charters?.listings.length && (
          <GuideLabelled label={W.lodge.listingsLabel}>
            <ListingTileRow rule={CHARTER_LISTINGS} label={W.lodge.listingsLabel} />
          </GuideLabelled>
        )}
        <NotePanel note={W.lodge.note} />
      </GuideSectionBlock>

      <GuideSectionBlock section={TIPS}>
        <NumberedTipsCard tips={W.tips.tips} stacked />
        <NotePanel note={W.tips.note} />
        <GuideButton label={W.tips.button} to={GETTING_AROUND_PATH} />
      </GuideSectionBlock>
    </GuidePage>
  );
};

export default TouristsCornerWhoFliesHere;
