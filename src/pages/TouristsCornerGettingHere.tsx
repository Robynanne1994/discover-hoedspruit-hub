import {
  GuideButton, GuideLabelled, GuideLinkCard, GuidePage, GuideSectionBlock, GuideText, InfoRowsCard, NotePanel, NumberedTipsCard,
} from "@/components/tourists/GuideBlocks";
import { INK } from "@/lib/type";
import { GETTING_AROUND_PATH, GETTING_HERE as G, GETTING_HERE_PATH } from "@/lib/touristsGuides";

const [AIR, ROAD] = G.sections;
const [BEFORE, BOLD, AFTER] = G.air.intro;

const TouristsCornerGettingHere = () => (
  <GuidePage title={G.title} description="How to get to Hoedspruit by air or by road." path={GETTING_HERE_PATH} hero={G.hero} sections={G.sections}>
    <GuideSectionBlock section={AIR}>
      <GuideText>{BEFORE}<strong style={{ fontWeight: 700, color: INK }}>{BOLD}</strong>{AFTER}</GuideText>
      <GuideLabelled label={G.air.rowsLabel}>
        <InfoRowsCard rows={G.air.rows} />
      </GuideLabelled>
      <GuideLinkCard link={G.air.link} />
      <NotePanel note={G.air.note} />
    </GuideSectionBlock>

    <GuideSectionBlock section={ROAD}>
      <GuideText>{G.road.intro}</GuideText>
      <InfoRowsCard rows={G.road.rows} />
      <GuideLabelled label={G.road.tipsLabel}>
        <NumberedTipsCard tips={G.road.tips} stacked />
      </GuideLabelled>
      <GuideButton label={G.road.button} to={GETTING_AROUND_PATH} />
    </GuideSectionBlock>
  </GuidePage>
);

export default TouristsCornerGettingHere;
