import React from 'react';
import {
  PIXEL,
  SPRITE_SIZE,
  closeIconSvg,
  emblemSvg,
  glyphOnlyCells,
  markerSpriteCells,
} from '../../lib/pixelArt';
import { useDialogBehavior } from '../../hooks/useDialogBehavior';

/* ---------------------------------------------------------------------------
   Sprites
   --------------------------------------------------------------------------- */

interface SpriteProps {
  size?: number;
  className?: string;
  title?: string;
}

function Rects({ cells }: { cells: { x: number; y: number; fill: string }[] }) {
  return (
    <>
      {cells.map((cell, i) => (
        <rect key={i} x={cell.x} y={cell.y} width={1} height={1} fill={cell.fill} />
      ))}
    </>
  );
}

export const PixelMarker: React.FC<
  SpriteProps & { categoryId: string; body: string; highlight: string; selected?: boolean }
> = ({ categoryId, body, highlight, selected, size = 28, className, title }) => (
  <svg
    className={`pixel-art flex-shrink-0 ${className ?? ''}`}
    width={size}
    height={size}
    viewBox={`0 0 ${SPRITE_SIZE} ${SPRITE_SIZE}`}
    shapeRendering="crispEdges"
    role={title ? 'img' : undefined}
    aria-label={title}
    aria-hidden={title ? undefined : true}
  >
    {title && <title>{title}</title>}
    <Rects cells={markerSpriteCells({ categoryId, body, highlight, selected })} />
  </svg>
);

export const PixelGlyph: React.FC<SpriteProps & { categoryId: string; color?: string }> = ({
  categoryId,
  color = PIXEL.ink,
  size = 16,
  className,
  title,
}) => (
  <svg
    className={`pixel-art flex-shrink-0 ${className ?? ''}`}
    width={size}
    height={size}
    viewBox={`0 0 ${SPRITE_SIZE} ${SPRITE_SIZE}`}
    shapeRendering="crispEdges"
    role={title ? 'img' : undefined}
    aria-label={title}
    aria-hidden={title ? undefined : true}
  >
    {title && <title>{title}</title>}
    <Rects cells={glyphOnlyCells(categoryId, color)} />
  </svg>
);

export const PixelEmblem: React.FC<SpriteProps> = ({ size = 28, className, title }) => (
  <img
    src="/logo.svg"
    width={size}
    height={size}
    alt={title ?? 'SpideyTracker logo'}
    role={title ? 'img' : undefined}
    aria-label={title}
    aria-hidden={title ? undefined : true}
    className={`inline-block leading-none flex-shrink-0 object-contain drop-shadow-sm ${className ?? ''}`}
    style={{ width: `${size}px`, height: `${size}px` }}
  />
);

/* ---------------------------------------------------------------------------
   Buttons
   --------------------------------------------------------------------------- */

type ButtonTone = 'cyan' | 'green' | 'orange' | 'red' | 'cream' | 'ghost';

export interface PixelButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: ButtonTone;
  size?: 'sm' | 'md';
  block?: boolean;
}

function toneClass(tone: ButtonTone): string {
  return tone === 'ghost' ? 'px-btn-ghost' : `px-btn-${tone}`;
}

export const PixelButton: React.FC<PixelButtonProps> = ({
  tone = 'cyan',
  size = 'md',
  block,
  className = '',
  children,
  ...rest
}) => (
  <button
    type="button"
    {...rest}
    className={`px-btn ${toneClass(tone)} font-pixel leading-tight ${
      size === 'sm' ? 'text-[9px] px-2.5' : 'text-[10px] px-3'
    } ${block ? 'w-full' : ''} ${className}`}
  >
    {children}
  </button>
);

/**
 * Square console key. The visible sprite stays small, but the hit area always
 * clears the touch minimum.
 */
export const PixelKey: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: ButtonTone; active?: boolean }
> = ({ tone = 'ghost', active, className = '', children, ...rest }) => (
  <button
    type="button"
    {...rest}
    className={`px-btn px-tap ${
      active ? 'px-btn-cream' : toneClass(tone)
    } font-pixel text-[11px] p-0 ${className}`}
  >
    {children}
  </button>
);

