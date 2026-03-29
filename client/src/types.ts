export interface User {
  id: string;
  name: string;
  initials: string;
  room: string | null;
  color: string;
}

export interface RoomDef {
  id: string;
  label: string;
  description: string;
}

export const OFFICE_ROOMS: RoomDef[] = [
  { id: 'open-office',    label: 'Open Office',       description: 'Werkplek voor iedereen' },
  { id: 'meeting-a',      label: 'Vergaderzaal A',    description: 'Grote boardroom' },
  { id: 'managers-office',label: "Manager's Office",  description: 'Privé kantoor' },
  { id: 'lounge',         label: 'Lounge',            description: 'Ontspanningsruimte' },
  { id: 'lobby',          label: 'Lobby',             description: 'Ontvangstruimte' },
  { id: 'meeting-b',      label: 'Vergaderzaal B',    description: 'Kleine vergaderruimte' },
];
