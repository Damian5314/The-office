import { useEffect, useRef } from 'react'
import { User } from '../types'
import './UserAvatar.css'

interface Props {
  user: User
  stream?: MediaStream
  isMe?: boolean
  isMuted?: boolean
  isCamOff?: boolean
}

export default function UserAvatar({ user, stream, isMe, isMuted, isCamOff }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream
    }
  }, [stream])

  const showVideo = stream && !isCamOff

  return (
    <div className={`avatar-wrap ${isMe ? 'avatar-me' : ''}`}>
      <div
        className="avatar-circle"
        style={{ borderColor: user.color, boxShadow: `0 0 0 3px ${user.color}33` }}
      >
        {showVideo ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted={isMe}
            className="avatar-video"
          />
        ) : (
          <div
            className="avatar-initials"
            style={{ background: user.color }}
          >
            {user.initials}
          </div>
        )}
        {isMuted && <div className="avatar-muted">🔇</div>}
      </div>
      <span className="avatar-name">
        {isMe ? 'Jij' : user.name}
      </span>
    </div>
  )
}
