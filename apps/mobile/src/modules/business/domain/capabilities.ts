export type BusinessType = 'Alimentos' | 'Comercio' | 'Servicios' | 'Artesanias' | 'Otro';
export type Network = 'TikTok' | 'Facebook';
export type Capability = 'sales' | 'expenses' | 'reports' | 'assistant' | 'alerts' | 'inventory' | 'perishables' | 'production' | 'appointments' | 'positioning';
export interface BusinessProfile {
  businessType: BusinessType;
  name: string;
  offering: string;
  inventory: boolean;
  perishables: boolean;
  production: boolean;
  appointments: boolean;
  goal: string;
  networks: Network[];
  tiktok: string;
  facebook: string;
}
export function chooseCapabilities(profile: BusinessProfile): Capability[] {
  const capabilities = new Set<Capability>(['sales', 'expenses', 'reports', 'assistant', 'alerts']);
  if (profile.inventory || profile.perishables || profile.production) capabilities.add('inventory');
  if (profile.perishables) capabilities.add('perishables');
  if (profile.production) capabilities.add('production');
  if (profile.appointments) capabilities.add('appointments');
  if (profile.networks.length) capabilities.add('positioning');
  return [...capabilities];
}
