import { startTransition, useEffect, useEffectEvent, useRef, useState } from 'react'
import './App.css'
import type { GameSnapshot } from './game/createUmbralBloomGame'

const INITIAL_SNAPSHOT: GameSnapshot = {
  health: 5,
  maxHealth: 5,
  soul: 24,
  maxSoul: 99,
  enemyHealth: 12,
  enemyMaxHealth: 12,
  charmRecovered: false,
  gateOpen: false,
  objective: 'Atravesse o Santuario Partilhado e derrote o Guardiao de Raiz.',
  tip: 'Aproxime-se do santuario para curar. O Talismã da Mariposa esta selado apos a grade.',
  location: 'Entrada do Santuario',
}

function App() {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const [snapshot, setSnapshot] = useState<GameSnapshot>(INITIAL_SNAPSHOT)

  const syncSnapshot = useEffectEvent((nextSnapshot: GameSnapshot) => {
    startTransition(() => {
      setSnapshot(nextSnapshot)
    })
  })

  useEffect(() => {
    if (!hostRef.current) {
      return
    }

    let disposed = false
    let instance: { destroy: () => void } | null = null

    void import('./game/createUmbralBloomGame').then(({ createUmbralBloomGame }) => {
      if (disposed || !hostRef.current) {
        return
      }

      instance = createUmbralBloomGame({
        parent: hostRef.current,
        onSnapshot: syncSnapshot,
      })
    })

    return () => {
      disposed = true
      instance?.destroy()
    }
  }, [syncSnapshot])

  const storyBeats = [
    'Abra caminho pelo Santuario Partilhado, um trecho compacto com foco em salto, dash e leitura de terreno.',
    'Derrube o Guardiao de Raiz para romper a grade de vazio e recuperar o Talismã da Mariposa.',
    'Volte ao santuario e canalize o talismã para encerrar a demo com um rito silencioso.',
  ]

  const controls = [
    'Mover: A / D ou setas',
    'Pular: Espaço, W ou seta para cima',
    'Ataque: J',
    'Dash: Shift',
    'Interagir e curar no santuario: E',
  ]

  const systems = [
    'Plataforma com coyote-free feel via dash rapido e salto duplo liberado por progressao.',
    'Combate de curto alcance com ganho de alma ao conectar ataques.',
    'Checkpoint diegetico via santuario, com cura consumindo recurso.',
  ]

  return (
    <div className="app-shell">
      <div className="orb orb-left" aria-hidden="true"></div>
      <div className="orb orb-right" aria-hidden="true"></div>

      <header className="hero-panel">
        <div>
          <p className="eyebrow">React + TypeScript + Phaser</p>
          <h1>Umbral Bloom</h1>
          <p className="hero-copy">
            Um vertical slice original, inspirado na cadencia de exploracao,
            combate e melancolia de um metroidvania moderno, mas sem copiar
            personagens, arte ou mundo de Hollow Knight.
          </p>
        </div>

        <div className="hero-card">
          <span className="hero-card-label">Objetivo atual</span>
          <strong>{snapshot.objective}</strong>
          <p>{snapshot.tip}</p>
        </div>
      </header>

      <main className="content-grid">
        <section className="info-panel glass-panel">
          <h2>Direcao</h2>
          <ul className="copy-list">
            {storyBeats.map((beat) => (
              <li key={beat}>{beat}</li>
            ))}
          </ul>

          <h2>Sistemas</h2>
          <ul className="copy-list compact">
            {systems.map((system) => (
              <li key={system}>{system}</li>
            ))}
          </ul>
        </section>

        <section className="game-panel glass-panel">
          <div className="panel-heading">
            <div>
              <p className="section-kicker">Arena jogavel</p>
              <h2>Santuario Partilhado</h2>
            </div>
            <span className="location-chip">{snapshot.location}</span>
          </div>

          <div className="game-frame">
            <div ref={hostRef} className="game-host"></div>
            <div className="frame-vignette" aria-hidden="true"></div>
          </div>

          <div className="controls-grid">
            {controls.map((control) => (
              <div className="control-pill" key={control}>
                {control}
              </div>
            ))}
          </div>
        </section>

        <aside className="status-panel glass-panel">
          <div className="panel-heading solo">
            <div>
              <p className="section-kicker">Estado</p>
              <h2>Telemetria da corrida</h2>
            </div>
          </div>

          <section className="meter-block">
            <div className="meter-label-row">
              <span>Integridade</span>
              <strong>
                {snapshot.health}/{snapshot.maxHealth}
              </strong>
            </div>
            <div className="meter-track warm">
              <div
                className="meter-fill"
                style={{ width: `${(snapshot.health / snapshot.maxHealth) * 100}%` }}
              ></div>
            </div>
          </section>

          <section className="meter-block">
            <div className="meter-label-row">
              <span>Alma</span>
              <strong>
                {snapshot.soul}/{snapshot.maxSoul}
              </strong>
            </div>
            <div className="meter-track cool">
              <div
                className="meter-fill"
                style={{ width: `${(snapshot.soul / snapshot.maxSoul) * 100}%` }}
              ></div>
            </div>
          </section>

          <section className="meter-block">
            <div className="meter-label-row">
              <span>Guardiao</span>
              <strong>
                {snapshot.enemyHealth}/{snapshot.enemyMaxHealth}
              </strong>
            </div>
            <div className="meter-track danger">
              <div
                className="meter-fill"
                style={{
                  width: `${(snapshot.enemyHealth / snapshot.enemyMaxHealth) * 100}%`,
                }}
              ></div>
            </div>
          </section>

          <div className="status-cards">
            <article>
              <span>Talismã</span>
              <strong>
                {snapshot.charmRecovered ? 'Recuperado' : 'Ainda perdido'}
              </strong>
            </article>
            <article>
              <span>Grade de vazio</span>
              <strong>{snapshot.gateOpen ? 'Aberta' : 'Selada'}</strong>
            </article>
          </div>

          <div className="hint-box">
            <span>Leitura da cena</span>
            <p>{snapshot.tip}</p>
          </div>
        </aside>
      </main>
    </div>
  )
}

export default App
