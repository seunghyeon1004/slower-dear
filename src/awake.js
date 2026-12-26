// When there is sound: from the first press on, and only while somebody can see the game.

/**
 * For the browser a mouse and a key count when they go down, a finger only when it is lifted. And after a call or a closed lid
 * it may say "interrupted" instead of "suspended". So we ask at every sign of a hand, until it runs.
 * @param {Pick<AudioContext, 'state' | 'resume' | 'suspend'>} ctx
 * @param {Document} [page]
 */
export function awake(ctx, page = document) {
  const wake = () => { if (!page.hidden && ctx.state !== 'running') ctx.resume().catch(() => {}) }  // refused: the next sign asks again
  for (const sign of ['pointerdown', 'pointerup', 'touchend', 'keydown']) page.addEventListener(sign, wake)
  page.addEventListener('visibilitychange', () => { if (page.hidden) ctx.suspend().catch(() => {}); else wake() })  // the game stands still then, and so does its sound
}
