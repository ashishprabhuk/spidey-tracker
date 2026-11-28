import React, { useEffect, useState } from 'react';
import { useTrackerStore } from '../../stores/useTrackerStore';
import { Cpu, Radio, MapPin, Play } from 'lucide-react';
import { sound } from '../../lib/sound';

export const BootScreen: React.FC = () => {
  const { booted, setBooted, addLog } = useTrackerStore();
  const [progress, setProgress] = useState(0);
  const [step, setStep] = useState('CONNECTING TO REPORT NETWORK…');

  useEffect(() => {
    if (booted) return;

    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        const next = prev + 5;
        if (next === 25) setStep('LOADING MAP DATA…');
        if (next === 55) setStep('FETCHING ACTIVE REPORTS…');
        if (next === 85) setStep('PREPARING YOUR AREA…');
        if (next === 100) setStep('READY.');
        return next;
      });
    }, 80);

    return () => clearInterval(interval);
  }, [booted]);

  if (booted) return null;

  const launch = () => {
    sound.playTargetLock();
    setBooted(true);
    addLog('READY — SHOWING REPORTS NEAR YOU', 'success');
  };

  return (
    <div
      onClick={launch}
      className="fixed inset-0 z-50 bg-[#040A14] flex flex-col items-center justify-center p-6 text-[#E8F7FF] cursor-pointer select-none"
    >
      <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#28A9D6_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />

      <div className="max-w-md w-full bg-[#0B1728] border-2 border-[#28A9D6] p-6 shadow-[0_0_30px_rgba(40,169,214,0.3)] relative">
        <div className="flex items-center space-x-3 mb-6 border-b-2 border-[#1C55A0] pb-4">
          <div className="w-10 h-10 bg-[#164B8C] border-2 border-[#28A9D6] flex items-center justify-center">
            <span className="font-arcade text-base font-bold text-[#8DEBFF]">ST</span>
          </div>
          <div>
            <h1 className="text-xl font-bold font-arcade text-[#8DEBFF] tracking-wider">
              SPIDEYTRACKER
            </h1>
            <p className="text-xs text-[#8BA9B8] uppercase">
              Live community reports — India
            </p>
          </div>
        </div>

        <p className="text-[11px] text-[#8BA9B8] mb-5 leading-relaxed font-mono">
          See what is happening around you right now — traffic, closures, waterlogging and
          other temporary conditions reported by people nearby. Everything expires on its own.
        </p>

        <div className="grid grid-cols-2 gap-3 mb-6 text-xs font-mono">
          <div className="bg-[#07111F] p-2 border border-[#1C55A0] flex items-center space-x-2">
            <Radio className="w-4 h-4 text-[#8DEBFF] animate-pulse" />
            <span>
              NETWORK: <strong className="text-[#63D47A]">ONLINE</strong>
            </span>
          </div>
          <div className="bg-[#07111F] p-2 border border-[#1C55A0] flex items-center space-x-2">
            <MapPin className="w-4 h-4 text-[#FF9F43]" />
            <span>
              REGION: <strong className="text-[#8DEBFF]">INDIA</strong>
            </span>
          </div>
          <div className="bg-[#07111F] p-2 border border-[#1C55A0] flex items-center space-x-2">
            <Cpu className="w-4 h-4 text-[#28A9D6]" />
            <span>
              MAP: <strong className="text-[#63D47A]">READY</strong>
            </span>
          </div>
          <div className="bg-[#07111F] p-2 border border-[#1C55A0] flex items-center space-x-2">
            <span className="w-4 h-4 flex items-center justify-center text-[#63D47A]">◆</span>
            <span>
              SIGN-IN: <strong className="text-[#8DEBFF]">NOT NEEDED</strong>
            </span>
          </div>
        </div>

        <div className="mb-6">
          <div className="flex justify-between text-xs mb-2 font-mono">
            <span className="text-[#8BA9B8]">{step}</span>
            <span className="text-[#8DEBFF] font-bold">{progress}%</span>
          </div>
          <div className="w-full h-3 bg-[#07111F] border border-[#28A9D6] p-0.5">
            <div
              className="h-full bg-gradient-to-r from-[#28A9D6] via-[#8DEBFF] to-[#63D47A] transition-all duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <button
          onClick={launch}
          className="w-full py-3 bg-[#164B8C] hover:bg-[#1C55A0] text-[#8DEBFF] hover:text-white font-arcade font-bold tracking-widest text-sm uppercase border-2 border-[#28A9D6] flex items-center justify-center space-x-2 shadow-[0_0_15px_rgba(40,169,214,0.5)] transition-all hover:scale-[1.02] active:scale-[0.98]"
        >
          <Play className="w-5 h-5 fill-current" />
          <span>{progress >= 100 ? 'OPEN THE MAP' : 'SKIP & OPEN'}</span>
        </button>

        <p className="text-[9px] text-[#8BA9B8]/70 text-center mt-3 leading-relaxed font-mono">
          Reports are submitted by the community and are not verified. Not an emergency
          service — call 112 in an emergency.
        </p>
      </div>
    </div>
  );
};
