/** The photo a capsule opens with, which the retake is lined up against.
 *
 *  Null by default, and no photograph is committed to this repo. With null the
 *  overlay falls back to a drawn stand-in at the same aspect ratio, so the
 *  screen works either way.
 *
 *  To use a real photo, convert it to JPG first (Image will not render HEIC
 *  reliably):
 *
 *    mkdir -p assets/capsule
 *    sips -s format jpeg /path/to/photo.HEIC --out assets/capsule/original.jpg
 *
 *  then change the line below to:
 *
 *    export const ORIGINAL_PHOTO = require('../../assets/capsule/original.jpg');
 *
 *  assets/capsule/ is gitignored. */
export const ORIGINAL_PHOTO: number | null = null;

/** The original's aspect ratio, width over height. The overlay must match it,
 *  or the shot is being aligned against a stretched reference.
 *
 *  4:3 landscape, which is what the seeded capsule's photo is. A capsule with
 *  a differently shaped photo would want this read from the image rather than
 *  fixed, but with one seeded photo that is scope nobody is asking for. */
export const ORIGINAL_ASPECT = 4 / 3;

/** How much of the original shows through over the live camera. */
export const OVERLAY_OPACITY = 0.38;
