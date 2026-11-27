/** The photo a capsule opens with, which the retake has to be lined up against.
 *
 *  It is null here on purpose. `moment` in ../../assets has two identifiable
 *  people in it, and the team's consent check is still open, so no photograph of
 *  a person is committed to this repo. The feature works either way: with null,
 *  the overlay uses a drawn stand-in at the same aspect ratio.
 *
 *  To use the real photo, convert it to JPG (Image cannot render HEIC reliably):
 *
 *    mkdir -p assets/capsule
 *    sips -s format jpeg ../assets/moment.HEIC --out assets/capsule/original.jpg
 *
 *  then change the line below to:
 *
 *    export const ORIGINAL_PHOTO = require('../../assets/capsule/original.jpg');
 *
 *  assets/capsule/ is gitignored, so the photo stays on your machine until the
 *  team decides it can be shared. */
export const ORIGINAL_PHOTO: number | null = null;

/** The original's real aspect ratio, width over height. The overlay must match
 *  it or the retake is being lined up against a stretched image, which would
 *  make the whole alignment meaningless. Measure the real file and set this. */
export const ORIGINAL_ASPECT = 3 / 4;

/** How much of the original shows through over the live camera. */
export const OVERLAY_OPACITY = 0.38;
