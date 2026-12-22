import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { olaySay } from '../data/sayac'
import { icerikHtml, type YaziliSinav } from '../data/content'

// Senaryoyu yazdırılabilir kâğıt olarak açar; tarayıcının "PDF olarak kaydet" seçeneğiyle indirilir.
// Sorulu: cevap boşluklu kâğıt. Çözümlü: her maddenin altında cevap.

type Mod = 'soru' | 'cozumlu'
type Props = { grade: number; exam: YaziliSinav }

function Html({ html, className }: { html: string; className?: string }) {
  const h = icerikHtml(html).replace(/\n/g, '<br>')
  return <div className={className} dangerouslySetInnerHTML={{ __html: h }} />
}

export default function SenaryoPdf({ grade, exam }: Props) {
  const [mod, setMod] = useState<Mod | null>(null)

  useEffect(() => {
    if (!mod) return
    const eski = document.title
    document.title = `${grade}. Sınıf Kimya ${exam.donem}. Dönem ${exam.yazili}. Yazılı - Senaryo ${exam.senaryo}${mod === 'cozumlu' ? ' (Çözümlü)' : ''}`
    document.body.classList.add('yazdiriliyor')
    const bitir = () => {
      document.title = eski
      document.body.classList.remove('yazdiriliyor')
      setMod(null)
    }
    window.addEventListener('afterprint', bitir, { once: true })
    // QR görselleri yüklensin diye kısa bekleme.
    const t = window.setTimeout(() => window.print(), 350)
    return () => {
      window.clearTimeout(t)
      window.removeEventListener('afterprint', bitir)
    }
  }, [mod, grade, exam])

  const toplam = exam.sorular.reduce((s, q) => s + q.puan, 0)

  return (
    <>
      <div className="yindir">
        <button type="button" className="btn-secondary" onClick={() => { setMod('soru'); olaySay(`indirme/senaryo/${grade}/${exam.id}/soru`, `Senaryo PDF · ${grade}. sınıf ${exam.donem}-${exam.yazili} S${exam.senaryo}`) }}>PDF indir</button>
        <button type="button" className="btn-secondary" onClick={() => { setMod('cozumlu'); olaySay(`indirme/senaryo/${grade}/${exam.id}/cozumlu`, `Çözümlü senaryo PDF · ${grade}. sınıf ${exam.donem}-${exam.yazili} S${exam.senaryo}`) }}>Çözümlü PDF indir</button>
      </div>
      {mod && createPortal(
        <div className="sp-kagit" aria-hidden="true">
          <header className="sp-bas">
            <div className="sp-marka">
              <img src={`${import.meta.env.BASE_URL}shercan-logo.png`} alt="" />
              <span>Kimya Koçum</span>
            </div>
            <div className="sp-baslik">
              <b>{grade}. Sınıf Kimya · {exam.donem}. Dönem {exam.yazili}. Ortak Yazılı</b>
              <span>Senaryo {exam.senaryo} · {exam.sorular.length} soru · {toplam} puan · {exam.sure} dakika{mod === 'cozumlu' ? ' · ÇÖZÜMLÜ' : ''}</span>
            </div>
          </header>
          {mod === 'soru' && (
            <div className="sp-ogrenci">
              <span>Adı Soyadı: ……………………………………</span>
              <span>Sınıf / No: ……………</span>
              <span>Puan: ………</span>
            </div>
          )}
          {exam.sorular.map((soru, i) => (
            <section key={i} className="sp-soru">
              <div className="sp-sbas">
                <span className="sp-no">{i + 1}</span>
                <b>Soru {i + 1}</b>
                <span className="sp-puan">{soru.puan} puan</span>
              </div>
              <Html className="sp-baglam" html={soru.baglam} />
              {soru.maddeler.map((m, j) => (
                <div key={j} className="sp-madde">
                  <div className="sp-mbas">
                    {m.h && <b>{m.h})</b>}
                    <Html html={m.s} />
                    <span className="sp-puan">{m.p} p</span>
                  </div>
                  {mod === 'soru'
                    ? <div className="sp-bosluk" />
                    : <Html className="sp-cevap" html={m.c} />}
                </div>
              ))}
            </section>
          ))}
          <footer className="sp-alt">
            <div className="sp-qr"><img src={`${import.meta.env.BASE_URL}qr/kimyakocum.svg`} alt="" /><span>Kimya Koçum<br />kimyakocum.com.tr</span></div>
            <div className="sp-qr"><img src={`${import.meta.env.BASE_URL}qr/instagram.svg`} alt="" /><span>Instagram<br />@shercan_hoca</span></div>
            <div className="sp-qr"><img src={`${import.meta.env.BASE_URL}qr/youtube.svg`} alt="" /><span>YouTube<br />@shercan_hoca</span></div>
          </footer>
        </div>,
        document.body,
      )}
    </>
  )
}
