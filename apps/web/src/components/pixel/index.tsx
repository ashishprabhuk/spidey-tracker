import React from 'react';
import {
  PIXEL,
  SPRITE_SIZE,
  emblemSvg,
  glyphOnlyCells,
  markerSpriteCells,
} from '../../lib/pixelArt';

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
    className={`pixel-art ${className ?? ''}`}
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
    className={`pixel-art ${className ?? ''}`}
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
  <span
    className={`inline-block leading-none ${className ?? ''}`}
    role={title ? 'img' : undefined}
    aria-label={title}
    aria-hidden={title ? undefined : true}
    dangerouslySetInnerHTML={{ __html: emblemSvg(size) }}
  />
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

export const PixelPanelHeader: React.FC<{
  title: string;
  right?: React.ReactNode;
  accent?: string;
}> = ({ title, right, accent = PIXEL.cyan }) => (
  <div
    className="flex items-center justify-between px-3 py-2"
    style={{ backgroundColor: accent, color: PIXEL.ink }}
  >
    <h2 className="font-pixel text-[9px] uppercase tracking-wider">{title}</h2>
    {right}
  </div>
);

/* ---------------------------------------------------------------------------
   Buttons
   --------------------------------------------------------------------------- */

type ButtonTone = 'cyan' | 'green' | 'orange' | 'red' | 'cream' | 'ghost';

export interface PixelButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: ButtonTone;
  size?: 'sm' | 'md';
  block?: boolean;
}

export const PixelButton: React.FC<PixelButtonProps> = ({
  tone = 'cyan',
  size = 'md',
  block,
  className = '',
  children,
  ...rest
}) => {
  const toneClass = tone === 'ghost' ? 'px-btn-ghost' : `px-btn-${tone}`;
  const sizeClass =
    size === 'sm' ? 'text-[8px] px-2 py-1.5' : 'text-[9px] px-3 py-2';

  return (
    <button
      type="button"
      {...rest}
      className={`px-btn ${toneClass} ${sizeClass} font-pixel ${
        block ? 'w-full' : ''
      } ${className}`}
    >
      {children}
    </button>
  );
};

/** Compact square key used in the left-hand control strip. */
export const PixelKey: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: ButtonTone; active?: boolean }
> = ({ tone = 'ghost', active, className = '', children, ...rest }) => (
  <button
    type="button"
    {...rest}
    className={`px-btn ${
      active ? 'px-btn-cream' : tone === 'ghost' ? 'px-btn-ghost' : `px-btn-${tone}`
    } font-pixel text-[9px] w-9 h-9 p-0 ${className}`}
  >
    {children}
  </button>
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
    className={`px-chip font-pixel text-[8px] uppercase ${className}`}
    style={{ backgroundColor: color, color: textColor }}
  >
    {children}
  </span>
);

export const PixelLcd: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => (
  <span className={`px-lcd font-pixel text-[9px] inline-block ${className}`}>{children}</span>
);

export const PixelStatusIndicator: React.FC<{
  label: string;
  online?: boolean;
  className?: string;
}> = ({ label, online = true, className = '' }) => (
  <span className={`flex items-center gap-1.5 font-pixel text-[8px] ${className}`}>
    <span
      className={`w-2 h-2 ${online ? 'animate-pixel-blink' : ''}`}
      style={{
        backgroundColor: online ? PIXEL.green : PIXEL.red,
        boxShadow: `0 0 0 2px ${PIXEL.ink}`,
      }}
    />
    <span style={{ color: online ? PIXEL.mint : PIXEL.coral }}>{label}</span>
  </span>
);

/** Segmented battery-style meter from the reference console. */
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
    >
      {Array.from({ length: segments }).map((_, i) => (
        <span
          key={i}
          className="w-[3px] h-[9px]"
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
  const bg = { orange: PIXEL.orange, red: PIXEL.red, green: PIXEL.green, cyan: PIXEL.cyan }[
    tone
  ];

  return (
    <div
      role="status"
      className={`animate-pixel-drop flex items-center gap-2 px-3 py-2 font-pixel text-[8px] uppercase leading-relaxed ${className}`}
      style={{ backgroundColor: bg, color: PIXEL.ink, boxShadow: `0 0 0 4px ${PIXEL.ink}` }}
    >
      <span className="flex-1">{children}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="font-pixel text-[9px] px-1 leading-none"
          style={{ color: PIXEL.ink }}
        >
          X
        </button>
      )}
    </div>
  );
};

/* ---------------------------------------------------------------------------
   Bottom sheet (mobile report details)
   --------------------------------------------------------------------------- */

export const PixelBottomSheet: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, children }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center md:justify-center">
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-[#050B1B]/80"
      />
      <div className="relative w-full md:max-w-lg animate-pixel-slide">
        <div className="px-panel-solid max-h-[85vh] overflow-y-auto">
          <PixelPanelHeader
            title={title}
            right={
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="font-pixel text-[10px] leading-none px-1"
                style={{ color: PIXEL.ink }}
              >
                X
              </button>
            }
          />
          <div className="p-3">{children}</div>
        </div>
      </div>
    </div>
  );
};

/* ---------------------------------------------------------------------------
   Loading
   --------------------------------------------------------------------------- */

export const PixelLoader: React.FC<{ label?: string }> = ({ label = 'Loading' }) => (
  <div className="flex flex-col items-center gap-2 py-6">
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
    <span className="font-pixel text-[8px] uppercase" style={{ color: PIXEL.ice }}>
      {label}
    </span>
  </div>
);
