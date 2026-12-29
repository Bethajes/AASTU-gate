const PATH =
  'M0 0h7v1h-7zM8 0h1v1h-1zM11 0h2v1h-2zM14 0h7v1h-7zM0 1h1v1h-1zM6 1h1v1h-1zM10 1h1v1h-1zM14 1h1v1h-1zM20 1h1v1h-1zM0 2h1v1h-1zM2 2h3v1h-3zM6 2h1v1h-1zM8 2h1v1h-1zM11 2h1v1h-1zM14 2h1v1h-1zM16 2h3v1h-3zM20 2h1v1h-1zM0 3h1v1h-1zM2 3h3v1h-3zM6 3h1v1h-1zM10 3h2v1h-2zM14 3h1v1h-1zM16 3h3v1h-3zM20 3h1v1h-1zM0 4h1v1h-1zM2 4h3v1h-3zM6 4h1v1h-1zM11 4h2v1h-2zM14 4h1v1h-1zM16 4h3v1h-3zM20 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM8 5h1v1h-1zM11 5h2v1h-2zM14 5h1v1h-1zM20 5h1v1h-1zM0 6h7v1h-7zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h7v1h-7zM9 7h1v1h-1zM12 7h1v1h-1zM0 8h1v1h-1zM2 8h1v1h-1zM6 8h2v1h-2zM9 8h2v1h-2zM15 8h1v1h-1zM18 8h1v1h-1zM20 8h1v1h-1zM0 9h1v1h-1zM7 9h1v1h-1zM10 9h2v1h-2zM14 9h1v1h-1zM16 9h1v1h-1zM18 9h1v1h-1zM1 10h1v1h-1zM3 10h2v1h-2zM6 10h1v1h-1zM9 10h1v1h-1zM11 10h2v1h-2zM14 10h1v1h-1zM17 10h1v1h-1zM0 11h2v1h-2zM8 11h2v1h-2zM11 11h1v1h-1zM13 11h4v1h-4zM0 12h1v1h-1zM2 12h3v1h-3zM6 12h2v1h-2zM9 12h1v1h-1zM11 12h4v1h-4zM16 12h1v1h-1zM18 12h1v1h-1zM8 13h2v1h-2zM13 13h1v1h-1zM16 13h1v1h-1zM19 13h1v1h-1zM0 14h7v1h-7zM8 14h1v1h-1zM10 14h1v1h-1zM15 14h2v1h-2zM19 14h1v1h-1zM0 15h1v1h-1zM6 15h1v1h-1zM10 15h1v1h-1zM12 15h2v1h-2zM15 15h1v1h-1zM17 15h1v1h-1zM19 15h2v1h-2zM0 16h1v1h-1zM2 16h3v1h-3zM6 16h1v1h-1zM16 16h1v1h-1zM18 16h1v1h-1zM20 16h1v1h-1zM0 17h1v1h-1zM2 17h3v1h-3zM6 17h1v1h-1zM9 17h2v1h-2zM14 17h2v1h-2zM18 17h1v1h-1zM0 18h1v1h-1zM2 18h3v1h-3zM6 18h1v1h-1zM8 18h1v1h-1zM11 18h2v1h-2zM14 18h1v1h-1zM19 18h2v1h-2zM0 19h1v1h-1zM6 19h1v1h-1zM10 19h1v1h-1zM13 19h2v1h-2zM16 19h3v1h-3zM20 19h1v1h-1zM0 20h7v1h-7zM8 20h1v1h-1zM10 20h5v1h-5zM16 20h1v1h-1zM18 20h3v1h-3z'

/** Decorative QR code for the sample gate pass on the home page. */
export default function SampleQr({ className }) {
  return (
    <svg viewBox="-1 -1 23 23" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="-1" y="-1" width="23" height="23" fill="#fff" />
      <path d={PATH} fill="currentColor" />
    </svg>
  )
}
