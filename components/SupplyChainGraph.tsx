
import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { GraphData, NodeData, NodeType } from '../types';

interface Props {
  data: GraphData;
  onNodeHover: (node: NodeData | null, x: number, y: number) => void;
  onNodeClick?: (node: NodeData) => void;
  onBackgroundClick?: () => void;
  selectedNodeIds?: string[];
  width: number;
  height: number;
}

const SupplyChainGraph: React.FC<Props> = ({ data, onNodeHover, onNodeClick, onBackgroundClick, selectedNodeIds = [], width, height }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const simulationStateRef = useRef<d3.SimulationNodeDatum[]>([]);

  useEffect(() => {
    if (!svgRef.current || !data.nodes.length) return;

    const simulationNodes = data.nodes.map(n => {
      const prev = simulationStateRef.current.find((p: any) => p.id === n.id);
      if (prev) {
        return { ...n, x: prev.x, y: prev.y, vx: prev.vx, vy: prev.vy };
      }
      return { ...n };
    }) as d3.SimulationNodeDatum[];

    const simulationLinks = JSON.parse(JSON.stringify(data.links));

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove(); 
    
    svg.append("style").text(`
        @keyframes flow {
            0% { stroke-dashoffset: 20; }
            100% { stroke-dashoffset: 0; }
        }
    `);

    const g = svg.append("g");
    
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 4])
      .filter((event) => {
        if (event.ctrlKey) return false;
        if (event.type === 'wheel') return true;
        if (event.type === 'mousedown') return event.button === 0;
        return false;
      })
      .on("zoom", (event) => {
        g.attr("transform", event.transform);
      });
    
    svg.call(zoom)
       .on("click", (event) => {
           if (event.target === svgRef.current && onBackgroundClick) {
               onBackgroundClick();
           }
       });

    const initialScale = 0.75; // Zoom out slightly for larger graph
    const initialTranslateX = width / 2;
    const initialTranslateY = height / 2;
    svg.call(zoom.transform, d3.zoomIdentity.translate(initialTranslateX - (width * initialScale) / 2, initialTranslateY - (height * initialScale) / 2).scale(initialScale));

    const simulation = d3.forceSimulation(simulationNodes)
      .alphaDecay(0.05)
      .force("link", d3.forceLink(simulationLinks).id((d: any) => d.id).distance(150)) 
      .force("charge", d3.forceManyBody().strength(-300)) 
      .force("collide", d3.forceCollide(60)) 
      .force("x", d3.forceX((d: any) => {
        // Tweak x-positioning for 3-tier layout
        if (d.type === NodeType.SUPPLIER) return width * 0.1;
        if (d.type === NodeType.BASE) return width * 0.5;
        return width * 0.9;
      }).strength(0.6))
      .force("y", d3.forceY(height / 2).strength(0.05));

    const defs = svg.append("defs");
    
    defs.append("marker")
      .attr("id", "arrow-normal")
      .attr("viewBox", "0 -5 10 10")
      .attr("refX", 22) // Adjusted for node radius
      .attr("refY", 0)
      .attr("markerWidth", 6)
      .attr("markerHeight", 6)
      .attr("orient", "auto")
      .append("path")
      .attr("d", "M0,-5L10,0L0,5")
      .attr("fill", "#94a3b8");

    defs.append("marker")
      .attr("id", "arrow-critical")
      .attr("viewBox", "0 -5 10 10")
      .attr("refX", 22)
      .attr("refY", 0)
      .attr("markerWidth", 6)
      .attr("markerHeight", 6)
      .attr("orient", "auto")
      .append("path")
      .attr("d", "M0,-5L10,0L0,5")
      .attr("fill", "#ef4444");

    const linkWidthScale = d3.scaleLinear()
      .domain([0, 5000]) 
      .range([1.5, 6]) 
      .clamp(true);

    const link = g.append("g")
      .selectAll("path")
      .data(simulationLinks)
      .enter()
      .append("path")
      .attr("stroke", (d: any) => d.status === 'critical' ? '#ef4444' : d.status === 'warning' ? '#f59e0b' : '#94a3b8')
      .attr("stroke-opacity", (d: any) => d.status !== 'normal' ? 0.9 : 0.4)
      .attr("stroke-width", (d: any) => d.status !== 'normal' ? 3 : linkWidthScale(d.value))
      .attr("fill", "none")
      .attr("marker-end", (d: any) => d.status === 'critical' ? "url(#arrow-critical)" : "url(#arrow-normal)")
      .attr("stroke-dasharray", "8, 6")
      .style("animation", "flow 5s linear infinite")
      .style("animation-delay", () => `-${Math.random() * 5}s`);

    const node = g.append("g")
      .selectAll("g")
      .data(simulationNodes)
      .enter()
      .append("g")
      .attr("cursor", "pointer")
      .call(d3.drag<any, any>()
        .on("start", dragstarted)
        .on("drag", dragged)
        .on("end", dragended));

    node.each(function(d: any) {
      const el = d3.select(this);
      const isSelected = selectedNodeIds.includes(d.id);
      const isCritical = d.status === 'critical';
      const isWarning = d.status === 'warning';
      
      const strokeColor = isCritical ? '#ef4444' : isWarning ? '#f59e0b' : (d.type === NodeType.SUPPLIER ? '#22c55e' : d.type === NodeType.BASE ? '#a855f7' : '#3b82f6');
      const fillColor = isCritical ? '#fef2f2' : isWarning ? '#fffbeb' : (d.type === NodeType.SUPPLIER ? '#f0fdf4' : d.type === NodeType.BASE ? '#fdf4ff' : '#eff6ff');

      if (isSelected) {
          el.append("circle")
            .attr("r", 30)
            .attr("fill", "none")
            .attr("stroke", "#3b82f6")
            .attr("stroke-width", 2)
            .attr("stroke-dasharray", "4 2")
            .append("animateTransform")
            .attr("attributeName", "transform")
            .attr("type", "rotate")
            .attr("from", "0 0 0")
            .attr("to", "360 0 0")
            .attr("dur", "10s")
            .attr("repeatCount", "indefinite");
      }

      if (isCritical && !isSelected) {
         el.append("circle")
           .attr("r", 20)
           .attr("fill", "#ef4444")
           .attr("opacity", 0.2)
           .append("animate")
           .attr("attributeName", "r")
           .attr("from", 20)
           .attr("to", 45)
           .attr("dur", "1.5s")
           .attr("repeatCount", "indefinite")
           .append("animate") 
           .attr("attributeName", "opacity")
           .attr("from", 0.4)
           .attr("to", 0)
           .attr("dur", "1.5s")
           .attr("repeatCount", "indefinite");
      }

      if (d.type === NodeType.CUSTOMER) {
         el.append("path")
           .attr("d", "M0,-16 L14,-8 L14,8 L0,16 L-14,8 L-14,-8 Z")
           .attr("fill", fillColor)
           .attr("stroke", strokeColor)
           .attr("stroke-width", isCritical || isSelected ? 3 : 2);
      } else if (d.type === NodeType.BASE) {
        el.append("rect")
          .attr("x", -16)
          .attr("y", -16)
          .attr("width", 32)
          .attr("height", 32)
          .attr("rx", 6)
          .attr("fill", fillColor)
          .attr("stroke", strokeColor)
          .attr("stroke-width", isCritical || isSelected ? 3 : 2);
      } else {
        el.append("circle")
          .attr("r", 14)
          .attr("fill", fillColor)
          .attr("stroke", strokeColor)
          .attr("stroke-width", isCritical || isSelected ? 3 : 2);
      }

      if (isSelected) {
          el.append("circle")
            .attr("cx", 14)
            .attr("cy", -14)
            .attr("r", 8)
            .attr("fill", "#3b82f6")
            .attr("stroke", "#ffffff")
            .attr("stroke-width", 2);
          el.append("path")
            .attr("d", "M10,-14 L13,-11 L18,-17") 
            .attr("fill", "none")
            .attr("stroke", "white")
            .attr("stroke-width", 2);
      }

      el.append("text")
        .text(d.name.length > 10 ? d.name.slice(0, 10) + '...' : d.name)
        .attr("y", 32)
        .attr("text-anchor", "middle")
        .attr("font-size", "11px")
        .attr("fill", isCritical ? "#ef4444" : "#475569")
        .attr("font-weight", isCritical ? "700" : "500")
        .style("pointer-events", "none")
        .style("text-shadow", "0 1px 2px rgba(255,255,255,0.9)");

      if ((d.type === NodeType.SUPPLIER || d.type === NodeType.BASE) && d.inventoryLevel !== undefined) {
         const hasIssue = d.activeAlerts > 0;
         const badgeColor = hasIssue ? "#fee2e2" : "#f1f5f9";
         const badgeBorder = hasIssue ? "#ef4444" : "#cbd5e1";
         const badgeText = hasIssue ? "#b91c1c" : "#64748b";
         const formattedValue = d3.format(".2s")(d.inventoryLevel); 

         el.append("rect")
           .attr("x", -18)
           .attr("y", 38)
           .attr("width", 36)
           .attr("height", 14)
           .attr("rx", 4)
           .attr("fill", badgeColor)
           .attr("stroke", badgeBorder)
           .attr("stroke-width", 1);
         
         el.append("text")
           .text(formattedValue)
           .attr("x", 0)
           .attr("y", 48)
           .attr("text-anchor", "middle")
           .attr("font-size", "9px")
           .attr("font-weight", "700")
           .attr("fill", badgeText)
           .style("pointer-events", "none");
      }
    });

    simulation.on("tick", () => {
      link.attr("d", (d: any) => {
        // Curved lines for better aesthetics in large graphs
        const dx = d.target.x - d.source.x;
        const dy = d.target.y - d.source.y;
        const dr = Math.sqrt(dx * dx + dy * dy) * 2; // Curve radius
        return `M${d.source.x},${d.source.y} A${dr},${dr} 0 0,1 ${d.target.x},${d.target.y}`;
      });
      node.attr("transform", (d: any) => `translate(${d.x},${d.y})`);
      simulationStateRef.current = simulationNodes;
    });

    const getGraphCoords = (event: any): [number, number] => {
      if (!event.sourceEvent || !svgRef.current) {
        return [event.x, event.y];
      }
      const [px, py] = d3.pointer(event.sourceEvent, svgRef.current);
      const transform = d3.zoomTransform(svgRef.current);
      return [transform.invertX(px), transform.invertY(py)];
    };

    function dragstarted(event: any) {
      event.sourceEvent?.stopPropagation?.();
      if (!event.active) simulation.alphaTarget(0.3).restart();
      const [x, y] = getGraphCoords(event);
      event.subject.fx = x;
      event.subject.fy = y;
    }

    function dragged(event: any) {
      const [x, y] = getGraphCoords(event);
      event.subject.fx = x;
      event.subject.fy = y;
    }

    function dragended(event: any) {
      if (!event.active) simulation.alphaTarget(0);
      event.subject.fx = null;
      event.subject.fy = null;
    }

    return () => {
      simulation.stop();
    };
  }, [data, width, height, onNodeHover, onNodeClick, onBackgroundClick, selectedNodeIds]);

  return (
    <div className="relative w-full h-full">
        <svg 
            ref={svgRef} 
            width={width} 
            height={height} 
            className="bg-slate-50/50"
            style={{ cursor: 'grab' }} 
        />
        <div className="absolute bottom-6 left-6 pointer-events-none select-none">
             <div className="bg-white/80 backdrop-blur border border-slate-200 p-2 rounded-lg shadow-sm text-[10px] text-slate-500">
                 <div className="font-bold mb-1">Graph Controls</div>
                 <div>Scroll to Zoom</div>
                 <div>Drag to Pan</div>
             </div>
        </div>
    </div>
  );
};

export default React.memo(SupplyChainGraph);
