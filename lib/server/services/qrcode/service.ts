import QRCode from 'qrcode'

export async function toDataUrl(value: string) {
  return QRCode.toDataURL(value, {
    margin: 1,
    width: 320,
  })
}