/**
 * Dedicated dismiss control. Used for every close/back affordance so they are
 * consistently sized, labelled and reachable.
 */
export const PixelCloseButton: React.FC<{
  onClick: () => void;
  label?: string;
  className?: string;
  size?: number;
}> = ({ onClick, label = 'Close', className = '', size = 28 }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    title={label}
    // px-tap keeps the 44px touch minimum. The icon itself stays 28px and is
    // centred inside it, so the button looks the same but is still tappable.
    className={`px-tap p-0 bg-transparent border-none cursor-pointer flex-shrink-0 inline-flex items-center justify-center transition-transform hover:scale-105 active:scale-95 focus:outline-none ${className}`}
  >
    <span
      className="inline-block leading-none drop-shadow-md"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: closeIconSvg(size) }}
    />
  </button>
);

/* ---------------------------------------------------------------------------
   Panels
   --------------------------------------------------------------------------- */

export const PixelPanel: React.FC<{
  children: React.ReactNode;
  className?: string;
  variant?: 'panel' | 'well';
}> = ({ children, className = '', variant = 'panel' }) => (
  <div className={`${variant === 'well' ? 'px-well' : 'px-panel-solid'} ${className}`}>
    {children}
  </div>
);

/**
 * Sticky panel header. Stays pinned while the body scrolls so the close
 * control never leaves the viewport.
 */
export const PixelPanelHeader: React.FC<{
  title: string;
  onClose?: () => void;
  closeLabel?: string;
  right?: React.ReactNode;
  accent?: string;
  id?: string;
}> = ({ title, onClose, closeLabel, right, accent = PIXEL.cyan, id }) => (
  <div
    className="sticky top-0 z-popover flex items-center justify-between gap-2 px-2 py-2"
    style={{ backgroundColor: accent, color: PIXEL.ink }}
  >
    <h2
      id={id}
      className="font-pixel text-[10px] uppercase tracking-wide leading-snug min-w-0 break-words"
    >
      {title}
    </h2>
    <div className="flex items-center gap-1.5 flex-shrink-0">
      {right}
      {onClose && <PixelCloseButton onClick={onClose} label={closeLabel} />}
    </div>
  </div>
);

/* ---------------------------------------------------------------------------
   Badges, readouts and indicators
   --------------------------------------------------------------------------- */

export const PixelBadge: React.FC<{
  children: React.ReactNode;
  color?: string;
  textColor?: string;
  className?: string;
}> = ({ children, color = PIXEL.cyan, textColor = PIXEL.ink, className = '' }) => (
  <span
    className={`px-chip font-pixel text-[9px] uppercase leading-tight ${className}`}
    style={{ backgroundColor: color, color: textColor }}
  >
    {children}
  </span>
);

export const PixelLcd: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => (
  <span className={`px-lcd font-pixel text-[10px] inline-block ${className}`}>{children}</span>
);

export const PixelStatusIndicator: React.FC<{
  label: string;
  online?: boolean;
  className?: string;
}> = ({ label, online = true, className = '' }) => (
  <span className={`flex items-center gap-1.5 font-pixel text-[9px] ${className}`}>
    <span
      className={`w-2 h-2 flex-shrink-0 ${online ? 'animate-pixel-blink' : ''}`}
      style={{
        backgroundColor: online ? PIXEL.green : PIXEL.red,
        boxShadow: `0 0 0 2px ${PIXEL.ink}`,
      }}
    />
    <span style={{ color: online ? PIXEL.mint : PIXEL.coral }}>{label}</span>
  </span>
);

