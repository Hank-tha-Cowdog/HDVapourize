/**
 * SVGFilterDefs - SVG filter definitions for RGB channel isolation
 *
 * Uses feColorMatrix to isolate individual color channels.
 * Rendered as a hidden SVG, referenced via CSS filter: url(#id).
 */

import type { ChannelFilter } from '../../stores/previewStore';

export function SVGFilterDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }}>
      <defs>
        {/* Red channel only */}
        <filter id="filter-r-only">
          <feColorMatrix
            type="matrix"
            values="1 0 0 0 0
                    0 0 0 0 0
                    0 0 0 0 0
                    0 0 0 1 0"
          />
        </filter>
        {/* Green channel only */}
        <filter id="filter-g-only">
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0
                    0 1 0 0 0
                    0 0 0 0 0
                    0 0 0 1 0"
          />
        </filter>
        {/* Blue channel only */}
        <filter id="filter-b-only">
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0
                    0 0 0 0 0
                    0 0 1 0 0
                    0 0 0 1 0"
          />
        </filter>
      </defs>
    </svg>
  );
}

/**
 * Build the CSS filter string from the current filter state.
 */
export function getCSSFilter(
  grayscale: boolean,
  invert: boolean,
  channelFilter: ChannelFilter,
): string {
  const parts: string[] = [];

  if (channelFilter) {
    parts.push(`url(#filter-${channelFilter}-only)`);
  } else if (grayscale) {
    parts.push('grayscale(1)');
  }

  if (invert) {
    parts.push('invert(1)');
  }

  return parts.length > 0 ? parts.join(' ') : 'none';
}
