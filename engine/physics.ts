
export interface Point {
  x: number;
  y: number;
}

export interface PhysicsMetrics {
  t: number[]; 
  v: number[]; 
  l: number[]; 
  s: number;   
  entropy: number; 
}

export class PhysicsEngine {
  gridSize: { cols: number; rows: number };
  potentialField: number[][];
  preferenceBias: number[][]; 
  
  weights = {
    ndvi: 0.4,
    lst: 0.3,
    attractor: 0.3
  };

  constructor(cols: number, rows: number) {
    this.gridSize = { cols, rows };
    this.potentialField = Array(rows).fill(0).map(() => Array(cols).fill(0.5));
    this.preferenceBias = Array(rows).fill(0).map(() => Array(cols).fill(0));
  }

  getGradient(x: number, y: number) {
    const r = Math.floor(y * (this.gridSize.rows - 1));
    const c = Math.floor(x * (this.gridSize.cols - 1));
    const safeR = Math.max(0, Math.min(this.gridSize.rows - 1, r));
    const safeC = Math.max(0, Math.min(this.gridSize.cols - 1, c));
    
    const dr = (this.potentialField[Math.min(safeR+1, this.gridSize.rows-1)][safeC] - this.potentialField[Math.max(safeR-1, 0)][safeC]) / 2;
    const dc = (this.potentialField[safeR][Math.min(safeC+1, this.gridSize.cols-1)] - this.potentialField[safeR][Math.max(safeC-1, 0)]) / 2;
    return { dx: dc, dy: dr };
  }

  train(paths: Point[][], learningRate: number = 0.1) {
    let totalNdviScore = 0;
    let totalLstScore = 0;
    let pointCount = 0;

    paths.forEach(path => {
      path.forEach(p => {
        const ndviVal = 0.7; 
        const lstVal = 30;  
        totalNdviScore += Math.exp(-Math.pow(0.45 - ndviVal, 2) / 0.1);
        totalLstScore += Math.exp(-Math.pow(35 - lstVal, 2) / 50);
        
        const r = Math.floor(p.y * (this.gridSize.rows-1));
        const c = Math.floor(p.x * (this.gridSize.cols-1));
        if (r >= 0 && r < this.gridSize.rows && c >= 0 && c < this.gridSize.cols) {
          this.preferenceBias[r][c] += 0.1; // Tercih yoğunluğunu artır
        }
        pointCount++;
      });
    });

    if (pointCount > 0) {
      const avgNdvi = totalNdviScore / pointCount;
      const avgLst = totalLstScore / pointCount;
      const sum = avgNdvi + avgLst;
      this.weights.ndvi = (avgNdvi / sum) * 0.7;
      this.weights.lst = (avgLst / sum) * 0.7;
      this.weights.attractor = 0.3;
    }
  }

  generateField(rain: number, lstInput: number, ndviInput: number, month: number, conflictPoints: Point[]) {
    const isDrySeason = month >= 10 || month <= 2; 
    for (let r = 0; r < this.gridSize.rows; r++) {
      for (let c = 0; c < this.gridSize.cols; c++) {
        const x = c / this.gridSize.cols;
        const y = r / this.gridSize.rows;
        
        const ndviEffect = Math.exp(-Math.pow(ndviInput - 0.7, 2) / 0.1);
        const lstEffect = Math.exp(-Math.pow(lstInput - 30, 2) / 50);
        
        const campLocation = { x: 0.8, y: 0.2 };
        const distCamp = Math.sqrt(Math.pow(x - campLocation.x, 2) + Math.pow(y - campLocation.y, 2));
        const attractorEffect = Math.exp(-distCamp * 5);
        
        let p = (ndviEffect * this.weights.ndvi) + 
                (lstEffect * this.weights.lst) + 
                (attractorEffect * this.weights.attractor) +
                (Math.min(0.5, this.preferenceBias[r][c])); 
        
        if (isDrySeason) p *= (1 - distCamp * 0.4);
        let v = 1.0 - p;

        conflictPoints.forEach(cp => {
          const dist = Math.sqrt(Math.pow(x - cp.x, 2) + Math.pow(y - cp.y, 2));
          v += 2.0 * Math.exp(-dist * 20); // Çatışma bariyerlerini güçlendir
        });
        
        this.potentialField[r][c] = Math.max(0.01, v);
      }
    }
    return this.potentialField;
  }

  computePhysics(path: Point[]): PhysicsMetrics {
    const t: number[] = []; const v: number[] = []; const l: number[] = [];
    let totalS = 0;
    for (let i = 0; i < path.length; i++) {
      const p = path[i];
      const prev = path[i - 1] || p;
      const velocitySq = (Math.pow(p.x - prev.x, 2) + Math.pow(p.y - prev.y, 2)) * 2500;
      const kinetic = 0.5 * velocitySq;
      const gridR = Math.min(this.gridSize.rows - 1, Math.max(0, Math.floor(p.y * this.gridSize.rows)));
      const gridC = Math.min(this.gridSize.cols - 1, Math.max(0, Math.floor(p.x * this.gridSize.cols)));
      const potential = this.potentialField[gridR][gridC];
      const lagrange = kinetic - potential;
      t.push(kinetic); v.push(potential); l.push(lagrange);
      totalS += lagrange;
    }
    let pathChaos = 0;
    for (let i = 2; i < path.length; i++) {
        const v1 = { x: path[i-1].x - path[i-2].x, y: path[i-1].y - path[i-2].y };
        const v2 = { x: path[i].x - path[i-1].x, y: path[i].y - path[i-1].y };
        const angle = Math.abs(Math.atan2(v2.y, v2.x) - Math.atan2(v1.y, v1.x));
        if (angle > 0.4) pathChaos += angle;
    }
    return { t, v, l, s: totalS, entropy: pathChaos / path.length };
  }

  solveLagrangianPath(start: Point, end: Point): Point[] {
    const startNode = { r: Math.floor(start.y * (this.gridSize.rows-1)), c: Math.floor(start.x * (this.gridSize.cols-1)) };
    const endNode = { r: Math.floor(end.y * (this.gridSize.rows-1)), c: Math.floor(end.x * (this.gridSize.cols-1)) };
    const openSet: any[] = [{ ...startNode, g: 0, h: 0, f: 0, parent: null }];
    const closedSet = new Set<string>();
    while (openSet.length > 0) {
      openSet.sort((a, b) => a.f - b.f);
      const current = openSet.shift();
      if (current.r === endNode.r && current.c === endNode.c) {
        const path: Point[] = [];
        let curr = current;
        while (curr) { path.push({ x: curr.c / this.gridSize.cols, y: curr.r / this.gridSize.rows }); curr = curr.parent; }
        return path.reverse();
      }
      const key = `${current.r},${current.c}`;
      if (closedSet.has(key)) continue;
      closedSet.add(key);
      const dr = [-1, 1, 0, 0, -1, -1, 1, 1];
      const dc = [0, 0, -1, 1, -1, 1, -1, 1];
      for (let i = 0; i < 8; i++) {
        const nr = current.r + dr[i]; const nc = current.c + dc[i];
        if (nr >= 0 && nr < this.gridSize.rows && nc >= 0 && nc < this.gridSize.cols) {
          const stepCost = this.potentialField[nr][nc];
          const g = current.g + stepCost;
          const h = Math.sqrt(Math.pow(nr - endNode.r, 2) + Math.pow(nc - endNode.c, 2)) * 0.1;
          openSet.push({ r: nr, c: nc, g, h, f: g + h, parent: current });
        }
      }
    }
    return [start, end];
  }
}