export const PixelMeter: React.FC<{
  value: number;
  segments?: number;
  color?: string;
  className?: string;
}> = ({ value, segments = 8, color = PIXEL.mint, className = '' }) => {
  const filled = Math.round((Math.max(0, Math.min(100, value)) / 100) * segments);
  return (
    <span
      className={`inline-flex items-center gap-[2px] p-[3px] ${className}`}
      style={{ backgroundColor: PIXEL.void, boxShadow: `0 0 0 2px ${PIXEL.ink}` }}
      aria-hidden="true"
    >
      {Array.from({ length: segments }).map((_, i) => (
        <span
          key={i}
          className="w-[3px] h-[10px]"
          style={{ backgroundColor: i < filled ? color : '#1d3566' }}
        />
      ))}
    </span>
  );
};

/* ---------------------------------------------------------------------------
   Notifications
   --------------------------------------------------------------------------- */

export const PixelNotification: React.FC<{
  children: React.ReactNode;
  tone?: 'orange' | 'red' | 'green' | 'cyan';
  onDismiss?: () => void;
  className?: string;
}> = ({ children, tone = 'orange', onDismiss, className = '' }) => {
  const bg = { orange: PIXEL.orange, red: PIXEL.red, green: PIXEL.green, cyan: PIXEL.cyan }[tone];

  return (
    <div
      role="status"
      aria-live="polite"
      // The banner must never swallow map clicks — placement mode depends on
      // tapping the map underneath it. Only the dismiss control is hit-testable.
      className={`animate-pixel-drop flex items-center gap-2 pl-3 pr-1.5 py-1.5 pointer-events-none ${className}`}
      style={{ backgroundColor: bg, color: PIXEL.ink, boxShadow: `0 0 0 4px ${PIXEL.ink}` }}
    >
      <span className="flex-1 font-pixel text-[9px] uppercase leading-relaxed break-words min-w-0">
        {children}
      </span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="px-tap pointer-events-auto flex items-center justify-center font-pixel text-[12px] flex-shrink-0"
          style={{ color: PIXEL.ink }}
        >
          <span aria-hidden="true">X</span>
        </button>
      )}
    </div>
  );
};

/* ---------------------------------------------------------------------------
   Dialog
   --------------------------------------------------------------------------- */

/**
 * One modal primitive for every dialog in the app: full-width sheet on small
 * screens, centred panel above `sm`. Header is sticky, height is capped to the
 * dynamic viewport, and focus/Escape behaviour comes from useDialogBehavior.
 */
export const PixelDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  accent?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}> = ({ open, onClose, title, accent = PIXEL.cyan, children, footer }) => {
  const containerRef = useDialogBehavior(open, onClose);
  const titleId = React.useId();

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-modal flex items-end sm:items-center sm:justify-center sm:p-4">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0"
        style={{ background: 'rgba(5,11,27,0.85)' }}
      />

      <div
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative w-full sm:max-w-lg animate-pixel-slide outline-none"
      >
        <div className="px-panel-solid flex flex-col px-sheet-max-h">
          <PixelPanelHeader id={titleId} title={title} accent={accent} onClose={onClose} />

          <div className="flex-1 overflow-y-auto overscroll-contain p-3">{children}</div>

          {footer && (
            <div
              className="flex-shrink-0 p-2 px-safe-b"
              style={{ background: '#143067', boxShadow: `inset 0 4px 0 0 ${PIXEL.ink}` }}
            >
              {footer}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/** Kept as an alias so existing call sites stay valid. */
export const PixelBottomSheet = PixelDialog;

/* ---------------------------------------------------------------------------
   Loading
   --------------------------------------------------------------------------- */

export const PixelLoader: React.FC<{ label?: string }> = ({ label = 'Loading' }) => (
  <div className="flex flex-col items-center gap-2 py-6" role="status" aria-live="polite">
    <div className="flex gap-1" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="w-2.5 h-2.5 animate-pixel-blink"
          style={{
            backgroundColor: PIXEL.cyan,
            boxShadow: `0 0 0 2px ${PIXEL.ink}`,
            animationDelay: `${i * 200}ms`,
          }}
        />
      ))}
    </div>
    <span className="font-pixel text-[9px] uppercase" style={{ color: PIXEL.ice }}>
      {label}
    </span>
  </div>
);
