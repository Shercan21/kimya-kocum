import { Suspense, useEffect, useRef, useState } from 'react'
import Icon from './Icon'
import TestRunner from './TestRunner'
import ActivityRunner from './ActivityRunner'
import ListenBar from './ListenBar'
import { konuDeneyleri, konudaFoyVar } from '../data/deneyler'
import { SIMLER } from './sims'
import DeneyFoyuKart from './DeneyFoyuKart'
import DeneyKontrol from './DeneyKontrol'
import LabPaketiKart from './LabPaketiKart'
import VideoLesson from './VideoLesson'
import { KisaVideoListesi } from './KisaVideolar'
import './video.css'
import { acilisYazi, videoKilidi } from '../data/videoTakvim'
import {
  etkinlikler,
  konuAnlatimi,
  ayrintiliAnlatim,
  konuBul,
  konuId,
  sinifMufredati,
  type EtkinlikKitabi,
  type DeneyFoyu,
  type LabPaketi,
  deneyKayitlari,
  dersVideolari,
  type DersVideosu,
  konununKisaVideolari,
  sinavDonemiAcik,
  acikYazililar,
} from '../data/content'
import { getTopicProgress, setTopicProgress } from '../data/learningProgress'
import { basari, testSonuclari } from '../data/results'

type Props = {
  grade: number
  kod: string
  initialTab?: TopicTab
  initialTestLevel?: 'Kolay' | 'Orta' | 'Zor'
  initialShort?: boolean
  onBack: () => void
}

export type TopicTab = 'video' | 'kisa' | 'anlatim' | 'deney' | 'test' | 'etkinlik'
type Tab = TopicTab

type ActiveTest = { id: string; index: number; baslik: string }

const STATUS_LABEL = {
  not_started: 'Başlanmadı',
  studied: 'Çalışıldı',
  learned: 'Öğrenildi',
  permanent: 'Kalıcı öğrenildi',
} as const

function lastScore(grade: number, testId: string, seviye: string | null) {
  const results = testSonuclari(grade, testId, seviye)
  const last = results[results.length - 1]
  return last ? basari(last) : null
}

