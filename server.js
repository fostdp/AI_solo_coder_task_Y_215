const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const db = new sqlite3.Database('./trebuchet.db', (err) => {
  if (err) {
    console.error('数据库连接失败:', err.message);
  } else {
    console.log('已连接到SQLite数据库');
    initDatabase();
  }
});

const ANCIENT_WEAPONS = [
  {
    name: '回回炮',
    type: 'trebuchet',
    origin: '蒙古帝国',
    era: '13世纪',
    description: '元军西征时引入的大型配重式投石机，曾用于攻陷襄阳城',
    counterweight: 5000,
    armLength: 18,
    projectileWeight: 150,
    maxRange: 400,
    accuracy: 0.6,
    reloadTime: 30,
    crewSize: 20,
    damageRating: 95,
    historical_significance: '改变了中世纪攻城战格局',
    is_preset: 1
  },
  {
    name: '襄阳炮',
    type: 'trebuchet',
    origin: '南宋',
    era: '12世纪',
    description: '南宋守军研制的防守型投石机，射程较近但精度较高',
    counterweight: 2000,
    armLength: 12,
    projectileWeight: 80,
    maxRange: 250,
    accuracy: 0.8,
    reloadTime: 15,
    crewSize: 10,
    damageRating: 70,
    historical_significance: '南宋城防体系的核心武器',
    is_preset: 1
  },
  {
    name: '抛石机',
    type: 'traction',
    origin: '中国',
    era: '春秋时期',
    description: '人力牵引式抛石机，是最早的攻城器械之一',
    counterweight: 0,
    armLength: 8,
    projectileWeight: 30,
    maxRange: 150,
    accuracy: 0.5,
    reloadTime: 5,
    crewSize: 50,
    damageRating: 40,
    historical_significance: '人类最早的远程攻城武器',
    is_preset: 1
  },
  {
    name: '配重投石机',
    type: 'trebuchet',
    origin: '中东',
    era: '12世纪',
    description: '标准配重式投石机，十字军东征时期广泛使用',
    counterweight: 3000,
    armLength: 15,
    projectileWeight: 100,
    maxRange: 350,
    accuracy: 0.7,
    reloadTime: 20,
    crewSize: 15,
    damageRating: 85,
    historical_significance: '中世纪欧洲攻城战主力武器',
    is_preset: 1
  },
  {
    name: '旋风炮',
    type: 'trebuchet',
    origin: '北宋',
    era: '11世纪',
    description: '可旋转底座的投石机，能快速调整射击方向',
    counterweight: 1500,
    armLength: 10,
    projectileWeight: 50,
    maxRange: 200,
    accuracy: 0.65,
    reloadTime: 12,
    crewSize: 12,
    damageRating: 60,
    historical_significance: '世界上最早的可旋转投石机',
    is_preset: 1
  },
  {
    name: '七梢炮',
    type: 'traction',
    origin: '唐朝',
    era: '7世纪',
    description: '大型人力抛石机，需百人操作，破坏力巨大',
    counterweight: 0,
    armLength: 12,
    projectileWeight: 120,
    maxRange: 180,
    accuracy: 0.4,
    reloadTime: 25,
    crewSize: 100,
    damageRating: 75,
    historical_significance: '盛唐时期国力的象征',
    is_preset: 1
  }
];

