import { useEffect, useState } from 'react';
import type { AppLanguage, BodyView, MeasurementKey } from '../../types';

interface InteractiveBodyGuideProps {
  activeKey: MeasurementKey;
  defaultView: BodyView;
  landmarkLabel: string;
  tipText: string;
  language: AppLanguage;
}

interface LineOverlay {
  path: string;
  markers: Array<{ cx: number; cy: number }>;
  dashed?: boolean;
  labelTag?: string;
}

function getOverlayForKey(key: MeasurementKey, view: BodyView): LineOverlay {
  switch (key) {
    case 'neck':
      return {
        path: 'M 86 67 Q 100 76 114 67',
        markers: [
          { cx: 86, cy: 67 },
          { cx: 114, cy: 67 },
        ],
      };
    case 'bust':
      return {
        path: 'M 66 116 Q 100 125 134 116',
        markers: [
          { cx: 66, cy: 116 },
          { cx: 134, cy: 116 },
        ],
      };
    case 'waist':
      return {
        path: 'M 73 158 Q 100 165 127 158',
        markers: [
          { cx: 73, cy: 158 },
          { cx: 127, cy: 158 },
        ],
      };
    case 'frontShoulder':
      return {
        path: 'M 67 98 Q 100 101 133 98',
        markers: [
          { cx: 67, cy: 98 },
          { cx: 133, cy: 98 },
        ],
      };
    case 'backShoulder':
      return {
        path: 'M 64 99 Q 100 103 136 99',
        markers: [
          { cx: 64, cy: 99 },
          { cx: 136, cy: 99 },
        ],
      };
    case 'shoulderSlope':
      return {
        path: 'M 112 68 L 141 84',
        markers: [
          { cx: 112, cy: 68 },
          { cx: 141, cy: 84 },
        ],
      };
    case 'frontWaistLength':
      return {
        path: 'M 88 68 L 83 116 L 88 160',
        markers: [
          { cx: 88, cy: 68 },
          { cx: 88, cy: 160 },
        ],
      };
    case 'backWaistLength':
      return {
        path: 'M 100 66 L 100 161',
        markers: [
          { cx: 100, cy: 66 },
          { cx: 100, cy: 161 },
        ],
      };
    case 'armhole':
      return {
        path: 'M 136 81 C 149 90 148 118 134 123 C 127 116 127 89 136 81 Z',
        markers: [
          { cx: 136, cy: 81 },
          { cx: 134, cy: 123 },
        ],
      };
    case 'sleeveLength':
      return {
        path: 'M 142 84 L 154 128 L 157 170',
        markers: [
          { cx: 142, cy: 84 },
          { cx: 157, cy: 170 },
        ],
      };
    case 'upperHip':
      return {
        path: 'M 66 183 Q 100 190 134 183',
        markers: [
          { cx: 66, cy: 183 },
          { cx: 134, cy: 183 },
        ],
      };
    case 'fullHip':
      return {
        path: 'M 60 206 Q 100 215 140 206',
        markers: [
          { cx: 60, cy: 206 },
          { cx: 140, cy: 206 },
        ],
      };
    case 'hipDepth':
      return {
        path: 'M 149 158 L 149 206',
        markers: [
          { cx: 149, cy: 158 },
          { cx: 149, cy: 206 },
        ],
      };
    case 'crotchDepth':
      return {
        path: view === 'back' ? 'M 100 158 L 100 225' : 'M 100 158 L 100 226',
        markers: [
          { cx: 100, cy: 158 },
          { cx: 100, cy: 226 },
        ],
      };
    case 'thigh':
      return {
        path: 'M 62 238 Q 79 244 96 238',
        markers: [
          { cx: 62, cy: 238 },
          { cx: 96, cy: 238 },
        ],
      };
    case 'knee':
      return {
        path: 'M 66 280 Q 79 285 92 280',
        markers: [
          { cx: 66, cy: 280 },
          { cx: 92, cy: 280 },
        ],
      };
    case 'ankle':
      return {
        path: 'M 69 322 Q 79 326 89 322',
        markers: [
          { cx: 69, cy: 322 },
          { cx: 89, cy: 322 },
        ],
      };
    case 'outseam':
      return {
        path: 'M 149 158 L 154 206 L 146 322',
        markers: [
          { cx: 149, cy: 158 },
          { cx: 146, cy: 322 },
        ],
      };
    case 'skirtLength':
      return {
        path: 'M 100 158 L 100 282',
        markers: [
          { cx: 100, cy: 158 },
          { cx: 100, cy: 282 },
        ],
        labelTag: 'hem',
      };
  }
}

