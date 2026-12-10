import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { alleSeiten, istPublisherArtikel } from '../data/artikel-loader.js'
import PageLayout from '../components/PageLayout.jsx'
import { loadPagePhotos } from '../supabase.js'

const PROJECT_ID = 'reiseziel-uganda'

export default function StandalonePage({ photos, clusters, pageId: pageIdProp }) {
  // Explizite Routen liefern pageId als Prop. Die generische Artikel-Route
  // liefert stattdessen einen Slug aus der URL — derselbe Renderer, ein Weg mehr.
  const { artikelSlug } = useParams()
  const pageId = pageIdProp ?? artikelSlug
  const page = alleSeiten[pageId]
  const [pagePhotoIds, setPagePhotoIds] = useState(null)

  const publisherArtikel = istPublisherArtikel(pageId)

  useEffect(() => {
    // Publisher-Artikel bringen ihr Bild im Artikel-JSON mit: keine Abfrage.
    if (!pageId || publisherArtikel) return
    setPagePhotoIds(null)
    loadPagePhotos(pageId, PROJECT_ID).then(ids => setPagePhotoIds(ids || [])).catch(() => setPagePhotoIds([]))
  }, [pageId, publisherArtikel])

  if (!page) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h1 className="font-display text-4xl font-bold text-gray-900 mb-4">Seite nicht gefunden</h1>
          <a href="/" className="text-safari-600 hover:text-safari-700">Zurueck zur Startseite</a>
        </div>
      </div>
    )
  }

  // Publisher-Artikel: genau das Bild aus dem Artikel-JSON — oder keins. Kein Ersatzbild.
  if (publisherArtikel) {
    const bild = page.image?.url
      ? { id: page.image_id || page.image.url, thumbnail_url: page.image.url, alt: page.image.alt, credit: page.image.credit }
      : null
    return <PageLayout page={page} heroPhoto={bild} contentPhotos={[]} ohneStandardbild />
  }

  let contentPhotos
  if (pagePhotoIds && pagePhotoIds.length > 0) {
    const idSet = new Set(pagePhotoIds)
    const byId = {}
    photos.forEach(p => { if (idSet.has(p.id)) byId[p.id] = p })
    contentPhotos = pagePhotoIds.map(id => byId[id]).filter(p => p?.thumbnail_url)
  } else {
    // Nur die ausdruecklich zugeordnete Bildgruppe. Keine Landschafts-/Dorfleben-Reserve:
    // ein themenfremdes Bild ist schlechter als keins.
    contentPhotos = (page.photoFilter && clusters?.[page.photoFilter]) || []
  }

  const heroPhoto = contentPhotos[0] || null

  return <PageLayout page={page} heroPhoto={heroPhoto || null} contentPhotos={contentPhotos.slice(1, 30)} />
}
