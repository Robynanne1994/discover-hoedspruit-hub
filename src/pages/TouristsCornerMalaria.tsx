import {
  ChecklistCard, GuideLabelled, GuidePage, GuideSectionBlock, GuideText, InfoRowsCard, NotePanel, NumberedTipsCard, ProductCards,
} from "@/components/tourists/GuideBlocks";
import { MALARIA as M, MALARIA_PATH } from "@/lib/touristsGuides";

const [ABOUT, PREVENTION, REPELLENTS, SYMPTOMS] = M.sections;

// No hero on this page: it opens straight on the pills and the first section.
const TouristsCornerMalaria = () => (
  <GuidePage title={M.title} description="Malaria in Hoedspruit: the risk, how to avoid bites and the symptoms to look out for." path={MALARIA_PATH} sections={M.sections}>
    <GuideSectionBlock section={ABOUT}>
      <GuideText>{M.basics.intro}</GuideText>
      <NotePanel note={M.basics.note} />
    </GuideSectionBlock>

    <GuideSectionBlock section={PREVENTION}>
      <GuideLabelled label={M.prevention.tipsLabel}>
        <NumberedTipsCard tips={M.prevention.tips} stacked />
      </GuideLabelled>
    </GuideSectionBlock>

    <GuideSectionBlock section={REPELLENTS}>
      <GuideText>{M.repellents.intro}</GuideText>
      <ProductCards products={M.repellents.products} />
      <NotePanel note={M.repellents.note} />
    </GuideSectionBlock>

    <GuideSectionBlock section={SYMPTOMS}>
      <GuideText>{M.symptoms.intro}</GuideText>
      <GuideLabelled label={M.symptoms.signsLabel}>
        <ChecklistCard items={M.symptoms.signs} marker="dot" />
      </GuideLabelled>
      <GuideLabelled label={M.symptoms.timingLabel}>
        <InfoRowsCard rows={M.symptoms.timing} />
      </GuideLabelled>
      <NotePanel note={M.symptoms.note} />
    </GuideSectionBlock>
  </GuidePage>
);

export default TouristsCornerMalaria;
