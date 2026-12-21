// Servidores públicos do BingeAPI (docs: https://bingeapi.com/docs/#servers).
// A ordem de dublagem prioriza os servidores multi-áudio conhecidos.
export interface BingeServer {
  id: number;
  name: string;
  multiAudio?: boolean;
}

export const BINGE_SERVERS: readonly BingeServer[] = [
  { id: 95, name: 'Regulus', multiAudio: true },
  { id: 96, name: 'Canopus', multiAudio: true },
  { id: 81, name: 'Aldebaran', multiAudio: true },
  { id: 80, name: 'Sirius' },
  { id: 85, name: 'Markab' },
  { id: 87, name: 'Yildun' },
  { id: 86, name: 'Vega' },
  { id: 84, name: 'Wezen' },
  { id: 93, name: 'Mira' },
  { id: 88, name: 'Nashira' },
  { id: 82, name: 'Fomalhaut' },
  { id: 94, name: 'Tarazed' },
  { id: 91, name: 'Ogma' },
  { id: 92, name: 'Botein' },
];

export const DUBBING_PRIORITY_IDS: readonly number[] = [
  95, 96, 81, 87, 80, 86, 84, 93, 92, 88, 82, 94, 85, 91,
];

export function bingeServerById(id: number): BingeServer | null {
  return BINGE_SERVERS.find((s) => s.id === id) || null;
}

export function bingeServerIdByName(value: string): number | null {
  const name = value.trim().toLowerCase();
  if (!name) return null;
  const found = BINGE_SERVERS.find((s) => {
    const own = s.name.toLowerCase();
    return name === own || name.startsWith(`${own} `) || name.startsWith(`${own}-`) || name.startsWith(`${own}(`);
  });
  return found ? found.id : null;
}

export function dubbingCandidateIds(preferredId?: number | null): number[] {
  const first = preferredId && bingeServerById(preferredId) ? [preferredId] : [];
  return Array.from(new Set([...first, ...DUBBING_PRIORITY_IDS]));
}
