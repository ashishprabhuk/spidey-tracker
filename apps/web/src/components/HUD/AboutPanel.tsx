import React from 'react';
import { useTrackerStore } from '../../stores/useTrackerStore';
import { X, Shield, MapPin, Clock, Eye, Users, AlertTriangle } from 'lucide-react';
import { sound } from '../../lib/sound';

export const AboutPanel: React.FC = () => {
  const { aboutOpen, setAboutOpen } = useTrackerStore();

  if (!aboutOpen) return null;

  const close = () => {
    sound.playClick();
    setAboutOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#040A14]/85 backdrop-blur-sm flex items-center justify-center p-3 select-none">
      <div className="max-w-lg w-full bg-[#0B1728] border-2 border-[#28A9D6] p-5 shadow-[0_0_30px_rgba(40,169,214,0.4)] max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b-2 border-[#1C55A0] pb-3 mb-4">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-[#164B8C] border-2 border-[#28A9D6] flex items-center justify-center">
              <span className="font-arcade text-sm font-bold text-[#8DEBFF]">ST</span>
            </div>
            <div>
              <h2 className="text-base font-bold font-arcade text-[#8DEBFF] tracking-wider">
                SPIDEYTRACKER
              </h2>
              <p className="text-[10px] text-[#8BA9B8] uppercase">About & privacy</p>
            </div>
          </div>
          <button
            onClick={close}
            className="p-1 border border-[#1C55A0] text-[#8BA9B8] hover:text-white hover:border-[#8DEBFF]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4 text-xs font-mono">
          <div className="bg-[#07111F] p-3 border border-[#1C55A0]">
            <h3 className="text-sm font-arcade text-[#8DEBFF] mb-2 flex items-center space-x-2">
              <Eye className="w-4 h-4" />
              <span>WHAT THIS IS</span>
            </h3>
            <p className="text-[#E8F7FF] leading-relaxed">
              SpideyTracker is a live community map for India. People mark temporary things
              happening on the roads around them — traffic, closures, waterlogging, hazards,
              crowds — so that others travelling through the same area know what to expect.
            </p>
          </div>

          <div className="bg-[#07111F] p-3 border border-[#1C55A0]">
            <h3 className="text-sm font-arcade text-[#8DEBFF] mb-2 flex items-center space-x-2">
              <MapPin className="w-4 h-4" />
              <span>HOW IT WORKS</span>
            </h3>
            <ul className="space-y-1.5 text-[#E8F7FF] leading-relaxed">
              <li>• Open the map to see what is active around you</li>
              <li>• Tap Report, pick the spot, choose a category and how long it should last</li>
              <li>• Your report appears for others straight away</li>
              <li>• No account needed — reports are anonymous</li>
              <li>• Confirm or flag other reports to keep the map accurate</li>
            </ul>
          </div>

          <div className="bg-[#07111F] p-3 border border-[#1C55A0]">
            <h3 className="text-sm font-arcade text-[#8DEBFF] mb-2 flex items-center space-x-2">
              <Clock className="w-4 h-4" />
              <span>EVERYTHING IS TEMPORARY</span>
            </h3>
            <p className="text-[#E8F7FF] leading-relaxed">
              Every report has an expiry chosen when it is created, and each category has its
              own maximum. Once that time is up the report disappears from the map
              automatically. You can also remove your own reports at any time.
            </p>
          </div>

          <div className="bg-[#07111F] p-3 border border-[#1C55A0]">
            <h3 className="text-sm font-arcade text-[#63D47A] mb-2 flex items-center space-x-2">
              <Shield className="w-4 h-4" />
              <span>PRIVACY</span>
            </h3>
            <ul className="space-y-1.5 text-[#E8F7FF] leading-relaxed">
              <li>
                • <strong className="text-[#63D47A]">No personal data</strong> — no name, email
                or phone number
              </li>
              <li>
                • <strong className="text-[#63D47A]">Anonymous sessions</strong> — a random id
                per device, not linked to you
              </li>
              <li>
                • <strong className="text-[#63D47A]">Location is optional</strong> — the map
                works fine without permission
              </li>
              <li>
                • <strong className="text-[#63D47A]">No background tracking</strong> — your
                position is never followed or stored as history
              </li>
              <li>
                • <strong className="text-[#63D47A]">Only the point you pick</strong> is
                published, never your live position
              </li>
            </ul>
          </div>

          <div className="bg-[#07111F] p-3 border border-[#1C55A0]">
            <h3 className="text-sm font-arcade text-[#8DEBFF] mb-2 flex items-center space-x-2">
              <Users className="w-4 h-4" />
              <span>COMMUNITY RULES</span>
            </h3>
            <ul className="space-y-1.5 text-[#E8F7FF] leading-relaxed">
              <li>• Report road conditions, not people</li>
              <li>• Never post names, photos, faces or vehicle numbers</li>
              <li>• Do not report anything you cannot see yourself</li>
              <li>• Do not use reports to harass, mislead or target anyone</li>
              <li>• Flag reports that are wrong or out of date</li>
              <li>• Never use the app while driving</li>
            </ul>
          </div>

          <div className="bg-[#9F2929]/20 p-3 border border-[#EF4B45]/50 text-[#FF9F43]">
            <h3 className="text-sm font-arcade mb-2 flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4" />
              <span>IMPORTANT</span>
            </h3>
            <ul className="space-y-1.5 leading-relaxed">
              <li>
                • Reports are submitted by the public, are{' '}
                <strong>not verified</strong>, and may be inaccurate or out of date.
              </li>
              <li>
                • This is <strong>not an emergency service</strong> and not an official
                police, government or traffic authority source. Call{' '}
                <strong>112</strong> in an emergency.
              </li>
              <li>
                • Checkpoint reports exist only to signal likely delays. Do not use them to
                avoid a lawful check, and never report details about individual officers.
              </li>
              <li>• Do not approach accidents, flooding or any unsafe situation.</li>
            </ul>
          </div>

          <div className="text-center text-[10px] text-[#8BA9B8] pt-1">
            An independent community project. Not affiliated with any government body or
            transport authority.
          </div>
        </div>
      </div>
    </div>
  );
};
