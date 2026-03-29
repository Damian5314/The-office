import { User, RoomDef } from '../types'
import UserAvatar from './UserAvatar'
import './RoomTile.css'

interface Props {
  room: RoomDef
  occupants: User[]
  isCurrentRoom: boolean
  myId: string | null
  remoteStreams: Map<string, MediaStream>
  localStream: MediaStream | null
  isMuted: boolean
  isCamOff: boolean
  onClick: () => void
}

// Furniture decorations per room
const FURNITURE: Record<string, { items: Array<{ icon: string; style: React.CSSProperties }> }> = {
  'open-office': {
    items: [
      { icon: '🖥️', style: { top: 28, left: 22 } },
      { icon: '🪑', style: { top: 68, left: 26 } },
      { icon: '🖥️', style: { top: 28, left: 120 } },
      { icon: '🪑', style: { top: 68, left: 124 } },
      { icon: '🖥️', style: { top: 28, left: 220 } },
      { icon: '🪑', style: { top: 68, left: 224 } },
      { icon: '🖥️', style: { top: 148, left: 22 } },
      { icon: '🪑', style: { top: 188, left: 26 } },
      { icon: '🖥️', style: { top: 148, left: 120 } },
      { icon: '🪑', style: { top: 188, left: 124 } },
      { icon: '🖥️', style: { top: 148, left: 220 } },
      { icon: '🪑', style: { top: 188, left: 224 } },
      { icon: '🌿', style: { top: 8, right: 10 } },
      { icon: '🌿', style: { bottom: 10, right: 10 } },
      { icon: '☕', style: { bottom: 14, left: 14 } },
    ],
  },
  'meeting-a': {
    items: [
      { icon: '🪑', style: { top: 30, left: '50%', transform: 'translateX(-50%)' } },
      { icon: '🪑', style: { top: 30, left: 35 } },
      { icon: '🪑', style: { top: 30, right: 35 } },
      { icon: '🪑', style: { bottom: 30, left: '50%', transform: 'translateX(-50%)' } },
      { icon: '🪑', style: { bottom: 30, left: 35 } },
      { icon: '🪑', style: { bottom: 30, right: 35 } },
      { icon: '📋', style: { top: '50%', left: '50%', transform: 'translate(-50%, -50%)' } },
      { icon: '🌿', style: { top: 10, right: 10 } },
      { icon: '🌿', style: { bottom: 10, left: 10 } },
    ],
  },
  'managers-office': {
    items: [
      { icon: '🖥️', style: { top: 28, left: '50%', transform: 'translateX(-50%)' } },
      { icon: '🪑', style: { top: 64, left: '50%', transform: 'translateX(-50%)' } },
      { icon: '📚', style: { top: 14, left: 14 } },
      { icon: '🪴', style: { top: 14, right: 14 } },
      { icon: '🪑', style: { bottom: 28, left: 34 } },
      { icon: '🪑', style: { bottom: 28, right: 34 } },
      { icon: '🏆', style: { bottom: 14, left: '50%', transform: 'translateX(-50%)' } },
    ],
  },
  'lounge': {
    items: [
      { icon: '🛋️', style: { top: 25, left: '50%', transform: 'translateX(-50%)' } },
      { icon: '☕', style: { top: 80, left: '50%', transform: 'translateX(-50%)' } },
      { icon: '🎮', style: { bottom: 20, left: 24 } },
      { icon: '📺', style: { bottom: 20, right: 20 } },
      { icon: '🪴', style: { top: 12, right: 12 } },
      { icon: '🌿', style: { top: 12, left: 12 } },
    ],
  },
  'lobby': {
    items: [
      { icon: '🌿', style: { top: 12, left: 16 } },
      { icon: '🌿', style: { top: 12, right: 16 } },
      { icon: '🪴', style: { bottom: 14, left: 24 } },
      { icon: '💺', style: { bottom: 14, right: 54 } },
      { icon: '💺', style: { bottom: 14, right: 14 } },
      { icon: '📬', style: { top: 40, left: '50%', transform: 'translateX(-50%)' } },
      { icon: '🏢', style: { top: 14, left: '50%', transform: 'translateX(-50%)' } },
    ],
  },
  'meeting-b': {
    items: [
      { icon: '🪑', style: { top: 24, left: '50%', transform: 'translateX(-50%)' } },
      { icon: '🪑', style: { top: 24, left: 28 } },
      { icon: '🪑', style: { top: 24, right: 28 } },
      { icon: '🪑', style: { bottom: 24, left: '50%', transform: 'translateX(-50%)' } },
      { icon: '🌿', style: { bottom: 12, right: 12 } },
      { icon: '📋', style: { top: '50%', left: '50%', transform: 'translate(-50%,-50%)' } },
    ],
  },
}

export default function RoomTile({
  room, occupants, isCurrentRoom, myId,
  remoteStreams, localStream, isMuted, isCamOff, onClick
}: Props) {
  const furniture = FURNITURE[room.id]?.items ?? []

  return (
    <div
      className={`room-tile room-${room.id} ${isCurrentRoom ? 'room-active' : ''}`}
      onClick={onClick}
      title={`${room.label} — ${room.description}`}
    >
      {/* Furniture layer */}
      <div className="room-furniture" aria-hidden>
        {furniture.map((f, i) => (
          <span key={i} className="furniture-item" style={f.style}>
            {f.icon}
          </span>
        ))}
      </div>

      {/* Room label */}
      <div className="room-label">
        <span className="room-name">{room.label}</span>
        {occupants.length > 0 && (
          <span className="room-count">{occupants.length}</span>
        )}
      </div>

      {/* Occupant avatars */}
      {occupants.length > 0 && (
        <div className="room-avatars">
          {occupants.map(user => {
            const isMe = user.id === myId
            const stream = isMe ? localStream ?? undefined : remoteStreams.get(user.id)
            return (
              <UserAvatar
                key={user.id}
                user={user}
                stream={stream}
                isMe={isMe}
                isMuted={isMe ? isMuted : false}
                isCamOff={isMe ? isCamOff : false}
              />
            )
          })}
        </div>
      )}

      {/* Enter hint */}
      {!isCurrentRoom && (
        <div className="room-enter-hint">
          {occupants.length > 0 ? 'Binnenlopen →' : 'Kamer betreden →'}
        </div>
      )}
      {isCurrentRoom && (
        <div className="room-active-badge">● Jij bent hier</div>
      )}
    </div>
  )
}
