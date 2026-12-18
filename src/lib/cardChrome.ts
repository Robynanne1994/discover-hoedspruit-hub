/**
 * The chrome the app paints *on top of* a picture, measured once.
 *
 * A category card lays a rating chip over the top-left corner and the Verified
 * mark over the top-right; a saved tile adds a type capsule and a deal badge; a
 * specials card carries its discount badge; an event poster a date roundel; a
 * detail hero loses its top corners to floating buttons and its bottom 28px to
 * the white title card.
 *
 * The admin crop tool has to draw all of that so a poster's own title doesn't
 * end up underneath a heart. It used to draw it from numbers hand-copied out of
 * the screens, and copies drift: the count beside a rating was one grey, the
 * guide another; the saved-card rating chip tracks at 0.1em on the phone and at
 * nothing in the guide; the heart's icon was 16px live and 16.5px drawn.
 *
 * So the numbers live here, once, and *both* sides import them — the live card
 * styles its chip from this file, and `imageSlotGuides.ts` builds the crop
 * guide from the same object. They cannot disagree, because there is only one
 * of them.
 *
 * Everything is in CSS px, exactly as the phone paints it. None of it scales
 * with the viewport — that is the whole reason the crop guides have to know how
 * wide the card is (see `appLayout.ts`).
 */

import { HN, INK, MUTED, NOHEMI } from "./type";

/** Frosted white, the background under every floating chip and button. */
export const CHIP_BG = "rgba(255,255,255,0.95)";
/** The saved screen's chips sit a hair more transparent. */
export const CHIP_BG_SOFT = "rgba(255,255,255,0.94)";
export const CHIP_SHADOW = "0 1px 4px rgba(0,5,5,0.14)";
/** A hairline inside the chip's existing box, so it adds no layout size. */
export const CHIP_OUTLINE = "inset 0 0 0 1px rgba(26,26,26,0.14)";
export const CHIP_BLUR = "blur(4px)";

export const STAR = "#E9B417";
export const HEART_INK = "#5b4632";
export const DEAL_RED = "#C0392B";
export const DEAL_OLIVE = "#4F4A38";
export const BODY = "#2b2420";

/**
 * The Verified mark on listing cards: a white circle holding a filled badge.
 * One size per picture: `card` for the category grid, `tile` for the square
 * rails and rows, `row` for the narrow search-result picture. `inset` is the
 * distance in from the picture's top and right edges.
 */
export const VERIFIED_MARK = {
  card: { size: 26, iconSize: 18, top: 8, right: 8 },
  tile: { size: 22, iconSize: 15, top: 6, right: 6 },
  row: { size: 20, iconSize: 14, top: 5, right: 5 },
} as const;
export type VerifiedMarkSize = keyof typeof VERIFIED_MARK;
export const VERIFIED_MARK_LOOK = {
  background: "#FFFFFF",
  shadow: CHIP_SHADOW,
  /** The badge shape. */
  fill: "#423324",
  /** The tick, and the badge's outline, which disappears into the circle. */
  tick: "#FFFFFF",
  strokeWidth: 2,
} as const;
/** Gap between the mark and a chip pushed left to make room for it. */
export const VERIFIED_MARK_GAP = 4;

/**
 * The category page card — CategoryPage.tsx.
 *
 * A 4:3 picture with the Google rating pinned top-left and the Verified mark
 * top-right (only on verified listings). Both are fixed sizes, so how much of the picture they cover
 * depends entirely on how wide the card is.
 */
export const CATEGORY_CARD_CHROME = {
  rating: {
    top: 8,
    left: 8,
    paddingX: 8,
    paddingY: 3,
    fontFamily: HN,
    fontSize: 11,
    fontWeight: 600,
    lineHeight: 1,
    /** Flex gap between the star, the score and the review count. */
    gap: 4,
    background: CHIP_BG,
    shadow: CHIP_SHADOW,
    outline: CHIP_OUTLINE,
    color: INK,
    countColor: MUTED,
    countWeight: 400,
    starColor: STAR,
  },
  /** The Verified mark, where the save heart used to sit. */
  verified: { ...VERIFIED_MARK.card, ...VERIFIED_MARK_LOOK },
} as const;

/**
 * The tile on a member's Saved screen — SavedCard.tsx.
 *
 * The heart's 30px circle is centred in a 44px hit area offset by −3, which
 * lands the visible circle 4px in from the top and the right; the type capsule
 * is pinned to the same 4px so the two tops line up.
 */