function initDatabase() {
  db.serialize(() => {
    db.run(`
      CREATE TABLE IF NOT EXISTS ancient_weapons (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        type TEXT NOT NULL,
        origin TEXT,
        era TEXT,
        description TEXT,
        counterweight REAL NOT NULL,
        armLength REAL NOT NULL,
        projectileWeight REAL NOT NULL,
        maxRange REAL,
        accuracy REAL,
        reloadTime REAL,
        crewSize INTEGER,
        damageRating REAL,
        historical_significance TEXT,
        is_preset BOOLEAN DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS weapons (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        ancient_weapon_id INTEGER,
        counterweight REAL NOT NULL,
        armLength REAL NOT NULL,
        projectileWeight REAL NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (ancient_weapon_id) REFERENCES ancient_weapons(id)
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS trajectories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        weapon_id INTEGER,
        ancient_weapon_id INTEGER,
        startX REAL NOT NULL,
        startY REAL NOT NULL,
        velocityX REAL NOT NULL,
        velocityY REAL NOT NULL,
        maxHeight REAL NOT NULL,
        range REAL NOT NULL,
        impactPower REAL NOT NULL,
        hitWall BOOLEAN NOT NULL,
        wallDamage REAL,
        snapshot TEXT NOT NULL,
        releaseVelocity REAL,
        launchAngle REAL,
        potentialEnergy REAL,
        kineticEnergy REAL,
        swingAngle REAL,
        impactAngle REAL,
        impactVelocity REAL,
        impactKineticEnergy REAL,
        verticalFactor REAL,
        airResistanceEnabled BOOLEAN DEFAULT 1,
        dragForce REAL,
        reynoldsNumber REAL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (weapon_id) REFERENCES weapons(id),
        FOREIGN KEY (ancient_weapon_id) REFERENCES ancient_weapons(id)
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS performance_comparisons (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        weapon_ids TEXT NOT NULL,
        metric TEXT NOT NULL,
        results TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    const stmt = db.prepare('INSERT OR IGNORE INTO ancient_weapons (name, type, origin, era, description, counterweight, armLength, projectileWeight, maxRange, accuracy, reloadTime, crewSize, damageRating, historical_significance, is_preset) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    ANCIENT_WEAPONS.forEach(weapon => {
      stmt.run(
        weapon.name, weapon.type, weapon.origin, weapon.era, weapon.description,
        weapon.counterweight, weapon.armLength, weapon.projectileWeight,
        weapon.maxRange, weapon.accuracy, weapon.reloadTime, weapon.crewSize,
        weapon.damageRating, weapon.historical_significance, weapon.is_preset
      );
    });
    stmt.finalize();

    console.log('数据库初始化完成，已载入', ANCIENT_WEAPONS.length, '种古代兵器');
  });
}

app.get('/api/ancient-weapons', (req, res) => {
  const { type, origin } = req.query;
  let sql = 'SELECT * FROM ancient_weapons WHERE 1=1';
  const params = [];
  
  if (type) {
    sql += ' AND type = ?';
    params.push(type);
  }
  if (origin) {
    sql += ' AND origin = ?';
    params.push(origin);
  }
  
  sql += ' ORDER BY damageRating DESC';
  
  db.all(sql, params, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

app.get('/api/ancient-weapons/:id', (req, res) => {
  db.get('SELECT * FROM ancient_weapons WHERE id = ?', [req.params.id], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (row) {
      res.json(row);
    } else {
      res.status(404).json({ error: '古代兵器未找到' });
    }
  });
});

app.get('/api/weapons', (req, res) => {
  db.all(`
    SELECT w.*, aw.name as ancient_name, aw.damageRating, aw.type
    FROM weapons w
    LEFT JOIN ancient_weapons aw ON w.ancient_weapon_id = aw.id
    ORDER BY w.created_at DESC
  `, [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

app.get('/api/weapons/:id', (req, res) => {
  db.get(`
    SELECT w.*, aw.name as ancient_name, aw.damageRating, aw.type, aw.description
    FROM weapons w
    LEFT JOIN ancient_weapons aw ON w.ancient_weapon_id = aw.id
    WHERE w.id = ?
  `, [req.params.id], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (row) {
      res.json(row);
    } else {
      res.status(404).json({ error: '兵器未找到' });
    }
  });
});

app.post('/api/weapons', (req, res) => {
  const { name, ancient_weapon_id, counterweight, armLength, projectileWeight } = req.body;
  db.run(
    'INSERT INTO weapons (name, ancient_weapon_id, counterweight, armLength, projectileWeight) VALUES (?, ?, ?, ?, ?)',
    [name, ancient_weapon_id || null, counterweight, armLength, projectileWeight],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ id: this.lastID, ...req.body });
    }
  );
});

app.put('/api/weapons/:id', (req, res) => {
  const { name, ancient_weapon_id, counterweight, armLength, projectileWeight } = req.body;
  db.run(
    'UPDATE weapons SET name = ?, ancient_weapon_id = ?, counterweight = ?, armLength = ?, projectileWeight = ? WHERE id = ?',
    [name, ancient_weapon_id || null, counterweight, armLength, projectileWeight, req.params.id],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      if (this.changes > 0) {
        res.json({ id: req.params.id, ...req.body });
      } else {
        res.status(404).json({ error: '兵器未找到' });
      }
    }
  );
});

app.delete('/api/weapons/:id', (req, res) => {
  db.run('DELETE FROM weapons WHERE id = ?', [req.params.id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (this.changes > 0) {
      res.json({ success: true });
    } else {
      res.status(404).json({ error: '兵器未找到' });
    }
  });
});

app.get('/api/trajectories', (req, res) => {
  const { weapon_id, limit } = req.query;
  let sql = `
    SELECT t.*, w.name as weapon_name, aw.name as ancient_weapon_name
    FROM trajectories t
    LEFT JOIN weapons w ON t.weapon_id = w.id
    LEFT JOIN ancient_weapons aw ON t.ancient_weapon_id = aw.id
  `;
  const params = [];
  
  if (weapon_id) {
    sql += ' WHERE t.weapon_id = ?';
    params.push(weapon_id);
  }
  
  sql += ' ORDER BY t.created_at DESC';
  
  if (limit) {
    sql += ' LIMIT ?';
    params.push(parseInt(limit));
  }
  
  db.all(sql, params, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

app.post('/api/trajectories', (req, res) => {
  const {
    weapon_id, ancient_weapon_id, startX, startY, velocityX, velocityY,
    maxHeight, range, impactPower, hitWall, wallDamage, snapshot,
    releaseVelocity, launchAngle, potentialEnergy, kineticEnergy,
    swingAngle, impactAngle, impactVelocity, impactKineticEnergy, verticalFactor,
    airResistanceEnabled, dragForce, reynoldsNumber
  } = req.body;
  db.run(
    `INSERT INTO trajectories 
     (weapon_id, ancient_weapon_id, startX, startY, velocityX, velocityY, maxHeight, range, impactPower, hitWall, wallDamage, snapshot,
     releaseVelocity, launchAngle, potentialEnergy, kineticEnergy,
     swingAngle, impactAngle, impactVelocity, impactKineticEnergy, verticalFactor,
     airResistanceEnabled, dragForce, reynoldsNumber)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [weapon_id, ancient_weapon_id, startX, startY, velocityX, velocityY, maxHeight, range, impactPower, hitWall ? 1 : 0, wallDamage, snapshot,
     releaseVelocity, launchAngle, potentialEnergy, kineticEnergy,
     swingAngle, impactAngle, impactVelocity, impactKineticEnergy, verticalFactor,
     airResistanceEnabled ? 1 : 0, dragForce, reynoldsNumber],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ id: this.lastID, ...req.body });
    }
  );
});

