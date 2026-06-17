// 炸弹人3D - 游戏核心逻辑
// 使用Three.js进行3D渲染，保持原有游戏逻辑

const BOARD_WIDTH = 15;
const BOARD_HEIGHT = 13;
const BOMB_TIMER = 120;      // 炸弹爆炸倒计时(帧)
const EXPLOSION_DURATION = 30; // 爆炸持续时间(帧)
const BOMB_RANGE = 2;         // 爆炸范围(格)

const ELEMENTS = {
    EMPTY: 0,
    WALL: 1,
    DESTRUCTIBLE_WALL: 2,
    PLAYER: 3,
    ENEMY: 4,
    BOMB: 5,
    EXPLOSION: 6
};

const GAME_STATE = {
    MENU: 0,
    PLAYING: 1,
    PAUSED: 2,
    GAME_OVER: 3,
    LEVEL_COMPLETE: 4
};

class BombermanGame3D {
    constructor() {
        // ---- 3D渲染相关 ----
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.models = new ModelFactory();

        // 3D对象追踪
        this.playerGroup = null;
        this.groundTiles = [];
        this.wallMeshes = new Map();          // "x,y" -> mesh
        this.enemyGroups = new Map();         // enemy对象 -> Group
        this.bombGroups = new Map();          // bomb对象 -> Group
        this.explosionGroups = [];            // { group, timer, x, y }

        // ---- 游戏状态 ----
        this.board = [];
        this.player = { x: 1, y: 1, lives: 3, invincible: 0 };
        this.bombs = [];
        this.explosions = [];
        this.enemies = [];
        this.score = 0;
        this.level = 1;
        this.maxBombs = 1;         // 同时可放炸弹数
        this.gameState = GAME_STATE.PLAYING;

        // 输入状态
        this.keys = {};
        this.touchControls = { up: false, down: false, left: false, right: false };
        this.bombCooldown = 0;
        this.moveCooldown = 0;
        this.moveHeld = false;

        // 启动
        this.init3D();
        this.initBoard();
        this.createAllBoardMeshes();
        this.createPlayerMesh();
        this.createEnemyMeshes();
        this.setupEventListeners();
        // 确保首帧布局完成后再调整摄像机
        this.onResize();
        this.gameLoop();
    }

    // ==================== 3D场景初始化 ====================
    init3D() {
        // 场景
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x1a1a2e);
        this.scene.fog = new THREE.Fog(0x1a1a2e, 18, 40);

        // 摄像机 - 斜45度固定俯视，以玩家为中心
        const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
        this.camera = new THREE.PerspectiveCamera(GAME_CONFIG.baseFov, aspect, 0.5, 60);
        // 从 localStorage 加载保存的镜头设置，否则使用 config.js 中的默认值
        const savedHeight = parseFloat(localStorage.getItem('bomberCameraHeight')) || GAME_CONFIG.cameraHeight;
        const savedDist   = parseFloat(localStorage.getItem('bomberCameraDist'))   || GAME_CONFIG.cameraDist;
        this.cameraHeight = savedHeight;
        this.cameraDist   = savedDist;
        // 摄像机相对于目标的偏移量
        this.cameraOffset = new THREE.Vector3(0, this.cameraHeight, this.cameraDist);
        this.cameraLookOffset = new THREE.Vector3(0, 0, 0);
        // 初始位置（会在 syncScene 中随玩家更新）
        const startX = (this.player ? this.player.x + 0.5 : BOARD_WIDTH / 2);
        const startZ = (this.player ? this.player.y + 0.5 : BOARD_HEIGHT / 2);
        this.camera.position.set(startX + this.cameraOffset.x, this.cameraOffset.y, startZ + this.cameraOffset.z);
        this.camera.lookAt(startX, 0, startZ);

        // 渲染器
        this.container = document.getElementById('game3d-container');
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.setSize(this.container.clientWidth || 600, this.container.clientHeight || 500);
        this.container.appendChild(this.renderer.domElement);

        // 光照
        const ambient = new THREE.AmbientLight(0x8899aa, 0.7);
        this.scene.add(ambient);