export const SAVED_CARD_CHROME = {
  /** Left/right and bottom inset shared by the capsule and the bottom pills. */
  inset: 8,
  /** Top inset of the type capsule — matched to the heart circle. */
  top: 4,
  chip: {
    height: 20,
    paddingX: 8,
    background: CHIP_BG_SOFT,
    shadow: CHIP_SHADOW,
    blur: CHIP_BLUR,
    /** `type.label` — 10px / 700 / 0.1em / uppercase. */
    fontFamily: HN,
    fontSize: 10,
    fontWeight: 700,
    letterSpacing: "0.1em",
    lineHeight: 1,
  },
  typeCapsule: {
    letterSpacing: "0.08em",
    color: "#1a1a1a",
  },
  rating: {
    height: 18,
    paddingX: 6,
    outline: CHIP_OUTLINE,
    color: BODY,
    starColor: STAR,
    /** The review count tightens up so "(294)" doesn't run away. */
    countLetterSpacing: "-0.03em",
  },
  badge: {
    height: 20,
    paddingX: 8,
    letterSpacing: "0.06em",
    endedLetterSpacing: "0.1em",
    dealBackground: DEAL_RED,
    quietBackground: DEAL_OLIVE,
    color: "#FFFFFF",
    endedColor: MUTED,
  },
  heart: {
    /** The visible circle, once the 44px hit area's −3 offset is taken off. */
    top: 4,
    right: 4,
    size: 30,
    iconSize: 16,
    strokeWidth: 2,
    hitArea: 44,
    hitOffset: -3,
    background: CHIP_BG,
    shadow: CHIP_SHADOW,
    blur: CHIP_BLUR,
    color: HEART_INK,
  },
} as const;

/**
 * The specials list card — Specials.tsx `DealCard` with `SpecialBadgePill`.
 *
 * `padding: "4px 9px"` at 10px on a lineHeight of 1.1 stands the badge 19px
 * tall; its width follows the wording, so a long deal name runs wider.
 */
export const SPECIAL_CARD_CHROME = {
  badge: {
    top: 8,
    left: 8,
    fontFamily: HN,
    fontSize: 10,
    fontWeight: 700,
    paddingX: 9,
    paddingY: 4,
    lineHeight: 1.1,
    letterSpacing: "0.06em",
    dealBackground: DEAL_RED,
    quietBackground: DEAL_OLIVE,
    color: "#FFFFFF",
  },
  /**
   * The urgency tab ("7 days left"). Not a pill: it is cut into the
   * bottom-right corner of the picture, flush to both edges and rounded only
   * where it meets the photo. It only exists in a deal's last week, so the crop
   * tool can't assume it is there — nothing in the guides reserves it.
   *
   * `charWidth` is the rough width of one bold face at this size, used to keep
   * text that sits *on* the picture (the featured hero's headline) clear of it.
   */
  countdown: {
    radius: 8,
    paddingX: 8,
    paddingY: 3,
    fontFamily: HN,
    fontSize: 11,
    fontWeight: 700,
    lineHeight: 1,
    letterSpacing: "-0.1px",
    background: "#FFFFFF",
    color: DEAL_RED,
    charWidth: 6,
  },
} as const;

/**
 * The date roundel on the Events poster cards (Events.tsx). Top left, at the
 * Home date pill's 8px inset, with the day above the month (day first).
 */
export const POSTER_CARD_CHROME = {
  date: {
    top: 8,
    left: 8,
    size: 46,
    background: CHIP_BG_SOFT,
    blur: CHIP_BLUR,
    month: {
      fontFamily: HN,
      fontSize: 8.5,
      fontWeight: 700,
      letterSpacing: "0.12em",
      color: "#6B6A5E",
      lineHeight: 1,
      marginTop: 2,
    },
    day: {
      fontFamily: NOHEMI,
      fontSize: 17,
      fontWeight: 550,
      color: INK,
      lineHeight: 1,
    },
  },
} as const;

/**
 * Every detail hero — ListingDetail / EventDetail / SpecialDetail /
 * LocalChannelDetail all build theirs the same way.
 *
 * The white title card is pulled up over the picture with `marginTop: -28` and
 * rounds its top corners by 28px, so the bottom 28px is never seen. Back, share
 * and save float over the top at `--overlay-top`, which is
 * `max(safe-top + 10px, 16px)` — 16 in a browser, but pushed well down the
 * picture by the status bar on a notched phone.
 */
export const DETAIL_HERO_CHROME = {
  sheet: { height: 28, radius: 28 },
  button: {
    size: 40,
    iconSize: 20,
    sideInset: 16,
    /** Gap between share and save in the right-hand cluster. */
    gap: 8,
    background: "#FFFFFF",
    shadow: "0 2px 8px rgba(0,0,0,0.18)",
  },
  /** `--overlay-top` in src/index.css. */
  overlayTop: (safeTop: number) => Math.max(safeTop + 10, 16),
} as const;