export function InteractiveBodyGuide({
  activeKey,
  defaultView,
  landmarkLabel,
  tipText,
  language,
}: InteractiveBodyGuideProps) {
  const [view, setView] = useState<BodyView>(defaultView);

  // Automatically switch Front/Back when moving to a step whose landmark is best seen from that side
  useEffect(() => {
    setView(defaultView);
  }, [activeKey, defaultView]);

  const overlay = getOverlayForKey(activeKey, view);
  const viewMatchesDefault = view === defaultView;

  return (
    <aside
      className="flex flex-col justify-between bg-[#1B1C1F] border border-[#454545] rounded-[2px] p-4 sm:p-5 lg:p-6 gap-3"
      aria-label={`${language === 'en' ? 'Interactive body guide' : 'แผนผังตำแหน่งวัดตัว'}: ${landmarkLabel}`}
    >
      {/* Top Bar: Title + Front/Back Switch */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] sm:text-xs font-mono uppercase tracking-wider text-[#A0A0A5]">
          {language === 'en' ? 'Body Guide' : 'แผนผังสรีระ'}
        </span>

        <div
          className="inline-flex border border-[#454545] rounded-[2px] bg-[#202124] overflow-hidden"
          role="group"
          aria-label={language === 'en' ? 'Toggle front or back view' : 'สลับมุมมองหน้าและหลัง'}
        >
          <button
            type="button"
            onClick={() => setView('front')}
            className={[
              'px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap',
              view === 'front'
                ? 'bg-[#C6FF00] text-[#202124] font-semibold'
                : 'text-[#A0A0A5] hover:text-[#F5F5F5]',
            ].join(' ')}
          >
            {language === 'en' ? 'Front' : 'ด้านหน้า'}
          </button>
          <button
            type="button"
            onClick={() => setView('back')}
            className={[
              'px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer border-l border-[#454545] whitespace-nowrap',
              view === 'back'
                ? 'bg-[#C6FF00] text-[#202124] font-semibold'
                : 'text-[#A0A0A5] hover:text-[#F5F5F5]',
            ].join(' ')}
          >
            {language === 'en' ? 'Back' : 'ด้านหลัง'}
          </button>
        </div>
      </div>

      {/* Compact SVG Anatomical Mannequin */}
      <div className="flex flex-col items-center justify-center py-1">
        <svg
          viewBox="0 0 200 344"
          className="w-full max-w-[148px] sm:max-w-[185px] lg:max-w-[220px] h-auto select-none"
          role="img"
          aria-label={`${landmarkLabel} (${view === 'front' ? 'Front' : 'Back'})`}
        >
          {/* Architectural center axis */}
          <line
            x1="100"
            y1="14"
            x2="100"
            y2="334"
            stroke="#2E3035"
            strokeWidth="1"
            strokeDasharray="4 4"
          />

          {/* Head */}
          <ellipse
            cx="100"
            cy="38"
            rx="16"
            ry="20"
            stroke="#64666D"
            strokeWidth="1.5"
            fill="#232428"
          />

          {/* Neck + Torso + Arms + Legs geometric editorial silhouette */}
          <path
            d="M 91 57 L 91 67 L 60 81 C 53 84 49 91 48 99 L 43 166 C 43 170 49 170 50 166 L 56 112 L 64 103 L 66 122 L 72 158 L 60 206 L 67 325 L 89 325 L 97 226 L 103 226 L 111 325 L 133 325 L 140 206 L 128 158 L 134 122 L 136 103 L 144 112 L 150 166 C 151 170 157 170 157 166 L 152 99 C 151 91 147 84 140 81 L 109 67 L 109 57"
            stroke="#777777"
            strokeWidth="1.5"
            fill="#232428"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* Subtle anatomical view cues */}
          {view === 'front' ? (
            <>
              {/* Collarbone lines */}
              <path
                d="M 88 73 Q 95 76 99 74 M 112 73 Q 105 76 101 74"
                stroke="#454545"
                strokeWidth="1"
                fill="none"
              />
              {/* Bust contour guides */}
              <path
                d="M 76 118 Q 86 124 94 119 M 124 118 Q 114 124 106 119"
                stroke="#3C3E44"
                strokeWidth="1"
                fill="none"
              />
            </>
          ) : (
            <>
              {/* C7 vertebra landmark */}
              <circle cx="100" cy="66" r="2.2" fill="#5E5F65" />
              {/* Center back spine line */}
              <line
                x1="100"
                y1="69"
                x2="100"
                y2="160"
                stroke="#3C3E44"
                strokeWidth="1"
                strokeDasharray="2 3"
              />
              {/* Shoulder blade arcs */}
              <path
                d="M 74 97 Q 82 114 91 116 M 126 97 Q 118 114 109 116"
                stroke="#454545"
                strokeWidth="1"
                fill="none"
              />
            </>
          )}

          {/* Inactive reference lines */}
          <line
            x1="67"
            y1="116"
            x2="133"
            y2="116"
            stroke="#3A3B40"
            strokeWidth="1"
            strokeDasharray="2 3"
          />
          <line
            x1="73"
            y1="158"
            x2="127"
            y2="158"
            stroke="#454545"
            strokeWidth="1"
            strokeDasharray="2 3"
          />
          <line
            x1="60"
            y1="206"
            x2="140"
            y2="206"
            stroke="#454545"
            strokeWidth="1"
            strokeDasharray="2 3"
          />

          {/* Optional skirt hem reference arc when measuring skirt length */}
          {overlay.labelTag === 'hem' && (
            <path
              d="M 60 282 Q 100 289 140 282"
              stroke="#C6FF00"
              strokeWidth="1.25"
              strokeDasharray="3 3"
              fill="none"
              opacity="0.7"
            />
          )}

          {/* Subtle hip guide line for side-seam vertical measurements */}
          {(activeKey === 'hipDepth' || activeKey === 'outseam') && (
            <>
              <line
                x1="127"
                y1="158"
                x2="154"
                y2="158"
                stroke="#C6FF00"
                strokeWidth="1"
                strokeDasharray="2 2"
                opacity="0.55"
              />
              {activeKey === 'hipDepth' && (
                <line
                  x1="140"
                  y1="206"
                  x2="154"
                  y2="206"
                  stroke="#C6FF00"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                  opacity="0.55"
                />
              )}
              {activeKey === 'outseam' && (
                <line
                  x1="133"
                  y1="322"
                  x2="151"
                  y2="322"
                  stroke="#C6FF00"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                  opacity="0.55"
                />
              )}
            </>
          )}

          {/* Active Neon Lime Measurement Line */}
          <path
            d={overlay.path}
            stroke="#C6FF00"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            strokeDasharray={overlay.dashed ? '4 3' : undefined}
            opacity={viewMatchesDefault ? 1 : 0.6}
          />

          {/* Pulse Markers */}
          {overlay.markers.map((m, idx) => (
            <g key={idx}>
              <circle
                cx={m.cx}
                cy={m.cy}
                r="7"
                fill="#C6FF00"
                opacity={viewMatchesDefault ? 0.22 : 0.12}
                className="animate-pulse"
              />
              <circle cx={m.cx} cy={m.cy} r="3.6" fill="#C6FF00" />
            </g>
          ))}
        </svg>

        {!viewMatchesDefault && (
          <button
            type="button"
            onClick={() => setView(defaultView)}
            className="mt-1 text-[11px] text-[#C6FF00] underline cursor-pointer"
          >
            {language === 'en'
              ? `Switch to recommended ${defaultView} view`
              : `สลับกลับมุมมอง${defaultView === 'back' ? 'ด้านหลัง' : 'ด้านหน้า'} (แนะนำ)`}
          </button>
        )}
      </div>

      {/* Footer: Active Landmark + Tip */}
      <div className="pt-3 border-t border-[#34353A] space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="text-[#A0A0A5]">
            {language === 'en' ? 'Active Landmark' : 'ตำแหน่งที่วัด'}
          </span>
          <span className="text-[#C6FF00] font-semibold truncate">{landmarkLabel}</span>
        </div>
        <p className="text-xs text-[#A0A0A5] leading-relaxed">{tipText}</p>
      </div>
    </aside>
  );
}