        const sun = new THREE.DirectionalLight(0xffffff, 0.9);
        sun.position.set(8, 18, 4);
        sun.castShadow = true;
        sun.shadow.mapSize.width = 1024;
        sun.shadow.mapSize.height = 1024;
        sun.shadow.camera.near = 0.5;
        sun.shadow.camera.far = 50;
        sun.shadow.camera.left = -15;
        sun.shadow.camera.right = 15;
        sun.shadow.camera.top = 15;
        sun.shadow.camera.bottom = -15;
        this.scene.add(sun);

        // 补光（从前方打来减少暗面）
        const fill = new THREE.DirectionalLight(0x8899cc, 0.3);
        fill.position.set(0, 5, BOARD_HEIGHT + 10);
        this.scene.add(fill);

        // 响应窗口大小变化
        window.addEventListener('resize', () => this.onResize());
    }

    // ==================== 棋盘/地图 ====================
    initBoard() {
        this.board = Array(BOARD_HEIGHT).fill().map(() => Array(BOARD_WIDTH).fill(ELEMENTS.EMPTY));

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

        // 确保玩家起始区域为空
        this.board[1][1] = ELEMENTS.EMPTY;
        this.board[1][2] = ELEMENTS.EMPTY;
        this.board[2][1] = ELEMENTS.EMPTY;

        this.addEnemies();
    }

    createAllBoardMeshes() {
        this.clearBoardMeshes();

        // 创建地面
        for (let y = 0; y < BOARD_HEIGHT; y++) {
            for (let x = 0; x < BOARD_WIDTH; x++) {
                const dark = (x + y) % 2 === 0;
                const tile = this.models.createGroundTile(dark);
                tile.position.set(x + 0.5, 0, y + 0.5);
                this.scene.add(tile);
                this.groundTiles.push(tile);
            }
        }

        // 创建墙壁 - 遍历棋盘
        for (let y = 0; y < BOARD_HEIGHT; y++) {
            for (let x = 0; x < BOARD_WIDTH; x++) {
                this.createBoardMeshAt(x, y);
            }
        }
    }

    createBoardMeshAt(x, y) {
        const key = `${x},${y}`;
        const elem = this.board[y][x];

        if (elem === ELEMENTS.WALL) {
            const mesh = this.models.createWallModel();
            mesh.position.set(x + 0.5, 0, y + 0.5);
            this.scene.add(mesh);
            this.wallMeshes.set(key, mesh);
        } else if (elem === ELEMENTS.DESTRUCTIBLE_WALL) {
            const mesh = this.models.createDestructibleWallModel();
            mesh.position.set(x + 0.5, 0, y + 0.5);
            this.scene.add(mesh);
            this.wallMeshes.set(key, mesh);
        }
    }

    clearBoardMeshes() {
        // 清除地面
        for (const tile of this.groundTiles) {
            this.scene.remove(tile);
            if (tile.geometry) tile.geometry.dispose();
            if (tile.material) tile.material.dispose();
        }
        this.groundTiles = [];

        // 清除墙壁
        for (const [key, mesh] of this.wallMeshes) {
            this.scene.remove(mesh);
            this.disposeMeshRecursive(mesh);
        }
        this.wallMeshes.clear();

        // 清除敌人
        for (const [enemy, group] of this.enemyGroups) {
            this.scene.remove(group);
            this.disposeMeshRecursive(group);
        }
        this.enemyGroups.clear();

        // 清除炸弹
        for (const [bomb, group] of this.bombGroups) {
            this.scene.remove(group);
            this.disposeMeshRecursive(group);
        }
        this.bombGroups.clear();

        // 清除爆炸
        for (const exp of this.explosionGroups) {
            this.scene.remove(exp.group);
            this.disposeMeshRecursive(exp.group);
        }
        this.explosionGroups = [];

        // 清除玩家(会重建)
        if (this.playerGroup) {
            this.scene.remove(this.playerGroup);
            this.disposeMeshRecursive(this.playerGroup);
            this.playerGroup = null;
        }
    }

    disposeMeshRecursive(obj) {
        obj.traverse(child => {
            if (child.geometry) child.geometry.dispose();
            // 不释放材质 - 它们可能来自ModelFactory缓存，被多处共享
        });
    }

    // ==================== 敌人 ====================
    addEnemies() {
        this.enemies = [];
        const count = 3 + this.level;

        for (let i = 0; i < count; i++) {
            let x, y;
            do {
                x = Math.floor(Math.random() * (BOARD_WIDTH - 2)) + 1;
                y = Math.floor(Math.random() * (BOARD_HEIGHT - 2)) + 1;
            } while (
                this.board[y][x] !== ELEMENTS.EMPTY ||
                (Math.abs(x - this.player.x) < 3 && Math.abs(y - this.player.y) < 3)
            );
            this.enemies.push({ x, y, direction: Math.floor(Math.random() * 4), moveTimer: 0 });
        }
    }

    createEnemyMeshes() {
        for (const enemy of this.enemies) {
            const group = this.models.createEnemyModel();
            group.position.set(enemy.x + 0.5, 0, enemy.y + 0.5);
            this.scene.add(group);
            this.enemyGroups.set(enemy, group);
        }
    }

    // ==================== 事件监听 ====================
    setupEventListeners() {
        // 键盘
        document.addEventListener('keydown', (e) => {
            if (this.gameState === GAME_STATE.GAME_OVER) {
                if (e.key === 'r' || e.key === 'R') {
                    this.restartGame();
                }
                return;
            }
            if (this.gameState === GAME_STATE.LEVEL_COMPLETE) return;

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

        // 触摸控制
        this.bindTouchButton('upBtn', 'up');
        this.bindTouchButton('downBtn', 'down');
        this.bindTouchButton('leftBtn', 'left');
        this.bindTouchButton('rightBtn', 'right');

        // 画布滑动手势支持（竖屏时在3D区域上滑动也能操控方向）
        this.setupSwipeGesture();

        const bombBtn = document.getElementById('bombBtn');
        bombBtn.addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.placeBomb();
        });
        bombBtn.addEventListener('mousedown', (e) => {
            e.preventDefault();
            this.placeBomb();
        });

        // 叠加层按钮
        document.getElementById('overlay-btn').addEventListener('click', () => {
            this.restartGame();
        });
        document.getElementById('overlay-btn-menu').addEventListener('click', () => {
            this.restartGame();
        });

        // ==================== 设置面板 ====================
        const optionsPanel  = document.getElementById('optionsPanel');
        const heightSlider  = document.getElementById('cameraHeightSlider');
        const distSlider    = document.getElementById('cameraDistSlider');
        const heightVal     = document.getElementById('cameraHeightValue');
        const distVal       = document.getElementById('cameraDistValue');

        // 初始化 slider 显示值
        heightSlider.value = this.cameraHeight;
        distSlider.value   = this.cameraDist;
        heightVal.textContent = this.cameraHeight;
        distVal.textContent   = this.cameraDist;

        // 打开/关闭设置面板（齿轮按钮切换）
        document.getElementById('optionsBtn').addEventListener('click', (e) => {
            e.stopPropagation();
            optionsPanel.classList.toggle('hidden');
        });
        document.getElementById('closeOptionsBtn').addEventListener('click', () => {
            optionsPanel.classList.add('hidden');
        });
        // 点击面板外部区域关闭面板
        document.addEventListener('click', (e) => {
            if (!optionsPanel.classList.contains('hidden') &&
                !optionsPanel.contains(e.target) &&
                e.target.id !== 'optionsBtn') {
                optionsPanel.classList.add('hidden');
            }
        });

        // 镜头高度 slider
        heightSlider.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            this.cameraHeight = val;
            this.cameraOffset.y = val;
            heightVal.textContent = val;
            localStorage.setItem('bomberCameraHeight', val);
        });

        // 镜头距离 slider
        distSlider.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            this.cameraDist = val;
            this.cameraOffset.z = val;
            distVal.textContent = val;
            localStorage.setItem('bomberCameraDist', val);
        });

        // 恢复默认
        document.getElementById('resetCameraBtn').addEventListener('click', () => {
            this.cameraHeight = GAME_CONFIG.cameraHeight;
            this.cameraDist   = GAME_CONFIG.cameraDist;
            this.cameraOffset.set(0, GAME_CONFIG.cameraHeight, GAME_CONFIG.cameraDist);
            heightSlider.value = GAME_CONFIG.cameraHeight;
            distSlider.value   = GAME_CONFIG.cameraDist;
            heightVal.textContent = GAME_CONFIG.cameraHeight;
            distVal.textContent   = GAME_CONFIG.cameraDist;
            localStorage.removeItem('bomberCameraHeight');
            localStorage.removeItem('bomberCameraDist');
        });
    }

    bindTouchButton(id, direction) {
        const btn = document.getElementById(id);
        btn.addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.touchControls[direction] = true;
        });
        btn.addEventListener('touchend', (e) => {
            e.preventDefault();
            this.touchControls[direction] = false;
        });
        btn.addEventListener('mousedown', (e) => {
            e.preventDefault();
            this.touchControls[direction] = true;
        });
        btn.addEventListener('mouseup', (e) => {
            e.preventDefault();
            this.touchControls[direction] = false;
        });
        btn.addEventListener('mouseleave', () => {
            this.touchControls[direction] = false;
        });
    }
    
    // 在 3D 画布区域添加滑动手势，竖屏时也可直接滑动操控方向
    setupSwipeGesture() {
        const canvas = this.renderer.domElement;
        let startX = 0, startY = 0;
        let swiping = false;
        const SWIPE_THRESHOLD = 20; // 最小滑动像素数
    
        canvas.addEventListener('touchstart', (e) => {
            if (e.touches.length !== 1) return;
            const t = e.touches[0];
            startX = t.clientX;
            startY = t.clientY;
            swiping = true;
            // 清除所有方向，准备识别新方向
            this.touchControls.up = this.touchControls.down =
            this.touchControls.left = this.touchControls.right = false;
        }, { passive: true });
    
        canvas.addEventListener('touchmove', (e) => {
            if (!swiping || e.touches.length !== 1) return;
            e.preventDefault();
            const t = e.touches[0];
            const dx = t.clientX - startX;
            const dy = t.clientY - startY;
    
            // 清除上一次方向
            this.touchControls.up = this.touchControls.down =
            this.touchControls.left = this.touchControls.right = false;
    
            if (Math.abs(dx) < SWIPE_THRESHOLD && Math.abs(dy) < SWIPE_THRESHOLD) return;
    
            if (Math.abs(dx) > Math.abs(dy)) {
                // 水平滑动
                this.touchControls[dx > 0 ? 'right' : 'left'] = true;
            } else {
                // 垂直滑动
                this.touchControls[dy > 0 ? 'down' : 'up'] = true;
            }
        }, { passive: false });
    
        canvas.addEventListener('touchend', (e) => {
            swiping = false;
            this.touchControls.up = this.touchControls.down =
            this.touchControls.left = this.touchControls.right = false;
        }, { passive: true });
    
        canvas.addEventListener('touchcancel', (e) => {
            swiping = false;
            this.touchControls.up = this.touchControls.down =
            this.touchControls.left = this.touchControls.right = false;
        }, { passive: true });
    }

    // ==================== 炸弹 ====================
    placeBomb() {
        if (this.gameState !== GAME_STATE.PLAYING) return;
        if (this.bombCooldown > 0) return;

        // 限制同时放置炸弹数
        if (this.bombs.length >= this.maxBombs) return;

        const hasBomb = this.bombs.some(b => b.x === this.player.x && b.y === this.player.y);
        if (hasBomb) return;

        const bomb = { x: this.player.x, y: this.player.y, timer: BOMB_TIMER };
        this.bombs.push(bomb);
        this.bombCooldown = 10;

        // 创建3D模型
        const group = this.models.createBombModel();
        group.position.set(bomb.x + 0.5, 0, bomb.y + 0.5);
        this.scene.add(group);
        this.bombGroups.set(bomb, group);

        // 振动反馈
        if (navigator.vibrate) navigator.vibrate(10);
    }

    // ==================== 爆炸 ====================
    explodeBomb(bomb) {
        this.addExplosionAt(bomb.x, bomb.y, true);

        const directions = [[0, -1], [0, 1], [-1, 0], [1, 0]];

        for (const [dx, dy] of directions) {
            for (let i = 1; i <= BOMB_RANGE; i++) {
                const x = bomb.x + dx * i;
                const y = bomb.y + dy * i;

                if (x < 0 || x >= BOARD_WIDTH || y < 0 || y >= BOARD_HEIGHT) break;
                if (this.board[y][x] === ELEMENTS.WALL) break;

                const isLast = (i === BOMB_RANGE);

                // 先检测可摧毁墙壁（必须在addExplosionAt之前，否则board已被覆盖为EXPLOSION）
                if (this.board[y][x] === ELEMENTS.DESTRUCTIBLE_WALL) {
                    this.removeWallMesh(x, y);
                    this.score += 10;

                    // 标记爆炸效果
                    this.addExplosionAt(x, y, true);

                    // 链条反应：引爆该位置的炸弹
                    this.triggerChainBomb(x, y);
                    break;
                }

                // 普通格子：标记爆炸
                this.addExplosionAt(x, y, true);

                // 消灭敌人
                this.killEnemyAt(x, y);

                // 链条反应：检查路径上的炸弹
                this.triggerChainBomb(x, y);
            }
        }

        // 清除炸弹3D模型
        const bombGroup = this.bombGroups.get(bomb);
        if (bombGroup) {
            this.scene.remove(bombGroup);
            this.disposeMeshRecursive(bombGroup);
            this.bombGroups.delete(bomb);
        }

        // 振动反馈
        if (navigator.vibrate) navigator.vibrate(20);

        this.updateUI();
    }

    addExplosionAt(x, y, addToBoard) {
        if (addToBoard && this.board[y] !== undefined) {
            this.board[y][x] = ELEMENTS.EXPLOSION;
        }

        const explosion = { x, y, timer: EXPLOSION_DURATION };
        this.explosions.push(explosion);

        // 创建3D爆炸效果
        const group = this.models.createExplosionEffect();
        group.position.set(x + 0.5, 0, y + 0.5);
        this.scene.add(group);
        this.explosionGroups.push({ group, timer: EXPLOSION_DURATION, x, y });
    }

    triggerChainBomb(x, y) {
        for (let i = this.bombs.length - 1; i >= 0; i--) {
            if (this.bombs[i].x === x && this.bombs[i].y === y) {
                const chainBomb = this.bombs[i];
                this.bombs.splice(i, 1);
                this.explodeBomb(chainBomb);
            }
        }
    }

    killEnemyAt(x, y) {
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            if (this.enemies[i].x === x && this.enemies[i].y === y) {
                const enemy = this.enemies[i];
                this.enemies.splice(i, 1);
                this.score += 100;

                // 移除3D模型
                const group = this.enemyGroups.get(enemy);
                if (group) {
                    this.scene.remove(group);
                    this.disposeMeshRecursive(group);
                    this.enemyGroups.delete(enemy);
                }
            }
        }
    }

    removeWallMesh(x, y) {
        const key = `${x},${y}`;
        const mesh = this.wallMeshes.get(key);
        if (mesh) {
            this.scene.remove(mesh);
            this.disposeMeshRecursive(mesh);
            this.wallMeshes.delete(key);
        }
    }

    // ==================== 格子上是否有障碍物(墙/炸弹) ====================
    isBlocked(x, y, ignoreBomb) {
        if (x < 0 || x >= BOARD_WIDTH || y < 0 || y >= BOARD_HEIGHT) return true;
        const cell = this.board[y][x];
        if (cell !== ELEMENTS.EMPTY && cell !== ELEMENTS.EXPLOSION) return true;
        // 炸弹也会阻挡移动（玩家自己刚放的炸弹除外：允许走出自己脚下的炸弹）
        if (!ignoreBomb) {
            for (const bomb of this.bombs) {
                if (bomb.x === x && bomb.y === y) return true;
            }
        }
        return false;
    }

    // ==================== 玩家移动 ====================
    handlePlayerMovement() {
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
            this.moveHeld = false;
            this.moveCooldown = 0;
            return;
        }

        if (this.moveCooldown > 0) {
            this.moveCooldown--;
            return;
        }

        let newX = this.player.x;
        let newY = this.player.y;

        if (this.keys['ArrowUp'] || this.keys['w'] || this.keys['W'] || this.touchControls.up) newY--;
        if (this.keys['ArrowDown'] || this.keys['s'] || this.keys['S'] || this.touchControls.down) newY++;
        if (this.keys['ArrowLeft'] || this.keys['a'] || this.keys['A'] || this.touchControls.left) newX--;
        if (this.keys['ArrowRight'] || this.keys['d'] || this.keys['D'] || this.touchControls.right) newX++;

        // 防止对角线穿过墙角
        let canMove = true;
        if (newX !== this.player.x && newY !== this.player.y) {
            if (this.isBlocked(newX, this.player.y, false) ||
                this.isBlocked(this.player.x, newY, false)) {
                canMove = false;
            }
        }

        if (canMove) {
            // 玩家可以走出自己脚下的炸弹，但不能再走进另一个炸弹
            const onOwnBomb = this.bombs.some(b => b.x === this.player.x && b.y === this.player.y);
            if (!this.isBlocked(newX, newY, onOwnBomb)) {
                this.player.x = newX;
                this.player.y = newY;
            }
        }

        this.moveCooldown = this.moveHeld ? 3 : 12;
        this.moveHeld = true;
    }

    // ==================== 敌人AI ====================
    updateEnemies() {
        for (const enemy of this.enemies) {
            if (typeof enemy.moveTimer === 'undefined') enemy.moveTimer = 0;
            enemy.moveTimer++;

            if (enemy.moveTimer >= 30) {
                enemy.moveTimer = 0;

                if (Math.random() < 0.02) {
                    enemy.direction = Math.floor(Math.random() * 4);
                }

                let newX = enemy.x;
                let newY = enemy.y;

                switch (enemy.direction) {
                    case 0: newY--; break;
                    case 1: newY++; break;
                    case 2: newX--; break;
                    case 3: newX++; break;
                }

                if (!this.isBlocked(newX, newY, false)) {
                    enemy.x = newX;
                    enemy.y = newY;
                } else {
                    enemy.direction = Math.floor(Math.random() * 4);
                }
            }
        }
    }

    // ==================== 碰撞检测 ====================
    checkGameOver() {
        // 无敌状态不受伤害
        if (this.player.invincible > 0) return false;

        // 碰到敌人
        for (const enemy of this.enemies) {
            if (enemy.x === this.player.x && enemy.y === this.player.y) {
                return true;
            }
        }

        // 在爆炸中
        for (const explosion of this.explosions) {
            if (explosion.x === this.player.x && explosion.y === this.player.y) {
                return true;
            }
        }

        return false;
    }

    handlePlayerDeath() {
        this.player.lives--;
        this.updateUI();

        if (this.player.lives <= 0) {
            this.gameState = GAME_STATE.GAME_OVER;
            this.showOverlay('游戏结束', `最终得分: ${this.score} | 到达关卡: ${this.level}`, '重新开始');
        } else {
            // 重生：回到起点，短暂无敌
            this.player.x = 1;
            this.player.y = 1;
            this.player.invincible = 90; // 1.5秒无敌

            // 清除周围炸弹避免连续死亡
            for (let i = this.bombs.length - 1; i >= 0; i--) {
                const b = this.bombs[i];
                if (Math.abs(b.x - 1) <= 2 && Math.abs(b.y - 1) <= 2) {
                    const group = this.bombGroups.get(b);
                    if (group) {
                        this.scene.remove(group);
                        this.disposeMeshRecursive(group);
                        this.bombGroups.delete(b);
                    }
                    this.bombs.splice(i, 1);
                }
            }

            if (navigator.vibrate) navigator.vibrate([50, 50, 50]);
        }
    }

    // ==================== 关卡管理 ====================
    nextLevel() {
        this.level++;

        // 升级奖励：第2关最多2个炸弹，第3关起不限量
        let upgradeMsg = '';
        if (this.level === 2) {
            this.maxBombs = 2;
            upgradeMsg = '炸弹容量提升至 2！';
        } else if (this.level >= 3) {
            this.maxBombs = Infinity;
            upgradeMsg = '炸弹不限量！放飞自我！';
        }

        this.player.x = 1;
        this.player.y = 1;
        this.bombs = [];
        this.explosions = [];

        this.clearBoardMeshes();
        this.initBoard();
        this.createAllBoardMeshes();

        // 创建玩家模型
        this.createPlayerMesh();
        this.createEnemyMeshes();

        this.updateUI();

        // 显示过关提示
        this.gameState = GAME_STATE.LEVEL_COMPLETE;
        const msg = upgradeMsg
            ? `${upgradeMsg} 准备进入第 ${this.level} 关...`
            : `准备进入第 ${this.level} 关...`;
        this.showOverlay(`第 ${this.level - 1} 关通过!`, msg, '继续');

        // 短暂延迟后自动继续
        setTimeout(() => {
            if (this.gameState === GAME_STATE.LEVEL_COMPLETE) {
                this.hideOverlay();
                this.gameState = GAME_STATE.PLAYING;
            }
        }, 2000);
    }

    restartGame() {
        // 完全清理
        this.clearBoardMeshes();

        // 重置状态
        this.board = [];
        this.player = { x: 1, y: 1, lives: 3, invincible: 0 };
        this.bombs = [];
        this.explosions = [];
        this.enemies = [];
        this.score = 0;
        this.level = 1;
        this.maxBombs = 1;
        this.bombCooldown = 0;
        this.moveCooldown = 0;
        this.moveHeld = false;
        this.keys = {};
        this.touchControls = { up: false, down: false, left: false, right: false };
        this.gameState = GAME_STATE.PLAYING;

        this.initBoard();
        this.createAllBoardMeshes();
        this.createPlayerMesh();
        this.createEnemyMeshes();
        this.updateUI();
        this.hideOverlay();
    }

    // ==================== UI更新 ====================
    updateUI() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('level').textContent = this.level;
        document.getElementById('lives').textContent = this.player.lives;
        document.getElementById('bombs').textContent = this.maxBombs === Infinity ? '∞' : this.maxBombs;
    }

    showOverlay(title, message, btnText) {
        document.getElementById('overlay-title').textContent = title;
        document.getElementById('overlay-message').textContent = message;
        document.getElementById('overlay-btn').textContent = btnText;
        document.getElementById('game-overlay').classList.remove('hidden');
    }

    hideOverlay() {
        document.getElementById('game-overlay').classList.add('hidden');
    }

    // ==================== 主游戏循环 ====================
    update() {
        if (this.gameState !== GAME_STATE.PLAYING) return;

        // 冷却更新
        if (this.bombCooldown > 0) this.bombCooldown--;
        if (this.player.invincible > 0) this.player.invincible--;

        // 玩家移动
        this.handlePlayerMovement();

        // 炸弹计时
        for (let i = this.bombs.length - 1; i >= 0; i--) {
            this.bombs[i].timer--;
            if (this.bombs[i].timer <= 0) {
                const bomb = this.bombs[i];
                this.bombs.splice(i, 1);
                this.explodeBomb(bomb);
            }
        }

        // 爆炸计时
        for (let i = this.explosions.length - 1; i >= 0; i--) {
            this.explosions[i].timer--;
            if (this.explosions[i].timer <= 0) {
                const exp = this.explosions[i];
                if (this.board[exp.y] && this.board[exp.y][exp.x] === ELEMENTS.EXPLOSION) {
                    this.board[exp.y][exp.x] = ELEMENTS.EMPTY;
                }
                this.explosions.splice(i, 1);
            }
        }

        // 敌人移动
        this.updateEnemies();

        // 游戏结束检测
        if (this.checkGameOver()) {
            this.handlePlayerDeath();
        }

        // 胜利检测
        if (this.enemies.length === 0 && this.gameState === GAME_STATE.PLAYING) {
            this.nextLevel();
        }
    }

    syncScene() {
        if (!this.playerGroup) return;

        // 玩家位置（带弹跳动画）
        const px = this.player.x + 0.5;
        const pz = this.player.y + 0.5;
        const bounceY = this.player.invincible > 0
            ? Math.abs(Math.sin(Date.now() * 0.01)) * 0.2
            : 0;
        this.playerGroup.position.set(px, bounceY, pz);

        // 摄像机跟随玩家（平滑插值）
        this.updateCamera(px, pz);

        // 无敌闪烁
        if (this.player.invincible > 0) {
            const visible = Math.floor(Date.now() / 80) % 2 === 0;
            this.playerGroup.visible = visible;
        } else {
            this.playerGroup.visible = true;
        }

        // 敌人位置
        for (const enemy of this.enemies) {
            const group = this.enemyGroups.get(enemy);
            if (group) {
                group.position.set(enemy.x + 0.5, 0, enemy.y + 0.5);
            }
        }
        // 清理已死亡敌人的模型
        for (const [enemy, group] of this.enemyGroups) {
            if (!this.enemies.includes(enemy)) {
                this.scene.remove(group);
                this.disposeMeshRecursive(group);
                this.enemyGroups.delete(enemy);
            }
        }

        // 炸弹脉冲动画
        for (const [bomb, group] of this.bombGroups) {
            const scale = 1 + Math.sin(Date.now() * 0.015) * 0.1;
            group.scale.setScalar(scale);
            // 火花闪烁
            const spark = group.getObjectByName('spark');
            if (spark) {
                spark.visible = Math.floor(Date.now() / 100) % 2 === 0;
                spark.material.emissiveIntensity = 0.3 + Math.random() * 0.7;
            }
        }

        // 爆炸动画
        for (let i = this.explosionGroups.length - 1; i >= 0; i--) {
            const exp = this.explosionGroups[i];
            exp.timer--;

            const progress = 1 - exp.timer / EXPLOSION_DURATION;
            const scale = 0.3 + progress * 1.0;
            exp.group.scale.setScalar(scale);

            // 淡出
            exp.group.traverse(child => {
                if (child.material && child.material.opacity !== undefined) {
                    child.material.opacity = Math.max(0, 1 - progress);
                    child.material.transparent = true;
                }
            });

            if (exp.timer <= 0) {
                this.scene.remove(exp.group);
                this.disposeMeshRecursive(exp.group);
                this.explosionGroups.splice(i, 1);
            }
        }
    }

    render3D() {
        this.renderer.render(this.scene, this.camera);
    }

    gameLoop() {
        this.update();
        this.syncScene();
        this.render3D();
        requestAnimationFrame(() => this.gameLoop());
    }

    updateCamera(px, pz) {
        // 直接设置摄像机位置（无插值，完全消除抖动）
        this.camera.position.set(
            px + this.cameraOffset.x,
            this.cameraOffset.y,
            pz + this.cameraOffset.z
        );

        // 注视点跟随玩家
        this.camera.lookAt(
            px + this.cameraLookOffset.x,
            0,
            pz + this.cameraLookOffset.z
        );
    }

    onResize() {
        if (!this.container) return;
        const w = this.container.clientWidth || 600;
        const h = this.container.clientHeight || 500;
        const aspect = w / Math.max(h, 1);

        this.renderer.setSize(w, h);
        this.camera.aspect = aspect;

        // 动态调整 FOV：保持纵向一致，横向根据宽高比缩放
        const baseFov = GAME_CONFIG.baseFov;
        const boardRatio = BOARD_HEIGHT / BOARD_WIDTH;
        if (aspect < 1) {
            // 竖屏模式：加大 FOV 以充分利用纵向空间
            this.camera.fov = baseFov * boardRatio / Math.min(aspect, boardRatio) * 1.2;
        } else {
            this.camera.fov = baseFov * boardRatio / Math.min(aspect, boardRatio);
        }
        this.camera.fov = Math.min(this.camera.fov, 75); // 限制最大 FOV 避免过度畸变
        this.camera.updateProjectionMatrix();
    }

    // ==================== 玩家3D模型管理 ====================
    createPlayerMesh() {
        if (this.playerGroup) {
            this.scene.remove(this.playerGroup);
            this.disposeMeshRecursive(this.playerGroup);
        }
        this.playerGroup = this.models.createPlayerModel();
        this.playerGroup.position.set(this.player.x + 0.5, 0, this.player.y + 0.5);
        this.scene.add(this.playerGroup);
    }
}

// ==================== 启动游戏 ====================
window.addEventListener('load', () => {
    new BombermanGame3D();
});
