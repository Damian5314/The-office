import { useEffect, useRef, useState, useCallback } from 'react'
import { io, Socket } from 'socket.io-client'
import { User } from '../types'

const SERVER_URL = 'http://localhost:3001'

export function useSocket(userName: string) {
  const socketRef = useRef<Socket | null>(null)
  const [socket, setSocket] = useState<Socket | null>(null)
  const [users, setUsers] = useState<Map<string, User>>(new Map())
  const [myId, setMyId] = useState<string | null>(null)

  useEffect(() => {
    const s = io(SERVER_URL, { transports: ['websocket', 'polling'] })
    socketRef.current = s
    setSocket(s)

    s.on('connect', () => {
      setMyId(s.id!)
      s.emit('join', { name: userName })
    })

    s.on('init', ({ users: list }: { users: User[] }) => {
      setUsers(new Map(list.map(u => [u.id, u])))
    })

    s.on('user-joined', (user: User) => {
      setUsers(prev => new Map(prev).set(user.id, user))
    })

    s.on('user-updated', ({ id, room }: { id: string; room: string | null }) => {
      setUsers(prev => {
        const next = new Map(prev)
        const u = next.get(id)
        if (u) next.set(id, { ...u, room })
        return next
      })
    })

    s.on('user-disconnected', ({ id }: { id: string }) => {
      setUsers(prev => {
        const next = new Map(prev)
        next.delete(id)
        return next
      })
    })

    return () => { s.disconnect() }
  }, [userName])

  const joinRoom = useCallback((roomId: string | null) => {
    socketRef.current?.emit('join-room', { roomId })
  }, [])

  return { socket, users, myId, joinRoom }
}
