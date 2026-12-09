import { Permissions, webMethod } from 'wix-web-module';
import { listLatestPhotos, listPendingPhotos, setPhotoApproval } from 'backend/media.js';

/**
 * Web method the live gallery page calls to fetch the current feed.
 * Returns APPROVED photos only. Public read is fine for a demo wall; tighten
 * Permissions if even approved photos should be restricted.
 */
export const getLatestPhotos = webMethod(Permissions.Anyone, async (limit = 30) => {
    return listLatestPhotos(limit);
});

/**
 * Moderation queue — photos still awaiting approval.
 * Admin only: never expose unapproved photos to visitors.
 */
export const getPendingPhotos = webMethod(Permissions.Admin, async (limit = 50) => {
    return listPendingPhotos(limit);
});

/**
 * Approve (or un-approve) a photo. Admin only.
 * Approving it makes it appear on the live wall on the next gallery refresh.
 */
export const setApproval = webMethod(Permissions.Admin, async (photoId, approved) => {
    return setPhotoApproval(photoId, approved);
});
