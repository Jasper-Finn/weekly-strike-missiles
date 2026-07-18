import { useRef, useEffect, useCallback, useState } from 'react'

// 游戏配置
const GRID_SIZE = 24      // 每个格子像素大小
const COLS = 24           // 列数
const ROWS = 24           // 行数
const WIDTH = COLS * GRID_SIZE
const HEIGHT = ROWS * GRID_SIZE
const SPEED = 130         // 移动间隔（毫秒）

type Direction = 'up' | 'down' | 'left' | 'right'
type GameState = 'idle' | 'playing' | 'over'

interface Point {
  x: number
  y: number
}

// 读取最高分
function loadHighScore(): number {
  try {
    return parseInt(localStorage.getItem('snake-high-score') || '0', 10) || 0
  } catch {
    return 0
  }
}

// 保存最高分
function saveHighScore(score: number) {
  try {
    localStorage.setItem('snake-high-score', String(score))
  } catch { /* 忽略存储错误 */ }
}

// 生成随机食物（避开蛇身）
function spawnFood(snake: Point[]): Point {
  const occupied = new Set(snake.map(p => `${p.x},${p.y}`))
  // 如果蛇已占满整个棋盘（理论上极少发生），返回 null 表示胜利
  if (occupied.size >= COLS * ROWS) {
    // 返回一个默认位置——调用方会在游戏结束时处理
    return { x: 0, y: 0 }
  }
  // 随机尝试
  let food: Point
  let tries = 0
  do {
    food = {
      x: Math.floor(Math.random() * COLS),
      y: Math.floor(Math.random() * ROWS),
    }
    tries++
  } while (occupied.has(`${food.x},${food.y}`) && tries < 200)
  // 随机未命中则改为线性扫描，确保一定能找到空位
  if (occupied.has(`${food.x},${food.y}`)) {
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (!occupied.has(`${x},${y}`)) {
          return { x, y }
        }
      }
    }
  }
  return food
}

// 初始蛇（中间位置，3节）
function createSnake(): Point[] {
  const cx = Math.floor(COLS / 2)
  const cy = Math.floor(ROWS / 2)
  return [
    { x: cx, y: cy },
    { x: cx - 1, y: cy },
    { x: cx - 2, y: cy },
  ]
}

