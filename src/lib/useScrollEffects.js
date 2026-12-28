import { useEffect } from 'react';

/**
 * Ultra-lightweight scroll effects hook (zero dependencies):
 * 1. Updates `--scroll-progress` (0 → 1) on the root container via rAF.
 * 2. Adds `.is-inview` to `[data-reveal]` elements using a single IntersectionObserver
 *    plus a scoped MutationObserver for dynamically loaded Firestore cards.
 * Fully respects `prefers-reduced-motion`.
 */
export function useScrollEffects(rootRef) {
  useEffect(() => {
    const root = rootRef?.current;
    if (!root) return undefined;

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    // 1. Scroll progress bar variable
    let rafId = 0;
    const updateProgress = () => {
      rafId = 0;
      const doc = document.documentElement;
      const scrollable = Math.max(doc.scrollHeight - window.innerHeight, 1);
      const progress = Math.min(Math.max(window.scrollY / scrollable, 0), 1);
      root.style.setProperty('--scroll-progress', progress.toFixed(4));
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    // 2. Scroll-triggered cel reveals
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      root.querySelectorAll('[data-reveal]').forEach(el => el.classList.add('is-inview'));
      return () => {
        if (rafId) window.cancelAnimationFrame(rafId);
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onScroll);
      };
    }

    root.classList.add('motion-ready');

    const io = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-inview');
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.06 }
    );

    const observeNode = node => {
      if (!(node instanceof Element)) return;
      if (node.matches('[data-reveal]') && !node.classList.contains('is-inview')) {
        io.observe(node);
      }
      node.querySelectorAll('[data-reveal]:not(.is-inview)').forEach(child => io.observe(child));
    };

    observeNode(root);

    // Watch for async Firestore gallery/shop/meetup cards
    const mo = new MutationObserver(mutations => {
      for (const mutation of mutations) {
        mutation.addedNodes.forEach(observeNode);
      }
      updateProgress();
    });
    mo.observe(root, { childList: true, subtree: true });

    // Safety net: ensure any elements already near or above viewport reveal after layout
    const safetyTimer = window.setTimeout(() => {
      const vh = window.innerHeight || 800;
      root.querySelectorAll('[data-reveal]:not(.is-inview)').forEach(el => {
        const rect = el.getBoundingClientRect();
        if (rect.top < vh * 1.15) {
          el.classList.add('is-inview');
          io.unobserve(el);
        }
      });
    }, 350);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.clearTimeout(safetyTimer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      io.disconnect();
      mo.disconnect();
      root.classList.remove('motion-ready');
    };
  }, [rootRef]);
}
