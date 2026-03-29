import { useEffect, useRef, useState, useCallback } from 'react'
import { Socket } from 'socket.io-client'

const ICE_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
}

export function useWebRTC(socket: Socket | null, localStream: MediaStream | null) {
  const pcs = useRef<Map<string, RTCPeerConnection>>(new Map())
  const [remoteStreams, setRemoteStreams] = useState<Map<string, MediaStream>>(new Map())

  const removePeer = useCallback((peerId: string) => {
    const pc = pcs.current.get(peerId)
    if (pc) {
      pc.close()
      pcs.current.delete(peerId)
    }
    setRemoteStreams(prev => {
      const next = new Map(prev)
      next.delete(peerId)
      return next
    })
  }, [])

  const closeAll = useCallback(() => {
    pcs.current.forEach(pc => pc.close())
    pcs.current.clear()
    setRemoteStreams(new Map())
  }, [])

  const buildPC = useCallback((peerId: string): RTCPeerConnection => {
    // Close existing if any
    pcs.current.get(peerId)?.close()

    const pc = new RTCPeerConnection(ICE_CONFIG)

    if (localStream) {
      localStream.getTracks().forEach(track => pc.addTrack(track, localStream))
    }

    pc.ontrack = ({ streams }) => {
      if (streams[0]) {
        setRemoteStreams(prev => new Map(prev).set(peerId, streams[0]))
      }
    }

    pc.onicecandidate = ({ candidate }) => {
      if (candidate) {
        socket?.emit('rtc-ice', { to: peerId, candidate })
      }
    }

    pc.onconnectionstatechange = () => {
      if (['disconnected', 'failed', 'closed'].includes(pc.connectionState)) {
        removePeer(peerId)
      }
    }

    pcs.current.set(peerId, pc)
    return pc
  }, [socket, localStream, removePeer])

  // Called by the joining user to call someone already in the room
  const initiateCall = useCallback(async (peerId: string) => {
    const pc = buildPC(peerId)
    try {
      const offer = await pc.createOffer()
      await pc.setLocalDescription(offer)
      socket?.emit('rtc-offer', { to: peerId, offer })
    } catch (err) {
      console.error('initiateCall error', err)
    }
  }, [buildPC, socket])

  // Handle signaling events from the server
  useEffect(() => {
    if (!socket) return

    const handleOffer = async ({ from, offer }: { from: string; offer: RTCSessionDescriptionInit }) => {
      const pc = buildPC(from)
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(offer))
        const answer = await pc.createAnswer()
        await pc.setLocalDescription(answer)
        socket.emit('rtc-answer', { to: from, answer })
      } catch (err) {
        console.error('handleOffer error', err)
      }
    }

    const handleAnswer = async ({ from, answer }: { from: string; answer: RTCSessionDescriptionInit }) => {
      const pc = pcs.current.get(from)
      if (!pc) return
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(answer))
      } catch (err) {
        console.error('handleAnswer error', err)
      }
    }

    const handleIce = async ({ from, candidate }: { from: string; candidate: RTCIceCandidateInit }) => {
      const pc = pcs.current.get(from)
      if (!pc) return
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate))
      } catch (err) {
        console.error('handleIce error', err)
      }
    }

    socket.on('rtc-offer', handleOffer)
    socket.on('rtc-answer', handleAnswer)
    socket.on('rtc-ice', handleIce)

    return () => {
      socket.off('rtc-offer', handleOffer)
      socket.off('rtc-answer', handleAnswer)
      socket.off('rtc-ice', handleIce)
    }
  }, [socket, buildPC])

  return { remoteStreams, initiateCall, removePeer, closeAll }
}
