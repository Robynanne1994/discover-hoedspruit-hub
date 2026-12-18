/**
 * Canonical outbound links the app hands to other people. Kept in one place so
 * the share sheet, the rating prompt and any later entry point all point at the
 * same address.
 */

/**
 * The marketing download page anyone the app is shared with should land on.
 * The bare domain is the marketing site, not the app itself, so this is the
 * page to share rather than an in-app route.
 */
export const APP_DOWNLOAD_URL = "https://hellohoedspruit.co/download";

/** Where someone tells us about a place the guide is missing. */
export const SUBMIT_LISTING_URL = "https://hellohoedspruit.co/submissions/listing";
