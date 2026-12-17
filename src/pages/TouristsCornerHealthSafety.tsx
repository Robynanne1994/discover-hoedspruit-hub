import {
  CallRowsCard, GuideButton, GuideLabelled, GuidePage, GuideSectionBlock, GuideText, ListingTileRow, NotePanel, WordListCard,
} from "@/components/tourists/GuideBlocks";
import { useGuideListings } from "@/hooks/useGuideListings";
import { HEALTH_SAFETY as H, HEALTH_SAFETY_PATH, MALARIA_PATH, MEDICAL_LISTINGS } from "@/lib/touristsGuides";

const [EMERGENCIES, MALARIA, BUSH] = H.sections;

const TouristsCornerHealthSafety = () => {
  const { data: medical } = useGuideListings(MEDICAL_LISTINGS);

  return (
    <GuidePage title={H.title} description="Emergency numbers, malaria and bush safety basics for a stay in Hoedspruit." path={HEALTH_SAFETY_PATH} hero={H.hero} sections={H.sections}>
      <GuideSectionBlock section={EMERGENCIES}>
        <GuideText>{H.emergencies.intro}</GuideText>
        <CallRowsCard rows={H.emergencies.rows} />
        {!!medical?.listings.length && (
          <GuideLabelled label={H.emergencies.listingsLabel}>
            <ListingTileRow rule={MEDICAL_LISTINGS} label={H.emergencies.listingsLabel} />
          </GuideLabelled>
        )}
      </GuideSectionBlock>

      <GuideSectionBlock section={MALARIA}>
        <GuideText>{H.malaria.intro}</GuideText>
        <NotePanel note={H.malaria.note} />
        <GuideButton label={H.malaria.button} to={MALARIA_PATH} />
      </GuideSectionBlock>

      <GuideSectionBlock section={BUSH}>
        <WordListCard words={H.bush} />
      </GuideSectionBlock>
    </GuidePage>
  );
};

export default TouristsCornerHealthSafety;