app.get('/api/trajectories/:id', (req, res) => {
  db.get('SELECT * FROM trajectories WHERE id = ?', [req.params.id], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (row) {
      res.json(row);
    } else {
      res.status(404).json({ error: '弹道快照未找到' });
    }
  });
});

app.get('/api/performance/compare', (req, res) => {
  const { weapon_ids, metric } = req.query;
  
  if (!weapon_ids) {
    res.status(400).json({ error: '请提供weapon_ids参数' });
    return;
  }
  
  const ids = weapon_ids.split(',').map(id => parseInt(id)).filter(id => !isNaN(id));
  
  if (ids.length < 2) {
    res.status(400).json({ error: '至少需要选择2个兵器进行对比' });
    return;
  }
  
  const placeholders = ids.map(() => '?').join(',');
  const validMetrics = ['range', 'maxHeight', 'impactPower', 'impactKineticEnergy', 'potentialEnergy', 'efficiency', 'damage'];
  const actualMetric = validMetrics.includes(metric) ? metric : 'range';
  
  db.all(`
    SELECT 
      t.weapon_id,
      w.name as weapon_name,
      aw.name as ancient_name,
      aw.damageRating,
      AVG(t.range) as avg_range,
      AVG(t.maxHeight) as avg_maxHeight,
      AVG(t.impactPower) as avg_impactPower,
      AVG(t.impactKineticEnergy) as avg_impactKineticEnergy,
      AVG(t.potentialEnergy) as avg_potentialEnergy,
      AVG(t.kineticEnergy / NULLIF(t.potentialEnergy, 0)) as avg_efficiency,
      AVG(t.wallDamage) as avg_damage,
      COUNT(*) as test_count
    FROM trajectories t
    LEFT JOIN weapons w ON t.weapon_id = w.id
    LEFT JOIN ancient_weapons aw ON t.ancient_weapon_id = aw.id
    WHERE t.weapon_id IN (${placeholders})
    GROUP BY t.weapon_id
    ORDER BY avg_${actualMetric} DESC
  `, ids, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    const comparison = {
      metric: actualMetric,
      weapons: rows,
      timestamp: new Date().toISOString()
    };
    
    db.run(
      'INSERT INTO performance_comparisons (weapon_ids, metric, results) VALUES (?, ?, ?)',
      [weapon_ids, actualMetric, JSON.stringify(comparison)],
      function(insertErr) {
        if (insertErr) {
          console.log('保存对比结果失败:', insertErr.message);
        }
      }
    );
    
    res.json(comparison);
  });
});

