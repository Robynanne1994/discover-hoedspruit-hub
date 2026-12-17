import {
  GuidePage, GuideSectionBlock, GuideText, InfoRowsCard, NotePanel, WordListCard,
} from "@/components/tourists/GuideBlocks";
import { LOCAL_LINGO as L, LOCAL_LINGO_PATH } from "@/lib/touristsGuides";

const [HOEDSPRUIT, EVERYDAY, TIME, FOOD, BUSH] = L.sections;

const TouristsCornerLocalLingo = () => (
  <GuidePage title={L.title} description="The words you'll hear in Hoedspruit, and what they mean." path={LOCAL_LINGO_PATH} hero={L.hero} sections={L.sections}>
    <GuideSectionBlock section={HOEDSPRUIT} headingGap={6}>
      <GuideText>{L.hoedspruit.intro}</GuideText>
      <WordListCard words={L.hoedspruit.words} />
    </GuideSectionBlock>

    <GuideSectionBlock section={EVERYDAY} headingGap={6}>
      <GuideText>{L.everyday.intro}</GuideText>
      <WordListCard words={L.everyday.words} />
    </GuideSectionBlock>

    <GuideSectionBlock section={TIME} headingGap={6}>
      <GuideText>{L.time.intro}</GuideText>
      <InfoRowsCard rows={L.time.rows} />
      <NotePanel note={L.time.note} />
    </GuideSectionBlock>

    <GuideSectionBlock section={FOOD}>
      <WordListCard words={L.food} />
    </GuideSectionBlock>

    <GuideSectionBlock section={BUSH}>
      <WordListCard words={L.bush} />
    </GuideSectionBlock>
  </GuidePage>
);

export default TouristsCornerLocalLingo;
