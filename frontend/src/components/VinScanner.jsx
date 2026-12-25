import { useEffect, useRef, useState } from 'react'
import { cleanVin } from './vin'

export default function VinScanner({ onScan }) {
  const video = useRef(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let controls
    let closed = false
    async function start() {
      const { BrowserMultiFormatReader } = await import('@zxing/browser')
      if (closed) return
      controls = await new BrowserMultiFormatReader().decodeFromConstraints(
        { video: { facingMode: 'environment', width: { ideal: 1920 } } }, video.current,
        (result) => {
          const vin = result && cleanVin(result.getText())
          if (vin && !closed) {
            closed = true
            onScan(vin)
          }
        })
      if (closed) controls.stop()
    }
    start().catch(() => setError('The camera could not be opened. Allow camera access, or type the VIN.'))
    return () => {
      closed = true
      controls?.stop()
    }
  }, [])

  return (
    <div>
      <video ref={video} muted playsInline style={{ width: '100%', maxHeight: '45vh', background: '#000' }} />
      <p role="status">{error || 'Point the camera at the VIN barcode on the driver’s door jamb.'}</p>
    </div>
  )
}
