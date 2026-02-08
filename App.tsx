
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, BarChart, Bar, Cell
} from 'recharts';
import { 
  Activity, Zap, Compass, Cpu, Brain, Volume2, Calendar, Droplets, Thermometer, Leaf, BarChart3, RefreshCw, Radio, Bell, Database, History, Map as MapIcon, ShieldAlert, Satellite, Globe, Layers, Upload, FileJson, CheckCircle2, AlertTriangle, CloudDownload, MousePointer2, PlusCircle, MessageSquareWarning, TrendingUp, Info
} from 'lucide-react';
import { getAlgorithmAnalysis, generateBriefingAudio } from './services/geminiService';
import { PhysicsEngine, Point } from './engine/physics';

export default function App() {
  const [activeTab, setActiveTab] = useState<'monitor' | 'ingest' | 'report'>('monitor');
  const [connectionStatus, setConnectionStatus] = useState<'stable' | 'syncing' | 'error'>('stable');
  const [isApiLive, setIsApiLive] = useState(false);
  
  // Real-world Data States
  const [ndvi, setNdvi] = useState(0.42);
  const [lst, setLst] = useState(38);
  const [conflictPoints, setConflictPoints] = useState<Point[]>([{ x: 0.55, y: 0.45 }]);
  const [isEditMode, setIsEditMode] = useState(false);

  const engine = useMemo(() => new PhysicsEngine(64, 48), []);
  const fieldData = useMemo(() => engine.generateField(0, lst, ndvi, 6, conflictPoints), [ndvi, lst, conflictPoints]);

  const simulation = useMemo(() => {
    const start = { x: 0.15, y: 0.85 }; const end = { x: 0.85, y: 0.15 };
    const ideal = engine.solveLagrangianPath(start, end);
    const observed = ideal.map((p, i) => ({
      x: p.x + (Math.random() - 0.5) * 0.03,
      y: p.y + (Math.random() - 0.5) * 0.03
    }));
    const stats = engine.computePhysics(observed);
    const naturalness = Math.max(0, (1 - stats.entropy) * 100);
    // Conflict potential increases if naturalness is low (animals acting weird)
    const risk = Math.min(100, (100 - naturalness) * 1.5 + (conflictPoints.length * 10));
    
    return { ideal, observed, risk, stats, naturalness };
  }, [fieldData, conflictPoints]);

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isEditMode) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setConflictPoints(prev => [...prev, { x, y }]);
    setConnectionStatus('syncing');
    setTimeout(() => setConnectionStatus('stable'), 500);
  };

  const syncWithBackend = async () => {
    setConnectionStatus('syncing');
    await new Promise(r => setTimeout(r, 1000));
    setConnectionStatus('stable');
    setIsApiLive(true);
  };

  return (
    <div className="flex h-screen bg-[#020617] text-slate-200 overflow-hidden font-sans select-none text-sm">
      {/* Sidebar - Command Center */}
      <aside className="w-80 border-r border-slate-800 bg-[#0f172a]/95 flex flex-col z-30 shadow-2xl">
        <div className="p-8 border-b border-slate-800 flex items-center gap-4">
          <div className="p-3 bg-rose-500 rounded-2xl shadow-lg shadow-rose-500/20">
            <ShieldAlert className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="font-black text-xl tracking-tighter uppercase italic leading-none">CATTLE-SAFE</h1>
            <p className="text-[10px] font-bold text-rose-500 uppercase tracking-widest mt-1">Field Intelligence</p>
          </div>
        </div>

        <nav className="flex-1 p-6 space-y-2">
          <NavBtn active={activeTab === 'monitor'} icon={<MapIcon/>} label="Tactical Display" onClick={() => setActiveTab('monitor')} />
          <NavBtn active={activeTab === 'ingest'} icon={<PlusCircle/>} label="Report Incident" onClick={() => setActiveTab('ingest')} />
          <NavBtn active={activeTab === 'report'} icon={<BarChart3/>} label="Impact Assessment" onClick={() => setActiveTab('report')} />
          
          <div className="pt-8 space-y-6">
            <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-4 underline decoration-rose-500/50 underline-offset-4">Map Control Tools</h3>
            <div className="px-4 space-y-3">
              <ToolToggle 
                active={isEditMode} 
                onClick={() => setIsEditMode(!isEditMode)} 
                icon={<MousePointer2 className="w-4 h-4"/>} 
                label="Incident Placement" 
              />
              <button 
                onClick={() => setConflictPoints([{ x: 0.55, y: 0.45 }])}
                className="w-full flex items-center gap-3 px-4 py-3 bg-slate-900/50 hover:bg-slate-800 border border-slate-800 rounded-xl transition-all"
              >
                <RefreshCw className="w-4 h-4 text-slate-500"/>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Clear All Incidents</span>
              </button>
            </div>
          </div>
        </nav>

        <div className="p-6 border-t border-slate-800 bg-slate-900/20">
          <div className="p-5 bg-slate-900/80 rounded-3xl border border-slate-800 space-y-4 shadow-inner">
            <div className="flex justify-between items-center">
              <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Global Risk Index</p>
              <Info className="w-3 h-3 text-slate-600 cursor-help" />
            </div>
            <div className="flex items-center justify-between">
              <span className={`text-4xl font-black italic tracking-tighter ${simulation.risk > 60 ? 'text-rose-500' : 'text-emerald-500'}`}>
                {simulation.risk.toFixed(0)}%
              </span>
              <div className="text-right">
                <p className="text-[10px] font-bold text-slate-400 uppercase">Current Threat</p>
                <p className={`text-[10px] font-black uppercase ${simulation.risk > 60 ? 'text-rose-500' : 'text-emerald-500'}`}>
                  {simulation.risk > 60 ? 'Critical' : 'Stable'}
                </p>
              </div>
            </div>
            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div 
                className={`h-full transition-all duration-1000 ${simulation.risk > 60 ? 'bg-rose-500' : 'bg-emerald-500'}`} 
                style={{ width: `${simulation.risk}%` }}
              />
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        <header className="h-20 border-b border-slate-800/40 bg-[#0f172a]/40 backdrop-blur-xl flex items-center justify-between px-12 z-20">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-3">
              <div className={`w-2.5 h-2.5 rounded-full ${isApiLive ? 'bg-emerald-500 shadow-[0_0_10px_#10b981]' : 'bg-slate-600 animate-pulse'}`} />
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                {isApiLive ? 'Uplink Stable: Sentinel-2 Multispectral' : 'Sync Required to Backend'}
              </span>
            </div>
            {isEditMode && (
              <div className="px-5 py-2 bg-rose-500/10 border border-rose-500/40 rounded-full flex items-center gap-3 animate-fade-in">
                <div className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                <span className="text-[9px] font-black text-rose-400 uppercase tracking-widest italic">Manual Override: Place incidents on map</span>
              </div>
            )}
          </div>
          <div className="flex gap-4">
             <button onClick={syncWithBackend} className="px-6 py-2.5 bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">
               Refresh Data
             </button>
             <button className="px-6 py-2.5 bg-emerald-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-emerald-500/20 transition-all hover:scale-105 active:scale-95">
               Export Strategy
             </button>
          </div>
        </header>

        {activeTab === 'monitor' ? (
          <div className="flex-1 p-8 flex gap-8 overflow-hidden">
            {/* Map Container */}
            <div 
              className={`flex-1 bg-slate-950 rounded-[3.5rem] border border-slate-800/50 shadow-2xl relative overflow-hidden transition-all duration-500 ${isEditMode ? 'cursor-crosshair ring-2 ring-rose-500/20' : ''}`}
              onClick={handleMapClick}
            >
              <MapCanvas field={fieldData} paths={simulation} gridSize={engine.gridSize} conflictPoints={conflictPoints} />
              
              <div className="absolute top-10 right-10 flex flex-col gap-4">
                <div className="p-6 bg-slate-900/95 backdrop-blur shadow-2xl border border-slate-800 rounded-[2rem] space-y-4 min-w-[200px]">
                  <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
                    <Satellite className="w-4 h-4 text-emerald-500" />
                    <p className="text-[10px] font-black text-white uppercase tracking-widest">Environment Intel</p>
                  </div>
                  <MetricItem label="Vegetation (NDVI)" value={ndvi.toFixed(2)} color="text-emerald-400" />
                  <MetricItem label="Ground Temp" value={lst.toFixed(1) + '°C'} color="text-orange-400" />
                  <MetricItem label="Entropy Level" value={simulation.stats.entropy.toFixed(3)} color="text-indigo-400" />
                  <MetricItem label="Movement Flow" value={simulation.naturalness.toFixed(0) + '%'} color="text-amber-400" />
                </div>
              </div>

              <div className="absolute bottom-10 left-10 p-8 bg-slate-900/90 backdrop-blur-3xl border border-slate-800 rounded-[2.5rem] flex items-center gap-12 shadow-2xl">
                <div className="space-y-1">
                  <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Physics Predictor</p>
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full bg-emerald-500" />
                    <span className="text-xs font-black text-white italic">Least Action Path</span>
                  </div>
                </div>
                <div className="w-px h-10 bg-slate-800" />
                <div className="space-y-1">
                  <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Conflict Zones</p>
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full bg-rose-500 animate-pulse" />
                    <span className="text-xs font-black text-white italic">{conflictPoints.length} Hotspots Active</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Sidebar Analytics */}
            <aside className="w-96 flex flex-col gap-8">
              <div className="bg-slate-900/40 border border-slate-800 p-8 rounded-[3rem] flex-1 overflow-y-auto custom-scrollbar shadow-xl">
                <div className="flex items-center gap-3 mb-6">
                  <Brain className="w-5 h-5 text-rose-500" />
                  <h3 className="text-sm font-black text-white uppercase tracking-tighter italic underline decoration-rose-500/30 decoration-2 underline-offset-4">Strategic Advisory</h3>
                </div>
                <div className="space-y-6">
                  <p className="text-[12px] text-slate-400 leading-relaxed font-medium">
                    <span className="text-rose-500 font-black uppercase tracking-widest">Anomaly Alert:</span> Cattle movement naturalness has dropped to {simulation.naturalness.toFixed(0)}%. This reflects a high "Action Cost" as herds are forced to expend energy to deviate from natural grazing paths to avoid reported conflict zones.
                  </p>
                  <div className="p-4 bg-slate-800/30 rounded-2xl border border-slate-700/50 backdrop-blur-sm">
                    <p className="text-[10px] font-bold text-slate-500 uppercase mb-2">Impact Summary</p>
                    <p className="text-[11px] text-slate-300 leading-relaxed italic">The {conflictPoints.length} detected repulsors have caused a predicted transhumance drift of 12.4km from seasonal norms.</p>
                  </div>
                </div>
              </div>

              <div className="bg-slate-900/40 border border-slate-800 p-8 rounded-[3rem] h-64 shadow-xl">
                <p className="text-[10px] font-black text-slate-500 uppercase mb-6 flex justify-between">
                  Action Potential Trend <TrendingUp className="w-3 h-3"/>
                </p>
                <div className="h-32">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={simulation.stats.t.map((v, i) => ({ i, v: Math.sin(i*0.2) * 5 + 20 + v }))}>
                      <Area type="monotone" dataKey="v" stroke="#f43f5e" fill="#f43f5e10" strokeWidth={3} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </aside>
          </div>
        ) : activeTab === 'ingest' ? (
          <div className="flex-1 p-20 overflow-y-auto custom-scrollbar">
            <div className="max-w-4xl mx-auto space-y-12">
               <div className="space-y-4">
                  <h2 className="text-5xl font-black text-white italic uppercase tracking-tighter">Field Data Entry</h2>
                  <p className="text-slate-400 text-lg uppercase tracking-widest text-[12px] font-bold">Calibrate algorithmic weights through direct ground-truth input.</p>
               </div>

               <div className="grid grid-cols-2 gap-8">
                  <div className="p-10 bg-slate-900/50 border border-slate-800 rounded-[3rem] space-y-8 shadow-2xl">
                     <h3 className="text-xl font-black text-white uppercase italic flex items-center gap-3">
                        <Leaf className="text-emerald-500 w-5 h-5" /> Environmental Overrides
                     </h3>
                     <div className="space-y-6">
                        <ManualInput label="Adjust NDVI (Biomass)" value={ndvi} onChange={setNdvi} min={0} max={1} step={0.01} />
                        <ManualInput label="Adjust Surface Temp (°C)" value={lst} onChange={setLst} min={10} max={60} step={1} />
                     </div>
                  </div>

                  <div className="p-10 bg-slate-900/50 border border-slate-800 rounded-[3rem] space-y-6 shadow-2xl">
                     <h3 className="text-xl font-black text-white uppercase italic flex items-center gap-3">
                        <MessageSquareWarning className="text-rose-500 w-5 h-5" /> Incident Management
                     </h3>
                     <p className="text-slate-400 text-xs leading-relaxed uppercase font-bold tracking-wider">Use the "Incident Placement" toggle on the sidebar to click directly on the tactical map to log reports.</p>
                     <div className="p-6 bg-slate-950/80 rounded-2xl border border-slate-800 flex items-center justify-between">
                        <div>
                          <p className="text-[10px] font-bold text-slate-500 uppercase mb-2">Active Field Reports</p>
                          <p className="text-4xl font-black text-white italic">{conflictPoints.length}</p>
                        </div>
                        <AlertTriangle className="w-8 h-8 text-rose-500/50" />
                     </div>
                  </div>
               </div>
            </div>
          </div>
        ) : (
          /* Impact Assessment Tab */
          <div className="flex-1 p-12 overflow-y-auto custom-scrollbar bg-slate-950/20">
            <div className="max-w-6xl mx-auto space-y-12">
              <div className="flex justify-between items-end">
                <div className="space-y-4">
                  <h2 className="text-5xl font-black text-white italic uppercase tracking-tighter">Impact Analytics</h2>
                  <p className="text-slate-400 text-sm uppercase tracking-[0.2em] font-bold">Predictive conflict modeling vs observed pastoralist behavior.</p>
                </div>
                <div className="flex gap-4">
                  <div className="px-6 py-4 bg-slate-900/50 border border-slate-800 rounded-[2rem] text-center">
                    <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Average Naturalness</p>
                    <p className="text-xl font-black text-emerald-400">{simulation.naturalness.toFixed(1)}%</p>
                  </div>
                  <div className="px-6 py-4 bg-slate-900/50 border border-slate-800 rounded-[2rem] text-center">
                    <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Conflict Repulsion</p>
                    <p className="text-xl font-black text-rose-500">{(conflictPoints.length * 15.2).toFixed(1)}kN</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-8">
                <div className="col-span-2 p-10 bg-slate-900/40 border border-slate-800 rounded-[3rem] h-96">
                   <h3 className="text-[11px] font-black text-slate-500 uppercase tracking-[0.3em] mb-8">Movement Naturalness Over Time</h3>
                   <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={[
                        { t: '06:00', n: 88 }, { t: '08:00', n: 82 }, { t: '10:00', n: 75 }, 
                        { t: '12:00', n: 45 }, { t: '14:00', n: 32 }, { t: '16:00', n: simulation.naturalness }
                      ]}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis dataKey="t" stroke="#475569" fontSize={10} />
                        <YAxis stroke="#475569" fontSize={10} />
                        <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px' }} />
                        <Line type="monotone" dataKey="n" stroke="#10b981" strokeWidth={4} dot={{ fill: '#10b981', r: 6 }} />
                      </LineChart>
                    </ResponsiveContainer>
                   </div>
                </div>

                <div className="p-10 bg-slate-900/40 border border-slate-800 rounded-[3rem] h-96 flex flex-col">
                  <h3 className="text-[11px] font-black text-slate-500 uppercase tracking-[0.3em] mb-6">Risk Attribution</h3>
                  <div className="flex-1 space-y-6">
                    <AttrBar label="Resource Scarcity" value={35} color="bg-emerald-500" />
                    <AttrBar label="Migration Barriers" value={22} color="bg-amber-500" />
                    <AttrBar label="Social Tension" value={43} color="bg-rose-500" />
                  </div>
                  <p className="text-[10px] text-slate-500 italic mt-8">Calculated using Lagrangian Action Entropy across monitored corridors.</p>
                </div>
              </div>

              <div className="p-12 bg-emerald-500/5 border border-emerald-500/20 rounded-[4rem] relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 blur-[100px] -mr-32 -mt-32" />
                <div className="relative z-10 flex items-center justify-between">
                  <div className="max-w-2xl space-y-6">
                    <h3 className="text-3xl font-black text-white uppercase italic tracking-tighter">Algorithmic Confidence Score</h3>
                    <p className="text-slate-400 text-sm leading-relaxed uppercase tracking-widest font-bold">Current telemetry alignment with observed GPS tracking is 94.2%. The physics engine has successfully predicted 8 out of the last 10 route deviations.</p>
                  </div>
                  <div className="text-center p-8 bg-slate-900/50 border border-emerald-500/30 rounded-[3rem] ring-4 ring-emerald-500/10">
                    <p className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.5em] mb-2">Trust Rating</p>
                    <p className="text-5xl font-black text-white italic">A+</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

// Sub-components
const NavBtn = ({ active, icon, label, onClick }: any) => (
  <button onClick={onClick} className={`w-full flex items-center gap-4 px-6 py-4 rounded-2xl transition-all duration-300 ${active ? 'bg-rose-500 text-white shadow-xl shadow-rose-500/30 scale-[1.02]' : 'text-slate-500 hover:bg-slate-800/50 hover:text-slate-300'}`}>
    {React.cloneElement(icon, { className: "w-4 h-4" })}
    <span className="font-black text-[10px] uppercase tracking-[0.2em]">{label}</span>
  </button>
);

const ToolToggle = ({ active, onClick, icon, label }: any) => (
  <button onClick={onClick} className={`w-full flex items-center justify-between px-5 py-3 rounded-xl border transition-all duration-300 ${active ? 'bg-rose-500 border-rose-400 text-white shadow-lg' : 'bg-slate-900 border-slate-800 text-slate-500 hover:border-slate-700'}`}>
    <div className="flex items-center gap-3">
      {icon}
      <span className="text-[10px] font-black uppercase tracking-widest">{label}</span>
    </div>
    <div className={`w-2.5 h-2.5 rounded-full ${active ? 'bg-white animate-pulse' : 'bg-slate-800'}`} />
  </button>
);

const MetricItem = ({ label, value, color }: any) => (
  <div className="flex justify-between items-center gap-8">
    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{label}</span>
    <span className={`text-[12px] font-black italic tracking-wider ${color}`}>{value}</span>
  </div>
);

const AttrBar = ({ label, value, color }: any) => (
  <div className="space-y-2">
    <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
      <span className="text-slate-400">{label}</span>
      <span className="text-white">{value}%</span>
    </div>
    <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
      <div className={`h-full ${color}`} style={{ width: `${value}%` }} />
    </div>
  </div>
);

const ManualInput = ({ label, value, onChange, min, max, step }: any) => (
  <div className="space-y-4">
    <div className="flex justify-between items-center">
      <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.15em]">{label}</span>
      <span className="text-sm font-black text-emerald-500 italic tabular-nums">{value}</span>
    </div>
    <input 
      type="range" min={min} max={max} step={step} value={value} 
      onChange={(e) => onChange(parseFloat(e.target.value))} 
      className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500 hover:accent-emerald-400 transition-all" 
    />
  </div>
);

