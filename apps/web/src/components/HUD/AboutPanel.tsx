import React from 'react';
import { useTrackerStore } from '../../stores/useTrackerStore';
import { PIXEL } from '../../lib/pixelArt';
import { MARKER_STATES } from '../../lib/markerState';
import { PixelBottomSheet, PixelEmblem, PixelMarker } from '../pixel';

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({
  title,
  children,
}) => (
  <section className="px-well p-2.5">
    <h3 className="font-pixel text-[9px] uppercase mb-2" style={{ color: PIXEL.cyan }}>
      {title}
    </h3>
    <div className="font-mono text-[11px] leading-relaxed space-y-1.5" style={{ color: PIXEL.cream }}>
      {children}
    </div>
  </section>
);

export const AboutPanel: React.FC = () => {
  const { aboutOpen, setAboutOpen } = useTrackerStore();

  return (
    <PixelBottomSheet
      open={aboutOpen}
      onClose={() => setAboutOpen(false)}
      title="About & privacy"
    >
      <div className="space-y-2.5">
        <div className="flex items-center gap-3 px-well p-2.5">
          <PixelEmblem size={40} />
          <div>
            <div className="font-pixel text-[10px]" style={{ color: PIXEL.ice }}>
              SPIDEY<span style={{ color: PIXEL.orange }}>TRACKER</span>
            </div>
            <div className="font-mono text-[10px] mt-1" style={{ color: '#8BA9C4' }}>
              Live community reports · India
            </div>
          </div>
        </div>

        <Section title="What this is">
          <p>
            A live community map for India. People mark temporary things happening on the roads
            around them — traffic, closures, waterlogging, hazards, crowds — so others
            travelling through know what to expect.
          </p>
        </Section>

        <Section title="How it works">
          <ul className="space-y-1.5">
            <li>• Open the map to see what is active around you</li>
            <li>• Tap REPORT, pick the spot, choose a category and how long it should last</li>
            <li>• Your report appears for everyone straight away</li>
            <li>• No account needed — reports are anonymous</li>
            <li>• Confirm or flag others' reports to keep the map accurate</li>
          </ul>
        </Section>

        <Section title="What the marker colours mean">
          <ul className="space-y-2">
            {MARKER_STATES.map((state) => (
              <li key={state.id} className="flex items-start gap-2">
                <PixelMarker
                  categoryId="OTHER"
                  body={state.body}
                  highlight={state.highlight}
                  size={20}
                  className="flex-shrink-0 mt-0.5"
                />
                <span>
                  <strong style={{ color: state.body }}>{state.label}</strong> — {state.meaning}
                </span>
              </li>
            ))}
          </ul>
          <p style={{ color: '#8BA9C4' }}>
            The symbol inside the marker shows the kind of report.
          </p>
        </Section>

        <Section title="Everything is temporary">
          <p>
            Every report has an expiry chosen when it is created, and each category has its own
            maximum. Once the time is up it disappears from the map automatically. You can
            remove your own reports sooner.
          </p>
        </Section>

        <Section title="Privacy">
          <ul className="space-y-1.5">
            <li>• <strong style={{ color: PIXEL.mint }}>No personal data</strong> — no name, email or phone</li>
            <li>• <strong style={{ color: PIXEL.mint }}>Anonymous sessions</strong> — a random id per device</li>
            <li>• <strong style={{ color: PIXEL.mint }}>Location is optional</strong> — the map works without permission</li>
            <li>• <strong style={{ color: PIXEL.mint }}>No background tracking</strong> — your position is never followed or kept as history</li>
            <li>• <strong style={{ color: PIXEL.mint }}>Only the point you pick</strong> is published, never your live position</li>
            <li>• <strong style={{ color: PIXEL.mint }}>The radar is drawn on your device</strong> — your position is not sent anywhere to build it</li>
          </ul>
        </Section>

        <Section title="Community rules">
          <ul className="space-y-1.5">
            <li>• Report road conditions, not people</li>
            <li>• Never post names, photos, faces or vehicle numbers</li>
            <li>• Do not report anything you cannot see yourself</li>
            <li>• Do not use reports to harass, mislead or target anyone</li>
            <li>• Flag reports that are wrong or out of date</li>
            <li>• Never use the app while driving</li>
          </ul>
        </Section>

        <section
          className="p-2.5"
          style={{ background: '#3A1512', boxShadow: `0 0 0 3px ${PIXEL.ink}` }}
        >
          <h3 className="font-pixel text-[9px] uppercase mb-2" style={{ color: PIXEL.orange }}>
            Important
          </h3>
          <ul className="font-mono text-[11px] leading-relaxed space-y-1.5" style={{ color: PIXEL.coral }}>
            <li>• Reports come from the public, are <strong>not verified</strong>, and may be inaccurate or out of date.</li>
            <li>• This is <strong>not an emergency service</strong> and not an official police, government or traffic authority source. Call <strong>112</strong> in an emergency.</li>
            <li>• Checkpoint reports exist only to signal likely delays. Do not use them to avoid a lawful check, and never report details about individual officers.</li>
            <li>• Do not approach accidents, flooding or any unsafe situation.</li>
          </ul>
        </section>

        <p className="font-mono text-[10px] text-center leading-relaxed" style={{ color: '#6E8FC4' }}>
          An independent community project with original artwork. Not affiliated with any
          government body, transport authority, or entertainment rights holder.
        </p>
      </div>
    </PixelBottomSheet>
  );
};
