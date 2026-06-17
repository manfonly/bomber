// 炸弹人3D - 程序化模型工厂
// 所有模型使用Three.js原生几何体，零外部素材依赖
class ModelFactory {
    constructor() {
        this.cache = {};
    }

    // 获取或创建材质（复用减少内存）
    getMaterial(key, createFn) {
        if (!this.cache[key]) {
            this.cache[key] = createFn();
        }
        return this.cache[key];
    }

    // ==================== 玩家模型 ====================
    createPlayerModel() {
        const group = new THREE.Group();

        // 身体 - 蓝色圆角方块效果(用BoxGeometry)
        const bodyMat = this.getMaterial('playerBody',
            () => new THREE.MeshPhongMaterial({ color: 0x3498db, flatShading: true }));
        const bodyGeo = new THREE.BoxGeometry(0.55, 0.55, 0.55);
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.y = 0.3;
        body.castShadow = true;
        group.add(body);

        // 头部 - 黄色球体
        const headMat = this.getMaterial('playerHead',
            () => new THREE.MeshPhongMaterial({ color: 0xf1c40f, flatShading: true }));
        const headGeo = new THREE.SphereGeometry(0.22, 12, 12);
        const head = new THREE.Mesh(headGeo, headMat);
        head.position.y = 0.72;
        head.castShadow = true;
        group.add(head);

        // 眼睛 - 两个小黑球
        const eyeMat = this.getMaterial('eye',
            () => new THREE.MeshPhongMaterial({ color: 0x2c3e50 }));
        const eyeGeo = new THREE.SphereGeometry(0.05, 8, 8);
        const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
        leftEye.position.set(-0.08, 0.75, 0.18);
        group.add(leftEye);
        const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
        rightEye.position.set(0.08, 0.75, 0.18);
        group.add(rightEye);

        // 腰带装饰
        const beltMat = this.getMaterial('belt',
            () => new THREE.MeshPhongMaterial({ color: 0x2c3e50 }));
        const beltGeo = new THREE.BoxGeometry(0.58, 0.08, 0.58);
        const belt = new THREE.Mesh(beltGeo, beltMat);
        belt.position.y = 0.3;
        group.add(belt);

        // 脚
        const footMat = this.getMaterial('foot',
            () => new THREE.MeshPhongMaterial({ color: 0x2980b9, flatShading: true }));
        const footGeo = new THREE.BoxGeometry(0.2, 0.1, 0.25);
        const leftFoot = new THREE.Mesh(footGeo, footMat);
        leftFoot.position.set(-0.12, 0.05, 0.08);
        group.add(leftFoot);
        const rightFoot = new THREE.Mesh(footGeo, footMat);
        rightFoot.position.set(0.12, 0.05, 0.08);
        group.add(rightFoot);

        return group;
    }

    // ==================== 敌人模型 ====================
    createEnemyModel() {
        const group = new THREE.Group();

        // 身体 - 红色球体
        const bodyMat = this.getMaterial('enemyBody',
            () => new THREE.MeshPhongMaterial({ color: 0xe74c3c, flatShading: true }));
        const bodyGeo = new THREE.SphereGeometry(0.32, 14, 14);
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.y = 0.35;
        body.castShadow = true;
        group.add(body);

        // 白色眼眶
        const eyeWhiteMat = this.getMaterial('eyeWhite',
            () => new THREE.MeshPhongMaterial({ color: 0xecf0f1 }));
        const eyeWhiteGeo = new THREE.SphereGeometry(0.09, 8, 8);
        const leftWhite = new THREE.Mesh(eyeWhiteGeo, eyeWhiteMat);
        leftWhite.position.set(-0.1, 0.42, 0.24);
        group.add(leftWhite);
        const rightWhite = new THREE.Mesh(eyeWhiteGeo, eyeWhiteMat);
        rightWhite.position.set(0.1, 0.42, 0.24);
        group.add(rightWhite);

        // 瞳孔
        const pupilMat = this.getMaterial('pupil',
            () => new THREE.MeshPhongMaterial({ color: 0x2c3e50 }));
        const pupilGeo = new THREE.SphereGeometry(0.05, 8, 8);
        const leftPupil = new THREE.Mesh(pupilGeo, pupilMat);
        leftPupil.position.set(-0.1, 0.42, 0.31);
        group.add(leftPupil);
        const rightPupil = new THREE.Mesh(pupilGeo, pupilMat);
        rightPupil.position.set(0.1, 0.42, 0.31);
        group.add(rightPupil);

        // 小脚
        const footGeo = new THREE.BoxGeometry(0.15, 0.08, 0.2);
        const footMat = this.getMaterial('enemyFoot',
            () => new THREE.MeshPhongMaterial({ color: 0xc0392b, flatShading: true }));
        const leftFoot = new THREE.Mesh(footGeo, footMat);
        leftFoot.position.set(-0.12, 0.04, 0.05);
        group.add(leftFoot);
        const rightFoot = new THREE.Mesh(footGeo, footMat);
        rightFoot.position.set(0.12, 0.04, 0.05);
        group.add(rightFoot);

        return group;
    }

