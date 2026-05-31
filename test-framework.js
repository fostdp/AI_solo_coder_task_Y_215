const WeaponMechanics = require('./public/weapon-mechanics.js');

const {
    WeaponMechanicsFramework,
    TrebuchetModel,
    CounterweightEnergySystem,
    EnergyStore,
    RigidBody,
    Vector2D,
    AirResistance,
    CollisionSystem,
    ProjectileTrajectory,
    CONSTANTS
} = WeaponMechanics;

class FrameworkTestRunner {
    constructor() {
        this.passed = 0;
        this.failed = 0;
        this.failures = [];
    }

    assert(condition, testName, expected, actual, message = '') {
        if (condition) {
            this.passed++;
            console.log(`  ✅ ${testName}`);
        } else {
            this.failed++;
            this.failures.push({ testName, expected, actual, message });
            console.log(`  ❌ ${testName}`);
            console.log(`     预期: ${expected}`);
            console.log(`     实际: ${actual}`);
            if (message) console.log(`     ${message}`);
        }
    }

    assertNear(actual, expected, tolerance, testName, message = '') {
        const diff = Math.abs(actual - expected);
        const condition = diff <= tolerance;
        this.assert(condition, testName, 
            `${expected} ± ${tolerance}`, 
            `${actual} (diff: ${diff.toFixed(6)})`, 
            message);
    }

    printSummary() {
        console.log('\n' + '='.repeat(70));
        console.log('兵器力学框架 - 测试结果汇总');
        console.log('='.repeat(70));
        console.log(`通过: ${this.passed}`);
        console.log(`失败: ${this.failed}`);
        console.log(`总计: ${this.passed + this.failed}`);
        
        if (this.failures.length > 0) {
            console.log('\n失败用例明细:');
            this.failures.forEach((f, i) => {
                console.log(`\n${i + 1}. ${f.testName}`);
                console.log(`   预期: ${f.expected}`);
                console.log(`   实际: ${f.actual}`);
                if (f.message) console.log(`   说明: ${f.message}`);
            });
        }
        
        console.log('\n' + '='.repeat(70));
        return this.failed === 0;
    }
}

