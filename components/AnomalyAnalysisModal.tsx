
import React, { useState, useRef, useEffect } from 'react';
import { NodeData, GraphData, ConstraintItem, ChatMessage, AttachmentType, ChatAttachment } from '../types';
import { X, AlertTriangle, ArrowRight, Activity, Truck, Package, AlertCircle, Calculator, CheckCircle2, Clock, DollarSign, BarChart3, FileText, FileSpreadsheet, Bot, User, Send, BrainCircuit, ArrowLeft, GitCommit, Layers, FileCode2, Wrench, RefreshCw, Zap, ShieldCheck, Box } from 'lucide-react';
import { MiniInventoryChart, MiniProductionTable, MiniPlanCards } from './ChatWidgets';

interface Props {
  nodes: NodeData[];
  graph: GraphData;
  mode?: 'analysis' | 'simulation';
  onClose: () => void;
  onAddConstraint: (item: ConstraintItem) => void;
}

interface RepairAction {
  id: string;
  title: string;
  objectType: string; // Ontology Object Type
  actionType: 'Create' | 'Update' | 'Trigger';
  description: string;
  impact: {
    inventory: string;
    cost: string;
    timeline: string;
  };
  status: 'recommended' | 'alternative';
}

export const AnomalyAnalysisModal: React.FC<Props> = ({ nodes, graph, onClose }) => {
  const [currentView, setCurrentView] = useState<'diagnosis' | 'repair' | 'execution'>('diagnosis');
  const [isSimulating, setIsSimulating] = useState(false);
  const [selectedAction, setSelectedAction] = useState<RepairAction | null>(null);

  // Suggested Actions based on Ontology Logic
  const repairActions: RepairAction[] = [
      {
          id: 'ACT-001',
          title: '启用 VMI 战略储备',
          objectType: 'InventoryPolicy',
          actionType: 'Update',
          description: '触发 Rule-R1。从上海保税区仓库释放 500T 碳酸锂，通过空运补给常州基地。',
          impact: { inventory: '+500T', cost: '+120万', timeline: '12h' },
          status: 'recommended'
      },
      {
          id: 'ACT-002',
          title: '宁德基地产能代工',
          objectType: 'ProductionOrder',
          actionType: 'Create',
          description: '创建跨基地委外订单。将 Tesla Model 3 电池包订单转移至宁德基地生产。',
          impact: { inventory: 'Balanced', cost: '+45万', timeline: '48h' },
          status: 'alternative'
      },
      {
          id: 'ACT-003',
          title: '发送不可抗力通知',
          objectType: 'SalesContract',
          actionType: 'Trigger',
          description: '触发合约延期条款。向客户发送交期顺延通知 (Force Majeure)。',
          impact: { inventory: 'No Change', cost: '0', timeline: '+14 Days' },
          status: 'alternative'
      }
  ];

  const handleExecute = () => {
      setIsSimulating(true);
      setTimeout(() => {
          setIsSimulating(false);
          setCurrentView('execution');
      }, 2500);
  };

  const renderDiagnosis = () => (
      <div className="flex flex-col h-full animate-in fade-in slide-in-from-bottom-4">
          {/* Alert Header */}
          <div className="bg-red-50 border border-red-100 rounded-xl p-6 mb-6 flex items-start gap-4">
              <div className="p-3 bg-red-100 text-red-600 rounded-lg animate-pulse">
                  <Activity size={28}/>
              </div>
              <div>
                  <h3 className="text-lg font-bold text-red-800">本体网络断裂 (Ontology Rupture Detected)</h3>
                  <p className="text-sm text-red-700/80 mt-1 leading-relaxed">
                      监测到对象 <strong>[Ganfeng_Lithium]</strong> 状态异常，导致 <strong>[Changzhou_Base]</strong> 原材料库存击穿安全线。
                      当前影响传播至下游 <strong>[Tesla_Order_Batch_2024]</strong>。
                  </p>
              </div>
          </div>

          {/* Impacted Objects Grid */}
          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">受影响的关键对象 (Impacted Objects)</h4>
          <div className="grid grid-cols-3 gap-4 mb-8">
              {nodes.map(node => (
                  <div key={node.id} className="bg-white border-2 border-slate-200 rounded-xl p-4 relative overflow-hidden group hover:border-red-400 transition-all shadow-sm">
                      <div className="flex justify-between items-start mb-3">
                        <div className={`p-2 rounded-lg ${node.type === 'SUPPLIER' ? 'bg-green-100 text-green-700' : node.type === 'BASE' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                            {node.type === 'SUPPLIER' ? <Truck size={18}/> : node.type === 'BASE' ? <Layers size={18}/> : <Package size={18}/>}
                        </div>
                        <span className="text-[10px] font-mono text-slate-400">{node.id}</span>
                      </div>
                      <h4 className="font-bold text-slate-800 text-sm mb-1">{node.name}</h4>
                      <div className="text-xs text-red-600 font-bold flex items-center gap-1">
                          <AlertCircle size={12}/> Critical State
                      </div>
                  </div>
              ))}
          </div>

          <div className="mt-auto flex justify-center">
              <button 
                onClick={() => setCurrentView('repair')}
                className="bg-slate-900 hover:bg-slate-800 text-white px-8 py-3 rounded-xl font-bold text-sm shadow-lg flex items-center gap-2 transition-all active:scale-95"
              >
                  <Wrench size={18}/> 进入修复工作台 (Enter Repair Workshop)
              </button>
          </div>
      </div>
  );

  const renderRepair = () => (
      <div className="flex h-full animate-in fade-in slide-in-from-right-4">
          {/* Left: Action List */}
          <div className="w-1/3 border-r border-slate-200 pr-6 overflow-y-auto">
              <h3 className="font-bold text-slate-700 mb-4 flex items-center gap-2">
                  <Zap size={18} className="text-amber-500"/> 推荐修复动作 (Actions)
              </h3>
              <div className="space-y-3">
                  {repairActions.map(action => (
                      <div 
                        key={action.id}
                        onClick={() => setSelectedAction(action)}
                        className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${selectedAction?.id === action.id ? 'bg-indigo-50 border-indigo-600 shadow-sm' : 'bg-white border-slate-200 hover:border-indigo-300'}`}
                      >
                          <div className="flex justify-between items-center mb-2">
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${action.status === 'recommended' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                                  {action.status}
                              </span>
                              <span className="font-mono text-[10px] text-slate-400">{action.objectType}</span>
                          </div>
                          <h4 className="font-bold text-slate-800 text-sm mb-2">{action.title}</h4>
                          <div className="flex gap-2 text-[10px] text-slate-500">
                              <span className="bg-white border border-slate-200 px-1.5 py-0.5 rounded">Cost: {action.impact.cost}</span>
                              <span className="bg-white border border-slate-200 px-1.5 py-0.5 rounded">Time: {action.impact.timeline}</span>
                          </div>
                      </div>
                  ))}
              </div>
          </div>

          {/* Right: Simulation Detail */}
          <div className="flex-1 pl-6 flex flex-col">
              {selectedAction ? (
                  <>
                      <div className="flex-1">
                          <div className="bg-slate-50 rounded-xl p-6 border border-slate-200 mb-6">
                              <div className="flex items-center gap-3 mb-4">
                                  <div className="p-2 bg-indigo-600 text-white rounded-lg">
                                      <GitCommit size={24}/>
                                  </div>
                                  <div>
                                      <h2 className="text-xl font-bold text-slate-800">{selectedAction.title}</h2>
                                      <p className="text-sm text-slate-500 font-mono">{selectedAction.id} • Action Type: {selectedAction.actionType}</p>
                                  </div>
                              </div>
                              <p className="text-slate-600 text-sm leading-relaxed mb-4">
                                  {selectedAction.description}
                              </p>
                              
                              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">预估影响 (Simulated Impact)</h4>
                              <div className="grid grid-cols-3 gap-4">
                                  <div className="bg-white p-3 rounded-lg border border-slate-200">
                                      <div className="text-xs text-slate-400">库存恢复</div>
                                      <div className="font-bold text-emerald-600">{selectedAction.impact.inventory}</div>
                                  </div>
                                  <div className="bg-white p-3 rounded-lg border border-slate-200">
                                      <div className="text-xs text-slate-400">额外成本</div>
                                      <div className="font-bold text-amber-600">{selectedAction.impact.cost}</div>
                                  </div>
                                  <div className="bg-white p-3 rounded-lg border border-slate-200">
                                      <div className="text-xs text-slate-400">交付时效</div>
                                      <div className="font-bold text-blue-600">{selectedAction.impact.timeline}</div>
                                  </div>
                              </div>
                          </div>
                      </div>
                      
                      <div className="mt-auto border-t border-slate-100 pt-6 flex justify-end gap-3">
                          <button onClick={() => setSelectedAction(null)} className="px-4 py-2 text-sm font-bold text-slate-600 hover:text-slate-800">取消</button>
                          <button 
                            onClick={handleExecute}
                            disabled={isSimulating}
                            className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded-lg shadow-sm flex items-center gap-2 transition-all disabled:opacity-70"
                          >
                              {isSimulating ? (
                                  <><RefreshCw size={16} className="animate-spin"/> Write-back executing...</>
                              ) : (
                                  <><ShieldCheck size={16}/> 执行修复动作 (Execute)</>
                              )}
                          </button>
                      </div>
                  </>
              ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-slate-300">
                      <Box size={64} className="mb-4 opacity-50"/>
                      <p className="text-sm font-medium">请从左侧选择一个修复动作</p>
                  </div>
              )}
          </div>
      </div>
  );

  const renderExecution = () => (
      <div className="h-full flex flex-col items-center justify-center p-10 animate-in zoom-in-95 duration-300">
          <div className="w-24 h-24 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-6 shadow-xl shadow-emerald-100/50">
              <CheckCircle2 size={48} />
          </div>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">修复指令已回写至本体层</h2>
          <p className="text-slate-500 text-center max-w-md mb-8">
              Action [ACT-001] 已成功触发。物流订单已生成 (ID: LO-2024-X99)，预计 12 小时后常州基地库存将恢复至安全水位。
          </p>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 w-full max-w-lg mb-8">
              <div className="flex justify-between items-center border-b border-slate-200 pb-3 mb-3">
                  <span className="text-xs font-bold text-slate-500 uppercase">Write-back Summary</span>
                  <span className="text-xs font-mono text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">Success</span>
              </div>
              <div className="space-y-2 text-sm text-slate-600 font-mono">
                  <div className="flex justify-between"><span>Object:</span> <span>Inventory_Changzhou</span></div>
                  <div className="flex justify-between"><span>Field:</span> <span>Incoming_Stock</span></div>
                  <div className="flex justify-between"><span>New Value:</span> <span>+500T (Locked)</span></div>
              </div>
          </div>
          <button onClick={onClose} className="px-8 py-3 bg-slate-900 text-white font-bold rounded-lg hover:bg-slate-800 transition-all shadow-lg">
              返回全景监控 (Return to Graph)
          </button>
      </div>
  );

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-[900px] h-[650px] flex flex-col border border-slate-200 overflow-hidden relative">
        {/* Header */}
        <div className="bg-white border-b border-slate-200 px-6 py-5 flex justify-between items-center shrink-0">
            <div>
                <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                    <Wrench className="text-indigo-600" size={24}/>
                    本体修复工作台 (Ontology Repair Workshop)
                </h2>
                <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] font-bold bg-red-100 text-red-600 px-2 py-0.5 rounded border border-red-200 uppercase">
                        System Critical
                    </span>
                    <span className="text-xs text-slate-400">|</span>
                    <span className="text-xs text-slate-400">Affected Objects: {nodes.length}</span>
                </div>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors">
                <X size={24}/>
            </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden bg-slate-50/50 p-6">
            {currentView === 'diagnosis' && renderDiagnosis()}
            {currentView === 'repair' && renderRepair()}
            {currentView === 'execution' && renderExecution()}
        </div>
      </div>
    </div>
  );
};