    // ==================== 不可破坏墙壁 ====================
    createWallModel() {
        const mat = this.getMaterial('wall',
            () => new THREE.MeshPhongMaterial({ color: 0x7f8c8d, flatShading: true }));
        const geo = new THREE.BoxGeometry(0.95, 0.7, 0.95);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.y = 0.35;
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        // 顶部帽檐
        const topMat = this.getMaterial('wallTop',
            () => new THREE.MeshPhongMaterial({ color: 0x95a5a6, flatShading: true }));
        const topGeo = new THREE.BoxGeometry(1.0, 0.08, 1.0);
        const top = new THREE.Mesh(topGeo, topMat);
        top.position.y = 0.74;
        mesh.add(top);

        // 四面石缝线（中间一条横沟，让侧面有石块堆砌感）
        const grooveMat = this.getMaterial('groove',
            () => new THREE.MeshPhongMaterial({ color: 0x5d6d7e, flatShading: true }));
        // 前后
        const grooveFB = new THREE.BoxGeometry(0.96, 0.04, 0.04);
        const grooveFront = new THREE.Mesh(grooveFB, grooveMat);
        grooveFront.position.set(0, 0, 0.95 / 2 + 0.01);
        mesh.add(grooveFront);
        const grooveBack = new THREE.Mesh(grooveFB, grooveMat);
        grooveBack.position.set(0, 0, -(0.95 / 2 + 0.01));
        mesh.add(grooveBack);
        // 左右
        const grooveLR = new THREE.BoxGeometry(0.04, 0.04, 0.96);
        const grooveLeft = new THREE.Mesh(grooveLR, grooveMat);
        grooveLeft.position.set(-(0.95 / 2 + 0.01), 0, 0);
        mesh.add(grooveLeft);
        const grooveRight = new THREE.Mesh(grooveLR, grooveMat);
        grooveRight.position.set(0.95 / 2 + 0.01, 0, 0);
        mesh.add(grooveRight);

        return mesh;
    }

