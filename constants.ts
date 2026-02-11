
import { ConstraintCategory, GraphData, NodeType, NodeData, LinkData, ProductionLineData } from './types';

// --- SCENARIO: LITHIUM CRISIS & ONTOLOGY REPAIR ---
export const INITIAL_CONSTRAINTS: ConstraintCategory[] = [
  {
    id: 'recovery',
    name: 'Ontology Repair Rules',
    items: [
      { 
        id: 'r1', 
        label: '启用战略储备 (Strategic Reserve)', 
        description: '允许调用保税区VMI仓库的紧急备货（成本+15%）', 
        enabled: true, 
        impactLevel: 'high',
        logic: { relationType: 'TRIGGER', attribute: 'inventoryLevel', operator: '<', value: 1000, actionDescription: 'Unlock VMI Object' }
      },
      { 
        id: 'r2', 
        label: '跨基地产能借调 (Capacity Sharing)', 
        description: '允许将华东基地订单转移至西南基地生产（物流T+2）', 
        enabled: false, 
        impactLevel: 'medium',
        logic: { relationType: 'IMPACT', attribute: 'utilization', operator: '>', value: 95, actionDescription: 'Re-route Order Object' }
      },
    ]
  }
];

const generateInventoryHistory = (baseLevel: number, trend: 'stable' | 'crash' = 'stable') => {
    return Array.from({ length: 14 }, (_, i) => {
        let val = baseLevel;
        if (trend === 'crash') {
            if (i > 10) val = val * 0.25; 
            else val = val * (0.95 + Math.random() * 0.1);
        } else {
            val = val * (0.9 + Math.random() * 0.2);
        }
        return {
            day: `D-${14-i}`,
            value: Math.floor(val),
            safeLine: 2000
        };
    });
};

const generateProductionLines = (baseId: string, isBroken: boolean): ProductionLineData[] => {
    const types: ('LFP' | 'NCM' | 'Pack')[] = ['LFP', 'NCM', 'Pack'];
    return Array.from({ length: 3 }, (_, i) => ({
        id: `${baseId}-line-${i}`,
        name: `Line ${i+1} (${types[i]})`,
        type: types[i],
        status: isBroken ? 'error' : 'running', 
        efficiency: isBroken ? 0 : 92 + Math.random() * 6,
        yieldRate: 95 + Math.random() * 4,
        currentProduct: types[i] === 'Pack' ? 'Pack-590Mod' : 'Cell-280Ah'
    }));
};

