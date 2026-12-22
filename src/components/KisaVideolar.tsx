import { useEffect, useRef, useState } from 'react'
import { olaySay, videoKimligi } from '../data/sayac'
import Icon from './Icon'
import { useBackStep } from '../data/backNav'
import { icerikYolu, sureYazi, videoAdresi, type KisaVideo } from '../data/content'
import './kisa-video.css'

// Kısa videolar (Reels): liste kartları + tam ekran dikey oynatıcı.
// Oynatıcıda video bitince sıradaki başlar; yukarı/aşağı kaydırma, ok tuşları
// ve dokunma (durdur/devam) desteklenir.

export type KisaVideoOgesi = KisaVideo & { konu?: string }

export function KisaVideoListesi({ liste, kilitli = false, kilitNedeni }: { liste: KisaVideoOgesi[]; kilitli?: boolean; kilitNedeni?: string }) {
  const [acik, setAcik] = useState<number | null>(null)
  return (
    <>
      <ul className="kisa-liste">
        {liste.map((r, i) => (
          <li key={r.id}>
            <button
              type="button"
              className={kilitli ? 'kisa-kart is-locked' : 'kisa-kart'}
              disabled={kilitli}
              title={kilitli ? kilitNedeni : r.baslik}
              onClick={() => setAcik(i)}
            >
              <span className="kisa-kapak">
                {r.kapak
                  ? <img src={icerikYolu(r.kapak)} alt="" loading="lazy" />
                  : <video src={`${videoAdresi(r.video.src)}#t=1`} preload="metadata" muted playsInline controlsList="nodownload" />}
                <span className="kisa-ikon">{kilitli ? <Icon name="lock" size={18} /> : <Icon name="play" size={18} />}</span>
                {r.video.sure > 0 && <span className="kisa-sure">{sureYazi(r.video.sure)}</span>}
              </span>
              <span className="kisa-baslik">{r.baslik}</span>
            </button>
          </li>
        ))}
      </ul>
      {acik !== null && <KisaVideoOynatici liste={liste} baslangic={acik} onClose={() => setAcik(null)} />}
    </>
  )
}

export function KisaVideoOynatici({ liste, baslangic, onClose }: { liste: KisaVideoOgesi[]; baslangic: number; onClose: () => void }) {
  const [i, setI] = useState(baslangic)
  const [durdu, setDurdu] = useState(false)
  const ref = useRef<HTMLVideoElement>(null)
  const dokunma = useRef<number | null>(null)
  const r = liste[i]
  useBackStep(true, onClose)

  const git = (yon: number) => setI(n => Math.min(liste.length - 1, Math.max(0, n + yon)))

  useEffect(() => {
    const v = ref.current
    if (!v) return
    setDurdu(false)
    v.currentTime = 0
    v.play().catch(() => setDurdu(true))
  }, [i])

  useEffect(() => {
    const tus = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') git(1)
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') git(-1)
      else if (e.key === ' ') { e.preventDefault(); degistir() }
    }
    document.addEventListener('keydown', tus)
    const eski = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', tus); document.body.style.overflow = eski }
  })

  function degistir() {
    const v = ref.current
    if (!v) return
    if (v.paused) { v.play().catch(() => undefined); setDurdu(false) } else { v.pause(); setDurdu(true) }
  }

  if (!r) return null
  return (
    <div className="kisa-oynatici" role="dialog" aria-modal="true" aria-label={r.baslik}
      onTouchStart={e => { dokunma.current = e.touches[0].clientY }}
      onTouchEnd={e => {
        const bas = dokunma.current; dokunma.current = null
        if (bas === null) return
        const fark = e.changedTouches[0].clientY - bas
        if (Math.abs(fark) > 60) git(fark < 0 ? 1 : -1)
      }}
      onWheel={e => { if (Math.abs(e.deltaY) > 40) git(e.deltaY > 0 ? 1 : -1) }}
    >
      <div className="kisa-cerceve">
        <video
          key={r.id}
          ref={ref}
          src={videoAdresi(r.video.src)}
          playsInline
          autoPlay
          controlsList="nodownload"
          disablePictureInPicture
          onClick={degistir}
          onPlay={() => olaySay(`izlenme/kisa/${videoKimligi(r.video.src)}`, `Kısa video · ${r.baslik}`)}
          onEnded={() => { if (i < liste.length - 1) git(1); else setDurdu(true) }}
        />
        <img className="kisa-logo" src={`${import.meta.env.BASE_URL}shercan-logo.png`} alt="SHERCAN" />
        {durdu && <button type="button" className="kisa-devam" onClick={degistir} aria-label="Oynat"><Icon name="play" size={34} /></button>}
        <div className="kisa-alt">
          {r.konu && <small>{r.konu}</small>}
          <b>{r.baslik}</b>
          <span>{i + 1} / {liste.length}</span>
        </div>
      </div>
      <button type="button" className="kisa-kapat" onClick={onClose} aria-label="Kapat">✕</button>
      <div className="kisa-yon">
        <button type="button" onClick={() => git(-1)} disabled={i === 0} aria-label="Önceki">▲</button>
        <button type="button" onClick={() => git(1)} disabled={i === liste.length - 1} aria-label="Sonraki">▼</button>
      </div>
    </div>
  )
}
