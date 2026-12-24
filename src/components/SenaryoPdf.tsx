import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { olaySay } from '../data/sayac'
import { icerikHtml, sinifMufredati, type YaziliSinav } from '../data/content'

// Senaryoyu yazdırılabilir kâğıt olarak açar; tarayıcının "PDF olarak kaydet" seçeneğiyle indirilir.
// Biçim: kapak + MEB kazanımları → kazanım kodlu sorular → (çözümlü) cevap anahtarı → son sayfa.
// Sorulu: cevap boşluklu kâğıt. Çözümlü: boşluksuz sorular, cevaplar sondaki cevap anahtarında.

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
  const adlar = sinifMufredati(grade)?.kazanimlar ?? {}
  const kazanimlar: { kod: string; ad: string; soru: number; puan: number }[] = []
  for (const q of exam.sorular) {
    const k = kazanimlar.find(x => x.kod === q.kazanim)
    if (k) { k.soru += 1; k.puan += q.puan } else kazanimlar.push({ kod: q.kazanim, ad: adlar[q.kazanim] ?? '', soru: 1, puan: q.puan })
  }

  return (
    <>
      <div className="yindir">
        <button type="button" className="btn-secondary" onClick={() => { setMod('soru'); olaySay(`indirme/senaryo/${grade}/${exam.id}/soru`, `Senaryo PDF · ${grade}. sınıf ${exam.donem}-${exam.yazili} S${exam.senaryo}`) }}>PDF indir</button>
        <button type="button" className="btn-secondary" onClick={() => { setMod('cozumlu'); olaySay(`indirme/senaryo/${grade}/${exam.id}/cozumlu`, `Çözümlü senaryo PDF · ${grade}. sınıf ${exam.donem}-${exam.yazili} S${exam.senaryo}`) }}>Çözümlü PDF indir</button>
      </div>
      {mod && createPortal(
        <div className={`sp-kagit sp-g${grade}`} aria-hidden="true">
          <section className="sp-kapak">
            <div className="sp-kbant">
              <div className="sp-ksol">
                <div className="sp-ksinif">{grade}. SINIF</div>
                <div className="sp-kders">KİMYA</div>
                <div className="sp-kyazili">{exam.donem}. DÖNEM {exam.yazili}. YAZILI{mod === 'cozumlu' ? ' · ÇÖZÜMLÜ' : ''}</div>
                <div className="sp-kpill">Senaryo {exam.senaryo} · {exam.sorular.length} soru · {toplam} puan · {exam.sure} dakika</div>
              </div>
              <img src={`${import.meta.env.BASE_URL}shercan-logo.png`} alt="" />
            </div>
            <ul className="sp-tik">
              <li>MEB ortak yazılı senaryo dağılımına göre</li>
              <li>Kazanım ve puan dağılımı</li>
              <li>{mod === 'cozumlu' ? 'Cevap anahtarı son sayfalarda' : 'Cevap boşluklu, yazdırmaya hazır'}</li>
            </ul>
            <h2 className="sp-h2">MEB Kazanımları</h2>
            <p className="sp-acik">Bu yazılıda aşağıdaki öğrenme çıktılarından sorumlusun.</p>
            <table className="sp-kaz">
              <thead><tr><th>Kazanım</th><th>Soru</th><th>Öğrenme çıktısı</th><th>Puan</th></tr></thead>
              <tbody>
                {kazanimlar.map(k => (
                  <tr key={k.kod}><td><b>{k.kod}</b></td><td>{k.soru}</td><td>{k.ad}</td><td>{k.puan}</td></tr>
                ))}
              </tbody>
            </table>
            <div className="sp-ipucu"><b>İpucu:</b> Önce soruları kendin çöz, süre tut ({exam.sure} dk). {mod === 'cozumlu' ? 'Sonra sondaki cevap anahtarıyla puanını hesapla!' : 'Sonra Kimya Koçum\'daki çözümlü PDF ile puanını hesapla!'}</div>
            {mod === 'soru' && (
              <div className="sp-ogrenci">
                <span>Adı Soyadı: ……………………………………</span>
                <span>Sınıf / No: ……………</span>
                <span>Puan: ………</span>
              </div>
            )}
            <div className="sp-son">
              <p>Konu anlatımları, testler, çözüm videoları ve diğer senaryolar Kimya Koçum'da. Konu özeti föyleri için Instagram'dan <b>DM'e "FÖY {grade}"</b> yaz 📩</p>
              <div className="sp-alt">
                <a className="sp-qr" href="https://kimyakocum.com.tr/"><img src={`${import.meta.env.BASE_URL}qr/kimyakocum.svg`} alt="" /><span>Kimya Koçum<br />kimyakocum.com.tr</span></a>
                <a className="sp-qr" href="https://www.instagram.com/shercan_hoca/"><img src={`${import.meta.env.BASE_URL}qr/instagram.svg`} alt="" /><span>Instagram<br />@shercan_hoca</span></a>
                <a className="sp-qr" href="https://www.youtube.com/@shercan_hoca"><img src={`${import.meta.env.BASE_URL}qr/youtube.svg`} alt="" /><span>YouTube<br />@shercan_hoca</span></a>
              </div>
            </div>
          </section>
          <h2 className="sp-h2 sp-yeni">Yazılı Soruları</h2>
          {exam.sorular.map((soru, i) => (
            <section key={i} className="sp-soru">
              <div className="sp-sbas">
                <span className="sp-no">{i + 1}</span>
                <span className="sp-kod">{soru.kazanim}</span>
                <span className="sp-puan">{soru.puan} puan</span>
              </div>
              <Html className="sp-baglam" html={soru.baglam} />
              {soru.maddeler.map((m, j) => (
                <div key={j} className="sp-madde">
                  <div className="sp-mbas">
                    {m.h && <b>{m.h})</b>}
                    <Html html={m.s} />
                    {soru.maddeler.length > 1 && <span className="sp-puan">{m.p} p</span>}
                  </div>
                  {mod === 'soru' && <div className="sp-bosluk" />}
                </div>
              ))}
            </section>
          ))}
          {mod === 'cozumlu' && (
            <>
              <h2 className="sp-h2 sp-yeni">Cevap Anahtarı</h2>
              {exam.sorular.map((soru, i) => soru.maddeler.map((m, j) => (
                <section key={`${i}-${j}`} className="sp-cv">
                  <span className="sp-no">{i + 1}{m.h}</span>
                  <Html html={m.c} />
                </section>
              )))}
            </>
          )}
        </div>,
        document.body,
      )}
    </>
  )
}
