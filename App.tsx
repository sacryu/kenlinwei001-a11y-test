
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { GoogleGenAI } from "@google/genai";
import { 
  LayoutDashboard, Network, TrendingUp, Package, ShoppingCart, 
  Factory, Zap, Settings, Menu, Sparkles, X, MessageSquare,
  CalendarRange, BarChart3, AlertTriangle, Layers, Database
} from 'lucide-react';

import SupplyChainGraph from './components/SupplyChainGraph';
import Tooltip from './components/Tooltip';
import ConstraintPanel from './components/ConstraintPanel';
import AIChat from './components/AIChat';
import DashboardPanel from './components/DashboardPanel';
import CapacityPanel from './components/CapacityPanel';
import InventoryPanel from './components/InventoryPanel';
import SalesPanel from './components/SalesPanel';
import ProductionMonitorPanel from './components/ProductionMonitorPanel';
import SettingsPanel from './components/SettingsPanel';
import { AnomalyAnalysisModal } from './components/AnomalyAnalysisModal';
import { MOCK_DATA, INITIAL_CONSTRAINTS } from './constants';
import { GraphData, NodeData, ChatMessage, LLMConfig, ThemeConfig, ScenarioConfig, GlobalMode, BrandColor } from './types';
import { db } from './services/db';
import { executeText2SQL, executeGraphTopology } from './services/mcp';

// Helper to safely get API key from window.process if available
const getApiKey = () => {
  try {
    return (window as any).process?.env?.API_KEY || '';
  } catch (e) {
    return '';
  }
};

// Brand Color Mapping for Tailwind Classes
const BRAND_STYLES: Record<BrandColor, { bg: string, text: string, border: string, hoverBg: string, lightBg: string, ring: string }> = {
    indigo: { bg: 'bg-indigo-600', text: 'text-indigo-600', border: 'border-indigo-600', hoverBg: 'hover:bg-indigo-700', lightBg: 'bg-indigo-50', ring: 'ring-indigo-200' },
    blue:   { bg: 'bg-blue-600',   text: 'text-blue-600',   border: 'border-blue-600',   hoverBg: 'hover:bg-blue-700',   lightBg: 'bg-blue-50', ring: 'ring-blue-200' },
    emerald:{ bg: 'bg-emerald-600',text: 'text-emerald-600',border: 'border-emerald-600',hoverBg: 'hover:bg-emerald-700',lightBg: 'bg-emerald-50', ring: 'ring-emerald-200' },
    violet: { bg: 'bg-violet-600', text: 'text-violet-600', border: 'border-violet-600', hoverBg: 'hover:bg-violet-700', lightBg: 'bg-violet-50', ring: 'ring-violet-200' },
    orange: { bg: 'bg-orange-600', text: 'text-orange-600', border: 'border-orange-600', hoverBg: 'hover:bg-orange-700', lightBg: 'bg-orange-50', ring: 'ring-orange-200' },
    slate:  { bg: 'bg-slate-700',  text: 'text-slate-700',  border: 'border-slate-700',  hoverBg: 'hover:bg-slate-800',  lightBg: 'bg-slate-100', ring: 'ring-slate-200' },
};