    // ==================== 可破坏墙壁（木箱） ====================
    createDestructibleWallModel() {
        const mat = this.getMaterial('destructibleWall',
            () => new THREE.MeshPhongMaterial({ color: 0xd35400, flatShading: true }));
        const geo = new THREE.BoxGeometry(0.85, 0.75, 0.85);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.y = 0.375;
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        // 木条装饰（顶面十字绑带）
        const strapMat = this.getMaterial('strap',
            () => new THREE.MeshPhongMaterial({ color: 0xe67e22, flatShading: true }));
        const strapH = new THREE.BoxGeometry(0.88, 0.06, 0.3);
        const hTop = new THREE.Mesh(strapH, strapMat);
        hTop.position.y = 0.2;
        mesh.add(hTop);
        const hBot = new THREE.Mesh(strapH, strapMat);
        hBot.position.y = -0.2;
        mesh.add(hBot);
        const strapV = new THREE.BoxGeometry(0.3, 0.06, 0.88);
        const vLeft = new THREE.Mesh(strapV, strapMat);
        vLeft.position.set(-0.2, 0.2, 0);
        mesh.add(vLeft);
        const vRight = new THREE.Mesh(strapV, strapMat);
        vRight.position.set(0.2, 0.2, 0);
        mesh.add(vRight);

        // 四个角的竖向边角条（让侧面有结构感）
        const edgeMat = this.getMaterial('edge',
            () => new THREE.MeshPhongMaterial({ color: 0xa04000, flatShading: true }));
        const edgeGeo = new THREE.BoxGeometry(0.07, 0.77, 0.07);
        const hw = 0.85 / 2 - 0.035; // 边角条偏移 = 0.39
        const corners = [
            [ hw, 0,  hw],
            [-hw, 0,  hw],
            [ hw, 0, -hw],
            [-hw, 0, -hw],
        ];
        for (const [cx, cy, cz] of corners) {
            const edge = new THREE.Mesh(edgeGeo, edgeMat);
            edge.position.set(cx, cy, cz);
            mesh.add(edge);
        }

        // 前后面各一条横向木板条（侧面装饰）
        const sideStrapMat = this.getMaterial('sideStrap',
            () => new THREE.MeshPhongMaterial({ color: 0xc0501e, flatShading: true }));
        const sideStrapGeo = new THREE.BoxGeometry(0.87, 0.06, 0.04);
        // 前面 (+z)
        const frontStrap = new THREE.Mesh(sideStrapGeo, sideStrapMat);
        frontStrap.position.set(0, 0, 0.85 / 2 + 0.02);
        mesh.add(frontStrap);
        // 后面 (-z)
        const backStrap = new THREE.Mesh(sideStrapGeo, sideStrapMat);
        backStrap.position.set(0, 0, -(0.85 / 2 + 0.02));
        mesh.add(backStrap);
        // 左面 (-x)
        const sideStrapGeo2 = new THREE.BoxGeometry(0.04, 0.06, 0.87);
        const leftStrap = new THREE.Mesh(sideStrapGeo2, sideStrapMat);
        leftStrap.position.set(-(0.85 / 2 + 0.02), 0, 0);
        mesh.add(leftStrap);
        // 右面 (+x)
        const rightStrap = new THREE.Mesh(sideStrapGeo2, sideStrapMat);
        rightStrap.position.set(0.85 / 2 + 0.02, 0, 0);
        mesh.add(rightStrap);

        return mesh;
    }

    // ==================== 炸弹模型 ====================
    createBombModel() {
        const group = new THREE.Group();

        // 炸弹主体 - 黑色球体
        const bodyMat = this.getMaterial('bombBody',
            () => new THREE.MeshPhongMaterial({
                color: 0x2c3e50,
                specular: 0x111111,
                shininess: 30
            }));
        const bodyGeo = new THREE.SphereGeometry(0.28, 16, 16);
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.y = 0.3;
        body.castShadow = true;
        group.add(body);

        // 高光点
        const highlightMat = this.getMaterial('bombHighlight',
            () => new THREE.MeshPhongMaterial({ color: 0x5d6d7e }));
        const highlightGeo = new THREE.SphereGeometry(0.08, 8, 8);
        const highlight = new THREE.Mesh(highlightGeo, highlightMat);
        highlight.position.set(0.08, 0.42, 0.2);
        group.add(highlight);

        // 引线
        const fuseMat = this.getMaterial('fuse',
            () => new THREE.MeshPhongMaterial({ color: 0xf1c40f }));
        const fuseGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.35, 8);
        const fuse = new THREE.Mesh(fuseGeo, fuseMat);
        fuse.position.y = 0.7;
        group.add(fuse);

        // 火花（动画用 - 作为子对象，外部通过引用控制）
        const sparkMat = this.getMaterial('spark',
            () => new THREE.MeshPhongMaterial({
                color: 0xe74c3c,
                emissive: 0xe74c3c,
                emissiveIntensity: 0.5
            }));
        const sparkGeo = new THREE.SphereGeometry(0.06, 8, 8);
        const spark = new THREE.Mesh(sparkGeo, sparkMat);
        spark.position.y = 0.88;
        spark.name = 'spark';
        group.add(spark);

