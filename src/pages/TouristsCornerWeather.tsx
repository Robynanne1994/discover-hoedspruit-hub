import {
  ChecklistCard, GuideButton, GuideLabelled, GuidePage, GuideSectionBlock, GuideText, InfoRowsCard, NotePanel, NumberedTipsCard,
  SeasonTabsCard,
} from "@/components/tourists/GuideBlocks";
import { WEATHER as W, WEATHER_PATH } from "@/lib/touristsGuides";

const [SEASONS, VISIT, PACK, HEAT] = W.sections;

const TouristsCornerWeather = () => (
  <GuidePage title={W.title} description="What the weather's like in Hoedspruit and the lowveld, season by season." path={WEATHER_PATH} hero={W.hero} sections={W.sections}>
    <GuideSectionBlock section={SEASONS}>
      <GuideText>{W.seasons.intro}</GuideText>
      <SeasonTabsCard seasons={W.seasons.cards} />
      <NotePanel note={W.seasons.note} />
    </GuideSectionBlock>

    <GuideSectionBlock section={VISIT}>
      <InfoRowsCard rows={W.visit} />
    </GuideSectionBlock>

    <GuideSectionBlock section={PACK}>
      {W.pack.map((p) => (
        <GuideLabelled key={p.label} label={p.label}>
          <ChecklistCard items={p.items} />
        </GuideLabelled>
      ))}
    </GuideSectionBlock>

    <GuideSectionBlock section={HEAT}>
      <NumberedTipsCard tips={W.heat.tips} stacked />
      <GuideButton label={W.heat.button} href={W.heat.forecastHref} />
    </GuideSectionBlock>
  </GuidePage>
);

export default TouristsCornerWeather;
