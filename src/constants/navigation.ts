import { LayoutGrid, Users, Ruler, Layers, ClipboardCheck, Settings } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Translations } from './i18n';

export interface NavItemConfig {
  path: string;
  labelKey: keyof Pick<
    Translations['nav'],
    'dashboard' | 'profiles' | 'measure' | 'patternPreview' | 'collaboration' | 'settings'
  >;
  shortLabelKey: keyof Pick<
    Translations['nav'],
    'shortDashboard' | 'shortProfiles' | 'shortMeasure' | 'shortPattern' | 'shortCollaboration' | 'shortSettings'
  >;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItemConfig[] = [
  {
    path: '/',
    labelKey: 'dashboard',
    shortLabelKey: 'shortDashboard',
    icon: LayoutGrid,
  },
  {
    path: '/profiles',
    labelKey: 'profiles',
    shortLabelKey: 'shortProfiles',
    icon: Users,
  },
  {
    path: '/measure',
    labelKey: 'measure',
    shortLabelKey: 'shortMeasure',
    icon: Ruler,
  },
  {
    path: '/pattern-preview',
    labelKey: 'patternPreview',
    shortLabelKey: 'shortPattern',
    icon: Layers,
  },
  {
    path: '/collaboration',
    labelKey: 'collaboration',
    shortLabelKey: 'shortCollaboration',
    icon: ClipboardCheck,
  },
  {
    path: '/settings',
    labelKey: 'settings',
    shortLabelKey: 'shortSettings',
    icon: Settings,
  },
];