        return group;
    }

    // ==================== 爆炸效果 ====================
    createExplosionEffect() {
        const group = new THREE.Group();

        // 核心发光球
        const coreMat = new THREE.MeshPhongMaterial({
            color: 0xf1c40f,
            emissive: 0xf39c12,
            emissiveIntensity: 0.8,
            transparent: true,
            opacity: 0.9
        });
        const coreGeo = new THREE.SphereGeometry(0.25, 12, 12);
        const core = new THREE.Mesh(coreGeo, coreMat);
        core.position.y = 0.3;
        core.name = 'core';
        group.add(core);

        // 外圈光环
        const ringMat = new THREE.MeshPhongMaterial({
            color: 0xe74c3c,
            emissive: 0xe74c3c,
            emissiveIntensity: 0.6,
            transparent: true,
            opacity: 0.7
        });
        const ringGeo = new THREE.TorusGeometry(0.35, 0.06, 8, 12);
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.y = 0.3;
        ring.rotation.x = Math.PI / 2;
        ring.name = 'ring';
        group.add(ring);

        // 碎片粒子
        const particleMat = new THREE.MeshPhongMaterial({
            color: 0xf39c12,
            emissive: 0xf39c12,
            emissiveIntensity: 0.4,
            transparent: true,
            opacity: 0.8
        });
        const particleGeo = new THREE.SphereGeometry(0.05, 6, 6);

        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            const particle = new THREE.Mesh(particleGeo, particleMat);
            particle.position.set(
                Math.cos(angle) * 0.4,
                0.3,
                Math.sin(angle) * 0.4
            );
            particle.userData = {
                baseX: Math.cos(angle) * 0.4,
                baseZ: Math.sin(angle) * 0.4,
                angle: angle
            };
            particle.name = 'particle';
            group.add(particle);
        }

        return group;
    }

    // ==================== 地面格子 ====================
    createGroundTile(dark) {
        const color = dark ? 0x1a5c1a : 0x2d7d2d;
        const mat = this.getMaterial('ground' + (dark ? 'Dark' : 'Light'),
            () => new THREE.MeshLambertMaterial({ color: color }));
        const geo = new THREE.PlaneGeometry(0.98, 0.98);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.rotation.x = -Math.PI / 2;
        mesh.receiveShadow = true;
        return mesh;
    }

    // ==================== 道具模型 ====================
    createPowerUpModel(type) {
        const group = new THREE.Group();

        switch (type) {
            case 'fire':
                // 火焰道具 - 红色菱形
                const fireMat = new THREE.MeshPhongMaterial({
                    color: 0xe74c3c,
                    emissive: 0xe74c3c,
                    emissiveIntensity: 0.3
                });
                const fireGeo = new THREE.OctahedronGeometry(0.22, 0);
                const fireMesh = new THREE.Mesh(fireGeo, fireMat);
                fireMesh.position.y = 0.35;
                group.add(fireMesh);
                break;

            case 'bomb':
                // 额外炸弹道具 - 小炸弹图标
                const miniBombMat = new THREE.MeshPhongMaterial({ color: 0x2c3e50 });
                const miniBombGeo = new THREE.SphereGeometry(0.18, 8, 8);
                const miniBomb = new THREE.Mesh(miniBombGeo, miniBombMat);
                miniBomb.position.y = 0.35;
                group.add(miniBomb);
                // + 号
                const plusMat = new THREE.MeshPhongMaterial({ color: 0x2ecc71 });
                const plusHGeo = new THREE.BoxGeometry(0.25, 0.06, 0.06);
                const plusH = new THREE.Mesh(plusHGeo, plusMat);
                plusH.position.y = 0.65;
                group.add(plusH);
                const plusVGeo = new THREE.BoxGeometry(0.06, 0.06, 0.25);
                const plusV = new THREE.Mesh(plusVGeo, plusMat);
                plusV.position.y = 0.65;
                group.add(plusV);
                break;

            case 'speed':
                // 速度道具 - 绿色箭头
                const speedMat = new THREE.MeshPhongMaterial({
                    color: 0x2ecc71,
                    emissive: 0x27ae60,
                    emissiveIntensity: 0.2
                });
                const speedGeo = new THREE.ConeGeometry(0.2, 0.4, 4);
                const speedMesh = new THREE.Mesh(speedGeo, speedMat);
                speedMesh.position.y = 0.35;
                group.add(speedMesh);
                break;

            case 'shield':
                // 护盾道具 - 蓝色星光
                const shieldMat = new THREE.MeshPhongMaterial({
                    color: 0x3498db,
                    emissive: 0x2980b9,
                    emissiveIntensity: 0.3,
                    transparent: true,
                    opacity: 0.8
                });
                const shieldGeo = new THREE.IcosahedronGeometry(0.22, 0);
                const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
                shieldMesh.position.y = 0.35;
                group.add(shieldMesh);
                break;

            default:
                // 默认道具 - 金色方块
                const defaultMat = new THREE.MeshPhongMaterial({ color: 0xf1c40f });
                const defaultGeo = new THREE.BoxGeometry(0.3, 0.3, 0.3);
                const defaultMesh = new THREE.Mesh(defaultGeo, defaultMat);
                defaultMesh.position.y = 0.35;
                group.add(defaultMesh);
        }

        return group;
    }
}
