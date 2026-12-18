import {
  AtmRowsCard, CashUseChips, CurrencyDenominationsCard, CurrencyStatTiles, GuideLabelled, GuidePage, GuideSectionBlock, GuideText, InfoRowsCard, NotePanel, NumberedTipsCard, PaymentTiles,
} from "@/components/tourists/GuideBlocks";
import { useActiveAtms } from "@/hooks/useActiveAtms";
import { atmGuideGroups } from "@/lib/atms";
import { MONEY_TIPS as M, MONEY_TIPS_PATH } from "@/lib/touristsGuides";

const [CURRENCY, PAYMENTS, TIPPING, SAFARI, ATMS] = M.sections;

const TouristsCornerMoneyTips = () => {
  const { data: atms = [], isLoading, isError } = useActiveAtms();
  const groups = atmGuideGroups(atms);
  const hasAtms = !isLoading && !isError && groups.length > 0;

  return (
    <GuidePage title={M.title} description="A quick guide to cash, cards and tipping in Hoedspruit and on safari." path={MONEY_TIPS_PATH} hero={M.hero} sections={M.sections}>
      <GuideSectionBlock section={CURRENCY} headingGap={6}>
        <GuideText>{M.localCurrency.intro}</GuideText>
        <CurrencyStatTiles stats={M.localCurrency.stats} />
        <CurrencyDenominationsCard banknotes={M.localCurrency.banknotes} coins={M.localCurrency.coins} />
        <NotePanel note={M.localCurrency.note} />
      </GuideSectionBlock>

      <GuideSectionBlock section={PAYMENTS} headingGap={6}>
        <GuideText>{M.payments.intro}</GuideText>
        <PaymentTiles tiles={M.payments.tiles} />
        <GuideLabelled label={M.payments.cashLabel}>
          <CashUseChips items={M.payments.cashItems} />
        </GuideLabelled>
        {M.payments.notes.map((n) => <NotePanel key={n.title} note={n} />)}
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

      <GuideSectionBlock section={ATMS} headingGap={6}>
        <GuideText>{M.atms.intro}</GuideText>
        {isLoading && <GuideText>Loading ATMs…</GuideText>}
        {isError && <GuideText>ATMs are unavailable right now. Please try again later.</GuideText>}
        {hasAtms && groups.map((group) => (
          <GuideLabelled key={group.area} label={group.area}>
            <AtmRowsCard rows={group.rows} />
          </GuideLabelled>
        ))}
      </GuideSectionBlock>
    </GuidePage>
  );
};

export default TouristsCornerMoneyTips;
