import Phaser from 'phaser'

export interface GameSnapshot {
  health: number
  maxHealth: number
  soul: number
  maxSoul: number
  enemyHealth: number
  enemyMaxHealth: number
  charmRecovered: boolean
  gateOpen: boolean
  objective: string
  tip: string
  location: string
}

export const INITIAL_SNAPSHOT: GameSnapshot = {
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

interface CreateGameOptions {
  parent: HTMLElement
  onSnapshot: (snapshot: GameSnapshot) => void
}

class UmbralBloomScene extends Phaser.Scene {
  private readonly onSnapshot: CreateGameOptions['onSnapshot']
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys
  private keys!: {
    left: Phaser.Input.Keyboard.Key
    right: Phaser.Input.Keyboard.Key
    jump: Phaser.Input.Keyboard.Key
    dash: Phaser.Input.Keyboard.Key
    attack: Phaser.Input.Keyboard.Key
    interact: Phaser.Input.Keyboard.Key
  }

  private player!: Phaser.Physics.Arcade.Sprite
  private sentinel!: Phaser.Physics.Arcade.Sprite
  private charm!: Phaser.Physics.Arcade.Sprite
  private shrine!: Phaser.GameObjects.Image
  private shrineHalo!: Phaser.GameObjects.Image
  private platforms!: Phaser.Physics.Arcade.StaticGroup
  private voidGate!: Phaser.Physics.Arcade.StaticGroup
  private mistNear!: Phaser.GameObjects.TileSprite
  private mistFar!: Phaser.GameObjects.TileSprite

  private readonly respawnPoint = new Phaser.Math.Vector2(224, 900)
  private health = INITIAL_SNAPSHOT.health
  private maxHealth = INITIAL_SNAPSHOT.maxHealth
  private soul = INITIAL_SNAPSHOT.soul
  private maxSoul = INITIAL_SNAPSHOT.maxSoul
  private enemyHealth = INITIAL_SNAPSHOT.enemyHealth
  private enemyMaxHealth = INITIAL_SNAPSHOT.enemyMaxHealth
  private charmRecovered = INITIAL_SNAPSHOT.charmRecovered
  private gateOpen = INITIAL_SNAPSHOT.gateOpen
  private objective = INITIAL_SNAPSHOT.objective
  private tip = INITIAL_SNAPSHOT.tip
  private location = INITIAL_SNAPSHOT.location

  private facing = 1
  private remainingAirJumps = 0
  private canDash = true
  private dashUntil = 0
  private attackUntil = 0
  private invulnerableUntil = 0
  private enemyDirection = -1
  private enemyStunnedUntil = 0
  private finalRiteComplete = false
  private lastSnapshot = ''

  constructor(onSnapshot: CreateGameOptions['onSnapshot']) {
    super('umbral-bloom')
    this.onSnapshot = onSnapshot
  }

  create() {
    this.createTextures()
    this.buildScene()
    this.buildWorld()
    this.buildActors()
    this.configureCamera()
    this.configureInput()
    this.emitSnapshot(true)
  }

  update(time: number) {
    this.updateAtmosphere()
    this.updatePlayer(time)
    this.updateEnemy(time)
    this.updateInteractions()
    this.emitSnapshot()
  }

  private createTextures() {
    if (this.textures.exists('umbra-player')) {
      return
    }

    const graphics = this.add.graphics({ x: 0, y: 0 })

    graphics.fillStyle(0x22304d, 1)
    graphics.fillRoundedRect(0, 0, 160, 32, 10)
    graphics.fillStyle(0x13192a, 1)
    graphics.fillRoundedRect(0, 18, 160, 14, 8)
    graphics.fillStyle(0x6b79b3, 0.28)
    graphics.fillRect(16, 6, 128, 4)
    graphics.generateTexture('umbra-platform', 160, 32)
    graphics.clear()

    graphics.fillStyle(0x1b2a4b, 1)
    graphics.fillRoundedRect(6, 0, 28, 44, 14)
    graphics.fillStyle(0xf1eedf, 1)
    graphics.fillEllipse(20, 14, 22, 18)
    graphics.fillStyle(0x0c101b, 1)
    graphics.fillCircle(15, 14, 3)
    graphics.fillCircle(25, 14, 3)
    graphics.fillStyle(0xe5d4ae, 1)
    graphics.fillRect(14, 30, 4, 14)
    graphics.fillRect(22, 30, 4, 14)
    graphics.generateTexture('umbra-player', 40, 44)
    graphics.clear()

    graphics.fillStyle(0x4f2430, 1)
    graphics.fillRoundedRect(4, 4, 44, 36, 12)
    graphics.fillStyle(0xe6c7b0, 1)
    graphics.fillEllipse(26, 18, 22, 18)
    graphics.fillStyle(0x180d10, 1)
    graphics.fillCircle(22, 18, 3)
    graphics.fillCircle(29, 18, 3)
    graphics.fillStyle(0x8f3d47, 1)
    graphics.fillRect(12, 26, 22, 12)
    graphics.generateTexture('umbra-sentinel', 52, 44)
    graphics.clear()

    graphics.fillStyle(0xf5ead7, 0.95)
    graphics.fillEllipse(36, 16, 72, 24)
    graphics.fillStyle(0xbfd9ff, 0.4)
    graphics.fillEllipse(36, 16, 60, 18)
    graphics.generateTexture('umbra-slash', 72, 32)
    graphics.clear()

    graphics.fillStyle(0x18203a, 1)
    graphics.fillRoundedRect(10, 6, 32, 76, 10)
    graphics.fillStyle(0x92a8d9, 0.3)
    graphics.fillRect(22, 14, 8, 58)
    graphics.fillStyle(0xf4d69b, 0.42)
    graphics.fillCircle(26, 46, 8)
    graphics.generateTexture('umbra-gate', 52, 88)
    graphics.clear()

    graphics.fillStyle(0xeed58f, 1)
    graphics.fillTriangle(16, 0, 32, 18, 16, 36)
    graphics.fillTriangle(16, 0, 0, 18, 16, 36)
    graphics.fillStyle(0xfaf2d9, 0.85)
    graphics.fillCircle(16, 18, 6)
    graphics.generateTexture('umbra-charm', 32, 36)
    graphics.clear()

    graphics.fillStyle(0x1d2336, 1)
    graphics.fillRoundedRect(18, 18, 60, 68, 16)
    graphics.fillStyle(0xf1ebd5, 0.78)
    graphics.fillRoundedRect(32, 12, 32, 84, 14)
    graphics.fillStyle(0xa3b7e9, 0.55)
    graphics.fillEllipse(48, 44, 18, 42)
    graphics.generateTexture('umbra-shrine', 96, 104)
    graphics.clear()

    graphics.fillStyle(0xffffff, 0.18)
    graphics.fillCircle(48, 48, 34)
    graphics.fillStyle(0x89a8d7, 0.22)
    graphics.fillCircle(74, 42, 18)
    graphics.fillCircle(26, 58, 16)
    graphics.generateTexture('umbra-mist', 96, 96)
    graphics.clear()

    graphics.fillStyle(0xf6d49a, 0.85)
    graphics.fillCircle(4, 4, 4)
    graphics.generateTexture('umbra-spark', 8, 8)
    graphics.destroy()
  }

  private buildScene() {
    this.cameras.main.setBackgroundColor('#05070d')

    this.add.rectangle(1200, 560, 2400, 1120, 0x05070d).setScrollFactor(0)
    this.add.circle(1780, 160, 148, 0xf1ecd9, 0.08).setScrollFactor(0.05)
    this.add.circle(1780, 160, 90, 0xc8d2f0, 0.06).setScrollFactor(0.08)
    this.add.rectangle(360, 1030, 840, 250, 0x0b1020, 0.95).setOrigin(0.5, 0.5).setScrollFactor(0.18)
    this.add.rectangle(1390, 980, 1280, 320, 0x0c1324, 0.88).setOrigin(0.5, 0.5).setScrollFactor(0.14)
    this.add.rectangle(2070, 950, 640, 260, 0x11192f, 0.9).setOrigin(0.5, 0.5).setScrollFactor(0.16)

    this.mistFar = this.add.tileSprite(1200, 430, 2400, 360, 'umbra-mist')
      .setAlpha(0.12)
      .setTint(0x7e8db8)
      .setScrollFactor(0.2)

    this.mistNear = this.add.tileSprite(1200, 620, 2400, 460, 'umbra-mist')
      .setAlpha(0.15)
      .setTint(0xf4d69b)
      .setScrollFactor(0.36)

    this.add.text(164, 996, 'SANTUARIO PARTILHADO', {
      color: '#f4edd8',
      fontFamily: 'Georgia',
      fontSize: '14px',
      letterSpacing: 6,
    })
      .setAlpha(0.68)
      .setOrigin(0, 0.5)
  }

  private buildWorld() {
    this.physics.world.setBounds(0, 0, 2400, 1120)

    this.platforms = this.physics.add.staticGroup()
    this.voidGate = this.physics.add.staticGroup()

    this.addPlatform(250, 1040, 500)
    this.addPlatform(760, 1040, 380)
    this.addPlatform(1280, 1040, 620)
    this.addPlatform(1820, 1040, 440)
    this.addPlatform(2240, 1040, 300)

    this.addPlatform(370, 890, 220)
    this.addPlatform(710, 790, 180)
    this.addPlatform(1010, 706, 240)
    this.addPlatform(1430, 772, 240)
    this.addPlatform(1700, 700, 210)
    this.addPlatform(2080, 628, 220)

    this.addGateBlock(1888, 952)
    this.addGateBlock(1888, 864)
    this.addGateBlock(1888, 776)
  }

  private buildActors() {
    this.shrineHalo = this.add.image(228, 916, 'umbra-mist')
      .setScale(1.6)
      .setAlpha(0.24)
      .setTint(0xf4d69b)

    this.shrine = this.add.image(228, 912, 'umbra-shrine').setOrigin(0.5, 1)

    this.player = this.physics.add.sprite(224, 930, 'umbra-player')
      .setCollideWorldBounds(true)
      .setBounce(0.02)
      .setDepth(10)

    ;(this.player.body as Phaser.Physics.Arcade.Body).setSize(22, 34).setOffset(9, 8)

    this.sentinel = this.physics.add.sprite(1540, 702, 'umbra-sentinel')
      .setCollideWorldBounds(true)
      .setDepth(10)

    ;(this.sentinel.body as Phaser.Physics.Arcade.Body).setSize(26, 30).setOffset(12, 10)

    this.charm = this.physics.add.sprite(2160, 562, 'umbra-charm')
      .setDepth(10)
      .setVisible(false)
      .setActive(false)

    ;(this.charm.body as Phaser.Physics.Arcade.Body).allowGravity = false
    this.charm.disableBody(true, true)

    this.physics.add.collider(this.player, this.platforms)
    this.physics.add.collider(this.sentinel, this.platforms)
    this.physics.add.collider(this.player, this.voidGate)
    this.physics.add.overlap(this.player, this.charm, () => this.collectCharm(), undefined, this)

    const sparkles = this.add.particles(0, 0, 'umbra-spark', {
      x: this.shrine.x,
      y: this.shrine.y - 56,
      lifespan: 1100,
      speedY: { min: -24, max: -64 },
      speedX: { min: -12, max: 12 },
      scale: { start: 0.85, end: 0 },
      alpha: { start: 0.5, end: 0 },
      frequency: 160,
    })

    sparkles.setDepth(2)
  }

  private configureCamera() {
    this.cameras.main.setBounds(0, 0, 2400, 1120)
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08)
    this.cameras.main.setZoom(1.35)
  }

  private configureInput() {
    const keyboard = this.input.keyboard

    if (!keyboard) {
      throw new Error('Keyboard input is not available.')
    }

    this.cursors = keyboard.createCursorKeys()
    this.keys = keyboard.addKeys({
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
      jump: Phaser.Input.Keyboard.KeyCodes.W,
      dash: Phaser.Input.Keyboard.KeyCodes.SHIFT,
      attack: Phaser.Input.Keyboard.KeyCodes.J,
      interact: Phaser.Input.Keyboard.KeyCodes.E,
    }) as UmbralBloomScene['keys']
  }

  private addPlatform(x: number, y: number, width: number) {
    const platform = this.platforms.create(x, y, 'umbra-platform') as Phaser.Physics.Arcade.Sprite
    platform.setDisplaySize(width, 32)
    platform.refreshBody()
  }

  private addGateBlock(x: number, y: number) {
    const block = this.voidGate.create(x, y, 'umbra-gate') as Phaser.Physics.Arcade.Sprite
    block.setDisplaySize(44, 88)
    block.refreshBody()
  }

  private updateAtmosphere() {
    const { scrollX, scrollY } = this.cameras.main
    this.mistFar.tilePositionX = scrollX * 0.18
    this.mistFar.tilePositionY = scrollY * 0.02
    this.mistNear.tilePositionX = scrollX * 0.34
    this.mistNear.tilePositionY = scrollY * 0.06
    this.shrineHalo.rotation += 0.0018
  }

  private updatePlayer(time: number) {
    const body = this.player.body as Phaser.Physics.Arcade.Body
    const onFloor = body.blocked.down || body.touching.down

    if (onFloor) {
      this.remainingAirJumps = this.charmRecovered ? 1 : 0
      this.canDash = true
    }

    const movingLeft = this.cursors.left.isDown || this.keys.left.isDown
    const movingRight = this.cursors.right.isDown || this.keys.right.isDown
    const horizontal = Number(movingRight) - Number(movingLeft)

    if (time < this.dashUntil) {
      body.allowGravity = false
      this.player.setVelocityX(this.facing * 520)
      this.player.setVelocityY(0)
    } else {
      body.allowGravity = true

      if (horizontal !== 0) {
        this.facing = horizontal
        this.player.setVelocityX(horizontal * 238)
      } else {
        this.player.setVelocityX(Phaser.Math.Linear(body.velocity.x, 0, 0.24))
      }
    }

    this.player.setFlipX(this.facing < 0)

    const wantsJump =
      Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
      Phaser.Input.Keyboard.JustDown(this.cursors.space) ||
      Phaser.Input.Keyboard.JustDown(this.keys.jump)

    if (wantsJump) {
      if (onFloor) {
        this.player.setVelocityY(-560)
        this.tip = 'Use o dash para atravessar espacos maiores e reposicionar no combate.'
      } else if (this.remainingAirJumps > 0) {
        this.remainingAirJumps -= 1
        this.player.setVelocityY(-520)
        this.cameras.main.shake(70, 0.0018)
      }
    }

    const jumpReleased =
      Phaser.Input.Keyboard.JustUp(this.cursors.up) ||
      Phaser.Input.Keyboard.JustUp(this.cursors.space) ||
      Phaser.Input.Keyboard.JustUp(this.keys.jump)

    if (jumpReleased && body.velocity.y < -180) {
      this.player.setVelocityY(body.velocity.y * 0.55)
    }

    if (
      Phaser.Input.Keyboard.JustDown(this.keys.dash) &&
      this.canDash &&
      time >= this.dashUntil
    ) {
      this.canDash = false
      this.dashUntil = time + 180
      this.player.setVelocityY(0)
      this.cameras.main.shake(90, 0.0026)
      this.tip = 'Dash recarrega ao tocar o solo. Combine com o pulo para abrir trajeto.'
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.attack) && time >= this.attackUntil) {
      this.performAttack(time)
    }

    if (time < this.invulnerableUntil) {
      this.player.alpha = Math.floor(time / 80) % 2 === 0 ? 0.45 : 1
    } else {
      this.player.alpha = 1
    }

    if (this.player.y > 1160) {
      this.applyPlayerDamage(time, this.player.x)
    }
  }

  private updateEnemy(time: number) {
    if (!this.sentinel.active || this.enemyHealth <= 0) {
      return
    }

    const body = this.sentinel.body as Phaser.Physics.Arcade.Body
    const distanceToPlayer = this.player.x - this.sentinel.x

    if (time >= this.enemyStunnedUntil) {
      if (Math.abs(distanceToPlayer) < 220 && Math.abs(this.player.y - this.sentinel.y) < 110) {
        this.enemyDirection = distanceToPlayer > 0 ? 1 : -1
        this.sentinel.setVelocityX(this.enemyDirection * 112)
      } else {
        if (this.sentinel.x <= 1360) {
          this.enemyDirection = 1
        }

        if (this.sentinel.x >= 1760) {
          this.enemyDirection = -1
        }

        this.sentinel.setVelocityX(this.enemyDirection * 72)
      }
    }

    this.sentinel.setFlipX(this.enemyDirection > 0)

    if (Phaser.Geom.Intersects.RectangleToRectangle(this.player.getBounds(), this.sentinel.getBounds())) {
      this.applyPlayerDamage(time, this.sentinel.x)
    }

    if (body.blocked.left) {
      this.enemyDirection = 1
    }

    if (body.blocked.right) {
      this.enemyDirection = -1
    }
  }

  private updateInteractions() {
    const nearShrine = Phaser.Math.Distance.Between(this.player.x, this.player.y, this.shrine.x, this.shrine.y) < 110
    const nearCharmPedestal = Phaser.Math.Distance.Between(this.player.x, this.player.y, 2160, 562) < 120

    if (nearShrine) {
      this.location = 'Santuario Partilhado'

      if (this.finalRiteComplete) {
        this.tip = 'O rito foi concluido. Expanda a demo com novas salas, magias e chefes.'
      } else if (this.health < this.maxHealth && this.soul >= 33) {
        this.tip = 'Pressione E para curar uma mascara ao custo de 33 de alma.'
      } else if (this.charmRecovered) {
        this.tip = 'Pressione E diante do santuario para selar a corrida.'
      }
    } else if (nearCharmPedestal && this.gateOpen && !this.charmRecovered) {
      this.location = 'Ala Selada'
      this.tip = 'Recupere o Talismã da Mariposa para despertar o salto duplo.'
    } else if (this.player.x > 1180 && !this.gateOpen) {
      this.location = 'Clareira do Guardiao'
    } else if (this.player.x > 1880 && this.gateOpen) {
      this.location = 'Passagem Destravada'
    } else {
      this.location = 'Entrada do Santuario'
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.interact) && nearShrine) {
      if (this.charmRecovered && !this.finalRiteComplete) {
        this.finalRiteComplete = true
        this.objective = 'Vertical slice concluido. A relíquia canta de novo no santuario.'
        this.tip = 'Demo encerrada. O esqueleto do projeto esta pronto para crescer.'
        this.health = this.maxHealth
        this.soul = this.maxSoul
        this.cameras.main.flash(300, 244, 214, 155)
      } else if (this.health < this.maxHealth && this.soul >= 33) {
        this.health += 1
        this.soul -= 33
        this.tip = 'Mascara restaurada. Continue pressionando o guardiao com dash e golpes curtos.'
      } else if (!this.charmRecovered) {
        this.tip = 'O santuario esta quieto demais. A relíquia ainda nao voltou.'
      }
    }
  }

  private performAttack(time: number) {
    this.attackUntil = time + 280

    const slash = this.add.image(this.player.x + this.facing * 34, this.player.y - 8, 'umbra-slash')
      .setDepth(20)
      .setScale(this.facing, 1)
      .setAlpha(0.95)

    this.tweens.add({
      targets: slash,
      alpha: 0,
      scaleX: this.facing * 1.25,
      scaleY: 1.15,
      duration: 120,
      onComplete: () => slash.destroy(),
    })

    if (!this.sentinel.active || this.enemyHealth <= 0) {
      return
    }

    const horizontalDistance = this.sentinel.x - this.player.x
    const verticalDistance = Math.abs(this.sentinel.y - this.player.y)
    const correctDirection = Math.sign(horizontalDistance || this.facing) === this.facing

    if (Math.abs(horizontalDistance) < 96 && verticalDistance < 58 && correctDirection) {
      this.enemyHealth = Math.max(0, this.enemyHealth - 2)
      this.enemyStunnedUntil = time + 320
      this.sentinel.setVelocityX(this.facing * 240)
      this.sentinel.setTintFill(0xf6d49a)
      this.soul = Math.min(this.maxSoul, this.soul + 18)
      this.cameras.main.shake(90, 0.0024)
      this.time.delayedCall(100, () => this.sentinel.clearTint())

      if (this.enemyHealth === 0) {
        this.defeatEnemy()
      } else {
        this.tip = 'Golpes conectados geram alma. Use isso para sustentar cura no santuario.'
      }
    }
  }

  private applyPlayerDamage(time: number, sourceX: number) {
    if (time < this.invulnerableUntil) {
      return
    }

    this.invulnerableUntil = time + 1100
    this.health -= 1
    this.soul = Math.max(0, this.soul - 12)
    this.player.setVelocity(sourceX < this.player.x ? 230 : -230, -280)
    this.cameras.main.shake(140, 0.003)
    this.tip = 'Voce sofreu dano. Recuando ate o santuario, e possivel converter alma em cura.'

    if (this.health <= 0) {
      this.health = this.maxHealth
      this.soul = Math.max(0, this.soul - 16)
      this.player.setPosition(this.respawnPoint.x, this.respawnPoint.y)
      this.player.setVelocity(0, 0)
      this.tip = 'Queda ou derrota. O santuario puxa voce de volta, mas cobra em alma.'
    }
  }

  private defeatEnemy() {
    this.sentinel.disableBody(true, true)
    this.gateOpen = true
    this.objective = 'A grade cedeu. Atravesse a passagem e recupere o Talismã da Mariposa.'
    this.tip = 'Caminho livre. O brilho apos a grade entrega a progressao da demo.'

    this.voidGate.children.each((child) => {
      const gatePiece = child as Phaser.GameObjects.GameObject
      gatePiece.destroy()
      return true
    })

    this.charm.enableBody(true, 2160, 562, true, true)
    this.charm.setVisible(true)
    this.charm.setActive(true)
    ;(this.charm.body as Phaser.Physics.Arcade.Body).allowGravity = false

    this.tweens.add({
      targets: this.charm,
      y: 548,
      duration: 900,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
    })
  }

  private collectCharm() {
    if (this.charmRecovered) {
      return
    }

    this.charmRecovered = true
    this.objective = 'Retorne ao santuario e desperte o Talismã da Mariposa.'
    this.tip = 'O salto duplo agora esta ativo. Use-o para reposicionamento ou rota futura.'
    this.soul = Math.min(this.maxSoul, this.soul + 24)
    this.charm.disableBody(true, true)
    this.cameras.main.flash(220, 255, 235, 186)
  }

  private emitSnapshot(force = false) {
    const nextSnapshot: GameSnapshot = {
      health: this.health,
      maxHealth: this.maxHealth,
      soul: this.soul,
      maxSoul: this.maxSoul,
      enemyHealth: this.enemyHealth,
      enemyMaxHealth: this.enemyMaxHealth,
      charmRecovered: this.charmRecovered,
      gateOpen: this.gateOpen,
      objective: this.objective,
      tip: this.tip,
      location: this.location,
    }

    const serialized = JSON.stringify(nextSnapshot)

    if (force || serialized !== this.lastSnapshot) {
      this.lastSnapshot = serialized
      this.onSnapshot(nextSnapshot)
    }
  }
}

export function createUmbralBloomGame({ parent, onSnapshot }: CreateGameOptions) {
  const game = new Phaser.Game({
    type: Phaser.CANVAS,
    parent,
    width: 960,
    height: 540,
    backgroundColor: '#05070d',
    render: {
      antialias: true,
      pixelArt: false,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { y: 1240, x: 0 },
        debug: false,
      },
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: 960,
      height: 540,
    },
    scene: [new UmbralBloomScene(onSnapshot)],
  })

  return {
    destroy() {
      game.destroy(true)
    },
  }
}