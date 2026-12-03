import offers from '../content/campaign-offers.json';
import roiExample from '../content/campaign-roi.json';

export const campaignOffers = offers;
export const campaignRoiExample = roiExample;
export type CampaignOfferKey = keyof typeof campaignOffers;

export function campaignOfferPath(key: CampaignOfferKey) {
  return `/services/${campaignOffers[key].slug}/`;
}

export const formatNumber = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 }).format;
export const formatMoney = new Intl.NumberFormat('en-GB', {
  style: 'currency', currency: 'GBP', maximumFractionDigits: 0
}).format;
const formatPercent = new Intl.NumberFormat('en-GB', { style: 'percent', maximumFractionDigits: 1 }).format;

export function monthlyHours(volume: number, minutes: number) {
  return volume * minutes / 60;
}

export function estimateReturn(monthlyValue: number, buildCost: number, firstYearSavings = 0) {
  const netValue = monthlyValue * 12 + firstYearSavings - buildCost;
  if (!Number.isFinite(netValue)) {
    return { roi: '—', details: 'Enter amounts within the calculator’s range.' };
  }

  const roi = netValue / buildCost;
  const months = buildCost / monthlyValue;
  const payback = monthlyValue > 0 && Number.isFinite(months)
    ? ` Estimated payback ${formatNumber(months)} ${months === 1 ? 'month' : 'months'}.`
    : ' These figures do not show a payback period.';
  return {
    roi: buildCost > 0 && Number.isFinite(roi) ? formatPercent(roi) : '—',
    details: `First-year net value ${formatMoney(netValue)}.${payback}`,
  };
}
