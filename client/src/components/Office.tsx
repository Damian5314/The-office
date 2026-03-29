import { useEffect, useState, useCallback } from 'react'
import { useSocket } from '../hooks/useSocket'
import { useWebRTC } from '../hooks/useWebRTC'
import { OFFICE_ROOMS, User } from '../types'
import RoomTile from './RoomTile'
import './Office.css'

interface Props {
  userName: string
}

export default function Office({ userName }: Props) {
  const { socket, users, myId, joinRoom } = useSocket(userName)

  const [localStream, setLocalStream] = useState<MediaStream | null>(null)
  const [isMuted, setIsMuted] = useState(false)
  const [isCamOff, setIsCamOff] = useState(false)
  const [currentRoom, setCurrentRoom] = useState<string | null>(null)
  const [mediaError, setMediaError] = useState<string | null>(null)

  const { remoteStreams, initiateCall, removePeer, closeAll } = useWebRTC(socket, localStream)

  // ── Acquire local media ────────────────────────────────────
  useEffect(() => {
    navigator.mediaDevices
      .getUserMedia({ video: true, audio: true })
      .then(stream => setLocalStream(stream))
      .catch(() => {
        navigator.mediaDevices
          .getUserMedia({ video: false, audio: true })
          .then(stream => {
            setLocalStream(stream)
            setIsCamOff(true)
          })
          .catch(() => {
            setMediaError('Geen toegang tot webcam/microfoon. Je kunt nog steeds rondlopen.')
          })
      })

    return () => {
      setLocalStream(prev => {
        prev?.getTracks().forEach(t => t.stop())
        return null
      })
    }
  }, [])

  // ── Listen to room events from server ─────────────────────
  useEffect(() => {
    if (!socket) return

    const onRoomJoined = ({ peers }: { roomId: string | null; peers: User[] }) => {
      peers.forEach(peer => initiateCall(peer.id))
    }

    const onPeerLeft = ({ peerId }: { peerId: string }) => {
      removePeer(peerId)
    }

    socket.on('room-joined', onRoomJoined)
    socket.on('peer-left', onPeerLeft)

    return () => {
      socket.off('room-joined', onRoomJoined)
      socket.off('peer-left', onPeerLeft)
    }
  }, [socket, initiateCall, removePeer])

  // ── Room click ─────────────────────────────────────────────
  const handleRoomClick = useCallback((roomId: string) => {
    if (currentRoom === roomId) {
      // Leave room
      closeAll()
      joinRoom(null)
      setCurrentRoom(null)
    } else {
      closeAll()
      joinRoom(roomId)
      setCurrentRoom(roomId)
    }
  }, [currentRoom, closeAll, joinRoom])

  // ── Mic toggle ─────────────────────────────────────────────
  const toggleMic = () => {
    if (!localStream) return
    const enabled = !isMuted
    localStream.getAudioTracks().forEach(t => { t.enabled = enabled })
    setIsMuted(!enabled)
  }

  // ── Camera toggle ──────────────────────────────────────────
  const toggleCam = () => {
    if (!localStream) return
    const enabled = !isCamOff
    localStream.getVideoTracks().forEach(t => { t.enabled = enabled })
    setIsCamOff(!enabled)
  }

  // ── Helpers ────────────────────────────────────────────────
  const me = myId ? users.get(myId) ?? null : null

  const occupantsOf = (roomId: string): User[] =>
    [...users.values()].filter(u => u.room === roomId)

  const onlineCount = [...users.values()].length

  return (
    <div className="office-shell">
      {/* ── Header ── */}
      <header className="office-header">
        <div className="header-left">
          <span className="header-logo">🏢</span>
          <span className="header-title">The Virtual Office</span>
        </div>
        <div className="header-center">
          {currentRoom
            ? <span className="header-room">
                📍 {OFFICE_ROOMS.find(r => r.id === currentRoom)?.label}
              </span>
            : <span className="header-idle">Wandel door het kantoor...</span>
          }
        </div>
        <div className="header-right">
          <span className="online-dot" />
          <span className="online-count">{onlineCount} online</span>
          {me && (
            <span className="header-me" style={{ borderColor: me.color }}>
              {me.name}
            </span>
          )}
        </div>
      </header>

      {/* ── Media error banner ── */}
      {mediaError && (
        <div className="media-error">{mediaError}</div>
      )}

      {/* ── Office floor plan ── */}
      <main className="office-main">
        <div className="office-map">
          {/* ── Corridor label ── */}
          <div className="corridor-label top-row">Verdieping 1</div>
          <div className="corridor-label bottom-row">Verdieping 0</div>

          {/* ── Conference table inside Meeting A (CSS-only decoration) ── */}
          <div className="conf-table" />

          {OFFICE_ROOMS.map(room => (
            <RoomTile
              key={room.id}
              room={room}
              occupants={occupantsOf(room.id)}
              isCurrentRoom={currentRoom === room.id}
              myId={myId}
              remoteStreams={remoteStreams}
              localStream={localStream}
              isMuted={isMuted}
              isCamOff={isCamOff}
              onClick={() => handleRoomClick(room.id)}
            />
          ))}
        </div>
      </main>

      {/* ── Controls bar ── */}
      <footer className="controls-bar">
        <button
          className={`ctrl-btn ${isMuted ? 'ctrl-off' : ''}`}
          onClick={toggleMic}
          title={isMuted ? 'Microfoon aan' : 'Microfoon uit'}
        >
          {isMuted ? '🔇' : '🎤'}
          <span>{isMuted ? 'Microfoon uit' : 'Microfoon aan'}</span>
        </button>

        <button
          className={`ctrl-btn ${isCamOff ? 'ctrl-off' : ''}`}
          onClick={toggleCam}
          title={isCamOff ? 'Camera aan' : 'Camera uit'}
        >
          {isCamOff ? '📷' : '📹'}
          <span>{isCamOff ? 'Camera uit' : 'Camera aan'}</span>
        </button>

        {currentRoom && (
          <button
            className="ctrl-btn ctrl-leave"
            onClick={() => handleRoomClick(currentRoom)}
            title="Verlaat kamer"
          >
            🚪 <span>Verlaat kamer</span>
          </button>
        )}

        <div className="ctrl-spacer" />

        <div className="ctrl-hint">
          {currentRoom
            ? `Je bent in: ${OFFICE_ROOMS.find(r => r.id === currentRoom)?.label} · ${occupantsOf(currentRoom).length} persoon/personen`
            : 'Klik op een kamer om binnen te lopen'
          }
        </div>
      </footer>
    </div>
  )
}
