// 游戏常量
const TILE_SIZE = 40;
const BOARD_WIDTH = 15;
const BOARD_HEIGHT = 13;

// 游戏元素类型
const ELEMENTS = {
    EMPTY: 0,
    WALL: 1,
    DESTRUCTIBLE_WALL: 2,
    PLAYER: 3,
    ENEMY: 4,
    BOMB: 5,
    EXPLOSION: 6
};

// 游戏状态
const GAME_STATE = {
    MENU: 0,
    PLAYING: 1,
    PAUSED: 2,
    GAME_OVER: 3
};

// 游戏类
class BombermanGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.canvas.width = TILE_SIZE * BOARD_WIDTH;
        this.canvas.height = TILE_SIZE * BOARD_HEIGHT;
        
        this.board = [];
        this.player = { x: 1, y: 1, lives: 3 };
        this.bombs = [];
        this.explosions = [];
        this.enemies = [];
        this.score = 0;
        this.level = 1;
        this.gameState = GAME_STATE.PLAYING;
        
        this.keys = {};
        this.touchControls = {
            up: false,
            down: false,
            left: false,
            right: false,
            bomb: false
        };
        this.bombCooldown = 0;
        this.moveCooldown = 0;
        this.moveHeld = false;
        
        this.initBoard();
        this.setupEventListeners();
        this.gameLoop();
    }
    
    initBoard() {
        // 初始化为空地图
        this.board = Array(BOARD_HEIGHT).fill().map(() => Array(BOARD_WIDTH).fill(ELEMENTS.EMPTY));
        
        // 创建边界墙
        for (let y = 0; y < BOARD_HEIGHT; y++) {
            for (let x = 0; x < BOARD_WIDTH; x++) {
                if (y === 0 || y === BOARD_HEIGHT - 1 || x === 0 || x === BOARD_WIDTH - 1) {
                    this.board[y][x] = ELEMENTS.WALL;
                } else if (y % 2 === 0 && x % 2 === 0) {
                    this.board[y][x] = ELEMENTS.WALL;
                } else if (Math.random() > 0.7 && !(x <= 2 && y <= 2)) {
                    this.board[y][x] = ELEMENTS.DESTRUCTIBLE_WALL;
                }
            }
        }
        
        // 确保玩家起始位置是空的
        this.board[1][1] = ELEMENTS.EMPTY;
        this.board[1][2] = ELEMENTS.EMPTY;
        this.board[2][1] = ELEMENTS.EMPTY;
        
        // 添加敌人
        this.addEnemies();
    }
    
    addEnemies() {
        this.enemies = [];
        const enemyCount = 3 + this.level;
        
        for (let i = 0; i < enemyCount; i++) {
            let x, y;
            do {
                x = Math.floor(Math.random() * (BOARD_WIDTH - 2)) + 1;
                y = Math.floor(Math.random() * (BOARD_HEIGHT - 2)) + 1;
            } while (
                this.board[y][x] !== ELEMENTS.EMPTY ||
                (Math.abs(x - this.player.x) < 3 && Math.abs(y - this.player.y) < 3)
            );
            
            this.enemies.push({ x, y, direction: Math.floor(Math.random() * 4) });
        }
    }
    
    setupEventListeners() {
        // 键盘事件
        document.addEventListener('keydown', (e) => {
            // 防止按键重复触发导致炸弹连发
            if (!this.keys[e.key]) {
                if (e.key === ' ') {
                    e.preventDefault();
                    this.placeBomb();
                }
            }
            this.keys[e.key] = true;
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys[e.key] = false;
        });
        
        // 触摸控制事件
        document.getElementById('upBtn').addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.touchControls.up = true;
        });
        
        document.getElementById('upBtn').addEventListener('touchend', (e) => {
            e.preventDefault();
            this.touchControls.up = false;
        });
        
        document.getElementById('downBtn').addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.touchControls.down = true;
        });
        
        document.getElementById('downBtn').addEventListener('touchend', (e) => {
            e.preventDefault();
            this.touchControls.down = false;
        });
        
        document.getElementById('leftBtn').addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.touchControls.left = true;
        });
        
        document.getElementById('leftBtn').addEventListener('touchend', (e) => {
            e.preventDefault();
            this.touchControls.left = false;
        });
        
        document.getElementById('rightBtn').addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.touchControls.right = true;
        });
        
        document.getElementById('rightBtn').addEventListener('touchend', (e) => {
            e.preventDefault();
            this.touchControls.right = false;
        });
        
        document.getElementById('bombBtn').addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.placeBomb();
        });
        
        // 鼠标事件（用于桌面测试）
        document.getElementById('upBtn').addEventListener('mousedown', () => {
            this.touchControls.up = true;
        });
        
        document.getElementById('upBtn').addEventListener('mouseup', () => {
            this.touchControls.up = false;
        });
        
        document.getElementById('downBtn').addEventListener('mousedown', () => {
            this.touchControls.down = true;
        });
        
        document.getElementById('downBtn').addEventListener('mouseup', () => {
            this.touchControls.down = false;
        });
        
        document.getElementById('leftBtn').addEventListener('mousedown', () => {
            this.touchControls.left = true;
        });
        
        document.getElementById('leftBtn').addEventListener('mouseup', () => {
            this.touchControls.left = false;
        });
        
        document.getElementById('rightBtn').addEventListener('mousedown', () => {
            this.touchControls.right = true;
        });
        
        document.getElementById('rightBtn').addEventListener('mouseup', () => {
            this.touchControls.right = false;
        });
        
        document.getElementById('bombBtn').addEventListener('mousedown', () => {
            this.placeBomb();
        });
    }
    
    placeBomb() {
        // 炸弹冷却，防止各种输入方式造成的连发
        if (this.bombCooldown > 0) return;
        
        // 检查玩家位置是否已经有炸弹
        const hasBomb = this.bombs.some(bomb => bomb.x === this.player.x && bomb.y === this.player.y);
        
        if (!hasBomb) {
            this.bombs.push({
                x: this.player.x,
                y: this.player.y,
                timer: 120 // 约2秒后爆炸
            });
            this.bombCooldown = 10; // 约166ms冷却
        }
    }
    
    update() {
        if (this.gameState !== GAME_STATE.PLAYING) return;
        
        // 更新炸弹冷却
        if (this.bombCooldown > 0) this.bombCooldown--;
        
        // 处理玩家移动
        this.handlePlayerMovement();
        
        // 更新炸弹计时器
        for (let i = this.bombs.length - 1; i >= 0; i--) {
            this.bombs[i].timer--;
            
            if (this.bombs[i].timer <= 0) {
                this.explodeBomb(this.bombs[i]);
                this.bombs.splice(i, 1);
            }
        }
        
        // 更新爆炸效果
        for (let i = this.explosions.length - 1; i >= 0; i--) {
            this.explosions[i].timer--;
            
            if (this.explosions[i].timer <= 0) {
                // 清除地图上的爆炸标记
                const exp = this.explosions[i];
                if (this.board[exp.y] && this.board[exp.y][exp.x] === ELEMENTS.EXPLOSION) {
                    this.board[exp.y][exp.x] = ELEMENTS.EMPTY;
                }
                this.explosions.splice(i, 1);
            }
        }
        
        // 更新敌人
        this.updateEnemies();
        
        // 检查游戏结束条件
        if (this.checkGameOver()) {
            this.gameState = GAME_STATE.GAME_OVER;
        }
        
        // 检查胜利条件
        if (this.enemies.length === 0) {
            this.nextLevel();
        }
    }
    
    handlePlayerMovement() {
        // 检测是否有任何移动输入
        const hasInput =
            this.keys['ArrowUp'] || this.keys['ArrowDown'] ||
            this.keys['ArrowLeft'] || this.keys['ArrowRight'] ||
            this.keys['w'] || this.keys['W'] ||
            this.keys['s'] || this.keys['S'] ||
            this.keys['a'] || this.keys['A'] ||
            this.keys['d'] || this.keys['D'] ||
            this.touchControls.up || this.touchControls.down ||
            this.touchControls.left || this.touchControls.right;
        
        if (!hasInput) {
            // 松开所有按键时重置长按状态
            this.moveHeld = false;
            this.moveCooldown = 0;
            return;
        }
        
        // 冷却中，等待下一帧
        if (this.moveCooldown > 0) {
            this.moveCooldown--;
            return;
        }
        
        let newX = this.player.x;
        let newY = this.player.y;
        
        // 检查按键或触摸输入
        if (this.keys['ArrowUp'] || this.keys['w'] || this.keys['W'] || this.touchControls.up) {
            newY--;
        }
        if (this.keys['ArrowDown'] || this.keys['s'] || this.keys['S'] || this.touchControls.down) {
            newY++;
        }
        if (this.keys['ArrowLeft'] || this.keys['a'] || this.keys['A'] || this.touchControls.left) {
            newX--;
        }
        if (this.keys['ArrowRight'] || this.keys['d'] || this.keys['D'] || this.touchControls.right) {
            newX++;
        }
        
        // 防止对角线穿过墙角
        let canMove = true;
        if (newX !== this.player.x && newY !== this.player.y) {
            const xBlocked = newX < 0 || newX >= BOARD_WIDTH ||
                this.board[this.player.y][newX] !== ELEMENTS.EMPTY;
            const yBlocked = newY < 0 || newY >= BOARD_HEIGHT ||
                this.board[newY][this.player.x] !== ELEMENTS.EMPTY;
            if (xBlocked || yBlocked) {
                canMove = false;
            }
        }
        
        // 检查边界和碰撞
        if (canMove && newX >= 0 && newX < BOARD_WIDTH && newY >= 0 && newY < BOARD_HEIGHT) {
            if (this.board[newY][newX] === ELEMENTS.EMPTY) {
                this.player.x = newX;
                this.player.y = newY;
            }
        }
        
        // 移动冷却：首次按下 200ms 延迟，长按后每 50ms 移动一次
        this.moveCooldown = this.moveHeld ? 3 : 12;
        this.moveHeld = true;
    }
    
    explodeBomb(bomb) {
        // 添加中心爆炸
        this.explosions.push({ x: bomb.x, y: bomb.y, timer: 30 });
        this.board[bomb.y][bomb.x] = ELEMENTS.EXPLOSION;
        
        // 四个方向的爆炸
        const directions = [[0, -1], [0, 1], [-1, 0], [1, 0]]; // 上下左右
        
        for (const [dx, dy] of directions) {
            for (let i = 1; i <= 2; i++) { // 爆炸范围为2格
                const x = bomb.x + dx * i;
                const y = bomb.y + dy * i;
                
                // 检查边界
                if (x < 0 || x >= BOARD_WIDTH || y < 0 || y >= BOARD_HEIGHT) break;
                
                // 检查是否遇到不可破坏的墙
                if (this.board[y][x] === ELEMENTS.WALL) break;
                
                // 添加爆炸效果
                this.explosions.push({ x, y, timer: 30 });
                
                // 破坏可摧毁的墙
                if (this.board[y][x] === ELEMENTS.DESTRUCTIBLE_WALL) {
                    this.board[y][x] = ELEMENTS.EXPLOSION;
                    this.score += 10;
                    document.getElementById('score').textContent = this.score;
                    break;
                }
                
                // 检查是否有敌人
                for (let j = this.enemies.length - 1; j >= 0; j--) {
                    if (this.enemies[j].x === x && this.enemies[j].y === y) {
                        this.enemies.splice(j, 1);
                        this.score += 100;
                        document.getElementById('score').textContent = this.score;
                    }
                }
                
                // 检查是否是最后一个位置
                if (i === 2) {
                    this.board[y][x] = ELEMENTS.EXPLOSION;
                }
            }
        }
        
    }
    
    updateEnemies() {
        for (const enemy of this.enemies) {
            // 确保每个敌人都有一个移动计时器
            if (typeof enemy.moveTimer === 'undefined') {
                enemy.moveTimer = 0;
            }
            
            // 增加计时器
            enemy.moveTimer++;
            
            // 每30帧（半秒）允许移动一次
            if (enemy.moveTimer >= 30) {
                // 重置计时器
                enemy.moveTimer = 0;
                
                // 简单的AI：随机移动
                if (Math.random() < 0.02) {
                    enemy.direction = Math.floor(Math.random() * 4);
                }
                
                let newX = enemy.x;
                let newY = enemy.y;
                
                switch (enemy.direction) {
                    case 0: newY--; break; // 上
                    case 1: newY++; break; // 下
                    case 2: newX--; break; // 左
                    case 3: newX++; break; // 右
                }
                
                // 检查是否可以移动到新位置
                if (newX >= 0 && newX < BOARD_WIDTH && newY >= 0 && newY < BOARD_HEIGHT) {
                    if (this.board[newY][newX] === ELEMENTS.EMPTY) {
                        enemy.x = newX;
                        enemy.y = newY;
                    } else {
                        // 如果不能移动，改变方向
                        enemy.direction = Math.floor(Math.random() * 4);
                    }
                } else {
                    // 如果超出边界，改变方向
                    enemy.direction = Math.floor(Math.random() * 4);
                }
            }
        }
    }
    
    checkGameOver() {
        // 检查玩家是否与敌人接触
        for (const enemy of this.enemies) {
            if (enemy.x === this.player.x && enemy.y === this.player.y) {
                return true;
            }
        }
        
        // 检查玩家是否在爆炸范围内
        for (const explosion of this.explosions) {
            if (explosion.x === this.player.x && explosion.y === this.player.y) {
                return true;
            }
        }
        
        return false;
    }
    
    nextLevel() {
        this.level++;
        // 重置玩家位置，防止卡在墙里
        this.player.x = 1;
        this.player.y = 1;
        this.initBoard();
        document.getElementById('score').textContent = this.score;
    }
    
    render() {
        // 清空画布
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 绘制游戏元素
        for (let y = 0; y < BOARD_HEIGHT; y++) {
            for (let x = 0; x < BOARD_WIDTH; x++) {
                const pixelX = x * TILE_SIZE;
                const pixelY = y * TILE_SIZE;
                
                switch (this.board[y][x]) {
                    case ELEMENTS.WALL:
                        this.ctx.drawImage(spriteSheet.getSprite('wall'), pixelX, pixelY);
                        break;
                    case ELEMENTS.DESTRUCTIBLE_WALL:
                        this.ctx.drawImage(spriteSheet.getSprite('destructibleWall'), pixelX, pixelY);
                        break;
                    case ELEMENTS.EXPLOSION:
                        this.ctx.drawImage(spriteSheet.getSprite('explosion'), pixelX, pixelY);
                        break;
                }
            }
        }
        
        // 绘制炸弹
        for (const bomb of this.bombs) {
            this.ctx.drawImage(spriteSheet.getSprite('bomb'), 
                bomb.x * TILE_SIZE, 
                bomb.y * TILE_SIZE);
        }
        
        // 绘制爆炸效果
        for (const explosion of this.explosions) {
            this.ctx.globalAlpha = explosion.timer / 30; // 根据剩余时间调整透明度
            this.ctx.drawImage(spriteSheet.getSprite('explosion'), 
                explosion.x * TILE_SIZE, 
                explosion.y * TILE_SIZE);
            this.ctx.globalAlpha = 1.0;
        }
        
        // 绘制玩家
        this.ctx.drawImage(spriteSheet.getSprite('player'), 
            this.player.x * TILE_SIZE, 
            this.player.y * TILE_SIZE);
        
        // 绘制敌人
        for (const enemy of this.enemies) {
            this.ctx.drawImage(spriteSheet.getSprite('enemy'), 
                enemy.x * TILE_SIZE, 
                enemy.y * TILE_SIZE);
        }
        
        // 绘制游戏状态信息
        if (this.gameState === GAME_STATE.GAME_OVER) {
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            
            this.ctx.font = '30px Arial';
            this.ctx.fillStyle = '#FFFFFF';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('游戏结束!', this.canvas.width / 2, this.canvas.height / 2 - 30);
            this.ctx.font = '20px Arial';
            this.ctx.fillText(`最终得分: ${this.score}`, this.canvas.width / 2, this.canvas.height / 2 + 10);
            this.ctx.fillText('按 R 重新开始', this.canvas.width / 2, this.canvas.height / 2 + 40);
        }
    }
    
    gameLoop() {
        this.update();
        this.render();
        requestAnimationFrame(() => this.gameLoop());
    }
}

// 启动游戏
window.addEventListener('load', () => {
    const game = new BombermanGame();
    
    // 添加重新开始功能
    document.addEventListener('keydown', (e) => {
        if ((e.key === 'r' || e.key === 'R') && game.gameState === GAME_STATE.GAME_OVER) {
            window.location.reload();
        }
    });
});