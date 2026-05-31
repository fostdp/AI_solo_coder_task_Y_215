const WeaponMechanics = (function() {
    'use strict';

    const CONSTANTS = {
        GRAVITY: 9.8,
        AIR_DENSITY: 1.225,
        DRAG_COEFFICIENT: 0.47,
        DEFAULT_TIME_STEP: 0.016
    };

    class Vector2D {
        constructor(x = 0, y = 0) {
            this.x = x;
            this.y = y;
        }

        add(v) {
            return new Vector2D(this.x + v.x, this.y + v.y);
        }

        sub(v) {
            return new Vector2D(this.x - v.x, this.y - v.y);
        }

        mul(scalar) {
            return new Vector2D(this.x * scalar, this.y * scalar);
        }

        dot(v) {
            return this.x * v.x + this.y * v.y;
        }

        magnitude() {
            return Math.sqrt(this.x * this.x + this.y * this.y);
        }

        normalize() {
            const mag = this.magnitude();
            return mag > 0 ? new Vector2D(this.x / mag, this.y / mag) : new Vector2D();
        }

        angle() {
            return Math.atan2(this.y, this.x);
        }

        clone() {
            return new Vector2D(this.x, this.y);
        }

        toArray() {
            return [this.x, this.y];
        }
    }

    class EnergyStore {
        constructor() {
            this.potentialEnergy = 0;
            this.kineticEnergy = 0;
            this.thermalEnergy = 0;
            this.soundEnergy = 0;
            this.history = [];
        }

        addPotential(energy) {
            this.potentialEnergy += energy;
            this.recordState();
        }

        addKinetic(energy) {
            this.kineticEnergy += energy;
            this.recordState();
        }

        convertPotentialToKinetic(amount) {
            const actual = Math.min(amount, this.potentialEnergy);
            this.potentialEnergy -= actual;
            this.kineticEnergy += actual;
            this.recordState();
            return actual;
        }

        dissipateKinetic(amount, toThermal = 0.7, toSound = 0.3) {
            const actual = Math.min(amount, this.kineticEnergy);
            this.kineticEnergy -= actual;
            this.thermalEnergy += actual * toThermal;
            this.soundEnergy += actual * toSound;
            this.recordState();
            return actual;
        }

        getTotal() {
            return this.potentialEnergy + this.kineticEnergy + this.thermalEnergy + this.soundEnergy;
        }

        getEfficiency() {
            const totalInput = this.getTotal();
            return totalInput > 0 ? this.kineticEnergy / totalInput : 0;
        }

        recordState() {
            this.history.push({
                timestamp: Date.now(),
                potential: this.potentialEnergy,
                kinetic: this.kineticEnergy,
                thermal: this.thermalEnergy,
                sound: this.soundEnergy
            });
            if (this.history.length > 1000) this.history.shift();
        }

        reset() {
            this.potentialEnergy = 0;
            this.kineticEnergy = 0;
            this.thermalEnergy = 0;
            this.soundEnergy = 0;
            this.history = [];
        }
    }

    class CounterweightEnergySystem {
        constructor(config = {}) {
            this.mass = config.mass || 800;
            this.armLengthRatio = config.armLengthRatio || 0.6;
            this.startAngle = config.startAngle || -Math.PI / 6;
            this.gravity = config.gravity || CONSTANTS.GRAVITY;
            this.energyStore = new EnergyStore();
            this.currentAngle = this.startAngle;
        }

        calculateDropDistance(targetAngle) {
            const drop = this.armLengthRatio * (Math.cos(this.startAngle) - Math.cos(targetAngle));
            return Math.max(0, drop);
        }

        calculatePotentialEnergy(angle) {
            const drop = this.calculateDropDistance(angle);
            return this.mass * this.gravity * drop;
        }

        calculateProjectileRise(angle, projectileArmRatio = 0.4) {
            return projectileArmRatio * (Math.sin(angle) - Math.sin(this.startAngle));
        }

        chargeToAngle(angle) {
            this.currentAngle = angle;
            const pe = this.calculatePotentialEnergy(angle);
            this.energyStore.reset();
            this.energyStore.addPotential(pe);
            return pe;
        }

        releaseToAngle(targetAngle, momentOfInertia) {
            const deltaPE = this.calculatePotentialEnergy(targetAngle) - 
                           this.calculatePotentialEnergy(this.currentAngle);
            
            const convertedEnergy = this.energyStore.convertPotentialToKinetic(Math.abs(deltaPE));
            
            const angularVelocity = Math.sqrt(2 * this.energyStore.kineticEnergy / momentOfInertia);
            
            this.currentAngle = targetAngle;
            
            return {
                angularVelocity,
                convertedEnergy,
                efficiency: this.energyStore.getEfficiency()
            };
        }

        getMomentOfInertia(projectileMass, projectileArmRatio = 0.4) {
            const cwMOI = this.mass * Math.pow(this.armLengthRatio, 2);
            const projMOI = projectileMass * Math.pow(projectileArmRatio, 2);
            return cwMOI + projMOI;
        }

        reset() {
            this.currentAngle = this.startAngle;
            this.energyStore.reset();
        }
    }

    class RigidBody {
        constructor(config = {}) {
            this.mass = config.mass || 1;
            this.position = config.position || new Vector2D();
            this.velocity = config.velocity || new Vector2D();
            this.acceleration = config.acceleration || new Vector2D();
            this.angle = config.angle || 0;
            this.angularVelocity = config.angularVelocity || 0;
            this.momentOfInertia = config.momentOfInertia || 1;
            this.forces = [];
            this.boundingBox = config.boundingBox || { width: 1, height: 1 };
        }

        applyForce(force) {
            this.forces.push(force);
        }

        applyImpulse(impulse) {
            this.velocity = this.velocity.add(impulse.mul(1 / this.mass));
        }

        update(dt, gravity = CONSTANTS.GRAVITY) {
            const gravityForce = new Vector2D(0, this.mass * gravity);
            this.forces.push(gravityForce);

            let totalForce = new Vector2D();
            this.forces.forEach(f => {
                totalForce = totalForce.add(f);
            });

            this.acceleration = totalForce.mul(1 / this.mass);
            this.velocity = this.velocity.add(this.acceleration.mul(dt));
            this.position = this.position.add(this.velocity.mul(dt));

            this.forces = [];

            return {
                position: this.position.clone(),
                velocity: this.velocity.clone(),
                acceleration: this.acceleration.clone()
            };
        }

        getKineticEnergy() {
            const translational = 0.5 * this.mass * this.velocity.magnitude() ** 2;
            const rotational = 0.5 * this.momentOfInertia * this.angularVelocity ** 2;
            return translational + rotational;
        }

        getAABB() {
            return {
                minX: this.position.x - this.boundingBox.width / 2,
                maxX: this.position.x + this.boundingBox.width / 2,
                minY: this.position.y - this.boundingBox.height / 2,
                maxY: this.position.y + this.boundingBox.height / 2
            };
        }

        clone() {
            return new RigidBody({
                mass: this.mass,
                position: this.position.clone(),
                velocity: this.velocity.clone(),
                acceleration: this.acceleration.clone(),
                angle: this.angle,
                angularVelocity: this.angularVelocity,
                momentOfInertia: this.momentOfInertia,
                boundingBox: { ...this.boundingBox }
            });
        }
    }

    class AirResistance {
        constructor(config = {}) {
            this.enabled = config.enabled !== false;
            this.airDensity = config.airDensity || CONSTANTS.AIR_DENSITY;
            this.dragCoefficient = config.dragCoefficient || CONSTANTS.DRAG_COEFFICIENT;
            this.windVelocity = config.windVelocity || new Vector2D();
        }

        calculateDragForce(rigidBody, crossSectionalArea = 0.1) {
            if (!this.enabled) return new Vector2D();

            const relativeVelocity = rigidBody.velocity.sub(this.windVelocity);
            const speed = relativeVelocity.magnitude();
            
            if (speed < 0.01) return new Vector2D();

            const dragMagnitude = 0.5 * this.airDensity * this.dragCoefficient * 
                                  crossSectionalArea * speed * speed;
            
            const dragDirection = relativeVelocity.normalize().mul(-1);
            
            return dragDirection.mul(dragMagnitude);
        }

        calculateReynoldsNumber(rigidBody, characteristicLength = 0.1) {
            const speed = rigidBody.velocity.magnitude();
            const kinematicViscosity = 1.5e-5;
            return speed * characteristicLength / kinematicViscosity;
        }

        setWind(velocity) {
            this.windVelocity = velocity instanceof Vector2D ? velocity : new Vector2D(velocity.x, velocity.y);
        }
    }

    class CollisionSystem {
        constructor(config = {}) {
            this.groundY = config.groundY || 0;
            this.walls = config.walls || [];
            this.collisionHandlers = new Map();
        }

        addWall(wall) {
            this.walls.push({
                x: wall.x,
                y: wall.y,
                width: wall.width,
                height: wall.height,
                health: wall.health || 100,
                maxHealth: wall.maxHealth || 100,
                material: wall.material || 'stone',
                damageThreshold: wall.damageThreshold || 10,
                onDamage: wall.onDamage || null
            });
        }

        checkGroundCollision(rigidBody) {
            const aabb = rigidBody.getAABB();
            if (aabb.maxY >= this.groundY) {
                return {
                    collided: true,
                    point: new Vector2D(rigidBody.position.x, this.groundY),
                    normal: new Vector2D(0, -1),
                    penetration: aabb.maxY - this.groundY,
                    surface: 'ground'
                };
            }
            return { collided: false };
        }

        checkWallCollision(rigidBody) {
            const aabb = rigidBody.getAABB();
            
            for (const wall of this.walls) {
                const wallAABB = {
                    minX: wall.x,
                    maxX: wall.x + wall.width,
                    minY: wall.y,
                    maxY: wall.y + wall.height
                };

                if (aabb.maxX > wallAABB.minX && aabb.minX < wallAABB.maxX &&
                    aabb.maxY > wallAABB.minY && aabb.minY < wallAABB.maxY) {
                    
                    const overlapX = Math.min(aabb.maxX - wallAABB.minX, wallAABB.maxX - aabb.minX);
                    const overlapY = Math.min(aabb.maxY - wallAABB.minY, wallAABB.maxY - aabb.minY);
                    
                    let normal, penetration;
                    if (overlapX < overlapY) {
                        normal = new Vector2D(rigidBody.position.x < wall.x + wall.width / 2 ? -1 : 1, 0);
                        penetration = overlapX;
                    } else {
                        normal = new Vector2D(0, rigidBody.position.y < wall.y + wall.height / 2 ? -1 : 1);
                        penetration = overlapY;
                    }

                    return {
                        collided: true,
                        point: rigidBody.position.clone(),
                        normal,
                        penetration,
                        surface: 'wall',
                        wall
                    };
                }
            }
            return { collided: false };
        }

        calculateDamage(projectile, collision) {
            if (!collision.collided) return { damage: 0, effective: false };

            const impactVelocity = projectile.velocity.magnitude();
            const impactAngle = Math.abs(projectile.velocity.angle() - collision.normal.angle());
            const impactKE = projectile.getKineticEnergy();
            
            const angleFactor = 1 + Math.sin(impactAngle) * 2;
            const massFactor = 1 + (projectile.mass / 100);
            const damage = (impactKE / 1000 / 8) * angleFactor * massFactor;
            
            const effective = damage > (collision.wall?.damageThreshold || 10);
            
            return {
                damage,
                effective,
                impactVelocity,
                impactAngle: impactAngle * 180 / Math.PI,
                impactKE,
                angleFactor,
                massFactor
            };
        }

        resolveCollision(projectile, collision, restitution = 0.3) {
            if (!collision.collided) return null;

            const damageInfo = this.calculateDamage(projectile, collision);

            if (collision.surface === 'wall' && collision.wall) {
                if (damageInfo.effective) {
                    collision.wall.health = Math.max(0, collision.wall.health - damageInfo.damage);
                    if (collision.wall.onDamage) {
                        collision.wall.onDamage(damageInfo);
                    }
                }
            }

            const normal = collision.normal;
            const velocityDotNormal = projectile.velocity.dot(normal);
            
            if (velocityDotNormal < 0) {
                const impulse = normal.mul(-(1 + restitution) * velocityDotNormal * projectile.mass);
                projectile.applyImpulse(impulse);
                
                const positionCorrection = normal.mul(collision.penetration * 0.8);
                projectile.position = projectile.position.add(positionCorrection);
            }

            return {
                damage: damageInfo,
                resolved: true,
                newVelocity: projectile.velocity.clone()
            };
        }

        resetWalls() {
            this.walls.forEach(wall => {
                wall.health = wall.maxHealth;
            });
        }
    }

    class ProjectileTrajectory {
        constructor(config = {}) {
            this.projectile = null;
            this.airResistance = new AirResistance(config.airResistance);
            this.points = [];
            this.maxPoints = config.maxPoints || 500;
            this.timeStep = config.timeStep || CONSTANTS.DEFAULT_TIME_STEP;
        }

        start(projectileConfig, startPosition, startVelocity) {
            this.projectile = new RigidBody({
                mass: projectileConfig.mass,
                position: new Vector2D(startPosition.x, startPosition.y),
                velocity: new Vector2D(startVelocity.x, startVelocity.y),
                boundingBox: {
                    width: Math.sqrt(projectileConfig.mass) * 0.1,
                    height: Math.sqrt(projectileConfig.mass) * 0.1
                }
            });
            
            this.points = [];
            this.recordPoint(0);
            return this.projectile;
        }

        step(time = 0) {
            if (!this.projectile) return null;

            const crossSectionalArea = Math.PI * Math.pow(this.projectile.boundingBox.width / 2, 2);
            const dragForce = this.airResistance.calculateDragForce(this.projectile, crossSectionalArea);
            this.projectile.applyForce(dragForce);

            const state = this.projectile.update(this.timeStep);
            
            this.recordPoint(time);

            return {
                ...state,
                kineticEnergy: this.projectile.getKineticEnergy(),
                dragForce: dragForce,
                reynoldsNumber: this.airResistance.calculateReynoldsNumber(this.projectile)
            };
        }

        recordPoint(time) {
            if (this.points.length >= this.maxPoints) return;
            
            this.points.push({
                time,
                x: this.projectile.position.x,
                y: this.projectile.position.y,
                vx: this.projectile.velocity.x,
                vy: this.projectile.velocity.y,
                speed: this.projectile.velocity.magnitude(),
                kineticEnergy: this.projectile.getKineticEnergy(),
                angle: this.projectile.velocity.angle() * 180 / Math.PI
            });
        }

        getMaxHeight() {
            if (this.points.length === 0) return 0;
            return Math.max(...this.points.map(p => -p.y));
        }

        getRange() {
            if (this.points.length === 0) return 0;
            return this.points[this.points.length - 1].x - this.points[0].x;
        }

        getFlightTime() {
            if (this.points.length === 0) return 0;
            return this.points[this.points.length - 1].time;
        }

        reset() {
            this.projectile = null;
            this.points = [];
        }
    }

    class TrebuchetModel {
        constructor(config = {}) {
            this.config = {
                counterweight: config.counterweight || 800,
                armLength: config.armLength || 12,
                projectileMass: config.projectileMass || 60,
                launchAngle: config.launchAngle || 45,
                ...config
            };

            this.counterweightSystem = new CounterweightEnergySystem({
                mass: this.config.counterweight,
                armLengthRatio: 0.6,
                startAngle: -Math.PI / 6
            });

            this.trajectory = new ProjectileTrajectory({
                maxPoints: 500,
                airResistance: { enabled: true }
            });

            this.collisionSystem = new CollisionSystem({
                groundY: 0
            });

            this.state = {
                phase: 'ready',
                currentAngle: -Math.PI / 6,
                isLoaded: true,
                impactData: null
            };
        }

        calculateLaunchPhysics() {
            const launchAngleRad = this.config.launchAngle * Math.PI / 180;
            const projectileArmRatio = 0.4;
            const projectileArmLength = this.config.armLength * projectileArmRatio;

            this.counterweightSystem.mass = this.config.counterweight;
            this.counterweightSystem.armLengthRatio = 0.6;
            
            const momentOfInertia = this.counterweightSystem.getMomentOfInertia(
                this.config.projectileMass,
                projectileArmRatio
            );

            this.counterweightSystem.chargeToAngle(launchAngleRad);
            
            const projectileRise = this.counterweightSystem.calculateProjectileRise(
                launchAngleRad,
                projectileArmRatio
            );
            const projectilePE = this.config.projectileMass * CONSTANTS.GRAVITY * projectileRise;
            this.counterweightSystem.energyStore.potentialEnergy -= projectilePE;
            this.counterweightSystem.energyStore.kineticEnergy += projectilePE * 0.5;

            const result = this.counterweightSystem.releaseToAngle(launchAngleRad, momentOfInertia);
            
            const releaseVelocity = result.angularVelocity * projectileArmLength;
            const vx = releaseVelocity * Math.cos(launchAngleRad);
            const vy = releaseVelocity * Math.sin(launchAngleRad);

            const timeOfFlight = this.calculateTimeOfFlight(vx, vy, 3 + projectileRise);
            const range = vx * timeOfFlight;
            const maxHeight = 3 + projectileRise + (vy * vy) / (2 * CONSTANTS.GRAVITY);
            const impactVelocity = Math.sqrt(vx * vx + Math.pow(vy + CONSTANTS.GRAVITY * timeOfFlight, 2));
            const impactPower = 0.5 * this.config.projectileMass * impactVelocity * impactVelocity / 1000;

            return {
                releaseVelocity,
                vx,
                vy,
                range,
                maxHeight,
                impactPower,
                impactVelocity,
                timeOfFlight,
                angularVelocity: result.angularVelocity,
                potentialEnergy: this.counterweightSystem.energyStore.potentialEnergy + 
                                 this.counterweightSystem.energyStore.kineticEnergy,
                kineticEnergy: this.counterweightSystem.energyStore.kineticEnergy,
                efficiency: result.efficiency,
                launchHeight: 3 + projectileRise,
                counterweightDrop: this.counterweightSystem.calculateDropDistance(launchAngleRad)
            };
        }

        calculateTimeOfFlight(vx, vy, launchHeight) {
            const g = CONSTANTS.GRAVITY;
            return (vy + Math.sqrt(vy * vy + 2 * g * launchHeight)) / g;
        }

        simulateTrajectory() {
            const physics = this.calculateLaunchPhysics();
            
            const startPos = { x: 0, y: -physics.launchHeight };
            const startVel = { x: physics.vx, y: -physics.vy };

            this.trajectory.start(
                { mass: this.config.projectileMass },
                startPos,
                startVel
            );

            let time = 0;
            const maxTime = 60;
            let collisionResult = null;

            while (time < maxTime) {
                time += this.trajectory.timeStep;
                const state = this.trajectory.step(time);
                
                if (!state) break;

                const groundCollision = this.collisionSystem.checkGroundCollision(
                    this.trajectory.projectile
                );
                if (groundCollision.collided) {
                    collisionResult = this.collisionSystem.resolveCollision(
                        this.trajectory.projectile,
                        groundCollision,
                        0.2
                    );
                    this.state.impactData = {
                        ...collisionResult.damage,
                        impactPoint: groundCollision.point,
                        time
                    };
                    break;
                }

                const wallCollision = this.collisionSystem.checkWallCollision(
                    this.trajectory.projectile
                );
                if (wallCollision.collided) {
                    collisionResult = this.collisionSystem.resolveCollision(
                        this.trajectory.projectile,
                        wallCollision,
                        0.1
                    );
                    this.state.impactData = {
                        ...collisionResult.damage,
                        impactPoint: wallCollision.point,
                        wallHealth: wallCollision.wall.health,
                        time
                    };
                    break;
                }
            }

            return {
                physics,
                trajectory: this.trajectory.points,
                impact: this.state.impactData,
                maxHeight: this.trajectory.getMaxHeight(),
                range: this.trajectory.getRange(),
                flightTime: this.trajectory.getFlightTime()
            };
        }

        setWall(x, y, width, height, health = 100) {
            this.collisionSystem.walls = [];
            this.collisionSystem.addWall({ x, y, width, height, health, maxHealth: health });
        }

        updateConfig(newConfig) {
            Object.assign(this.config, newConfig);
            this.reset();
        }

        reset() {
            this.counterweightSystem.reset();
            this.trajectory.reset();
            this.collisionSystem.resetWalls();
            this.state = {
                phase: 'ready',
                currentAngle: -Math.PI / 6,
                isLoaded: true,
                impactData: null
            };
        }
    }

    class WeaponMechanicsFramework {
        constructor() {
            this.weapons = new Map();
            this.projectiles = [];
            this.activeWeapon = null;
        }

        createTrebuchet(id, config = {}) {
            const trebuchet = new TrebuchetModel(config);
            this.weapons.set(id, trebuchet);
            if (!this.activeWeapon) {
                this.activeWeapon = trebuchet;
            }
            return trebuchet;
        }

        getWeapon(id) {
            return this.weapons.get(id);
        }

        setActiveWeapon(id) {
            const weapon = this.weapons.get(id);
            if (weapon) {
                this.activeWeapon = weapon;
            }
            return weapon;
        }

        removeWeapon(id) {
            if (this.activeWeapon === this.weapons.get(id)) {
                this.activeWeapon = null;
            }
            return this.weapons.delete(id);
        }

        static get CONSTANTS() {
            return CONSTANTS;
        }
    }

    return {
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
    };
})();

if (typeof module !== 'undefined' && module.exports) {
    module.exports = WeaponMechanics;
}