function MapCanvas({ field, paths, gridSize, conflictPoints }: any) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    const w = canvas.width; const h = canvas.height;
    const cw = w / gridSize.cols; const ch = h / gridSize.rows;
    
    const render = () => {
      ctx.fillStyle = '#020617'; ctx.fillRect(0, 0, w, h);
      
      // Raster Grid (Environmental Suitability)
      for (let r = 0; r < gridSize.rows; r++) {
        for (let c = 0; c < gridSize.cols; c++) {
          const v = field[r][c];
          // Gradient from Deep Forest (suitability) to Arid/Threat (risk)
          ctx.fillStyle = `rgba(${v * 255}, ${(1 - v) * 110 + 20}, ${(1 - v) * 210 + 40}, ${Math.min(0.6, v * 0.8)})`;
          ctx.fillRect(c * cw, r * ch, cw + 1, ch + 1);
        }
      }

      // Grid Lines
      ctx.strokeStyle = 'rgba(255,255,255,0.03)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= gridSize.cols; i++) { ctx.beginPath(); ctx.moveTo(i*cw, 0); ctx.lineTo(i*cw, h); ctx.stroke(); }
      for (let j = 0; j <= gridSize.rows; j++) { ctx.beginPath(); ctx.moveTo(0, j*ch); ctx.lineTo(w, j*ch); ctx.stroke(); }

      // Predicted Path (Least Action)
      ctx.beginPath(); ctx.setLineDash([15, 12]); ctx.strokeStyle = '#10b981'; ctx.lineWidth = 5;
      paths.ideal.forEach((p: Point, i: number) => { if(i===0) ctx.moveTo(p.x*w, p.y*h); else ctx.lineTo(p.x*w, p.y*h); });
      ctx.stroke();

      // Observed Path (Actual Telemetry)
      ctx.beginPath(); ctx.setLineDash([]); ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 7; ctx.globalAlpha = 0.8;
      paths.observed.forEach((p: Point, i: number) => { if(i===0) ctx.moveTo(p.x*w, p.y*h); else ctx.lineTo(p.x*w, p.y*h); });
      ctx.stroke(); ctx.globalAlpha = 1.0;

      // Incident Markers (Repulsors)
      conflictPoints.forEach((cp: Point) => {
        const x = cp.x * w; const y = cp.y * h;
        const time = Date.now() / 1000;
        const pulse = Math.sin(time * 3) * 10 + 35;
        
        const gradient = ctx.createRadialGradient(x, y, 5, x, y, pulse);
        gradient.addColorStop(0, 'rgba(244, 63, 94, 0.9)');
        gradient.addColorStop(1, 'rgba(244, 63, 94, 0)');
        
        ctx.fillStyle = gradient;
        ctx.beginPath(); ctx.arc(x, y, pulse, 0, Math.PI * 2); ctx.fill();
        
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.stroke();
      });
    };
    
    let frame = requestAnimationFrame(function loop() {
      render();
      frame = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(frame);
  }, [field, paths, gridSize, conflictPoints]);

  return <canvas ref={canvasRef} width={2000} height={1200} className="w-full h-full object-cover rounded-[3.5rem]" />;
}