app.get('/api/performance/ancient-compare', (req, res) => {
  db.all(`
    SELECT 
      aw.id,
      aw.name,
      aw.type,
      aw.origin,
      aw.era,
      aw.counterweight,
      aw.armLength,
      aw.projectileWeight,
      aw.maxRange,
      aw.accuracy,
      aw.reloadTime,
      aw.crewSize,
      aw.damageRating,
      aw.historical_significance,
      COUNT(t.id) as test_count,
      AVG(t.range) as avg_tested_range,
      AVG(t.impactPower) as avg_tested_power
    FROM ancient_weapons aw
    LEFT JOIN trajectories t ON t.ancient_weapon_id = aw.id
    GROUP BY aw.id
    ORDER BY aw.damageRating DESC
  `, [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

app.get('/api/stats/summary', (req, res) => {
  db.serialize(() => {
    db.get('SELECT COUNT(*) as count FROM ancient_weapons', [], (err1, row1) => {
      db.get('SELECT COUNT(*) as count FROM weapons', [], (err2, row2) => {
        db.get('SELECT COUNT(*) as count FROM trajectories', [], (err3, row3) => {
          db.get('SELECT AVG(impactPower) as avg_power, MAX(impactPower) as max_power, AVG(range) as avg_range, MAX(range) as max_range FROM trajectories', [], (err4, row4) => {
            if (err1 || err2 || err3 || err4) {
              res.status(500).json({ error: '统计数据获取失败' });
              return;
            }
            res.json({
              ancientWeapons: row1.count,
              userWeapons: row2.count,
              totalTrajectories: row3.count,
              avgImpactPower: row4.avg_power || 0,
              maxImpactPower: row4.max_power || 0,
              avgRange: row4.avg_range || 0,
              maxRange: row4.max_range || 0
            });
          });
        });
      });
    });
  });
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`🏰 古代攻城投石机模拟器 运行在 http://localhost:${PORT}`);
  console.log(`📊 API文档:`);
  console.log(`   GET  /api/ancient-weapons          - 获取古代兵器列表`);
  console.log(`   GET  /api/ancient-weapons/:id      - 获取古代兵器详情`);
  console.log(`   GET  /api/weapons                  - 获取用户兵器列表`);
  console.log(`   POST /api/weapons                  - 创建用户兵器`);
  console.log(`   GET  /api/trajectories             - 获取弹道记录`);
  console.log(`   POST /api/trajectories             - 保存弹道记录`);
  console.log(`   GET  /api/performance/compare      - 兵器性能对比`);
  console.log(`   GET  /api/performance/ancient-compare - 古代兵器综合对比`);
  console.log(`   GET  /api/stats/summary            - 获取统计摘要`);
});