export default function SnakeGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  // 用 ref 避免闭包陷阱——游戏循环中始终读到最新值
  const snakeRef = useRef<Point[]>(createSnake())
  const foodRef = useRef<Point>(spawnFood(snakeRef.current))
  const directionRef = useRef<Direction>('right')
  const nextDirectionRef = useRef<Direction>('right')
  const gameStateRef = useRef<GameState>('idle')
  const scoreRef = useRef(0)
  const lastOverlayRef = useRef<GameState | null>(null)  // 避免重复绘制静态画面

  const [highScore, setHighScore] = useState(loadHighScore)
  const [score, setScore] = useState(0)

  // ---------- 游戏主循环 ----------
  const gameLoop = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // 移动
    if (gameStateRef.current === 'playing') {
      // 应用方向
      directionRef.current = nextDirectionRef.current

      const head = snakeRef.current[0]
      let newHead: Point

      switch (directionRef.current) {
        case 'up':    newHead = { x: head.x, y: head.y - 1 }; break
        case 'down':  newHead = { x: head.x, y: head.y + 1 }; break
        case 'left':  newHead = { x: head.x - 1, y: head.y }; break
        default:      newHead = { x: head.x + 1, y: head.y }; break
      }

      // 穿墙
      if (newHead.x < 0) newHead.x = COLS - 1
      if (newHead.x >= COLS) newHead.x = 0
      if (newHead.y < 0) newHead.y = ROWS - 1
      if (newHead.y >= ROWS) newHead.y = 0

      // 撞自己？（排除蛇尾——不进食时蛇尾会在本帧被移除，该位置实际安全）
      if (snakeRef.current.slice(0, -1).some(p => p.x === newHead.x && p.y === newHead.y)) {
        gameStateRef.current = 'over'
        // 检查最高分
        if (scoreRef.current > loadHighScore()) {
          saveHighScore(scoreRef.current)
          setHighScore(scoreRef.current)
        }
        // 仍然绘制最后一帧
        drawFrame(ctx)
        return
      }

      // 吃食物？
      const ate = newHead.x === foodRef.current.x && newHead.y === foodRef.current.y

      snakeRef.current = [newHead, ...snakeRef.current]
      if (ate) {
        scoreRef.current += 10
        setScore(scoreRef.current)
        foodRef.current = spawnFood(snakeRef.current)
      } else {
        snakeRef.current.pop() // 去掉尾部
      }
    }

    // 空闲/结束时若画面未变则跳过重绘
    if (gameStateRef.current !== 'playing') {
      if (lastOverlayRef.current === gameStateRef.current) return
      lastOverlayRef.current = gameStateRef.current
    } else {
      lastOverlayRef.current = null
    }
    drawFrame(ctx)
  }, [])

  // ---------- 绘制 ----------
  const drawFrame = (ctx: CanvasRenderingContext2D) => {
    const snake = snakeRef.current
    const food = foodRef.current

    // 背景
    ctx.fillStyle = '#1a1a2e'
    ctx.fillRect(0, 0, WIDTH, HEIGHT)

    // 网格线
    ctx.strokeStyle = '#16213e'
    ctx.lineWidth = 0.5
    for (let x = 0; x <= COLS; x++) {
      ctx.beginPath()
      ctx.moveTo(x * GRID_SIZE, 0)
      ctx.lineTo(x * GRID_SIZE, HEIGHT)
      ctx.stroke()
    }
    for (let y = 0; y <= ROWS; y++) {
      ctx.beginPath()
      ctx.moveTo(0, y * GRID_SIZE)
      ctx.lineTo(WIDTH, y * GRID_SIZE)
      ctx.stroke()
    }

    // 食物（红色发光圆点）
    const fx = food.x * GRID_SIZE + GRID_SIZE / 2
    const fy = food.y * GRID_SIZE + GRID_SIZE / 2
    ctx.fillStyle = '#ff4757'
    ctx.shadowColor = '#ff4757'
    ctx.shadowBlur = 8
    ctx.beginPath()
    ctx.arc(fx, fy, GRID_SIZE / 2 - 2, 0, Math.PI * 2)
    ctx.fill()
    ctx.shadowBlur = 0

    // 蛇身
    snake.forEach((p, i) => {
      const x = p.x * GRID_SIZE
      const y = p.y * GRID_SIZE
      if (i === 0) {
        // 头部
        ctx.fillStyle = '#2ed573'
        ctx.shadowColor = '#2ed573'
        ctx.shadowBlur = 4
        roundRect(ctx, x + 1, y + 1, GRID_SIZE - 2, GRID_SIZE - 2, 5)
        ctx.shadowBlur = 0
        // 眼睛
        ctx.fillStyle = '#fff'
        const eyeR = 3
        let ex1: number, ey1: number, ex2: number, ey2: number
        const dir = directionRef.current
        if (dir === 'right') {
          ex1 = x + 17; ey1 = y + 7; ex2 = x + 17; ey2 = y + 16
        } else if (dir === 'left') {
          ex1 = x + 7; ey1 = y + 7; ex2 = x + 7; ey2 = y + 16
        } else if (dir === 'up') {
          ex1 = x + 7; ey1 = y + 7; ex2 = x + 16; ey2 = y + 7
        } else {
          ex1 = x + 7; ey1 = y + 16; ex2 = x + 16; ey2 = y + 16
        }
        ctx.beginPath(); ctx.arc(ex1, ey1, eyeR, 0, Math.PI * 2); ctx.fill()
        ctx.beginPath(); ctx.arc(ex2, ey2, eyeR, 0, Math.PI * 2); ctx.fill()
      } else {
        // 身体
        const alpha = 1 - i / (snake.length + 8) * 0.4
        ctx.fillStyle = `rgba(126, 213, 111, ${alpha})`
        roundRect(ctx, x + 2, y + 2, GRID_SIZE - 4, GRID_SIZE - 4, 4)
      }
    })

    // 游戏状态文字
    if (gameStateRef.current === 'idle') {
      drawOverlay(ctx, '🐍 贪吃蛇', '按 空格键 或 方向键 开始')
    } else if (gameStateRef.current === 'over') {
      drawOverlay(ctx, `游戏结束！得分：${scoreRef.current}`, '按 空格键 重新开始')
    }
  }

  const drawOverlay = (ctx: CanvasRenderingContext2D, title: string, sub: string) => {
    ctx.fillStyle = 'rgba(0,0,0,0.65)'
    ctx.fillRect(0, 0, WIDTH, HEIGHT)
    ctx.fillStyle = '#fff'
    ctx.font = 'bold 18px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(title, WIDTH / 2, HEIGHT / 2 - 10)
    ctx.font = '13px sans-serif'
    ctx.fillStyle = '#aaa'
    ctx.fillText(sub, WIDTH / 2, HEIGHT / 2 + 22)
  }

  // ---------- 游戏循环 ----------
  useEffect(() => {
    let lastTime = 0
    let rafId: number

    const tick = (time: number) => {
      if (time - lastTime >= SPEED) {
        lastTime = time
        gameLoop()
      }
      rafId = requestAnimationFrame(tick)
    }

    // 先画初始帧
    gameLoop()
    rafId = requestAnimationFrame(tick)

    return () => cancelAnimationFrame(rafId)
  }, [gameLoop])

  const resetGame = useCallback(() => {
    snakeRef.current = createSnake()
    foodRef.current = spawnFood(snakeRef.current)
    directionRef.current = 'right'
    nextDirectionRef.current = 'right'
    scoreRef.current = 0
    lastOverlayRef.current = null
    setScore(0)
    gameStateRef.current = 'playing'
    // 立即刷新画布，避免上一局"游戏结束"画面残留130ms
    const canvas = canvasRef.current
    if (canvas) {
      const ctx = canvas.getContext('2d')
      if (ctx) drawFrame(ctx)
    }
  }, [])

  // ---------- 键盘 ----------
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase()

      // 空格 → 开始 / 重来
      if (key === ' ') {
        e.preventDefault()
        resetGame()
        return
      }

      // 方向键
      const opposite: Record<Direction, Direction> = {
        up: 'down', down: 'up', left: 'right', right: 'left',
      }
      let newDir: Direction | null = null

      if (key === 'arrowup' || key === 'w') newDir = 'up'
      if (key === 'arrowdown' || key === 's') newDir = 'down'
      if (key === 'arrowleft' || key === 'a') newDir = 'left'
      if (key === 'arrowright' || key === 'd') newDir = 'right'

      if (newDir && newDir !== opposite[directionRef.current]) {
        e.preventDefault()
        nextDirectionRef.current = newDir
        // 空闲状态下按方向键直接开始
        if (gameStateRef.current === 'idle') {
          gameStateRef.current = 'playing'
        }
      }
    }

    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [resetGame])

  return (
    <div className="flex flex-col items-center">
      <h2 className="text-xl font-bold text-gray-800 mb-2">🐍 贪吃蛇</h2>
      <p className="text-sm text-gray-500 mb-4 text-center">
        方向键/WASD 操控 · 空格键开始 · 穿墙会从对面出来 · 不要撞到自己！
      </p>

      {/* 分数 */}
      <div className="flex gap-4 mb-4 justify-center">
        <div className="bg-white rounded-lg border border-gray-200 px-4 py-2">
          <span className="text-sm text-gray-500">当前得分：</span>
          <span className="text-lg font-bold text-blue-600">{score}</span>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 px-4 py-2">
          <span className="text-sm text-gray-500">🏆 最高纪录：</span>
          <span className="text-lg font-bold text-orange-500">{highScore}</span>
        </div>
      </div>

      {/* 画布 */}
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="border border-gray-300 rounded-lg shadow-md"
        style={{ maxWidth: '100%' }}
      />
    </div>
  )
}

// 辅助：画圆角矩形
function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number, r: number,
) {
  r = Math.min(r, w / 2, h / 2) // 防止半径超过宽高时路径异常
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
  ctx.fill()
}
