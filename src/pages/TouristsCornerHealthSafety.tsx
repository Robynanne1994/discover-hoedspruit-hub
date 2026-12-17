import type { CSSProperties } from "react";
import {
  CallRowsCard, GuideButton, GuideLabelled, GuidePage, GuideSectionBlock, GuideText, ListingTileRow, NotePanel, WordListCard,
} from "@/components/tourists/GuideBlocks";
import { useGuideListings } from "@/hooks/useGuideListings";
import { DOCTOR_LISTINGS, HEALTH_SAFETY as H, HEALTH_SAFETY_PATH, MALARIA_PATH, PHARMACY_LISTINGS } from "@/lib/touristsGuides";

const [EMERGENCIES, MALARIA, BUSH] = H.sections;

// A touch darker and bigger than the standard eyebrow so the two rows read as their own headings.
const MEDICAL_LABEL: CSSProperties = { fontSize: 13, color: "#2B2420" };

const TouristsCornerHealthSafety = () => {
  const { data: pharmacies } = useGuideListings(PHARMACY_LISTINGS);
  const { data: doctors } = useGuideListings(DOCTOR_LISTINGS);

  return (
    <GuidePage title={H.title} description="Emergency numbers, malaria and bush safety basics for a stay in Hoedspruit." path={HEALTH_SAFETY_PATH} hero={H.hero} sections={H.sections}>
      <GuideSectionBlock section={EMERGENCIES}>
        <GuideText>{H.emergencies.intro}</GuideText>
        <CallRowsCard rows={H.emergencies.rows} />
        {!!pharmacies?.listings.length && (
          <GuideLabelled label={H.emergencies.pharmaciesLabel} labelStyle={MEDICAL_LABEL}>
            <ListingTileRow rule={PHARMACY_LISTINGS} label={H.emergencies.pharmaciesLabel} />
          </GuideLabelled>
        )}
        {!!doctors?.listings.length && (
          <GuideLabelled label={H.emergencies.doctorsLabel} labelStyle={MEDICAL_LABEL}>
            <ListingTileRow rule={DOCTOR_LISTINGS} label={H.emergencies.doctorsLabel} />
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
