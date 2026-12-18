import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import '@fontsource-variable/onest'
import './style.css'
import './motion.css'
import './chocolate.css'
import { Worktop } from './Worktop'
import { Word, Logo, Stamp, Markup, Icon } from './Brand'
import { mount } from './motion'
import { CookieButton, Conveyor } from './Controls'
import { key, count, change, restore, save, names } from './box'
import original from './assets/cookie.webp'
import green from './assets/pistachio.webp'
import dark from './assets/double.webp'
import table from './assets/table.webp'
import inside from './assets/filling.webp'

const photos = [original, green, dark]
const flavours = [
  {
    title: (
      <>
        Тёмный
        <br />
        шоколад
      </>
    ),
    copy: 'Тёмный шоколад крупными кусочками, сливочное масло и щепотка морской соли.',
    color: '#ffce8d',
  },
  {
    title: <>Фисташка</>,
    copy: 'Фисташковая паста в тесте, горсть орехов и кусочки белого шоколада.',
    color: '#c7d78e',
  },
  {
    title: (
      <>
        Солёная
        <br />
        карамель
      </>
    ),
    copy: 'Тягучая карамель в шоколадном тесте. Сверху — тонкие хлопья морской соли.',
    color: '#ff9567',
  },
]
const chapters = ['Главная', 'Что внутри', 'Вкусы']
function Roll({ children }) {
  return (
    <span className="roll">
      <span>{children}</span>
      <span aria-hidden="true">{children}</span>
    </span>
  )
}
function Header({ chapter, go, quantity, open, logo }) {
  const [menu, setMenu] = useState(false)
  useEffect(() => {
    setMenu(false)
  }, [chapter])
  const links = chapters.map((name, i) => (
    <button
      key={i}
      aria-current={chapter === i ? 'location' : undefined}
      onClick={() => {
        setMenu(false)
        go(i)
      }}
    >
      <Roll>{name}</Roll>
    </button>
  ))
  return (
    <header
      onKeyDown={(e) => {
        if (e.key === 'Escape') setMenu(false)
      }}
    >
      <button
        type="button"
        aria-label="CHUNK, к началу"
        className="logo"
        onClick={() => {
          setMenu(false)
          go(0)
        }}
      >
        <Logo />
        <span ref={logo}>
          <Word />
        </span>
      </button>
      <nav aria-label="Разделы" className="wideNav">
        {links}
      </nav>
      <button
        className="boxButton"
        onClick={() => {
          setMenu(false)
          open()
        }}
        aria-haspopup="dialog"
      >
        <Icon name="bag" size={19} />
        <span>Коробка</span>
        <span aria-live="polite" className="counter" key={quantity}>
          {quantity}
        </span>
      </button>
      <button
        className="hamburger"
        aria-expanded={menu}
        aria-label={menu ? 'Закрыть меню' : 'Меню'}
        onClick={() => setMenu(!menu)}
      >
        <Icon name={menu ? 'close' : 'menu'} size={26} />
      </button>
      {menu && (
        <div className="mobileNav" onClick={() => setMenu(false)}>
          <nav aria-label="Разделы">{links}</nav>
        </div>
      )}
    </header>
  )
}
function Drawer({ box, update, dialog, choose }) {
  const [saved, setSaved] = useState(false)
  useEffect(() => setSaved(false), [box])
  const n = count(box)
  function close() {
    const d = dialog.current
    if (d.classList.contains('closing')) return
    d.classList.add('closing')
    const end = () => {
      d.close()
      d.classList.remove('closing')
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) end()
    else setTimeout(end, 260)
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="drawer-title"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
      onClose={() => {
        document.body.classList.remove('locked')
        setSaved(false)
      }}
    >
      <div className="drawer">
        <div className="drawerTitle">
          <h2 id="drawer-title">Коробка</h2>
          <button className="round" aria-label="Закрыть коробку" onClick={close}>
            <Icon name="close" />
          </button>
        </div>
        {n > 0 ? (
          <>
            <div className="rows">
              {box.map(
                (qty, i) =>
                  qty > 0 && (
                    <div className="row" key={i}>
                      <img src={photos[i]} alt="" />
                      <div>
                        <h3>{names[i]}</h3>
                        <div className="stepper">
                          <button
                            aria-label={'Убрать одну порцию — ' + names[i]}
                            onClick={() => update(i, -1)}
                          >
                            <Icon name="minus" size={17} />
                          </button>
                          <b>{qty}</b>
                          <button
                            disabled={qty >= 99}
                            aria-label={'Добавить одну порцию — ' + names[i]}
                            onClick={() => update(i, 1)}
                          >
                            <Icon name="plus" size={17} />
                          </button>
                        </div>
                      </div>
                      <button
                        className="remove"
                        aria-label={'Удалить — ' + names[i]}
                        onClick={() => update(i, -qty)}
                      >
                        <Icon name="close" size={19} />
                      </button>
                    </div>
                  ),
              )}
            </div>
            <div className="total" aria-live="polite">
              <b>В коробке</b>
              <b>
                {n} шт. · {n * 120} г
              </b>
            </div>
            <CookieButton
              stationary
              onClick={() => {
                save(box)
                setSaved(true)
              }}
            >
              {saved ? 'Скачать ещё раз' : 'Скачать состав'}
            </CookieButton>
            <small>Концепт пекарни · Список вкусов в файле .txt</small>
          </>
        ) : (
          <div className="empty">
            <Logo />
            <h3>Здесь пока пусто</h3>
            <p>Выбери первый вкус для своей коробки.</p>
            <small>Концепт пекарни CHUNK</small>
          </div>
        )}
        {n ? (
          <button
            className="textBtn"
            onClick={() => {
              close()
              choose()
            }}
          >
            <span>Добавить ещё</span>
            <Icon name="arrow" />
          </button>
        ) : (
          <CookieButton
            stationary
            onClick={() => {
              close()
              choose()
            }}
          >
            Выбрать вкус
          </CookieButton>
        )}
      </div>
    </dialog>
  )
}
export default function App() {
  const [box, setBox] = useState(restore)
  const [flavor, setFlavor] = useState(0)
  const [target, setTarget] = useState(0)
  const [rolling, setRolling] = useState(false)
  const [chapter, setChapter] = useState(0)
  const [added, setAdded] = useState(false)
  const [zoomed, setZoomed] = useState(false)
  const refs = useRef({}),
    controller = useRef(),
    dialog = useRef(),
    logo = useRef(),
    timer = useRef()
  const bind = (name) => (el) => {
    refs.current[name] = el
  }
  const product = flavours[flavor]
  const step = (delta) => {
    setTarget((v) => (v + delta + photos.length) % photos.length)
  }
  useLayoutEffect(() => {
    if (rolling || target === flavor) return
    const change = () => {
      setRolling(true)
      setFlavor(target)
      setAdded(false)
    }
    const copy = refs.current.shop.querySelector('.shopText')
    if (chapter !== 2 || matchMedia('(prefers-reduced-motion: reduce)').matches || !copy.animate) {
      change()
      return
    }
    const exit = copy.animate(
      [
        { opacity: 1, transform: 'translateX(0)' },
        { opacity: 0, transform: 'translateX(18px)' },
      ],
      { duration: 145, easing: 'ease-in', fill: 'forwards' },
    )
    exit.onfinish = change
    return () => {
      exit.onfinish = null
      exit.cancel()
    }
  }, [target, flavor, rolling, chapter])
  const go = (i) => controller.current.go(i, true)
  const update = (i, n) => {
    setBox((v) => change(v, i, n))
  }
  function add() {
    update(flavor, 1)
    setAdded(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setAdded(false), 1450)
    controller.current.toss(photos[flavor])
  }
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(box))
    } catch {}
  }, [box])
  useLayoutEffect(() => {
    const animation = mount(refs.current, logo.current, setChapter, step, setZoomed)
    controller.current = animation
    return () => {
      animation.destroy()
      clearTimeout(timer.current)
    }
  }, [])
  useEffect(() => {
    const keys = (e) => {
      if (dialog.current.open || e.metaKey || e.altKey || e.ctrlKey || chapter !== 2) return
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        step(e.key === 'ArrowLeft' ? -1 : 1)
      }
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  }, [chapter])
  return (
    <>
      <main ref={bind('main')}>
        <div
          className={'stage chapter' + chapter}
          ref={bind('stage')}
          style={{ '--flavor': product.color }}
        >
          <img alt="" className="table" ref={bind('table')} src={table} fetchPriority="high" />
          <div className="shade" ref={bind('shade')} />
          <Worktop bind={bind} />
          <div
            className="flavorBand"
            ref={bind('band')}
            style={{ backgroundColor: flavours[(flavor + 2) % 3].color }}
          />
          <div
            className="flavorBand"
            ref={bind('middle')}
            style={{ backgroundColor: flavours[(flavor + 1) % 3].color }}
          />
          <div className="flavorBg" ref={bind('paper')}>
            <div className="flavorInk" />
            <div className="wrapperMark">
              <Word />
            </div>
          </div>
          <Header
            quantity={count(box)}
            chapter={chapter}
            go={go}
            open={() => {
              document.body.classList.add('locked')
              dialog.current.showModal()
            }}
            logo={logo}
          />
          <section
            ref={bind('hero')}
            className="hero"
            inert={chapter !== 0}
            aria-labelledby="title"
          >
            <h1 id="title" aria-label="CHUNK">
              <Word />
            </h1>
            <p>Печенье с хрустящим краем и мягкой шоколадной серединкой.</p>
            <CookieButton onClick={() => go(2)}>Выбрать вкус</CookieButton>
          </section>
          <div className="pastry" ref={bind('pastry')} aria-hidden="true">
            <div className="shadow" ref={bind('shadow')} />
            <div className="whole" ref={bind('whole')}>
              <img ref={bind('cookie')} fetchPriority="high" alt="" src={original} />
            </div>
            <Conveyor
              photos={photos}
              bind={bind}
              flavor={flavor}
              flavours={flavours}
              chapter={chapter}
              finish={setRolling}
            />
            <div className="detail" ref={bind('detail')}>
              <Stamp />
              <Markup />
            </div>
          </div>
          <button
            type="button"
            ref={bind('hit')}
            aria-label={
              chapter === 0
                ? 'Разломить печенье'
                : zoomed
                  ? 'Вернуться к разлому'
                  : 'Рассмотреть срез'
            }
            className="productHit"
            disabled={chapter === 2}
            onClick={() => (chapter === 0 ? go(1) : controller.current.zoom())}
          />
          <img className="texture" alt="" src={inside} ref={bind('inside')} fetchPriority="low" />
          <canvas className="render" ref={bind('canvas')} aria-hidden="true" />
          <section
            ref={bind('story')}
            className="story"
            inert={chapter !== 1 || zoomed}
            aria-label="Что внутри"
          >
            <h2>
              Хрустит
              <br />
              снаружи<span>.</span>
            </h2>
            <div className="storyText">
              <p>Внутри — тёплое тесто и целые озёра растопленного шоколада.</p>
            </div>
          </section>
          <section ref={bind('shop')} className="shop" inert={chapter !== 2} aria-label="Вкусы">
            <div className="shopText">
              <div className="flavourCopy" aria-live="polite" aria-atomic="true">
                {flavours.map((f, i) => (
                  <div key={i} aria-hidden={i !== flavor}>
                    <h2 className={'name name' + i}>{f.title}</h2>
                    <p>{f.copy}</p>
                  </div>
                ))}
              </div>
              <CookieButton disabled={box[flavor] >= 99} onClick={add} image={photos[flavor]}>
                {box[flavor] >= 99 ? 'Уже 99 штук' : added ? 'В коробке' : 'В коробку'}
              </CookieButton>
              <span className="weight">120 г / шт.</span>
            </div>
            <div className="selector">
              <button className="round prev" onClick={() => step(-1)} aria-label="Предыдущий вкус">
                <Icon name="arrow" />
              </button>
              <span>
                {'0' + (flavor + 1)}
                <span> / 03</span>
              </span>
              <button className="round" onClick={() => step(1)} aria-label="Следующий вкус">
                <Icon name="arrow" />
              </button>
            </div>
          </section>
          <footer>
            <div className="progress" aria-label={'Раздел ' + (chapter + 1) + ' из 3'}>
              0{chapter + 1}
              <span>
                <i ref={bind('progress')} />
              </span>
              03
            </div>
          </footer>
        </div>
      </main>
      <Drawer box={box} update={update} dialog={dialog} choose={() => go(2)} />
    </>
  )
}
