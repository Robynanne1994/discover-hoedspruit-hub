import {
  GuideLabelled, GuidePage, GuideSectionBlock, GuideText, InfoRowsCard, ListingTileRow, NotePanel, NumberedTipsCard,
} from "@/components/tourists/GuideBlocks";
import { useGuideListings } from "@/hooks/useGuideListings";
import { BANK_LISTINGS, MONEY_TIPS as M, MONEY_TIPS_PATH } from "@/lib/touristsGuides";

const [CASH, TIPPING, SAFARI, ATMS] = M.sections;

const TouristsCornerMoneyTips = () => {
  const { data: banks } = useGuideListings(BANK_LISTINGS);

  return (
    <GuidePage title={M.title} description="A quick guide to cash, cards and tipping in Hoedspruit and on safari." path={MONEY_TIPS_PATH} hero={M.hero} sections={M.sections}>
      <GuideSectionBlock section={CASH} headingGap={6}>
        <GuideText>{M.cash.intro}</GuideText>
        <InfoRowsCard rows={M.cash.rows} />
      </GuideSectionBlock>

      <GuideSectionBlock section={TIPPING} headingGap={6}>
        <GuideText>{M.tipping.intro}</GuideText>
        <InfoRowsCard rows={M.tipping.rows} />
        {M.tipping.notes.map((n) => <NotePanel key={n.title} note={n} />)}
      </GuideSectionBlock>

      <GuideSectionBlock section={SAFARI} headingGap={6}>
        <GuideText>{M.safari.intro}</GuideText>
        <InfoRowsCard rows={M.safari.rows} />
        <GuideLabelled label={M.safari.tipsLabel}>
          <NumberedTipsCard tips={M.safari.tips} stacked />
        </GuideLabelled>
      </GuideSectionBlock>

      <GuideSectionBlock section={ATMS} headingGap={6} viewAllHref={banks?.viewAllHref ?? "/categories"}>
        <GuideText>{M.atms.intro}</GuideText>
        <ListingTileRow rule={BANK_LISTINGS} label="ATMs" />
      </GuideSectionBlock>
    </GuidePage>
  );
};

export default TouristsCornerMoneyTips;
