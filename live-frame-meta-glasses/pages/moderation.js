import { bind, createState, createEffect, bindRepeater } from 'velo-hooks';
import { getPendingPhotos, setApproval } from 'backend/gallery.web.js';

/**
 * Moderation page — the approval queue.
 *
 * Shows photos still waiting for approval (approved = false) and lets an admin
 * approve or reject each one. Approving it makes it appear on the live gallery
 * on that page's next refresh.
 *
 * Gate this page to site admins (Wix member roles / page permissions). The
 * backend web methods are already Permissions.Admin, so a non-admin visitor
 * gets nothing even if they reach the page.
 *
 * Page elements expected (rename to match your editor):
 *   #queueRepeater     a Repeater
 *     └ #photo         an Image inside the repeater item
 *     └ #caption       a Text inside the repeater item
 *     └ #approveBtn    a Button inside the repeater item
 *     └ #rejectBtn     a Button inside the repeater item
 *   #emptyState        (optional) Text shown when the queue is empty
 *   #statusText        (optional) Text showing the pending count
 */

const POLL_MS = 4000;

$w.onReady(() => {
    bind($w, (refs) => {
        const [pending, setPending] = createState([]);

        const refresh = async () => {
            try {
                setPending(await getPendingPhotos(50));
            } catch (e) {
                console.error('moderation refresh failed', e);
            }
        };

        // poll the queue so new photos appear without a manual reload
        createEffect(() => {
            let cancelled = false;
            const run = async () => {
                const items = await getPendingPhotos(50).catch(() => null);
                if (items && !cancelled) setPending(items);
            };
            run();
            const timer = setInterval(run, POLL_MS);
            return () => {
                cancelled = true;
                clearInterval(timer);
            };
        });

        if (refs.emptyState) {
            refs.emptyState.hidden = () => pending().length > 0;
        }
        if (refs.statusText) {
            refs.statusText.text = () =>
                pending().length === 0
                    ? 'Queue clear — nothing waiting'
                    : `${pending().length} photo${pending().length === 1 ? '' : 's'} awaiting approval`;
        }

        // optimistic: drop the item from the local queue immediately, then call
        // the backend. On failure, re-sync from the server.
        const decide = async (id, approved) => {
            setPending((cur) => cur.filter((p) => p._id !== id));
            try {
                await setApproval(id, approved);
            } catch (e) {
                console.error('approval failed, re-syncing', e);
                refresh();
            }
        };

        bindRepeater(refs.queueRepeater, pending, (itemRefs, item) => {
            itemRefs.photo.src = () => item().image;
            if (itemRefs.caption) {
                itemRefs.caption.text = () => item().title || '';
            }
            itemRefs.approveBtn.onClick(() => decide(item()._id, true));
            if (itemRefs.rejectBtn) {
                itemRefs.rejectBtn.onClick(() => decide(item()._id, false));
            }
        });
    });
});
