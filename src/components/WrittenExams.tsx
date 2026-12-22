import ExamPractice from './ExamPractice'
import { olaySay } from '../data/sayac'
import { useEffect, useState } from 'react'
import Icon from './Icon'
import { KisaVideoListesi } from './KisaVideolar'
import YaziliCozumVideosu from './YaziliCozumVideosu'
import SenaryoPdf from './SenaryoPdf'
import {
  foyAdresi,
  kisaVideoGruplari,
  icerikHtml,
  yazililar,
  type YaziliDosyasi,
} from '../data/content'

// locked: Derslerim'deki kilitler (grade|kod); kilitli konunun kısa videoları da kilitli kalır.
type Props = { grades: number[]; locked?: Set<string> }

const KEY = 'kimya-kocum-yazili-secim'

function Html({ html, className }: { html: string; className?: string }) {
  // Bağlamdaki satır sonlarını koru, tabloları kaydırılabilir yap.
  const withBreaks = icerikHtml(html)
    .replace(/\n/g, '<br>')
    .replace(/<table/g, '<div class="table-wrap"><table')
    .replace(/<\/table>(<br>)?/g, '</table></div>')
  return <div className={className} dangerouslySetInnerHTML={{ __html: withBreaks }} />
}

function loadSelection(): Record<number, string> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<number, string>
  } catch {
    return {}
  }
}

