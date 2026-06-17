// 炸弹人游戏精灵图表
class SpriteSheet {
    constructor() {
        this.sprites = {};
        this.initSprites();
    }
    
    initSprites() {
        // 创建玩家精灵
        this.sprites.player = this.createPlayerSprite();
        
        // 创建敌人精灵
        this.sprites.enemy = this.createEnemySprite();
        
        // 创建墙壁精灵
        this.sprites.wall = this.createWallSprite();
        
        // 创建可破坏墙壁精灵
        this.sprites.destructibleWall = this.createDestructibleWallSprite();
        
        // 创建炸弹精灵
        this.sprites.bomb = this.createBombSprite();
        
        // 创建爆炸精灵
        this.sprites.explosion = this.createExplosionSprite();
    }
    
    createPlayerSprite() {
        const canvas = document.createElement('canvas');
        canvas.width = 40;
        canvas.height = 40;
        const ctx = canvas.getContext('2d');
        
        // 身体
        ctx.fillStyle = '#3498db';
        ctx.fillRect(10, 10, 20, 25);
        
        // 头部
        ctx.fillStyle = '#f1c40f';
        ctx.beginPath();
        ctx.arc(20, 10, 8, 0, Math.PI * 2);
        ctx.fill();
        
        // 眼睛
        ctx.fillStyle = '#2c3e50';
        ctx.beginPath();
        ctx.arc(17, 8, 2, 0, Math.PI * 2);
        ctx.arc(23, 8, 2, 0, Math.PI * 2);
        ctx.fill();
        
        // 腿
        ctx.fillStyle = '#3498db';
        ctx.fillRect(12, 35, 6, 5);
        ctx.fillRect(22, 35, 6, 5);
        
        return canvas;
    }
    
    createEnemySprite() {
        const canvas = document.createElement('canvas');
        canvas.width = 40;
        canvas.height = 40;
        const ctx = canvas.getContext('2d');
        
        // 身体
        ctx.fillStyle = '#e74c3c';
        ctx.beginPath();
        ctx.arc(20, 20, 15, 0, Math.PI * 2);
        ctx.fill();
        
        // 眼睛
        ctx.fillStyle = '#ecf0f1';
        ctx.beginPath();
        ctx.arc(15, 17, 4, 0, Math.PI * 2);
        ctx.arc(25, 17, 4, 0, Math.PI * 2);
        ctx.fill();
        
        // 瞳孔
        ctx.fillStyle = '#2c3e50';
        ctx.beginPath();
        ctx.arc(15, 17, 2, 0, Math.PI * 2);
        ctx.arc(25, 17, 2, 0, Math.PI * 2);
        ctx.fill();
        
        // 嘴巴
        ctx.strokeStyle = '#2c3e50';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(20, 25, 6, 0, Math.PI);
        ctx.stroke();
        
        return canvas;
    }
    
    createWallSprite() {
        const canvas = document.createElement('canvas');
        canvas.width = 40;
        canvas.height = 40;
        const ctx = canvas.getContext('2d');
        
        // 石墙纹理
        ctx.fillStyle = '#7f8c8d';
        ctx.fillRect(0, 0, 40, 40);
        
        // 砖块纹理
        ctx.fillStyle = '#95a5a6';
        for (let i = 0; i < 4; i++) {
            for (let j = 0; j < 4; j++) {
                if ((i + j) % 2 === 0) {
                    ctx.fillRect(i * 10, j * 10, 10, 10);
                }
            }
        }
        
        // 边框
        ctx.strokeStyle = '#34495e';
        ctx.lineWidth = 2;
        ctx.strokeRect(0, 0, 40, 40);
        
        return canvas;
    }
    
    createDestructibleWallSprite() {
        const canvas = document.createElement('canvas');
        canvas.width = 40;
        canvas.height = 40;
        const ctx = canvas.getContext('2d');
        
        // 木箱纹理
        ctx.fillStyle = '#d35400';
        ctx.fillRect(0, 0, 40, 40);
        
        // 木纹
        ctx.strokeStyle = '#e67e22';
        ctx.lineWidth = 2;
        for (let i = 0; i < 4; i++) {
            ctx.beginPath();
            ctx.moveTo(0, i * 10);
            ctx.lineTo(40, i * 10);
            ctx.stroke();
        }
        
        // 钉子
        ctx.fillStyle = '#a04500';
        ctx.fillRect(5, 5, 5, 5);
        ctx.fillRect(30, 5, 5, 5);
        ctx.fillRect(5, 30, 5, 5);
        ctx.fillRect(30, 30, 5, 5);
        
        // 边框
        ctx.strokeStyle = '#34495e';
        ctx.lineWidth = 2;
        ctx.strokeRect(0, 0, 40, 40);
        
        return canvas;
    }
    
    createBombSprite() {
        const canvas = document.createElement('canvas');
        canvas.width = 40;
        canvas.height = 40;
        const ctx = canvas.getContext('2d');
        
        // 炸弹主体
        ctx.fillStyle = '#2c3e50';
        ctx.beginPath();
        ctx.arc(20, 20, 15, 0, Math.PI * 2);
        ctx.fill();
        
        // 炸弹高光
        ctx.fillStyle = '#34495e';
        ctx.beginPath();
        ctx.arc(17, 17, 5, 0, Math.PI * 2);
        ctx.fill();
        
        // 引线
        ctx.strokeStyle = '#f1c40f';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(20, 5);
        ctx.lineTo(25, 0);
        ctx.stroke();
        
        // 引线火花
        ctx.fillStyle = '#e74c3c';
        ctx.beginPath();
        ctx.arc(27, -2, 4, 0, Math.PI * 2);
        ctx.fill();
        
        return canvas;
    }
    
    createExplosionSprite() {
        const canvas = document.createElement('canvas');
        canvas.width = 40;
        canvas.height = 40;
        const ctx = canvas.getContext('2d');
        
        // 爆炸效果
        const gradient = ctx.createRadialGradient(20, 20, 5, 20, 20, 20);
        gradient.addColorStop(0, '#f1c40f');
        gradient.addColorStop(0.5, '#e74c3c');
        gradient.addColorStop(1, 'transparent');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(20, 20, 20, 0, Math.PI * 2);
        ctx.fill();
        
        // 爆炸碎片
        ctx.fillStyle = '#f39c12';
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            const x = 20 + Math.cos(angle) * 15;
            const y = 20 + Math.sin(angle) * 15;
            ctx.beginPath();
            ctx.arc(x, y, 3, 0, Math.PI * 2);
            ctx.fill();
        }
        
        return canvas;
    }
    
    getSprite(name) {
        return this.sprites[name];
    }
}

// 初始化精灵表
const spriteSheet = new SpriteSheet();