export default function App() {
  // --- State ---
  const [activeView, setActiveView] = useState('graph'); 
  const [graphData] = useState<GraphData>(MOCK_DATA);
  const [hoveredNode, setHoveredNode] = useState<{ node: NodeData | null, x: number, y: number }>({ node: null, x: 0, y: 0 });
  const [selectedNode, setSelectedNode] = useState<NodeData | null>(null);
  const hoverTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    { id: '1', role: 'model', content: '系统就绪。Ontology 实时同步中...\n检测到上游 [Ganfeng_Lithium] 供应异常，建议立即运行供应中断推演。', timestamp: new Date() }
  ]);
  const [isThinking, setIsThinking] = useState(false);

  const [constraints, setConstraints] = useState(INITIAL_CONSTRAINTS);
  const [isSimulating, setIsSimulating] = useState(false);
  const [showAnomalyModal, setShowAnomalyModal] = useState(false); 

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [simulationConfig, setSimulationConfig] = useState<ScenarioConfig[]>([]);

  const [llmConfig, setLlmConfig] = useState<LLMConfig>({
      provider: 'gemini',
      apiKey: getApiKey(),
      modelName: 'gemini-3-flash-preview'
  });
  
  const [themeConfig, setThemeConfig] = useState<ThemeConfig>({
      layoutMode: 'bento',
      globalMode: 'light',
      brandColor: 'indigo', // Fixed: Initialize brandColor to prevent crash
      heroColor: 'bg-white',
      operationsColor: 'bg-white',
      productionColor: 'bg-white',
      inventoryColor: 'bg-white',
      salesColor: 'bg-white',
      capacityColor: 'bg-white'
  });

  const [windowSize, setWindowSize] = useState({ width: window.innerWidth, height: window.innerHeight });

  useEffect(() => {
    const handleResize = () => setWindowSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const sidebarWidth = isSidebarCollapsed ? 80 : 256;
  const rightPanelWidth = (isChatOpen && activeView !== 'settings' && activeView !== 'scenario') ? 384 : 0;
  const contentWidth = windowSize.width - sidebarWidth - rightPanelWidth;

  useEffect(() => {
    db.seed();
    const envKey = getApiKey();
    if (envKey && !llmConfig.apiKey) {
        setLlmConfig(prev => ({ ...prev, apiKey: envKey }));
    }
    try {
        const savedTheme = localStorage.getItem('app_theme_config');
        if (savedTheme) {
            const parsed = JSON.parse(savedTheme);
            // Ensure brandColor exists even if loading old config
            if (!parsed.brandColor) parsed.brandColor = 'indigo';
            setThemeConfig(parsed);
        }
    } catch (e) {
        console.error("Failed to load theme", e);
    }
  }, []);

  useEffect(() => {
      localStorage.setItem('app_theme_config', JSON.stringify(themeConfig));
  }, [themeConfig]);

  const currentThemeStyles = useMemo(() => {
      switch(themeConfig.globalMode) {
          case 'dark':
              return {
                  appBg: 'bg-slate-950',
                  sidebarBg: 'bg-slate-900 border-slate-800',
                  sidebarText: 'text-slate-400',
                  sidebarItemHover: 'hover:bg-slate-800 hover:text-slate-200',
                  contentBg: 'bg-slate-950',
                  headerBorder: 'border-slate-800'
              };
          case 'warm':
              return {
                  appBg: 'bg-[#fafaf9]',
                  sidebarBg: 'bg-[#fffbeb] border-orange-100',
                  sidebarText: 'text-slate-600',
                  sidebarItemHover: 'hover:bg-orange-100 hover:text-orange-900',
                  contentBg: 'bg-[#fafaf9]',
                  headerBorder: 'border-orange-100'
              };
          case 'cool':
              return {
                  appBg: 'bg-[#f0f9ff]',
                  sidebarBg: 'bg-white border-sky-100',
                  sidebarText: 'text-slate-600',
                  sidebarItemHover: 'hover:bg-sky-50 hover:text-sky-900',
                  contentBg: 'bg-[#f0f9ff]',
                  headerBorder: 'border-sky-100'
              };
          case 'fresh':
              return {
                  appBg: 'bg-[#f0fdf4]',
                  sidebarBg: 'bg-white border-green-100',
                  sidebarText: 'text-slate-600',
                  sidebarItemHover: 'hover:bg-green-50 hover:text-green-900',
                  contentBg: 'bg-[#f0fdf4]',
                  headerBorder: 'border-green-100'
              };
          default: // light
              return {
                  appBg: 'bg-slate-50',
                  sidebarBg: 'bg-white border-slate-200',
                  sidebarText: 'text-slate-500',
                  sidebarItemHover: 'hover:bg-slate-100 hover:text-slate-900',
                  contentBg: 'bg-slate-50',
                  headerBorder: 'border-slate-100'
              };
      }
  }, [themeConfig.globalMode]);

  // Safe fallback for brand styles
  const brandStyles = BRAND_STYLES[themeConfig.brandColor] || BRAND_STYLES.indigo;

  const handleGraphNodeHover = (node: NodeData | null, x: number, y: number) => {
      if (node) {
          if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
          setHoveredNode({ node, x, y });
      } else {
          hoverTimeoutRef.current = setTimeout(() => {
              setHoveredNode({ node: null, x: 0, y: 0 });
          }, 200); 
      }
  };

  const handleTooltipEnter = () => { if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current); };
  const handleTooltipLeave = () => { hoverTimeoutRef.current = setTimeout(() => { setHoveredNode({ node: null, x: 0, y: 0 }); }, 200); };

  const handleNodeClick = (node: NodeData) => {
      setSelectedNode(node);
      if (node.status === 'critical' || node.status === 'warning' || (node.activeAlerts && node.activeAlerts > 0)) {
          setShowAnomalyModal(true);
      }
  };

  const handleDrillDown = (node: NodeData) => {
      setSelectedNode(node);
      setShowAnomalyModal(true);
  };

  const handleSendMessage = async (text: string, activeMCPs: string[]) => {
      const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', content: text, timestamp: new Date() };
      setChatMessages(prev => [...prev, userMsg]);
      setIsThinking(true);

      try {
          let toolResult = "";
          if (activeMCPs.includes('text2sql')) {
              const { result, explanation } = await executeText2SQL(text, graphData.nodes.map(n => n.name));
              if (result) toolResult += `\n[Database]: ${explanation}\n[Result]: ${JSON.stringify(result, null, 2)}\n`;
          }
          if (activeMCPs.includes('graph_topology') && (text.includes('上游') || text.includes('下游') || text.includes('影响'))) {
               const mentionedNode = graphData.nodes.find(n => text.includes(n.name));
               if (mentionedNode) {
                   const { result, explanation } = await executeGraphTopology(mentionedNode.name);
                   toolResult += `\n[Topology]: ${explanation}\n[Result]: ${JSON.stringify(result, null, 2)}\n`;
               }
          }

          const nodeSummary = graphData.nodes.map(n => `${n.name} (${n.type})`).join(', ');
          const systemPrompt = `You are a Supply Chain Intelligence Agent (Foundry-style). 
          Ontology Context:
          - Nodes: ${nodeSummary}
          - Tool Results: ${toolResult}
          
          Respond professionally. If tools were used, cite them. Focus on impact analysis and mitigation.`;

          let responseText = "";
          if (llmConfig.provider === 'gemini') {
              const apiKeyToUse = getApiKey() || llmConfig.apiKey;
              if (!apiKeyToUse) {
                  responseText = "Error: API Key missing.";
              } else {
                  const ai = new GoogleGenAI({ apiKey: apiKeyToUse });
                  const response = await ai.models.generateContent({
                      model: llmConfig.modelName || 'gemini-3-flash-preview',
                      contents: systemPrompt + "\nUser: " + text,
                  });
                  responseText = response.text || "No response.";
              }
          } else {
              await new Promise(r => setTimeout(r, 1000));
              responseText = `[${llmConfig.provider}] Mock response. Tools used: ${toolResult ? 'Yes' : 'No'}.`;
          }

          setChatMessages(prev => [...prev, { id: (Date.now()+1).toString(), role: 'model', content: responseText, timestamp: new Date() }]);
      } catch (error) {
          setChatMessages(prev => [...prev, { id: (Date.now()+1).toString(), role: 'model', content: "System Error: Failed to execute inference.", timestamp: new Date() }]);
      } finally {
          setIsThinking(false);
      }
  };

  const handleRunSimulation = (scenarios: ScenarioConfig[]) => {
      setIsSimulating(true);
      setSimulationConfig(scenarios);
      setTimeout(() => {
          setIsSimulating(false);
          setShowAnomalyModal(true);
      }, 2000);
  };

  const renderContent = () => {
      switch (activeView) {
          case 'dashboard': return <DashboardPanel data={graphData} themeConfig={themeConfig} onNavigate={setActiveView} />;
          case 'graph': return <SupplyChainGraph data={graphData} width={contentWidth} height={windowSize.height} onNodeHover={handleGraphNodeHover} onNodeClick={handleNodeClick} selectedNodeIds={selectedNode ? [selectedNode.id] : []} onBackgroundClick={() => setSelectedNode(null)} />;
          case 'capacity': return <CapacityPanel data={graphData} />;
          case 'inventory': return <InventoryPanel data={graphData} />;
          case 'sales': return <SalesPanel data={graphData} />;
          case 'production': return <ProductionMonitorPanel data={graphData} />;
          case 'scenario': return (
              <ConstraintPanel 
                constraints={constraints}
                nodes={graphData.nodes}
                onToggleConstraint={() => {}} 
                onRunSimulation={handleRunSimulation}
                onAnalyzeConstraint={async () => ({})}
                onAddConstraint={(c) => setConstraints(prev => {
                     const newConstraints = [...prev];
                     if(newConstraints.length > 0) newConstraints[0].items.push(c);
                     return newConstraints;
                })}
                onDataImport={() => {}}
                isSimulating={isSimulating}
                initialTab='scenarios'
              />
          );
          case 'settings': return <SettingsPanel currentConfig={llmConfig} themeConfig={themeConfig} onConfigSave={setLlmConfig} onThemeChange={setThemeConfig} onDataImport={() => {}} />;
          default: return <DashboardPanel data={graphData} themeConfig={themeConfig} onNavigate={setActiveView} />;
      }
  };

  const SidebarItem = ({ id, label, icon: Icon }: any) => (
      <button 
        onClick={() => setActiveView(id)}
        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all mb-1 group relative ${
            activeView === id 
            ? `${brandStyles.bg} text-white shadow-lg` 
            : `${currentThemeStyles.sidebarText} ${currentThemeStyles.sidebarItemHover}`
        }`}
      >
          <Icon size={20} />
          {!isSidebarCollapsed && <span className="font-bold text-sm">{label}</span>}
          {isSidebarCollapsed && (
              <div className="absolute left-full ml-2 px-2 py-1 bg-slate-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50">
                  {label}
              </div>
          )}
      </button>
  );

  return (
    <div className={`flex h-screen overflow-hidden ${currentThemeStyles.appBg}`}>
      {/* Sidebar */}
      <div className={`${isSidebarCollapsed ? 'w-20' : 'w-64'} ${currentThemeStyles.sidebarBg} border-r flex flex-col transition-all duration-300 shrink-0 z-50 shadow-lg relative`}>
          <button 
            className={`w-full p-6 flex items-center gap-3 border-b ${currentThemeStyles.headerBorder} cursor-pointer hover:bg-black/5 transition-colors text-left focus:outline-none`}
            onClick={() => setActiveView('dashboard')}
            title="Overview"
          >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0 shadow-sm ${brandStyles.bg}`}>
                  <Layers size={20} />
              </div>
              {!isSidebarCollapsed && (
                  <div>
                      <h1 className={`font-bold text-lg leading-tight ${themeConfig.globalMode === 'dark' ? 'text-slate-100' : 'text-slate-800'}`}>LinkFlow</h1>
                      <p className={`text-[10px] font-bold uppercase tracking-wider ${themeConfig.globalMode === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>Ontology Core</p>
                  </div>
              )}
          </button>

          <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
              <div className="mb-6">
                  {!isSidebarCollapsed && <div className={`text-xs font-bold uppercase mb-3 px-2 ${themeConfig.globalMode === 'dark' ? 'text-slate-600' : 'text-slate-400'}`}>Foundry Apps</div>}
                  <SidebarItem id="dashboard" label="运营指挥 (Ops)" icon={LayoutDashboard} />
                  <SidebarItem id="graph" label="本体拓扑 (Graph)" icon={Network} />
                  <SidebarItem id="sales" label="销售预测 (Sales)" icon={TrendingUp} />
                  <SidebarItem id="capacity" label="产能规划 (Cap)" icon={CalendarRange} />
                  <SidebarItem id="inventory" label="库存监控 (Inv)" icon={Package} />
                  <SidebarItem id="production" label="产线监视 (MES)" icon={Factory} />
              </div>
              <div>
                  {!isSidebarCollapsed && <div className={`text-xs font-bold uppercase mb-3 px-2 ${themeConfig.globalMode === 'dark' ? 'text-slate-600' : 'text-slate-400'}`}>Simulation</div>}
                  <SidebarItem id="scenario" label="沙盘推演 (Sim)" icon={Zap} />
              </div>
          </div>

          <div className={`p-4 border-t ${currentThemeStyles.headerBorder}`}>
              <SidebarItem id="settings" label="系统配置" icon={Settings} />
              <button 
                onClick={(e) => { e.stopPropagation(); setIsSidebarCollapsed(!isSidebarCollapsed); }}
                className={`w-full flex items-center justify-center p-2 mt-2 rounded-lg transition-colors ${currentThemeStyles.sidebarText} ${currentThemeStyles.sidebarItemHover}`}
              >
                  <Menu size={20} />
              </button>
          </div>
      </div>

      {/* Main Content */}
      <div className={`flex-1 flex flex-col relative overflow-hidden ${currentThemeStyles.contentBg}`}>
          {renderContent()}
          
          {/* Global Alert for Critical State in Graph View */}
          {activeView === 'graph' && graphData.nodes.some(n => n.status === 'critical') && (
              <div className="absolute top-6 left-1/2 -translate-x-1/2 z-20 animate-in slide-in-from-top-4 fade-in">
                  <button 
                    onClick={() => setShowAnomalyModal(true)}
                    className="bg-red-500 hover:bg-red-600 text-white px-6 py-3 rounded-full shadow-xl shadow-red-500/30 flex items-center gap-3 transition-all hover:scale-105 active:scale-95 border-2 border-white/20 backdrop-blur-sm"
                  >
                      <AlertTriangle size={20} className="animate-pulse"/>
                      <span className="font-bold">Ontology Alert: Supply Chain Rupture Detected</span>
                  </button>
              </div>
          )}
          
          {/* Graph Tooltip */}
          {activeView === 'graph' && hoveredNode.node && (
              <Tooltip 
                node={hoveredNode.node} 
                position={{ x: hoveredNode.x, y: hoveredNode.y }} 
                onDrillDown={handleDrillDown}
                onMouseEnter={handleTooltipEnter}
                onMouseLeave={handleTooltipLeave}
              />
          )}
      </div>

      {/* Right Sidebar (Chat) */}
      {isChatOpen && activeView !== 'settings' && activeView !== 'scenario' && (
          <div className="w-96 bg-white border-l border-slate-200 shadow-xl z-30 shrink-0 flex flex-col animate-in slide-in-from-right duration-300">
              <div className="flex justify-end p-2 bg-slate-50 border-b border-slate-100">
                  <button onClick={() => setIsChatOpen(false)} className="p-1 hover:bg-slate-200 rounded text-slate-400">
                      <X size={16}/>
                  </button>
              </div>
              <AIChat messages={chatMessages} onSendMessage={handleSendMessage} isThinking={isThinking} />
          </div>
      )}

      {/* Chat Toggle FAB */}
      {activeView !== 'settings' && activeView !== 'scenario' && !isChatOpen && (
          <button
            onClick={() => setIsChatOpen(true)}
            className={`fixed bottom-8 right-8 z-40 p-4 rounded-full shadow-xl transition-all duration-300 flex items-center justify-center ${brandStyles.bg} text-white ${brandStyles.hoverBg} hover:scale-110 active:scale-95 border-2 border-white/20`}
            title="Open AI Assistant"
          >
             <Sparkles size={24} />
          </button>
      )}

      {/* Anomaly Modal */}
      {showAnomalyModal && (
          <AnomalyAnalysisModal 
            nodes={selectedNode ? [selectedNode] : graphData.nodes.filter(n => n.status === 'critical')}
            graph={graphData}
            mode={isSimulating ? 'simulation' : 'analysis'}
            onClose={() => setShowAnomalyModal(false)}
            onAddConstraint={(c) => setConstraints(prev => { return [...prev]; })}
          />
      )}
    </div>
  );
}