export default function WrittenExams({ grades, locked }: Props) {
  const [grade, setGrade] = useState(grades[0])
  const [data, setData] = useState<Record<number, YaziliDosyasi | null>>({})
  const [selection, setSelection] = useState<Record<number, string>>(loadSelection)
  const [open, setOpen] = useState<Record<string, boolean>>({})

  useEffect(() => {
    let active = true
    if (grade !== undefined && !(grade in data)) {
      yazililar(grade)
        .then(file => active && setData(previous => ({ ...previous, [grade]: file })))
        .catch(() => active && setData(previous => ({ ...previous, [grade]: null })))
    }
    return () => {
      active = false
    }
  }, [grade, data])

  if (grade === undefined) return null

  const file = data[grade]
  const sinavlar = file?.sinavlar ?? []
  const secili = sinavlar.find(item => item.id === selection[grade]) ?? sinavlar[0]

  function select(id: string) {
    const next = { ...selection, [grade]: id }
    setSelection(next)
    setOpen({})
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      // seçim yalnızca bu oturumda kalır
    }
  }

  const allOpen = secili ? secili.sorular.every((_, i) => open[i]) : false
  // Kısa tekrar videoları: seçili senaryonun kazanımlarındaki konular (senaryo yoksa sınıfın tümü).
  const kisaGruplar = file && file.acik !== false
    ? kisaVideoGruplari(grade, secili ? yaziliKapsami(file.sinavlar, secili) : undefined, secili ? `${secili.donem}-${secili.yazili}` : undefined)
    : []

  return (
    <section className="card yazili">
      <h3 className="card-title"><Icon name="file" /> Yazılıya hazırlık</h3>
      <p className="muted small">
        Ortak yazılı sınav senaryolarına göre hazırlandı. Dönemi, yazılıyı ve
        senaryoyu seç; soruları çöz, sonra cevaplara bak.
      </p>

      {grades.length > 1 && (
        <div className="ysatir">
          <span>Sınıf</span>
          <div className="cipler">
            {grades.map(item => (
              <button
                key={item}
                type="button"
                className={item === grade ? 'chip is-active' : 'chip'}
                onClick={() => { setGrade(item); setOpen({}) }}
              >
                {item}. sınıf
              </button>
            ))}
          </div>
        </div>
      )}

      {file === undefined && <p className="muted">Yükleniyor…</p>}
      {file === null && <p className="muted">Bu sınıfın yazılı sınavları henüz eklenmedi.</p>}
      {file && file.acik === false && (
        <p className="muted">{file.kapaliMesaj || 'Yazılıya hazırlık sınav dönemlerinde açılır.'}</p>
      )}
      {file && file.acik !== false && !secili && !(file.foyler ?? []).length && (
        <p className="muted">Yazılı sınavları sınav zamanı yaklaşınca burada açılacak.</p>
      )}

      {file && (file.foyler ?? []).length > 0 && (
        <div className="yfoyler">
          <b>Sınava hazırlık föyleri</b>
          <ul>
            {(file.foyler ?? []).map(foy => (
              <li key={foy.id}>
                <span>
                  {foy.baslik}
                  {foy.aciklama && <small className="muted"> · {foy.aciklama}</small>}
                </span>
                <a className="btn-secondary" href={foyAdresi(foy)} target="_blank" rel="noopener" download={`${foy.baslik}.pdf`} onClick={() => olaySay(`indirme/foy/${grade}/${foy.id}`, `Föy PDF · ${foy.baslik}`)}>
                  PDF indir
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {file && file.acik !== false && !secili && kisaGruplar.length > 0 && <KisaTekrar grade={grade} gruplar={kisaGruplar} locked={locked} />}

      {file && secili && (
        <>
          <div className="ysecim">
            <div className="ysatir">
              <span>Dönem</span>
              <div className="cipler">
                {[1, 2].map(donem => {
                  const ilk = sinavlar.find(item => item.donem === donem)
                  return ilk ? (
                    <button
                      key={donem}
                      type="button"
                      className={donem === secili.donem ? 'chip is-active' : 'chip'}
                      onClick={() => select(ilk.id)}
                    >
                      {donem}. Dönem
                    </button>
                  ) : (
                    <span key={donem} className="chip pasif" title="Sınav zamanı açılacak">{donem}. Dönem</span>
                  )
                })}
              </div>
            </div>
            <div className="ysatir">
              <span>Yazılı</span>
              <div className="cipler">
                {[...new Set(file.tumu.filter(item => item.donem === secili.donem).map(item => item.yazili))].map(no => {
                  const ilk = sinavlar.find(item => item.donem === secili.donem && item.yazili === no)
                  return ilk ? (
                    <button
                      key={no}
                      type="button"
                      className={no === secili.yazili ? 'chip is-active' : 'chip'}
                      onClick={() => select(ilk.id)}
                    >
                      {no}. Yazılı
                    </button>
                  ) : (
                    <span key={no} className="chip pasif" title="Sınav zamanı açılacak">{no}. Yazılı · yakında</span>
                  )
                })}
              </div>
            </div>
            <div className="ysatir">
              <span>Senaryo</span>
              <div className="cipler">
                {sinavlar
                  .filter(item => item.donem === secili.donem && item.yazili === secili.yazili)
                  .map(item => (
                    <button
                      key={item.id}
                      type="button"
                      className={item.id === secili.id ? 'chip is-active' : 'chip'}
                      onClick={() => select(item.id)}
                    >
                      {item.senaryo}
                    </button>
                  ))}
              </div>
            </div>
          </div>

          <SenaryoPdf key={`pdf-${grade}-${secili.id}`} grade={grade} exam={secili} />

          {kisaGruplar.length > 0 && <KisaTekrar grade={grade} gruplar={kisaGruplar} locked={locked} />}

          <ExamPractice key={`${grade}-${secili.id}`} grade={grade} exam={secili} />
          <details><summary>Serbest çalışma · sorular ve cevap anahtarı</summary>
          <article className="ykagit">
            <header className="ykbas">
              <b>{grade}. Sınıf Kimya · {secili.donem}. Dönem {secili.yazili}. Ortak Yazılı</b>
              <span>
                {secili.tarih && `${secili.tarih} · `} Senaryo {secili.senaryo} · {secili.sorular.length} soru · 100 puan · {secili.sure} dakika
              </span>
            </header>

            {secili.sorular.map((soru, i) => (
              <section key={`${secili.id}-${i}`} className="ysoru">
                <div className="ysbas">
                  <span className="no">{i + 1}</span>
                  <b>Soru {i + 1}</b>
                  <span className="yk" title={file.kazanimlar[soru.kazanim] ?? ''}>{soru.kazanim}</span>
                  <span className="yp">{soru.puan} puan</span>
                </div>
                <Html className="ybaglam" html={soru.baglam} />
                {soru.maddeler.map(madde => (
                  <div key={madde.h || 'tek'} className={madde.h ? 'ymadde' : 'ymadde tek'}>
                    {madde.h && <b>{madde.h})</b>}
                    <Html html={madde.s} />
                    <span className="yp">{madde.p} p</span>
                    {open[i] && (
                      <div className="ycevap">
                        <b>Cevap:</b> <Html html={madde.c} />
                      </div>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  className="btn-secondary"
                  aria-expanded={!!open[i]}
                  onClick={() => setOpen(previous => ({ ...previous, [i]: !previous[i] }))}
                >
                  {open[i] ? 'Cevabı gizle' : 'Cevabı göster'}
                </button>
                <YaziliCozumVideosu grade={grade} baglam={soru.baglam} />
              </section>
            ))}

            <button
              type="button"
              className="primary-button yhepsi"
              onClick={() =>
                setOpen(allOpen ? {} : Object.fromEntries(secili.sorular.map((_, i) => [i, true])))
              }
            >
              {allOpen ? 'Bütün cevapları gizle' : 'Bütün cevapları göster'}
            </button>
          </article></details>
        </>
      )}
    </section>
  )
}

// Aynı dönem ve yazılının bütün senaryoları ortak kapsamı paylaşır: senaryo hangi kazanımı sormasa da o yazılının konularının videoları görünür.
function yaziliKapsami(sinavlar: { donem: number; yazili: number; sorular: { kazanim: string }[] }[], secili: { donem: number; yazili: number }) {
  return new Set(sinavlar.filter(s => s.donem === secili.donem && s.yazili === secili.yazili).flatMap(s => s.sorular.map(q => q.kazanim)))
}

function KisaTekrar({ grade, gruplar, locked }: { grade: number; gruplar: ReturnType<typeof kisaVideoGruplari>; locked?: Set<string> }) {
  return (
    <div className="kisa-tekrar">
      <b>Kısa tekrar videoları</b>
      <p className="muted small">Bu yazılının konularına göre seçilmiş kısa videolar. Kilitli konular, Derslerim'deki sırayla açılır.</p>
      {gruplar.map(g => {
        const kilitli = locked?.has(`${grade}|${g.kod}`) ?? false
        return (
          <div key={g.kod} className="kisa-grup">
            <b>{g.kod} · {g.ad}</b>
            <KisaVideoListesi liste={g.liste.map(r => ({ ...r, konu: `${g.kod} · ${g.ad}` }))} kilitli={kilitli} kilitNedeni="Önceki konuyu tamamlayınca açılır" />
          </div>
        )
      })}
    </div>
  )
}