const generateMockData = (): GraphData => {
  const nodes: NodeData[] = [];
  const links: LinkData[] = [];

  // --- 1. Upstream Suppliers (Raw Material) ---
  const suppliers = [
      { id: 'sup-ganfeng', name: '赣锋锂业 (Ganfeng)', material: 'Lithium', status: 'critical', inv: 150 }, // Root Cause
      { id: 'sup-tianqi', name: '天齐锂业 (Tianqi)', material: 'Lithium', status: 'normal', inv: 3000 },
      { id: 'sup-huayou', name: '华友钴业 (Huayou)', material: 'Cobalt', status: 'normal', inv: 4500 },
      { id: 'sup-semcorp', name: '恩捷股份 (Semcorp)', material: 'Separator', status: 'normal', inv: 8000 },
      { id: 'sup-tinci', name: '天赐材料 (Tinci)', material: 'Electrolyte', status: 'normal', inv: 6000 }
  ];

  suppliers.forEach((s, i) => {
      nodes.push({
          id: s.id,
          name: s.name,
          type: NodeType.SUPPLIER,
          status: s.status as any,
          inventoryLevel: s.inv,
          activeAlerts: s.status === 'critical' ? 3 : 0,
          deliveryAccuracy: s.status === 'critical' ? 45 : 98
      });
  });

  // --- 2. Midstream Production Bases ---
  const bases = [
      { id: 'base-ningde', name: '宁德总部 (HQ)', type: 'Cell/Pack', status: 'warning', cap: 50000, inv: 12000 },
      { id: 'base-changzhou', name: '常州基地 (Changzhou)', type: 'Cell', status: 'critical', cap: 30000, inv: 800 }, // Affected
      { id: 'base-yibin', name: '宜宾基地 (Yibin)', type: 'Cell', status: 'normal', cap: 40000, inv: 25000 },
      { id: 'base-shanghai', name: '上海临港 (Shanghai)', type: 'Pack', status: 'normal', cap: 20000, inv: 8000 },
      { id: 'base-erfurt', name: '德国工厂 (Erfurt)', type: 'Cell', status: 'normal', cap: 15000, inv: 10000 },
  ];

  bases.forEach((b, i) => {
      const isAffected = b.status === 'critical';
      nodes.push({
          id: b.id,
          name: b.name,
          type: NodeType.BASE,
          status: b.status as any,
          capacityUtilization: isAffected ? 25 : 92,
          inventoryLevel: b.inv,
          inventoryCapacity: b.cap,
          inventoryHistory: generateInventoryHistory(b.inv, isAffected ? 'crash' : 'stable'),
          productionLines: generateProductionLines(b.id, isAffected),
          activeAlerts: isAffected ? 5 : b.status === 'warning' ? 2 : 0
      });
  });

  // --- 3. Downstream Customers ---
  const customers = [
      { id: 'cust-tesla', name: 'Tesla (Shanghai)', demand: 12000, status: 'critical' }, // Affected
      { id: 'cust-bmw', name: 'BMW (Munich)', demand: 8000, status: 'normal' },
      { id: 'cust-nio', name: 'NIO (Hefei)', demand: 6000, status: 'normal' },
      { id: 'cust-vw', name: 'VW (Wolfsburg)', demand: 9000, status: 'normal' },
      { id: 'cust-ford', name: 'Ford (Detroit)', demand: 5000, status: 'normal' },
  ];

  customers.forEach((c, i) => {
      nodes.push({
          id: c.id,
          name: c.name,
          type: NodeType.CUSTOMER,
          status: c.status as any,
          demandForecast: c.demand,
          deliveryAccuracy: c.status === 'critical' ? 65 : 99,
          activeOrders: [
              { id: `ORD-${202400+i}`, product: 'NCM-811-Pack', volume: c.demand, progress: c.status === 'critical' ? 40 : 85, dueDate: '2024-11-15', status: c.status === 'critical' ? 'delayed' : 'on-track' }
          ],
          activeAlerts: c.status === 'critical' ? 2 : 0
      });
  });

  // --- Links (Ontology Relationships) ---
  
  // Critical Path (The Crisis)
  links.push({ source: 'sup-ganfeng', target: 'base-changzhou', value: 500, type: 'material', status: 'critical' });
  links.push({ source: 'base-changzhou', target: 'cust-tesla', value: 2000, type: 'pack', status: 'critical' });

  // Normal Flows - Suppliers to Bases
  links.push({ source: 'sup-tianqi', target: 'base-ningde', value: 3000, type: 'material', status: 'normal' });
  links.push({ source: 'sup-tianqi', target: 'base-yibin', value: 2000, type: 'material', status: 'normal' });
  links.push({ source: 'sup-huayou', target: 'base-changzhou', value: 1500, type: 'material', status: 'warning' }); // Low stock warning
  links.push({ source: 'sup-huayou', target: 'base-ningde', value: 4000, type: 'material', status: 'normal' });
  links.push({ source: 'sup-semcorp', target: 'base-yibin', value: 5000, type: 'material', status: 'normal' });
  links.push({ source: 'sup-semcorp', target: 'base-shanghai', value: 3000, type: 'material', status: 'normal' });
  links.push({ source: 'sup-tinci', target: 'base-ningde', value: 4500, type: 'material', status: 'normal' });
  
  // Inter-Base Flows (Intermediate Goods)
  links.push({ source: 'base-ningde', target: 'base-shanghai', value: 6000, type: 'cell', status: 'normal' });
  links.push({ source: 'base-yibin', target: 'base-shanghai', value: 4000, type: 'cell', status: 'normal' });

  // Base to Customer Flows
  links.push({ source: 'base-shanghai', target: 'cust-tesla', value: 5000, type: 'pack', status: 'normal' });
  links.push({ source: 'base-ningde', target: 'cust-nio', value: 6000, type: 'pack', status: 'normal' });
  links.push({ source: 'base-erfurt', target: 'cust-bmw', value: 8000, type: 'pack', status: 'normal' });
  links.push({ source: 'base-erfurt', target: 'cust-vw', value: 7000, type: 'pack', status: 'normal' });
  links.push({ source: 'base-ningde', target: 'cust-ford', value: 5000, type: 'pack', status: 'normal' });

  // Potential Repair Link (Capacity Sharing)
  links.push({ source: 'base-ningde', target: 'cust-tesla', value: 0, type: 'pack', status: 'normal' }); // Alternative path

  return { nodes, links };
};

export const MOCK_DATA = generateMockData();
export const INITIAL_SCENARIOS = [];
