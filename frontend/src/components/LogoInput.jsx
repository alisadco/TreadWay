import { tell } from './ask'

// shrinks or grows any picture to fit a 640x640 PNG
export default function LogoInput({ logo, onChange }) {
  async function pick(e) {
    const file = e.target.files[0]
    if (!file) return
    try {
      const image = await createImageBitmap(file)
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 640
      const scale = Math.min(640 / image.width, 640 / image.height)
      const w = image.width * scale
      const h = image.height * scale
      canvas.getContext('2d').drawImage(image, (640 - w) / 2, (640 - h) / 2, w, h)
      onChange(canvas.toDataURL('image/png'))
    } catch {
      tell('That file could not be read as a picture.')
    }
  }

  return (
    <>
      <label>Logo (640 × 640) <input type="file" accept="image/*" onChange={pick} /></label>
      {logo && <img className="logo" src={logo} alt="Shop logo" width="96" height="96" />}
    </>
  )
}
