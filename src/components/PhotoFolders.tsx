import * as React from "react"
import GlassFolder, { type ArtPreset, type FolderFile } from "./ui/glass-folder-cards"

type Photo = { image: string; caption?: string; alt?: string }
type Props = { photos: Photo[] }

// One folder per brand (the photo caption); uncaptioned photos go in "Lifestyle".
// Art presets avoid "dusk" (plum) to keep violet out of the page.
const ART: ArtPreset[] = ["ember", "aurora", "verdant", "glacier"]

export default function PhotoFolders({ photos }: Props) {
  const groups = React.useMemo(() => {
    const map = new Map<string, Photo[]>()
    for (const p of photos) {
      const key = p.caption?.trim() || "Lifestyle"
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(p)
    }
    return [...map.entries()]
  }, [photos])

  const [width, setWidth] = React.useState(260)
  React.useEffect(() => {
    const fit = () => setWidth(window.innerWidth < 560 ? Math.min(300, window.innerWidth - 64) : 260)
    fit()
    window.addEventListener("resize", fit)
    return () => window.removeEventListener("resize", fit)
  }, [])

  // The page's own lightbox (site.js) opens the picture.
  const open = (file: FolderFile) => {
    if (file.image) window.dispatchEvent(new CustomEvent("lightbox:photo", { detail: { src: file.image, alt: file.name } }))
  }

  return (
    <div className="folders">
      {groups.map(([brand, list], i) => (
        <GlassFolder
          key={brand}
          label={brand}
          meta={`${list.length} ${list.length === 1 ? "photo" : "photos"}`}
          tone="dark"
          art={ART[i % ART.length]}
          seed={i * 7 + 3}
          image={list[0].image}
          action="none"
          width={width}
          appear
          appearDelay={(i % 4) * 120}
          files={list.map((p, n) => ({ name: p.alt || `${brand} ${n + 1}`, meta: `Photo ${n + 1} of ${list.length}`, image: p.image }))}
          onFileSelect={open}
        />
      ))}
    </div>
  )
}