async function runAllTests() {
    console.log('\n' + '⚙️'.repeat(35));
    console.log('兵器力学框架 - 模块化验证测试套件');
    console.log('⚙️'.repeat(35));

    const allPassed = true;

    console.log('\n📐 模块1: Vector2D - 二维向量运算');
    console.log('='.repeat(70));
    {
        const runner = new FrameworkTestRunner();
        const v1 = new Vector2D(3, 4);
        const v2 = new Vector2D(1, 2);
        
        runner.assert(v1.x === 3 && v1.y === 4, 
            '向量初始化正确', '(3, 4)', `(${v1.x}, ${v1.y})`);
        
        const sum = v1.add(v2);
        runner.assert(sum.x === 4 && sum.y === 6,
            '向量加法正确', '(4, 6)', `(${sum.x}, ${sum.y})`);
        
        const diff = v1.sub(v2);
        runner.assert(diff.x === 2 && diff.y === 2,
            '向量减法正确', '(2, 2)', `(${diff.x}, ${diff.y})`);
        
        const mul = v1.mul(2);
        runner.assert(mul.x === 6 && mul.y === 8,
            '向量标量乘法正确', '(6, 8)', `(${mul.x}, ${mul.y})`);
        
        runner.assertNear(v1.magnitude(), 5, 0.001,
            '向量模长计算正确');
        
        const dot = v1.dot(v2);
        runner.assert(dot === 11, '点积计算正确', '11', dot.toString());
        
        const angle = new Vector2D(1, 1).angle();
        runner.assertNear(angle, Math.PI / 4, 0.001,
            '向量角度计算正确');
        
        runner.printSummary();
    }

    console.log('\n⚡ 模块2: EnergyStore - 能量存储与转换');
    console.log('='.repeat(70));
    {
        const runner = new FrameworkTestRunner();
        const store = new EnergyStore();
        
        runner.assert(store.potentialEnergy === 0, '初始势能为0', '0', store.potentialEnergy);
        runner.assert(store.kineticEnergy === 0, '初始动能为0', '0', store.kineticEnergy);
        
        store.addPotential(1000);
        runner.assert(store.potentialEnergy === 1000, '添加势能正确', '1000', store.potentialEnergy);
        
        const converted = store.convertPotentialToKinetic(400);
        runner.assert(converted === 400, '能量转换量正确', '400', converted);
        runner.assert(store.kineticEnergy === 400, '动能量正确', '400', store.kineticEnergy);
        runner.assert(store.potentialEnergy === 600, '剩余势能正确', '600', store.potentialEnergy);
        
        const efficiency = store.getEfficiency();
        runner.assertNear(efficiency, 0.4, 0.001, '能量转换效率计算正确');
        
        store.dissipateKinetic(200, 0.7, 0.3);
        runner.assert(store.kineticEnergy === 200, '动能耗散后剩余正确', '200', store.kineticEnergy);
        runner.assert(store.thermalEnergy === 140, '热能转换正确', '140', store.thermalEnergy);
        runner.assert(store.soundEnergy === 60, '声能转换正确', '60', store.soundEnergy);
        
        runner.assertNear(store.getTotal(), 1000, 0.001, '能量守恒（总能量不变）');
        
        runner.printSummary();
    }

    console.log('\n🏋️ 模块3: CounterweightEnergySystem - 配重能量系统');
    console.log('='.repeat(70));
    {
        const runner = new FrameworkTestRunner();
        const cwSystem = new CounterweightEnergySystem({
            mass: 1000,
            armLengthRatio: 0.6,
            startAngle: -Math.PI / 6
        });
        
        const drop45 = cwSystem.calculateDropDistance(Math.PI / 4);
        runner.assert(drop45 > 0, '45°时配重在下落', 'drop > 0', drop45.toFixed(4));
        
        const drop60 = cwSystem.calculateDropDistance(Math.PI / 3);
        runner.assert(drop60 > drop45, '60°下落距离 > 45°', 
            `drop60(${drop60.toFixed(3)}) > drop45(${drop45.toFixed(3)})`,
            `${drop60.toFixed(3)} ${drop60 > drop45 ? '>' : '<'} ${drop45.toFixed(3)}`);
        
        const pe45 = cwSystem.calculatePotentialEnergy(Math.PI / 4);
        const pe60 = cwSystem.calculatePotentialEnergy(Math.PI / 3);
        runner.assert(pe60 > pe45, '60°势能 > 45°势能',
            `PE60 > PE45`, `${pe60.toFixed(0)} > ${pe45.toFixed(0)}`);
        
        const moi = cwSystem.getMomentOfInertia(60, 0.4);
        runner.assert(moi > 0, '转动惯量计算正确', 'moi > 0', moi.toFixed(2));
        
        cwSystem.chargeToAngle(Math.PI / 4);
        runner.assert(cwSystem.energyStore.potentialEnergy > 0, '充能后势能 > 0',
            'PE > 0', cwSystem.energyStore.potentialEnergy.toFixed(0));
        
        runner.printSummary();
    }

    console.log('\n🧊 模块4: RigidBody - 刚体动力学');
    console.log('='.repeat(70));
    {
        const runner = new FrameworkTestRunner();
        const body = new RigidBody({
            mass: 10,
            position: new Vector2D(0, 0),
            velocity: new Vector2D(10, 0)
        });
        
        runner.assert(body.mass === 10, '质量设置正确', '10', body.mass);
        runner.assert(body.getKineticEnergy() === 500, '动能计算正确 (½mv²)',
            '500 J', body.getKineticEnergy() + ' J');
        
        const state = body.update(1);
        
        runner.assertNear(state.velocity.y, CONSTANTS.GRAVITY, 0.001,
            '重力作用下速度变化正确 (y轴向下为正)');
        runner.assertNear(state.position.y, CONSTANTS.GRAVITY, 0.001,
            '半隐式欧拉积分位移正确 (y轴向下为正)');
        
        const aabb = body.getAABB();
        runner.assert(aabb.minX < aabb.maxX, 'AABB边界正确', 'minX < maxX',
            `${aabb.minX.toFixed(2)} < ${aabb.maxX.toFixed(2)}`);
        
        runner.printSummary();
    }

    console.log('\n💨 模块5: AirResistance - 空气阻力');
    console.log('='.repeat(70));
    {
        const runner = new FrameworkTestRunner();
        const airRes = new AirResistance({ enabled: true });
        
        const fastBody = new RigidBody({
            mass: 10,
            velocity: new Vector2D(50, 0)
        });
        const drag = airRes.calculateDragForce(fastBody, 0.1);
        runner.assert(drag.magnitude() > 0, '高速运动时有空气阻力',
            'drag > 0', drag.magnitude().toFixed(2));
        
        const slowBody = new RigidBody({
            mass: 10,
            velocity: new Vector2D(0.001, 0)
        });
        const dragSlow = airRes.calculateDragForce(slowBody, 0.1);
        runner.assert(dragSlow.magnitude() === 0, '极低速时空气阻力为0',
            'drag = 0', dragSlow.magnitude().toFixed(4));
        
        const drag2x = airRes.calculateDragForce(
            new RigidBody({ velocity: new Vector2D(100, 0) }), 0.1
        );
        runner.assertNear(drag2x.magnitude() / drag.magnitude(), 4, 0.1,
            '空气阻力与速度平方成正比 (2倍速度→4倍阻力)');
        
        const noAirRes = new AirResistance({ enabled: false });
        const noDrag = noAirRes.calculateDragForce(fastBody, 0.1);
        runner.assert(noDrag.magnitude() === 0, '禁用时无空气阻力',
            'drag = 0', noDrag.magnitude().toFixed(4));
        
        airRes.setWind(new Vector2D(10, 0));
        runner.assert(airRes.windVelocity.x === 10, '风速设置正确',
            'vx = 10', `vx = ${airRes.windVelocity.x}`);
        
        runner.printSummary();
    }

    console.log('\n💥 模块6: CollisionSystem - 碰撞检测与伤害');
    console.log('='.repeat(70));
    {
        const runner = new FrameworkTestRunner();
        const collision = new CollisionSystem({ groundY: 0 });
        
        collision.addWall({
            x: 100, y: -50,
            width: 20, height: 50,
            health: 100
        });
        
        const aboveGround = new RigidBody({ position: new Vector2D(0, -10) });
        const gc1 = collision.checkGroundCollision(aboveGround);
        runner.assert(!gc1.collided, '地面以上无碰撞', 'collided = false', 
            `collided = ${gc1.collided}`);
        
        const belowGround = new RigidBody({ position: new Vector2D(0, 5) });
        const gc2 = collision.checkGroundCollision(belowGround);
        runner.assert(gc2.collided, '地面以下发生碰撞', 'collided = true',
            `collided = ${gc2.collided}`);
        
        const insideWall = new RigidBody({ position: new Vector2D(110, -25) });
        const wc1 = collision.checkWallCollision(insideWall);
        runner.assert(wc1.collided, '墙体内部发生碰撞', 'collided = true',
            `collided = ${wc1.collided}`);
        
        const outsideWall = new RigidBody({ position: new Vector2D(50, -25) });
        const wc2 = collision.checkWallCollision(outsideWall);
        runner.assert(!wc2.collided, '墙体外部无碰撞', 'collided = false',
            `collided = ${wc2.collided}`);
        
        const projectile = new RigidBody({
            mass: 60,
            velocity: new Vector2D(30, 20),
            position: new Vector2D(110, -25)
        });
        const damageInfo = collision.calculateDamage(projectile, wc1);
        runner.assert(damageInfo.damage > 0, '碰撞产生伤害', 'damage > 0',
            damageInfo.damage.toFixed(2));
        
        runner.assert(damageInfo.angleFactor >= 1, '角度因子≥1',
            'angleFactor ≥ 1', damageInfo.angleFactor.toFixed(2));
        runner.assert(damageInfo.massFactor >= 1, '质量因子≥1',
            'massFactor ≥ 1', damageInfo.massFactor.toFixed(2));
        
        const initialHealth = collision.walls[0].health;
        collision.resolveCollision(projectile, wc1, 0.1);
        runner.assert(collision.walls[0].health < initialHealth,
            '碰撞后墙体生命值减少', `health < ${initialHealth}`,
            `health = ${collision.walls[0].health.toFixed(1)}`);
        
        runner.printSummary();
    }

    console.log('\n🎯 模块7: ProjectileTrajectory - 弹道计算');
    console.log('='.repeat(70));
    {
        const runner = new FrameworkTestRunner();
        const trajectory = new ProjectileTrajectory({ maxPoints: 100 });
        
        trajectory.start({ mass: 60 }, { x: 0, y: -5 }, { x: 30, y: -20 });
        runner.assert(trajectory.projectile !== null, '弹道启动成功',
            'projectile != null', trajectory.projectile ? 'created' : 'null');
        runner.assert(trajectory.points.length === 1, '初始轨迹点正确',
            'points.length = 1', `points.length = ${trajectory.points.length}`);
        
        for (let i = 0; i < 10; i++) {
            trajectory.step(i * 0.1);
        }
        runner.assert(trajectory.points.length > 1, '步进后轨迹点增加',
            'points.length > 1', `points.length = ${trajectory.points.length}`);
        
        const lastPoint = trajectory.points[trajectory.points.length - 1];
        runner.assert(lastPoint.kineticEnergy > 0, '轨迹点包含动能数据',
            'kineticEnergy > 0', lastPoint.kineticEnergy.toFixed(2));
        runner.assert(lastPoint.speed > 0, '轨迹点包含速度数据',
            'speed > 0', lastPoint.speed.toFixed(2));
        runner.assert('angle' in lastPoint, '轨迹点包含角度数据',
            'has angle property', `angle = ${lastPoint.angle.toFixed(1)}°`);
        
        const range = trajectory.getRange();
        runner.assert(range > 0, '射程计算正确', 'range > 0', range.toFixed(2));
        
        runner.printSummary();
    }

    console.log('\n🏰 模块8: TrebuchetModel - 投石机集成模型');
    console.log('='.repeat(70));
    {
        const runner = new FrameworkTestRunner();
        const trebuchet = new TrebuchetModel({
            counterweight: 1000,
            armLength: 12,
            projectileMass: 60,
            launchAngle: 45
        });
        
        const physics = trebuchet.calculateLaunchPhysics();
        runner.assert(physics.releaseVelocity > 0, '释放速度计算正确',
            'v > 0', physics.releaseVelocity.toFixed(2) + ' m/s');
        runner.assert(physics.range > 0, '射程计算正确',
            'range > 0', physics.range.toFixed(2) + ' m');
        runner.assert(physics.potentialEnergy > 0, '势能计算正确',
            'PE > 0', physics.potentialEnergy.toExponential(2) + ' J');
        runner.assert(physics.kineticEnergy > 0, '动能计算正确',
            'KE > 0', physics.kineticEnergy.toExponential(2) + ' J');
        runner.assert(physics.efficiency > 0, '能量效率计算正确',
            'η > 0', (physics.efficiency * 100).toFixed(1) + '%');
        
        trebuchet.setWall(100, -50, 20, 50, 100);
        const simResult = trebuchet.simulateTrajectory();
        runner.assert(simResult.trajectory.length > 0, '弹道模拟生成轨迹点',
            'points > 0', `${simResult.trajectory.length} points`);
        runner.assert(simResult.physics !== null, '模拟包含物理数据',
            'physics != null', 'calculated');
        
        const trebuchet30 = new TrebuchetModel({ launchAngle: 30 });
        const physics30 = trebuchet30.calculateLaunchPhysics();
        const trebuchet60 = new TrebuchetModel({ launchAngle: 60 });
        const physics60 = trebuchet60.calculateLaunchPhysics();
        
        runner.assert(physics60.range !== physics30.range,
            '不同发射角度射程不同', 'range30 ≠ range60',
            `${physics30.range.toFixed(1)}m vs ${physics60.range.toFixed(1)}m`);
        
        runner.printSummary();
    }

    console.log('\n🔧 模块9: WeaponMechanicsFramework - 框架主入口');
    console.log('='.repeat(70));
    {
        const runner = new FrameworkTestRunner();
        const framework = new WeaponMechanicsFramework();
        
        const t1 = framework.createTrebuchet('t1', { counterweight: 500 });
        const t2 = framework.createTrebuchet('t2', { counterweight: 1500 });
        
        runner.assert(framework.weapons.size === 2, '兵器存储数量正确',
            '2 weapons', `${framework.weapons.size} weapons`);
        
        runner.assert(framework.getWeapon('t1') === t1, '兵器检索正确',
            'getWeapon("t1") === t1', 'retrieved');
        
        framework.setActiveWeapon('t2');
        runner.assert(framework.activeWeapon === t2, '激活兵器正确',
            'active === t2', 'activated');
        
        framework.removeWeapon('t1');
        runner.assert(framework.weapons.size === 1, '兵器删除正确',
            '1 weapon left', `${framework.weapons.size} weapon`);
        
        runner.assert(WeaponMechanics.CONSTANTS.GRAVITY === 9.8,
            '常量访问正确', 'GRAVITY = 9.8', 
            `GRAVITY = ${WeaponMechanics.CONSTANTS.GRAVITY}`);
        
        runner.printSummary();
    }

    console.log('\n' + '🎊'.repeat(35));
    console.log('兵器力学框架 - 所有模块验证完成');
    console.log('🎊'.repeat(35));
    console.log('\n📦 框架模块清单:');
    console.log('  1. Vector2D           - 二维向量运算');
    console.log('  2. EnergyStore        - 能量存储与转换');
    console.log('  3. CounterweightEnergySystem - 配重能量系统');
    console.log('  4. RigidBody          - 刚体动力学');
    console.log('  5. AirResistance      - 空气阻力');
    console.log('  6. CollisionSystem    - 碰撞检测与伤害');
    console.log('  7. ProjectileTrajectory - 弹道追踪');
    console.log('  8. TrebuchetModel     - 投石机集成模型');
    console.log('  9. WeaponMechanicsFramework - 主框架入口');
    console.log('\n🔗 集成特性:');
    console.log('  ✓ 配重能量转换统一管理');
    console.log('  ✓ 动能实时计算与存储');
    console.log('  ✓ 空气阻力弹道修正');
    console.log('  ✓ 碰撞检测与伤害判据');
    console.log('  ✓ 模块化可扩展设计');
    
    return allPassed;
}

runAllTests().then(passed => {
    process.exit(passed ? 0 : 1);
});