export default function TopicPage({ grade, kod, initialTab, initialTestLevel, initialShort, onBack }: Props) {
  const found = konuBul(grade, kod)
  const mufredat = sinifMufredati(grade)
  const [tab, setTab] = useState<Tab>(initialTab ?? 'anlatim')
  const [html, setHtml] = useState<string | null>(null)
  const [detail, setDetail] = useState<string | null>(null)
  const [detailError, setDetailError] = useState('')
  const [reading, setReading] = useState<'detail' | 'summary'>(initialShort ? 'summary' : 'detail')
  const [kit, setKit] = useState<EtkinlikKitabi | null>(null)
  const [error, setError] = useState('')
  const [activeTest, setActiveTest] = useState<ActiveTest | null>(() => { const k = found?.konu; if (!k?.test || !initialTestLevel) return null; const index = k.seviyeler.indexOf(initialTestLevel); return index < 0 ? null : {id: k.test, index, baslik: `${k.ad} · ${initialTestLevel}`}; })
  const [, refresh] = useState(0)
  const anlatimKutusu = useRef<HTMLDivElement>(null)
  const deneyler = konuDeneyleri(grade, kod)
  const foyVar = konudaFoyVar(grade, kod)
  const [foyler, setFoyler] = useState<DeneyFoyu[] | null>(null)
  const [lablar, setLablar] = useState<LabPaketi[]>([])
  const [video, setVideo] = useState<DersVideosu | null>(null)
  // Kısa videolar yalnız sınav döneminde (Yazılıya hazırlık açıkken) görünür.
  const [sinavAcik, setSinavAcik] = useState(false)
  // Yazılıya bağlanmış reeller yalnız o yazılı açıkken görünür.
  const [acikY, setAcikY] = useState<string[] | undefined>(undefined)
  const kisalar = found ? konununKisaVideolari(found.konu, acikY) : []
  const kilit = video ? videoKilidi(grade, kod) : null

  useEffect(() => {
    let active = true
    acikYazililar(grade).then(list => { if (active) setAcikY(list) })
    sinavDonemiAcik(grade).then(acik => {
      if (!active) return
      setSinavAcik(acik)
      if (!acik) setTab(t => (t === 'kisa' ? 'anlatim' : t))
    })
    return () => {
      active = false
    }
  }, [grade])

  useEffect(() => {
    let active = true
    dersVideolari(grade).then(list => {
      if (!active) return
      const v = list[kod] ?? null
      setVideo(v)
      if (!v) setTab(t => (t === 'video' ? 'anlatim' : t))
    })
    return () => {
      active = false
    }
  }, [grade, kod])

  useEffect(() => {
    let active = true
    deneyKayitlari(grade, kod)
      .then(list => {
        if (!active) return
        setFoyler(list.filter((x): x is DeneyFoyu => x?.tur !== 'lab'))
        setLablar(list.filter((x): x is LabPaketi => x?.tur === 'lab' && !!(x as LabPaketi).deney))
      })
      .catch(() => {
        if (!active) return
        setFoyler([])
        if (foyVar) setError('Deney föyleri yüklenemedi.')
      })
    return () => {
      active = false
    }
  }, [grade, kod, foyVar])

  useEffect(() => {
    let active = true
    if (tab === 'anlatim' && detail === null && !detailError) {
      ayrintiliAnlatim(grade, kod).then(text => active && setDetail(text)).catch(() => active && setDetailError('Bu konu için ayrıntılı anlatım yüklenemedi. Kısa özeti kullanabilir veya yeniden deneyebilirsin.'))
    }
    if (tab === 'anlatim' && found?.konu.anlatim && html === null) {
      konuAnlatimi(grade, kod)
        .then(text => active && setHtml(text))
        .catch(() => active && setError('Konu anlatımı yüklenemedi.'))
    }
    if (tab === 'etkinlik' && found?.konu.etkinlik && kit === null) {
      etkinlikler(grade, kod)
        .then(data => active && setKit(data))
        .catch(() => active && setError('Etkinlikler yüklenemedi.'))
    }
    return () => {
      active = false
    }
  }, [tab, grade, kod, found, html, kit, detail, detailError, foyVar, foyler])

  if (!found || !mufredat) {
    return (
      <section className="card">
        <p className="muted">Konu bulunamadı.</p>
        <button type="button" className="btn-secondary" onClick={onBack}>Derslerime dön</button>
      </section>
    )
  }

  const { konu, bolum, tema } = found
  const topicId = konuId(grade, kod)
  const status = getTopicProgress(grade, topicId)?.status ?? 'not_started'

  if (activeTest) {
    return (
      <TestRunner
        grade={grade}
        testId={activeTest.id}
        testIndex={activeTest.index}
        konuKod={kod}
        konuBaslik={konu.ad}
        baslik={activeTest.baslik}
        onClose={() => {
          setActiveTest(null)
          refresh(value => value + 1)
          window.scrollTo({ top: 0 })
        }}
      />
    )
  }

  return (
    <div className="stack">
      <section className="card topic-head">
        <button type="button" className="back-link" onClick={onBack}>‹ {bolum.ad}</button>
        <small>{grade}. sınıf · {tema.no}. tema {tema.ad} · {konu.kod}</small>
        <h2>{konu.ad}</h2>
        <span className={`status-chip status-${status}`}>{STATUS_LABEL[status]}</span>
        {konu.kazanimlar.length > 0 && (
          <ul className="kazanim-list">
            {konu.kazanimlar.map(code => (
              <li key={code}>
                <b>{code}</b> {mufredat.kazanimlar[code]}
              </li>
            ))}
          </ul>
        )}
        <div className="tabs" role="tablist">
          {([
            ['video', 'Video', !!video],
            ['kisa', `Kısa videolar (${kisalar.length})`, sinavAcik && kisalar.length > 0],
            ['anlatim', 'Anlatım', konu.anlatim],
            ['deney', 'Deneyler', deneyler.length > 0 || foyVar || lablar.length > 0],
            ['test', `Testler (${konu.seviyeler.length + konu.baglam.length})`, true],
            ['etkinlik', `Etkinlikler (${konu.etkinlik})`, konu.etkinlik > 0],
          ] as const).map(([id, label, enabled]) =>
            enabled ? (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                className={tab === id ? 'tab-btn is-active' : 'tab-btn'}
                onClick={() => { setTab(id); setError('') }}
              >
                {label}
              </button>
            ) : null
          )}
        </div>
      </section>

      {error && <p className="program-message">{error}</p>}

      {tab === 'video' && video && kilit && (
        <section className="card video-kilit">
          <h3 className="card-title"><Icon name="lock" /> Ders videosu {acilisYazi(kilit)} açılacak</h3>
          <p className="muted">Bu konunun videosu yıllık plana göre konunun işlendiği haftanın başında açılır. O zamana kadar yazılı anlatımla, deneylerle ve testlerle çalışabilirsin.</p>
          <div className="row-actions start">
            {konu.anlatim && <button type="button" className="btn-secondary" onClick={() => { setTab('anlatim'); window.scrollTo({ top: 0 }) }}>Yazılı anlatımı aç</button>}
            <button type="button" className="primary-button" onClick={() => { setTab('test'); window.scrollTo({ top: 0 }) }}>Testlere geç ›</button>
          </div>
        </section>
      )}

      {tab === 'video' && video && !kilit && (
        <section className="card">
          <VideoLesson
            key={video.src}
            video={video}
            onEnded={() => {
              if (status === 'not_started') {
                setTopicProgress(grade, topicId, konu.ad, 'studied')
                refresh(value => value + 1)
              }
            }}
          />
          <div className="row-actions start">
            {konu.anlatim && <button type="button" className="btn-secondary" onClick={() => { setTab('anlatim'); window.scrollTo({ top: 0 }) }}>Yazılı anlatımı aç</button>}
            <button type="button" className="primary-button" onClick={() => { setTab('test'); window.scrollTo({ top: 0 }) }}>Testlere geç ›</button>
          </div>
        </section>
      )}

      {tab === 'kisa' && sinavAcik && kisalar.length > 0 && (
        <section className="card">
          <h3 className="card-title"><Icon name="play" /> Kısa tekrar videoları</h3>
          <p className="muted small">Sınav dönemine özel kısa tekrar videoları. Birine dokun; bitince sıradaki başlar, kaydırarak geçebilirsin.</p>
          <KisaVideoListesi liste={kisalar} />
        </section>
      )}

      {tab === 'anlatim' && (
        <section className="card">
          <div className="reading-picker" role="group" aria-label="Anlatım türü">
            <button className={reading === 'detail' ? 'chip is-active' : 'chip'} aria-pressed={reading === 'detail'} onClick={() => setReading('detail')}>Ayrıntılı ve şekilli anlatım</button>
            <button className={reading === 'summary' ? 'chip is-active' : 'chip'} aria-pressed={reading === 'summary'} onClick={() => setReading('summary')}>Kısa özet</button>
          </div>
          {reading === 'detail' && detailError && <div role="alert"><p className="form-error">{detailError}</p><button className="btn-secondary" onClick={() => setDetailError('')}>Yeniden dene</button></div>}
          {(reading === 'detail' ? detail : html) === null ? (
            <p className="muted">Yükleniyor…</p>
          ) : (
            <>
              {video && (
                <button type="button" className="video-watch-btn" onClick={() => { setTab('video'); window.scrollTo({ top: 0 }) }}>
                  <Icon name="play" size={16} /> Ders videosunu izle
                </button>
              )}
              <ListenBar key={`${grade}-${kod}-${reading}`} target={anlatimKutusu} />
              <div ref={anlatimKutusu} className="konu" dangerouslySetInnerHTML={{ __html: (reading === 'detail' ? detail : html) ?? '' }} />
              <div className="row-actions start">
                {status === 'not_started' ? (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      setTopicProgress(grade, topicId, konu.ad, 'studied')
                      refresh(value => value + 1)
                    }}
                  >
                    <Icon name="check" size={16} /> Konuyu çalıştım
                  </button>
                ) : null}
                <button type="button" className="primary-button" onClick={() => { setTab('test'); window.scrollTo({ top: 0 }) }}>
                  Testlere geç ›
                </button>
              </div>
            </>
          )}
        </section>
      )}

      {tab === 'deney' && (
        <>
          {deneyler.map(d => {
            const Sim = SIMLER[d.tur]
            return Sim ? (
              <section key={d.baslik} className="card">
                <span className="badge">{d.tur === 'lab' ? 'Laboratuvar' : 'Sanal deney'}</span>
                <h3 className="card-title">🧪 {d.baslik}</h3>
                <Suspense fallback={<p className="muted">Deney yükleniyor…</p>}>
                  <Sim modlar={d.modlar} />
                </Suspense>
                <DeneyKontrol tur={d.tur} anahtar={`${grade}:${kod}:${d.tur}`} />
              </section>
            ) : null
          })}
          {lablar.map(lab => (
            <section key={lab.ad} className="card">
              <span className="badge">Laboratuvar</span>
              <h3 className="card-title">🧪 {lab.baslik}</h3>
              <LabPaketiKart deney={lab.deney} ad={lab.ad} />
              <DeneyKontrol tur="lab" anahtar={`${grade}:${kod}:lab:${lab.ad}`} />
            </section>
          ))}
          {foyVar && foyler === null && <section className="card"><p className="muted">Deney föyü yükleniyor…</p></section>}
          {foyler?.map((foy, i) => (
            <section key={foy.ad} className="card">
              <DeneyFoyuKart foy={foy} no={i + 1} />
            </section>
          ))}
        </>
      )}

      {tab === 'test' && (
        <section className="card">
          <h3 className="card-title">Kazanım testleri</h3>
          <ul className="test-list">
            {konu.seviyeler.map((seviye, index) => {
              const score = lastScore(grade, konu.test, seviye)
              return (
                <li key={`${konu.test}-${index}`}>
                  <span className={`level level-${(seviye ?? '').toLowerCase()}`}>{seviye}</span>
                  <span className="test-title">
                    {seviye} test
                    {score !== null && <small>Son sonuç: %{score}</small>}
                  </span>
                  <button
                    type="button"
                    className={score === null ? 'primary-button' : 'btn-secondary'}
                    onClick={() => setActiveTest({ id: konu.test, index, baslik: `${konu.ad} · ${seviye}` })}
                  >
                    {score === null ? 'Başla' : 'Tekrar çöz'}
                  </button>
                </li>
              )
            })}
          </ul>

          {konu.baglam.length > 0 && (
            <>
              <h3 className="card-title">Bağlam temelli testler</h3>
              <ul className="test-list">
                {konu.baglam.map(test => {
                  const score = lastScore(grade, test.id, null)
                  return (
                    <li key={test.id}>
                      <span className="level level-baglam">Bağlam</span>
                      <span className="test-title">
                        {test.baslik}
                        <small>
                          {test.kazanim} · {test.soru} soru
                          {score !== null && ` · Son sonuç: %${score}`}
                        </small>
                      </span>
                      <button
                        type="button"
                        className={score === null ? 'primary-button' : 'btn-secondary'}
                        onClick={() => setActiveTest({ id: test.id, index: 0, baslik: test.baslik })}
                      >
                        {score === null ? 'Başla' : 'Tekrar çöz'}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </>
          )}
          <p className="muted small">
            Bir testte %70 ve üzeri yaparsan konu "öğrenildi" olur. Bir hafta sonra
            yine başarılı olursan "kalıcı öğrenildi"ye geçer.
          </p>
        </section>
      )}

      {tab === 'etkinlik' && (
        kit === null ? (
          <section className="card"><p className="muted">Yükleniyor…</p></section>
        ) : (
          kit.etkinlikler.map(item => <ActivityRunner key={item.no} etkinlik={item} grade={grade} kod={kod} />)
        )
      )}
    </div>
  )
}
